import { useState, useEffect, useRef } from 'react'
import { decodeEventLog, formatEther, type PublicClient } from 'viem'
import { MARKET_ADDRESS, MarketABI } from '../config'

type EventItem = {
  id: number
  time: string
  icon: string
  title: string
  detail: string
}

type Props = {
  wsClient: PublicClient
}

export default function EventFeed({ wsClient }: Props) {
  const [events, setEvents] = useState<EventItem[]>([])
  const [connected, setConnected] = useState(false)
  const counter = useRef(0)
  const feedRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false

    async function start() {
      try {
        // Use viem's native watchContractEvent for browser compatibility
        // (the @somnia-chain/reactivity SDK requires Node.js)
        const unwatch = wsClient.watchContractEvent({
          address: MARKET_ADDRESS,
          abi: MarketABI,
          onLogs: (logs) => {
            if (cancelled) return
            for (const log of logs) {
              const id = ++counter.current
              const time = new Date().toLocaleTimeString()
              let icon = '', title = '', detail = ''
              const args = log.args as any

              switch (log.eventName) {
                case 'MarketCreated':
                  icon = '📝'
                  title = 'Market Created'
                  detail = `#${args.marketId} — "${args.question}"`
                  break
                case 'BetPlaced':
                  icon = '💰'
                  title = `Bet ${args.isYes ? 'YES' : 'NO'}`
                  detail = `#${args.marketId} — ${formatEther(args.amount)} STT by ${(args.bettor as string).slice(0, 8)}...`
                  break
                case 'MarketResolved':
                  icon = '⚖️'
                  title = 'Market Resolved'
                  detail = `#${args.marketId} → ${args.outcome ? 'YES' : 'NO'} wins`
                  break
                case 'PayoutSent':
                  icon = '🎉'
                  title = 'Payout Sent'
                  detail = `#${args.marketId} — ${formatEther(args.amount)} STT → ${(args.winner as string).slice(0, 8)}...`
                  break
                default:
                  continue
              }
              setEvents(prev => [{ id, time, icon, title, detail }, ...prev].slice(0, 50))
            }
          },
          onError: (err) => console.error('Watch error:', err),
        })

        if (!cancelled) setConnected(true)
        return unwatch
      } catch (e) {
        console.error('Failed to watch events:', e)
        return undefined
      }
    }

    let unwatch: (() => void) | undefined

    start().then(fn => { unwatch = fn })

    return () => {
      cancelled = true
      unwatch?.()
    }
  }, [wsClient])

  useEffect(() => {
    feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [events])

  return (
    <div className="panel event-panel">
      <div className="panel-header">
        <h2>Live Events</h2>
        <span className={`dot ${connected ? 'dot-on' : 'dot-off'}`} />
      </div>
      <p className="muted">
        Real-time events via WebSocket subscription
      </p>

      <div className="event-feed" ref={feedRef}>
        {events.length === 0 && (
          <p className="muted center">Waiting for market activity...</p>
        )}
        {events.map(e => (
          <div key={e.id} className="event-item">
            <span className="event-icon">{e.icon}</span>
            <div className="event-body">
              <div className="event-title">{e.title}</div>
              <div className="event-detail">{e.detail}</div>
            </div>
            <span className="event-time">{e.time}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
