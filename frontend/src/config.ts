import { defineChain, parseAbi } from 'viem'

// ─── Somnia Testnet ─────────────────────────────────────────────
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
  blockExplorers: {
    default: { name: 'Explorer', url: 'https://somnia-testnet.socialscan.io' },
  },
})

// ─── Contract Addresses (update after deployment) ───────────────
export const MARKET_ADDRESS = '0xe7a5bb2078ccb8ae7ed60f9dd027b11c92d65665' as const
export const HANDLER_ADDRESS = '0x409116f1489f1e0f649a4efffad78bf619f7bc14' as const

// ─── ABI ────────────────────────────────────────────────────────
export const MarketABI = parseAbi([
  'function createMarket(string question) returns (uint256)',
  'function bet(uint256 marketId, bool isYes) payable',
  'function resolve(uint256 marketId, bool outcome)',
  'function distribute(uint256 marketId)',
  'function getMarket(uint256 marketId) view returns (string, address, uint256, uint256, bool, bool, bool)',
  'function getBet(uint256 marketId, address user) view returns (uint256, bool)',
  'function nextMarketId() view returns (uint256)',
  'event MarketCreated(uint256 indexed marketId, address indexed creator, string question)',
  'event BetPlaced(uint256 indexed marketId, address indexed bettor, bool isYes, uint256 amount)',
  'event MarketResolved(uint256 indexed marketId, bool outcome)',
  'event PayoutSent(uint256 indexed marketId, address indexed winner, uint256 amount)',
])
