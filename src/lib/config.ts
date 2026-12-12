export const ARC_TESTNET = {
  chainId: 5042002,
  name: 'Arc Testnet',
  rpcUrl: 'https://rpc.testnet.arc.network',
  explorerUrl: 'https://testnet.arcscan.app',
  faucetUrl: 'https://faucet.circle.com',
}

// USDC is the native gas asset on Arc. Its ERC-20 interface lives at this
// address and uses 6 decimals (the native balance itself is shown with 18).
export const USDC_ADDRESS = '0x3600000000000000000000000000000000000000'
export const USDC_DECIMALS = 6

export const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
]

export const HISTORY_KEY = 'arc-pay-link:history'
