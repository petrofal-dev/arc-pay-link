import { useState } from 'react'
import type { BrowserProvider } from 'ethers'
import { parseUnits } from 'ethers'
import { ARC_TESTNET, USDC_ADDRESS, USDC_DECIMALS } from '../lib/config'
import { shortAddress, type PayRequest } from '../lib/link'
import {
  connectWallet,
  friendlyError,
  hasWallet,
  readUsdcBalance,
  sendUsdc,
} from '../lib/wallet'

type Stage =
  | { kind: 'idle' }
  | { kind: 'busy'; label: string }
  | { kind: 'ready'; provider: BrowserProvider; address: string; balance: string }
  | { kind: 'sent'; hash: string; confirmed: boolean; address: string }

export default function PayView({ request }: { request: PayRequest }) {
  const [stage, setStage] = useState<Stage>({ kind: 'idle' })
  const [error, setError] = useState<string | null>(null)

  async function connect() {
    setError(null)
    setStage({ kind: 'busy', label: 'Waiting for your wallet…' })
    try {
      const { provider, address } = await connectWallet()
      const balance = await readUsdcBalance(provider, address)
      setStage({ kind: 'ready', provider, address, balance })
    } catch (err) {
      setError(friendlyError(err))
      setStage({ kind: 'idle' })
    }
  }

  async function pay(provider: BrowserProvider, address: string, balance: string) {
    setError(null)
    setStage({ kind: 'busy', label: 'Confirm the transfer in your wallet…' })
    try {
      const sent = await sendUsdc(provider, request.to, request.amount)
      setStage({ kind: 'sent', hash: sent.hash, confirmed: false, address })
      sent.confirmed
        .then(() =>
          setStage((s) => (s.kind === 'sent' && s.hash === sent.hash ? { ...s, confirmed: true } : s)),
        )
        .catch((err) => setError(friendlyError(err)))
    } catch (err) {
      setError(friendlyError(err))
      setStage({ kind: 'ready', provider, address, balance })
    }
  }

  const insufficient =
    stage.kind === 'ready' &&
    parseUnits(stage.balance, USDC_DECIMALS) < parseUnits(request.amount, USDC_DECIMALS)

  return (
    <div className="pay">
      <div className="sheet">
        <div className="stamp">Testnet</div>
        <p className="slip-label">
          Payment request{request.name ? <> from {request.name}</> : null}
        </p>
        <p className="pay-amount">
          {request.amount} <span>USDC</span>
        </p>
        {request.memo && <p className="pay-memo">“{request.memo}”</p>}

        <dl className="facts">
          <div>
            <dt>Pay to</dt>
            <dd className="mono">{request.to}</dd>
          </div>
          <div>
            <dt>Network</dt>
            <dd>
              {ARC_TESTNET.name} <span className="muted">(chain {ARC_TESTNET.chainId})</span>
            </dd>
          </div>
          <div>
            <dt>Gas</dt>
            <dd>Paid in USDC as well, on top of the amount.</dd>
          </div>
        </dl>

        <div className="pay-actions">
          {stage.kind === 'idle' && hasWallet() && (
            <button type="button" className="primary wide" onClick={connect}>
              Connect wallet
            </button>
          )}

          {stage.kind === 'idle' && !hasWallet() && (
            <p className="notice">
              No browser wallet was detected. Install one such as MetaMask or Rabby and reload, or use the manual
              details below.
            </p>
          )}

          {stage.kind === 'busy' && <p className="notice">{stage.label}</p>}

          {stage.kind === 'ready' && (
            <>
              <p className="notice">
                Connected as <span className="mono">{shortAddress(stage.address)}</span> · balance{' '}
                <strong>{Number(stage.balance).toLocaleString(undefined, { maximumFractionDigits: 6 })} USDC</strong>
              </p>
              {insufficient ? (
                <p className="notice bad">
                  This wallet holds less than the requested amount. Get test USDC from the{' '}
                  <a href={ARC_TESTNET.faucetUrl} target="_blank" rel="noreferrer">
                    Circle faucet
                  </a>{' '}
                  and come back.
                </p>
              ) : (
                <button
                  type="button"
                  className="primary wide"
                  onClick={() => pay(stage.provider, stage.address, stage.balance)}
                >
                  Send {request.amount} USDC
                </button>
              )}
            </>
          )}

          {stage.kind === 'sent' && (
            <div className="receipt">
              <p className={stage.confirmed ? 'ok' : 'notice'}>
                {stage.confirmed ? 'Payment confirmed on Arc Testnet.' : 'Sent. Waiting for confirmation…'}
              </p>
              <a
                className="textlink mono"
                href={`${ARC_TESTNET.explorerUrl}/tx/${stage.hash}`}
                target="_blank"
                rel="noreferrer"
              >
                {shortAddress(stage.hash)} ↗
              </a>
            </div>
          )}

          {error && <p className="notice bad">{error}</p>}
        </div>
      </div>

      <details className="manual">
        <summary>Prefer to send it yourself?</summary>
        <p>
          Send exactly <strong>{request.amount} USDC</strong> to the address above on {ARC_TESTNET.name}. If your wallet
          does not know the network yet:
        </p>
        <dl className="facts compact">
          <div>
            <dt>RPC URL</dt>
            <dd className="mono">{ARC_TESTNET.rpcUrl}</dd>
          </div>
          <div>
            <dt>Chain ID</dt>
            <dd className="mono">{ARC_TESTNET.chainId}</dd>
          </div>
          <div>
            <dt>Currency</dt>
            <dd className="mono">USDC</dd>
          </div>
          <div>
            <dt>USDC token</dt>
            <dd className="mono">{USDC_ADDRESS}</dd>
          </div>
        </dl>
      </details>

      <p className="back">
        <a href="#/">Make a request of your own →</a>
      </p>
    </div>
  )
}
