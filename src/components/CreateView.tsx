import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { isAddress } from 'ethers'
import { buildUrl, isValidAmount, shortAddress, type PayRequest } from '../lib/link'
import { clearHistory, loadHistory, rememberRequest, type HistoryItem } from '../lib/history'

function timeAgo(ts: number): string {
  const mins = Math.round((Date.now() - ts) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.round(hours / 24)} d ago`
}

export default function CreateView() {
  const [name, setName] = useState('')
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')
  const [memo, setMemo] = useState('')
  const [qr, setQr] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory())

  const addressOk = isAddress(to.trim())
  const amountOk = isValidAmount(amount)

  const request: PayRequest | null = addressOk && amountOk ? { to, amount, memo, name } : null
  const url = useMemo(
    () => (request ? buildUrl(request) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [addressOk, amountOk, to, amount, memo, name],
  )

  useEffect(() => {
    let cancelled = false
    if (!url) {
      setQr(null)
      return
    }
    QRCode.toDataURL(url, {
      margin: 1,
      width: 256,
      errorCorrectionLevel: 'M',
      color: { dark: '#1c1b18', light: '#f8f5ee' },
    })
      .then((data) => {
        if (!cancelled) setQr(data)
      })
      .catch(() => {
        if (!cancelled) setQr(null)
      })
    return () => {
      cancelled = true
    }
  }, [url])

  function save() {
    if (request) setHistory(rememberRequest(request))
  }

  async function copy() {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      // Clipboard API can be blocked (non-secure context, permissions);
      // fall back to selecting a hidden textarea.
      const ta = document.createElement('textarea')
      ta.value = url
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    save()
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  function reuse(item: HistoryItem) {
    setName(item.name)
    setTo(item.to)
    setAmount(item.amount)
    setMemo(item.memo)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <section className="intro">
        <h1>
          Ask for USDC
          <br />
          with a link.
        </h1>
        <p>
          Fill in who gets paid and how much. You get a link and a QR code. Whoever opens it connects
          a wallet, lands on Arc Testnet and sends the exact amount, no copy-pasting addresses.
        </p>
      </section>

      <div className="columns">
        <form className="form" onSubmit={(e) => e.preventDefault()}>
          <div className="field">
            <label htmlFor="name">Payee name <span className="optional">optional</span></label>
            <input
              id="name"
              value={name}
              maxLength={60}
              placeholder="Studio Nowak"
              onChange={(e) => setName(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div className="field">
            <label htmlFor="to">Receiving address</label>
            <input
              id="to"
              className="mono"
              value={to}
              placeholder="0x…"
              onChange={(e) => setTo(e.target.value)}
              spellCheck={false}
              autoComplete="off"
            />
            {to && !addressOk && <p className="hint bad">That is not a valid 0x address.</p>}
          </div>

          <div className="field">
            <label htmlFor="amount">Amount</label>
            <div className="amount-row">
              <input
                id="amount"
                className="amount-input"
                value={amount}
                inputMode="decimal"
                placeholder="25.00"
                onChange={(e) => setAmount(e.target.value)}
                autoComplete="off"
              />
              <span className="unit">USDC</span>
            </div>
            {amount && !amountOk && (
              <p className="hint bad">Use a positive number with at most 6 decimals.</p>
            )}
          </div>

          <div className="field">
            <label htmlFor="memo">Note <span className="optional">optional</span></label>
            <input
              id="memo"
              value={memo}
              maxLength={140}
              placeholder="Invoice 0042, logo design"
              onChange={(e) => setMemo(e.target.value)}
              autoComplete="off"
            />
            <p className="hint">Shown to the payer. It is not written on-chain.</p>
          </div>
        </form>

        <aside className="slip" aria-live="polite">
          <div className="stamp">Testnet</div>
          {request ? (
            <>
              <p className="slip-label">Payment request</p>
              <p className="slip-amount">
                {request.amount.trim()} <span>USDC</span>
              </p>
              <p className="slip-meta">
                to {request.name.trim() || shortAddress(request.to.trim())}
                {request.memo.trim() && <> · {request.memo.trim()}</>}
              </p>

              {qr && <img className="qr" src={qr} alt="QR code for the payment link" width={200} height={200} />}

              <p className="slip-url mono">{url}</p>

              <div className="slip-actions">
                <button type="button" className="primary" onClick={copy}>
                  {copied ? 'Copied' : 'Copy link'}
                </button>
                <a className="textlink" href={url} target="_blank" rel="noreferrer" onClick={save}>
                  Open the payer's view ↗
                </a>
              </div>
            </>
          ) : (
            <div className="slip-empty">
              <p className="slip-label">Preview</p>
              <p>The link and QR code show up here once the address and amount are filled in.</p>
            </div>
          )}
        </aside>
      </div>

      {history.length > 0 && (
        <section className="history">
          <div className="history-head">
            <h2>Recent requests</h2>
            <button
              type="button"
              className="textlink"
              onClick={() => {
                clearHistory()
                setHistory([])
              }}
            >
              Clear
            </button>
          </div>
          <ul>
            {history.map((h) => (
              <li key={h.createdAt}>
                <button type="button" onClick={() => reuse(h)}>
                  <span className="h-amount">{h.amount} USDC</span>
                  <span className="h-to">{h.name || shortAddress(h.to)}</span>
                  <span className="h-memo">{h.memo}</span>
                  <span className="h-time">{timeAgo(h.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="hint">Stored only in this browser.</p>
        </section>
      )}
    </>
  )
}
