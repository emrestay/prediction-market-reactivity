/**
 * Shared configuration — chain, clients, SDK, ABIs
 */
import 'dotenv/config'
import {
  createPublicClient, createWalletClient, http, webSocket,
  defineChain, parseAbi, type Address,
} from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { SDK } from '@somnia-chain/reactivity'
import { readFileSync } from 'fs'

// ─── Chain ──────────────────────────────────────────────────────
export const somniaTestnet = defineChain({
  id: 50312,
  name: 'Somnia Testnet',
  network: 'somnia-testnet',
  nativeCurrency: { decimals: 18, name: 'STT', symbol: 'STT' },
  rpcUrls: {
    default: {
      http: ['https://dream-rpc.somnia.network'],
      webSocket: ['wss://api.infra.testnet.somnia.network/ws'],
    },
    public: {
      http: ['https://dream-rpc.somnia.network'],
      webSocket: ['wss://api.infra.testnet.somnia.network/ws'],
    },
  },
})

// ─── Account ────────────────────────────────────────────────────
const pk = process.env.PRIVATE_KEY as `0x${string}`
export const account = privateKeyToAccount(pk)

// ─── Clients ────────────────────────────────────────────────────
export const publicClient = createPublicClient({
  chain: somniaTestnet, transport: http(),
})
export const walletClient = createWalletClient({
  account, chain: somniaTestnet, transport: http(),
})
export const wsClient = createPublicClient({
  chain: somniaTestnet, transport: webSocket(),
})

// ─── SDKs ───────────────────────────────────────────────────────
export const onchainSDK = new SDK({ public: publicClient, wallet: walletClient })
export const offchainSDK = new SDK({ public: wsClient })

// ─── ABIs ───────────────────────────────────────────────────────
export const MarketABI = parseAbi([
  'function createMarket(string question) returns (uint256)',
  'function bet(uint256 marketId, bool isYes) payable',
  'function resolve(uint256 marketId, bool outcome)',
  'function distribute(uint256 marketId)',
  'function getMarket(uint256 marketId) view returns (string, address, uint256, uint256, bool, bool, bool)',
  'function getBet(uint256 marketId, address user) view returns (uint256, bool)',
  'event MarketCreated(uint256 indexed marketId, address indexed creator, string question)',
  'event BetPlaced(uint256 indexed marketId, address indexed bettor, bool isYes, uint256 amount)',
  'event MarketResolved(uint256 indexed marketId, bool outcome)',
  'event PayoutSent(uint256 indexed marketId, address indexed winner, uint256 amount)',
])

// ─── Helpers ────────────────────────────────────────────────────
export function loadArtifact(name: string) {
  const path = `./artifacts/contracts/${name}.sol/${name}.json`
  return JSON.parse(readFileSync(path, 'utf-8'))
}

export function env(key: string): string {
  const v = process.env[key]
  if (!v) throw new Error(`${key} is not set in .env`)
  return v
}

export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
export const fmt = (wei: bigint) => `${(Number(wei) / 1e18).toFixed(4)} STT`
