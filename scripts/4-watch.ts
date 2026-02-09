/**
 * Step 4 — Off-chain real-time monitoring via Reactivity
 *
 *   Subscribes to PredictionMarket events via WebSocket.
 *   Prints a live feed of market activity.
 *
 * Usage: npm run watch
 */
import { decodeEventLog, formatEther } from 'viem'
import { offchainSDK, MarketABI, env, sleep } from './config.js'
import type { SubscriptionCallback } from '@somnia-chain/reactivity'

async function main() {
  const marketAddr = env('MARKET_CONTRACT') as `0x${string}`

  console.log('\n--- Live Event Watcher ---')
  console.log(`  Market: ${marketAddr}\n`)

  const subscription = await offchainSDK.subscribe({
    ethCalls: [],
    eventContractSources: [marketAddr],
    onData: (data: SubscriptionCallback) => {
      try {
        const decoded = decodeEventLog({
          abi: MarketABI,
          topics: data.result.topics as [`0x${string}`, ...`0x${string}`[]],
          data: data.result.data,
        })
        const ts = new Date().toLocaleTimeString()
        const args = decoded.args as any

        switch (decoded.eventName) {
          case 'MarketCreated':
            console.log(`  [${ts}] MARKET_CREATED  #${args.marketId} "${args.question}"`)
            break
          case 'BetPlaced':
            console.log(`  [${ts}] BET_PLACED      #${args.marketId} ${args.isYes ? 'YES' : 'NO'} ${formatEther(args.amount)} STT`)
            break
          case 'MarketResolved':
            console.log(`  [${ts}] MARKET_RESOLVED  #${args.marketId} -> ${args.outcome ? 'YES' : 'NO'}`)
            break
          case 'PayoutSent':
            console.log(`  [${ts}] PAYOUT_SENT      #${args.marketId} ${formatEther(args.amount)} STT -> ${(args.winner as string).slice(0, 10)}...`)
            break
        }
      } catch { /* skip non-matching */ }
    },
    onError: (err: Error) => console.error('  Error:', err.message),
  })

  console.log('  Listening... (Ctrl+C to stop)\n')
  await sleep(300_000)
  subscription.unsubscribe()
}

main().catch(console.error)
