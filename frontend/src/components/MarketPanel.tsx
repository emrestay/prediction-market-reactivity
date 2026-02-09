import { useState, useEffect, useCallback } from 'react'
import {
  formatEther, parseEther, type Address, type WalletClient, type PublicClient,
} from 'viem'
import { MARKET_ADDRESS, MarketABI } from '../config'

type Market = {
  id: bigint
  question: string
  creator: Address
  totalYes: bigint
  totalNo: bigint
  resolved: boolean
  outcome: boolean
  distributed: boolean
}

type Props = {
  address: Address
  walletClient: WalletClient
  publicClient: PublicClient
}

export default function MarketPanel({ address, walletClient, publicClient }: Props) {
  const [markets, setMarkets] = useState<Market[]>([])
  const [question, setQuestion] = useState('')
  const [betAmount, setBetAmount] = useState('0.1')
  const [loading, setLoading] = useState('')
  const [txHash, setTxHash] = useState<string | null>(null)

  // Load all markets
  const loadMarkets = useCallback(async () => {
    try {
      const count = await publicClient.readContract({
        address: MARKET_ADDRESS, abi: MarketABI,
        functionName: 'nextMarketId',
      }) as bigint

      const list: Market[] = []
      for (let i = 0n; i < count; i++) {
        const m = await publicClient.readContract({
          address: MARKET_ADDRESS, abi: MarketABI,
          functionName: 'getMarket', args: [i],
        }) as [string, Address, bigint, bigint, boolean, boolean, boolean]
        list.push({
          id: i, question: m[0], creator: m[1],
          totalYes: m[2], totalNo: m[3],
          resolved: m[4], outcome: m[5], distributed: m[6],
        })
      }
      setMarkets(list)
    } catch (e) {
      console.error('Failed to load markets:', e)
    }
  }, [publicClient])

  useEffect(() => {
    loadMarkets()
    const iv = setInterval(loadMarkets, 8_000)
    return () => clearInterval(iv)
  }, [loadMarkets])

  const exec = async (label: string, fn: () => Promise<`0x${string}`>) => {
    setLoading(label)
    setTxHash(null)
    try {
      const hash = await fn()
      setTxHash(hash)
      await publicClient.waitForTransactionReceipt({ hash })
      await loadMarkets()
    } catch (e: any) {
      alert(e.shortMessage || e.message)
    } finally {
      setLoading('')
    }
  }

  const createMarket = () => exec('Creating market...', () =>
    walletClient.writeContract({
      address: MARKET_ADDRESS, abi: MarketABI, chain: walletClient.chain,
      account: address,
      functionName: 'createMarket', args: [question],
    })
  )

  const placeBet = (marketId: bigint, isYes: boolean) =>
    exec(`Betting ${isYes ? 'YES' : 'NO'}...`, () =>
      walletClient.writeContract({
        address: MARKET_ADDRESS, abi: MarketABI, chain: walletClient.chain,
        account: address,
        functionName: 'bet', args: [marketId, isYes],
        value: parseEther(betAmount),
      })
    )

  const resolve = (marketId: bigint, outcome: boolean) =>
    exec(`Resolving ${outcome ? 'YES' : 'NO'}...`, () =>
      walletClient.writeContract({
        address: MARKET_ADDRESS, abi: MarketABI, chain: walletClient.chain,
        account: address,
        functionName: 'resolve', args: [marketId, outcome],
      })
    )

  const manualDistribute = (marketId: bigint) =>
    exec('Distributing payouts...', () =>
      walletClient.writeContract({
        address: MARKET_ADDRESS, abi: MarketABI, chain: walletClient.chain,
        account: address,
        functionName: 'distribute', args: [marketId],
      })
    )

  const pool = (m: Market) => {
    const total = m.totalYes + m.totalNo
    if (total === 0n) return { yes: 50, no: 50 }
    return {
      yes: Number((m.totalYes * 100n) / total),
      no: Number((m.totalNo * 100n) / total),
    }
  }

  return (
    <div className="panel">
      <h2>Markets</h2>

      {/* Create Market */}
      <div className="card create-card">
        <h3>Create a New Market</h3>
        <div className="form-row">
          <input
            type="text"
            placeholder="Will STT reach $1 by 2027?"
            value={question}
            onChange={e => setQuestion(e.target.value)}
          />
          <button
            className="btn btn-primary"
            onClick={createMarket}
            disabled={!question.trim() || !!loading}
          >
            {loading === 'Creating market...' ? '...' : 'Create'}
          </button>
        </div>
      </div>

      {/* Bet Amount */}
      <div className="bet-amount-row">
        <label>Bet amount:</label>
        <div className="amount-chips">
          {['0.05', '0.1', '0.5', '1'].map(v => (
            <button
              key={v}
              className={`chip ${betAmount === v ? 'active' : ''}`}
              onClick={() => setBetAmount(v)}
            >
              {v} STT
            </button>
          ))}
        </div>
      </div>

      {/* Market List */}
      {markets.length === 0 && (
        <p className="muted">No markets yet. Create one above!</p>
      )}

      {[...markets].reverse().map(m => {
        const pct = pool(m)
        const isCreator = m.creator.toLowerCase() === address.toLowerCase()
        return (
          <div key={m.id.toString()} className={`card market-card ${m.resolved ? 'resolved' : ''}`}>
            <div className="market-header">
              <span className="market-id">#{m.id.toString()}</span>
              {m.resolved && (
                <span className={`badge ${m.outcome ? 'badge-yes' : 'badge-no'}`}>
                  {m.outcome ? 'YES' : 'NO'} wins
                </span>
              )}
              {m.distributed && <span className="badge badge-done">Paid out</span>}
            </div>
            <h3 className="market-question">{m.question}</h3>

            {/* Pool bar */}
            <div className="pool-bar">
              <div className="pool-yes" style={{ width: `${pct.yes}%` }}>
                {pct.yes > 10 ? `YES ${pct.yes}%` : ''}
              </div>
              <div className="pool-no" style={{ width: `${pct.no}%` }}>
                {pct.no > 10 ? `NO ${pct.no}%` : ''}
              </div>
            </div>
            <div className="pool-amounts">
              <span>{formatEther(m.totalYes)} STT</span>
              <span>{formatEther(m.totalNo)} STT</span>
            </div>

            {/* Actions */}
            {!m.resolved ? (
              <div className="market-actions">
                <button
                  className="btn btn-yes"
                  onClick={() => placeBet(m.id, true)}
                  disabled={!!loading}
                >
                  Bet YES
                </button>
                <button
                  className="btn btn-no"
                  onClick={() => placeBet(m.id, false)}
                  disabled={!!loading}
                >
                  Bet NO
                </button>
                {isCreator && (
                  <>
                    <div className="divider" />
                    <button
                      className="btn btn-resolve"
                      onClick={() => resolve(m.id, true)}
                      disabled={!!loading}
                    >
                      Resolve YES
                    </button>
                    <button
                      className="btn btn-resolve"
                      onClick={() => resolve(m.id, false)}
                      disabled={!!loading}
                    >
                      Resolve NO
                    </button>
                  </>
                )}
              </div>
            ) : !m.distributed ? (
              <div className="market-actions">
                <p className="muted" style={{ flex: 1 }}>
                  ⏳ Waiting for Reactivity auto-payout...
                </p>
                <button
                  className="btn btn-primary"
                  onClick={() => manualDistribute(m.id)}
                  disabled={!!loading}
                >
                  Distribute Now
                </button>
              </div>
            ) : null}
          </div>
        )
      })}

      {/* Status */}
      {loading && <div className="status loading">{loading}</div>}
      {txHash && (
        <div className="status">
          Tx:{' '}
          <a
            href={`https://somnia-testnet.socialscan.io/tx/${txHash}`}
            target="_blank" rel="noreferrer"
          >
            {txHash.slice(0, 10)}...{txHash.slice(-6)}
          </a>
        </div>
      )}
    </div>
  )
}
