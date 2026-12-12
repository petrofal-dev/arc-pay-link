import { useEffect, useState } from 'react'
import { ARC_TESTNET } from './lib/config'
import { parseHash, type Route } from './lib/link'
import CreateView from './components/CreateView'
import PayView from './components/PayView'

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return (
    <div className="page">
      <header className="top">
        <a href="#/" className="brand">
          Arc Pay Link
        </a>
        <span className="net mono">
          {ARC_TESTNET.name} · {ARC_TESTNET.chainId}
        </span>
      </header>

      <main>
        {route.kind === 'create' && <CreateView />}
        {route.kind === 'pay' && <PayView key={route.request.to + route.request.amount} request={route.request} />}
        {route.kind === 'broken' && (
          <div className="pay">
            <div className="sheet">
              <p className="slip-label">This link does not work</p>
              <p className="pay-memo">{route.reason}</p>
              <p className="back">
                <a href="#/">Create a fresh request →</a>
              </p>
            </div>
          </div>
        )}
      </main>

      <footer className="foot">
        <span>
          Nothing is sent to a server. Links carry the request in the address itself, and payments go straight from
          the payer's wallet to the receiving address.
        </span>
        <a href={ARC_TESTNET.explorerUrl} target="_blank" rel="noreferrer">
          Block explorer ↗
        </a>
      </footer>
    </div>
  )
}
