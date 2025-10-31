import { Address } from 'viem';

/**
 * Contract addresses for Celo networks
 */

// Celo Sepolia Testnet (Current - DEPLOYED!)
export const CELO_SEPOLIA_CONTRACTS = {
  // Native tokens on Celo Sepolia
  cUSD: '0xdE9e4C3ce781b4bA68120d6261cbad65ce0aB00b' as Address, // Celo Sepolia cUSD
  CELO: '0xF194afDf50B03e69Bd7D057c1Aa9e10c9954E4C9' as Address, // Celo Sepolia CELO
  
  // KoboFlow Contracts - DEPLOYED ON CELO SEPOLIA ✅
  MerchantEscrow: '0xcE9FB42351d63ed72F4f204D3b313222adCFc5db' as Address,
  VoucherRegistry: '0xef48a44BeB47D35f6832d371aC64e4838bF1c5EA' as Address,
  Aggregator: '0xbEE0B21753De348408711782f139a11e9B7199BE' as Address,
  RelayerRegistry: '0xDC296682d2940f03Db280723c388f8287CE69149' as Address,
} as const;

// Alfajores Testnet (Backup - not currently used)
export const ALFAJORES_CONTRACTS = {
  cUSD: '0x874069Fa1Eb16D44d622F2e0Ca25eeA172369bC1' as Address,
  CELO: '0xF194afDf50B03e69Bd7D057c1Aa9e10c9954E4C9' as Address,
  MerchantEscrow: '0x0000000000000000000000000000000000000000' as Address,
  VoucherRegistry: '0x0000000000000000000000000000000000000000' as Address,
  Aggregator: '0x0000000000000000000000000000000000000000' as Address,
  RelayerRegistry: '0x0000000000000000000000000000000000000000' as Address,
} as const;

// Celo Mainnet
export const MAINNET_CONTRACTS = {
  cUSD: '0x765DE816845861e75A25fCA122bb6898B8B1282a' as Address,
  CELO: '0x471EcE3750Da237f93B8E339c536989b8978a438' as Address,
  MerchantEscrow: '0x0000000000000000000000000000000000000000' as Address,
  VoucherRegistry: '0x0000000000000000000000000000000000000000' as Address,
  Aggregator: '0x0000000000000000000000000000000000000000' as Address,
  RelayerRegistry: '0x0000000000000000000000000000000000000000' as Address,
} as const;

/**
 * Get contract addresses for the current network
 */
export function getContractAddresses(chainId: number) {
  // Optional env overrides per chain (NEXT_PUBLIC_*_ADDRESS)
  const envOverride = (key: string) => (process.env[key] as Address | undefined);

  if (chainId === 11142220) {
    return {
      cUSD: (envOverride('NEXT_PUBLIC_CELO_SEPOLIA_cUSD') || CELO_SEPOLIA_CONTRACTS.cUSD) as Address,
      CELO: CELO_SEPOLIA_CONTRACTS.CELO,
      MerchantEscrow: (envOverride('NEXT_PUBLIC_CELO_SEPOLIA_MERCHANT_ESCROW') || CELO_SEPOLIA_CONTRACTS.MerchantEscrow) as Address,
      VoucherRegistry: (envOverride('NEXT_PUBLIC_CELO_SEPOLIA_VOUCHER_REGISTRY') || CELO_SEPOLIA_CONTRACTS.VoucherRegistry) as Address,
      Aggregator: (envOverride('NEXT_PUBLIC_CELO_SEPOLIA_AGGREGATOR') || CELO_SEPOLIA_CONTRACTS.Aggregator) as Address,
      RelayerRegistry: (envOverride('NEXT_PUBLIC_CELO_SEPOLIA_RELAYER_REGISTRY') || CELO_SEPOLIA_CONTRACTS.RelayerRegistry) as Address,
    } as const;
  }
  // Alfajores Testnet
  if (chainId === 44787) {
    return ALFAJORES_CONTRACTS;
  }
  // Celo Mainnet
  if (chainId === 42220) {
    return MAINNET_CONTRACTS;
  }
  // Default to Celo Sepolia for development
  return CELO_SEPOLIA_CONTRACTS;
}

/**
 * ERC-20 Token ABI (cUSD)
 * Includes essential functions for token transfers
 */
export const ERC20_ABI = [
  {
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    name: 'approve',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    name: 'transfer',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' }
    ],
    name: 'allowance',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'decimals',
    outputs: [{ name: '', type: 'uint8' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'symbol',
    outputs: [{ name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

