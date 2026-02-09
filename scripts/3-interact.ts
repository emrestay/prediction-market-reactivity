/**
 * Step 3 — Interact with the Prediction Market
 *
 *   1. Creates a market
 *   2. Places a YES bet (0.5 STT)
 *   3. Resolves the market (YES wins)
 *   4. Waits for Reactivity to auto-distribute payouts
 *
 * Usage: npm run interact
 */
import { parseEther, formatEther } from 'viem'
import { publicClient, walletClient, account, MarketABI, env, sleep, fmt } from './config.js'

const MARKET = env('MARKET_CONTRACT') as `0x${string}`

async function main() {
  console.log('\n--- Interact with Prediction Market ---\n')
  const bal = await publicClient.getBalance({ address: account.address })
  console.log(`  Account: ${account.address}`)
  console.log(`  Balance: ${fmt(bal)}\n`)

  // 1. Create
  console.log('Creating market...')
  const createHash = await walletClient.writeContract({
    address: MARKET, abi: MarketABI,
    functionName: 'createMarket',
    args: ['Will STT reach $1 by end of 2026?'],
  })
  const createReceipt = await publicClient.waitForTransactionReceipt({ hash: createHash })
  const marketId = BigInt(createReceipt.logs[0].topics[1]!)
  console.log(`  Market #${marketId} created\n`)

  // 2. Bet YES
  console.log('Placing YES bet (0.5 STT)...')
  const betHash = await walletClient.writeContract({
    address: MARKET, abi: MarketABI,
    functionName: 'bet', args: [marketId, true],
    value: parseEther('0.5'),
  })
  await publicClient.waitForTransactionReceipt({ hash: betHash })
  console.log('  Bet placed\n')

  // 3. Check
  const m = await publicClient.readContract({
    address: MARKET, abi: MarketABI, functionName: 'getMarket', args: [marketId],
  }) as [string, string, bigint, bigint, boolean, boolean, boolean]
  console.log(`  Pool: YES ${formatEther(m[2])} / NO ${formatEther(m[3])} STT\n`)

  // 4. Resolve
  console.log('Resolving market (YES wins)...')
  const resolveHash = await walletClient.writeContract({
    address: MARKET, abi: MarketABI,
    functionName: 'resolve', args: [marketId, true],
  })
  await publicClient.waitForTransactionReceipt({ hash: resolveHash })
  console.log(`  Resolved! Tx: ${resolveHash}\n`)

  // 5. Wait for auto-payout
  console.log('Waiting for Reactivity auto-payout...')
  await sleep(8000)

  const after = await publicClient.readContract({
    address: MARKET, abi: MarketABI, functionName: 'getMarket', args: [marketId],
  }) as [string, string, bigint, bigint, boolean, boolean, boolean]

  console.log(`  Distributed: ${after[6]}`)
  const balAfter = await publicClient.getBalance({ address: account.address })
  console.log(`  Final balance: ${fmt(balAfter)}`)
}

main().catch(console.error)
