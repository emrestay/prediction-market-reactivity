/**
 * Step 2 — Create an on-chain Reactivity subscription
 *
 *   Subscribes PayoutHandler to MarketResolved events from PredictionMarket.
 *   When MarketResolved is emitted, validators call PayoutHandler._onEvent(),
 *   which triggers market.distribute() — fully automatic payouts.
 *
 * Usage: npm run setup
 */
import { keccak256, toHex, parseGwei } from 'viem'
import { onchainSDK, env } from './config.js'

async function main() {
  console.log('\n--- Setup Reactivity Subscription ---\n')

  const marketAddr  = env('MARKET_CONTRACT') as `0x${string}`
  const handlerAddr = env('HANDLER_CONTRACT') as `0x${string}`
  const resolvedTopic = keccak256(toHex('MarketResolved(uint256,bool)'))

  console.log(`  Market  : ${marketAddr}`)
  console.log(`  Handler : ${handlerAddr}`)
  console.log(`  Topic   : ${resolvedTopic}\n`)

  const txHash = await onchainSDK.createSoliditySubscription({
    handlerContractAddress: handlerAddr,
    emitter: marketAddr,
    eventTopics: [resolvedTopic],
    priorityFeePerGas: parseGwei('2'),
    maxFeePerGas: parseGwei('10'),
    gasLimit: 2_000_000n,
    isGuaranteed: true,
    isCoalesced: false,
  })

  if (txHash instanceof Error) {
    console.error('Failed:', txHash.message)
    return
  }

  console.log('Subscription created!')
  console.log(`  Tx: ${txHash}`)
  console.log('\nFlow:')
  console.log('  1. resolve() emits MarketResolved')
  console.log('  2. Validator calls PayoutHandler._onEvent()')
  console.log('  3. PayoutHandler calls market.distribute()')
  console.log('\nNext: npm run watch  (terminal 1)')
  console.log('      npm run interact (terminal 2)')
}

main().catch(console.error)
