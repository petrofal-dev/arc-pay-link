import { BrowserProvider, Contract, formatUnits, parseUnits } from 'ethers'
import { ARC_TESTNET, ERC20_ABI, USDC_ADDRESS, USDC_DECIMALS } from './config'

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
    }
  }
}

const CHAIN_ID_HEX = '0x' + ARC_TESTNET.chainId.toString(16)

export function hasWallet(): boolean {
  return typeof window !== 'undefined' && !!window.ethereum
}

export function friendlyError(err: unknown): string {
  const e = err as { code?: number | string; shortMessage?: string; message?: string }
  if (e?.code === 4001 || e?.code === 'ACTION_REJECTED') {
    return 'You declined the request in your wallet.'
  }
  if (e?.code === 'INSUFFICIENT_FUNDS') {
    return 'Not enough USDC to cover the payment plus network gas.'
  }
  return e?.shortMessage || e?.message || 'Something went wrong.'
}

// Switches the wallet to Arc Testnet, adding the network first if the wallet
// has never seen it. Using the wallet's own RPC for everything after this
// means the page never has to call the public RPC straight from the browser.
export async function ensureArcNetwork(): Promise<void> {
  if (!window.ethereum) throw new Error('No wallet found in this browser.')
  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: CHAIN_ID_HEX }],
    })
  } catch (err) {
    const code = (err as { code?: number }).code
    // 4902 = chain unknown to this wallet
    if (code !== 4902 && code !== -32603) throw err
    await window.ethereum.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: CHAIN_ID_HEX,
          chainName: ARC_TESTNET.name,
          nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 18 },
          rpcUrls: [ARC_TESTNET.rpcUrl],
          blockExplorerUrls: [ARC_TESTNET.explorerUrl],
        },
      ],
    })
  }
}

export async function connectWallet(): Promise<{ provider: BrowserProvider; address: string }> {
  if (!window.ethereum) throw new Error('No wallet found in this browser.')
  await window.ethereum.request({ method: 'eth_requestAccounts' })
  await ensureArcNetwork()
  // Build the provider after the switch so it is bound to the right chain.
  const provider = new BrowserProvider(window.ethereum)
  const signer = await provider.getSigner()
  return { provider, address: await signer.getAddress() }
}

export async function readUsdcBalance(provider: BrowserProvider, address: string): Promise<string> {
  const token = new Contract(USDC_ADDRESS, ERC20_ABI, provider)
  const raw: bigint = await token.balanceOf(address)
  return formatUnits(raw, USDC_DECIMALS)
}

export interface SentPayment {
  hash: string
  confirmed: Promise<void>
}

export async function sendUsdc(
  provider: BrowserProvider,
  to: string,
  amount: string,
): Promise<SentPayment> {
  const signer = await provider.getSigner()
  const token = new Contract(USDC_ADDRESS, ERC20_ABI, signer)
  const tx = await token.transfer(to, parseUnits(amount, USDC_DECIMALS))
  return {
    hash: tx.hash as string,
    confirmed: tx.wait().then(() => undefined),
  }
}
