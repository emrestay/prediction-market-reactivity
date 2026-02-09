/**
 * Step 1 — Deploy both contracts
 *
 *   PredictionMarket → market logic (create, bet, resolve, distribute)
 *   PayoutHandler    → Reactivity handler (auto-distributes on resolve)
 *
 * Usage: npm run deploy
 */
import { publicClient, walletClient, account, loadArtifact, fmt } from './config.js'

async function main() {
  console.log('\n--- Deploy Prediction Market ---\n')
  console.log(`  Deployer : ${account.address}`)
  const bal = await publicClient.getBalance({ address: account.address })
  console.log(`  Balance  : ${fmt(bal)}\n`)

  // 1. Deploy PredictionMarket
  console.log('Deploying PredictionMarket...')
  const marketArt = loadArtifact('PredictionMarket')
  const marketHash = await walletClient.deployContract({
    abi: marketArt.abi, bytecode: marketArt.bytecode as `0x${string}`,
  })
  const marketReceipt = await publicClient.waitForTransactionReceipt({ hash: marketHash })
  const marketAddr = marketReceipt.contractAddress!
  console.log(`  PredictionMarket: ${marketAddr}`)

  // 2. Deploy PayoutHandler(market)
  console.log('\nDeploying PayoutHandler...')
  const handlerArt = loadArtifact('PayoutHandler')
  const handlerHash = await walletClient.deployContract({
    abi: handlerArt.abi, bytecode: handlerArt.bytecode as `0x${string}`,
    args: [marketAddr],
  })
  const handlerReceipt = await publicClient.waitForTransactionReceipt({ hash: handlerHash })
  const handlerAddr = handlerReceipt.contractAddress!
  console.log(`  PayoutHandler:    ${handlerAddr}`)

  console.log('\n--- Add to .env ---\n')
  console.log(`MARKET_CONTRACT=${marketAddr}`)
  console.log(`HANDLER_CONTRACT=${handlerAddr}`)
  console.log('\nNext: npm run setup')
}

main().catch(console.error)
