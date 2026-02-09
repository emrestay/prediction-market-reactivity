import { useState, useEffect, useCallback, useRef } from 'react'
import {
  createPublicClient, createWalletClient, custom, http, webSocket,
  formatEther, type Address, type WalletClient, type PublicClient,
} from 'viem'
import { somniaTestnet } from './config'
import MarketPanel from './components/MarketPanel'
import EventFeed from './components/EventFeed'

// Create HTTP client once (safe for both SSR and browser)
const publicClient = createPublicClient({
  chain: somniaTestnet,
  transport: http(),
})

export default function App() {
  const [address, setAddress] = useState<Address | null>(null)
  const [balance, setBalance] = useState<string>('0')
  const [walletClient, setWalletClient] = useState<WalletClient | null>(null)
  const [wsClient, setWsClient] = useState<PublicClient | null>(null)
  const wsInitRef = useRef(false)

  // Initialize WebSocket client lazily (after mount)
  useEffect(() => {
    if (wsInitRef.current) return
    wsInitRef.current = true
    try {
      const ws = createPublicClient({
        chain: somniaTestnet,
        transport: webSocket('wss://api.infra.testnet.somnia.network/ws'),
      })
      setWsClient(ws)
    } catch (e) {
      console.error('WebSocket init failed:', e)
      // Fallback: use HTTP client for event feed (polling instead of WS)
      setWsClient(publicClient as any)
    }
  }, [])

  const connect = useCallback(async () => {
    if (!(window as any).ethereum) {
      alert('Please install MetaMask!')
      return
    }
    try {
      const wc = createWalletClient({
        chain: somniaTestnet,
        transport: custom((window as any).ethereum),
      })
      const [addr] = await wc.requestAddresses()
      setAddress(addr)
      setWalletClient(wc)
    } catch (e: any) {
      alert(e.shortMessage || e.message || 'Connection failed')
    }
  }, [])

  // Refresh balance
  useEffect(() => {
    if (!address) return
    const refresh = async () => {
      try {
        const bal = await publicClient.getBalance({ address })
        setBalance(formatEther(bal))
      } catch { /* ignore */ }
    }
    refresh()
    const iv = setInterval(refresh, 10_000)
    return () => clearInterval(iv)
  }, [address])

  return (
    <div className="app">
      <header>
        <div className="logo">
          <span className="logo-icon">◈</span>
          <div>
            <h1>Prediction Market</h1>
            <p className="subtitle">Powered by Somnia Reactivity</p>
          </div>
        </div>
        {address ? (
          <div className="wallet-info">
            <span className="balance">{parseFloat(balance).toFixed(2)} STT</span>
            <span className="address">{address.slice(0, 6)}...{address.slice(-4)}</span>
          </div>
        ) : (
          <button className="btn btn-primary" onClick={connect}>
            Connect Wallet
          </button>
        )}
      </header>

      {!address ? (
        <div className="hero">
          <h2>On-chain Prediction Markets with Automatic Payouts</h2>
          <p>
            When a market is resolved, Somnia's Reactivity layer automatically
            triggers payout distribution — no manual intervention needed.
          </p>
          <button className="btn btn-primary btn-large" onClick={connect}>
            Connect Wallet to Start
          </button>
        </div>
      ) : (
        <div className="main-grid">
          <MarketPanel
            address={address}
            walletClient={walletClient!}
            publicClient={publicClient}
          />
          {wsClient ? (
            <EventFeed wsClient={wsClient} />
          ) : (
            <div className="panel event-panel">
              <h2>Live Events</h2>
              <p className="muted">Connecting to WebSocket...</p>
            </div>
          )}
        </div>
      )}

      <footer>
        <p>
          Somnia Reactivity Docs Example •{' '}
          <a href="https://docs.somnia.network/developer/reactivity" target="_blank" rel="noreferrer">
            Documentation
          </a>
        </p>
      </footer>
    </div>
  )
}
