/**
 * Contract ABIs for KoboFlow
 * Extracted from compiled contracts
 */

/**
 * MerchantEscrow ABI - Essential functions
 */
export const MERCHANT_ESCROW_ABI = [
  // Register Merchant
  {
    inputs: [
      { name: 'name', type: 'string' },
      { name: 'serviceType', type: 'string' }
    ],
    name: 'registerMerchant',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  // Deposit funds
  {
    inputs: [
      { name: 'token', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    name: 'deposit',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  // Withdraw funds
  {
    inputs: [
      { name: 'token', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    name: 'withdraw',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  // Get merchant info
  {
    inputs: [{ name: 'merchant', type: 'address' }],
    name: 'getMerchant',
    outputs: [
      {
        components: [
          { name: 'isRegistered', type: 'bool' },
          { name: 'name', type: 'string' },
          { name: 'serviceType', type: 'string' },
          { name: 'totalEarnings', type: 'uint256' },
          { name: 'registeredAt', type: 'uint256' }
        ],
        name: '',
        type: 'tuple'
      }
    ],
    stateMutability: 'view',
    type: 'function',
  },
  // Get balance
  {
    inputs: [
      { name: 'merchant', type: 'address' },
      { name: 'token', type: 'address' }
    ],
    name: 'getBalance',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  // Events
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: 'merchant', type: 'address' },
      { indexed: false, name: 'name', type: 'string' },
      { indexed: false, name: 'serviceType', type: 'string' }
    ],
    name: 'MerchantRegistered',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: 'merchant', type: 'address' },
      { indexed: true, name: 'token', type: 'address' },
      { indexed: false, name: 'amount', type: 'uint256' }
    ],
    name: 'Deposited',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: 'merchant', type: 'address' },
      { indexed: true, name: 'token', type: 'address' },
      { indexed: false, name: 'amount', type: 'uint256' }
    ],
    name: 'Withdrawn',
    type: 'event',
  },
] as const;

/**
 * VoucherRegistry ABI - Essential functions
 */
export const VOUCHER_REGISTRY_ABI = [
  // Create voucher
  {
    inputs: [
      { name: 'merchant', type: 'address' },
      { name: 'customer', type: 'address' },
      { name: 'amount', type: 'uint256' },
      { name: 'token', type: 'address' },
      { name: 'expiresAt', type: 'uint256' },
      { name: 'metadata', type: 'string' }
    ],
    name: 'createVoucher',
    outputs: [{ name: '', type: 'bytes32' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  // Redeem voucher
  {
    inputs: [
      { name: 'voucherId', type: 'bytes32' },
      { name: 'signature', type: 'bytes' }
    ],
    name: 'redeemVoucher',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  // Get voucher
  {
    inputs: [{ name: 'voucherId', type: 'bytes32' }],
    name: 'getVoucher',
    outputs: [
      {
        components: [
          { name: 'merchant', type: 'address' },
          { name: 'customer', type: 'address' },
          { name: 'amount', type: 'uint256' },
          { name: 'token', type: 'address' },
          { name: 'createdAt', type: 'uint256' },
          { name: 'expiresAt', type: 'uint256' },
          { name: 'isRedeemed', type: 'bool' },
          { name: 'metadata', type: 'string' }
        ],
        name: '',
        type: 'tuple'
      }
    ],
    stateMutability: 'view',
    type: 'function',
  },
  // Check if voucher is valid
  {
    inputs: [{ name: 'voucherId', type: 'bytes32' }],
    name: 'isVoucherValid',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'view',
    type: 'function',
  },
  // Events
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: 'voucherId', type: 'bytes32' },
      { indexed: true, name: 'merchant', type: 'address' },
      { indexed: true, name: 'customer', type: 'address' },
      { indexed: false, name: 'amount', type: 'uint256' },
      { indexed: false, name: 'token', type: 'address' }
    ],
    name: 'VoucherCreated',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: 'voucherId', type: 'bytes32' },
      { indexed: true, name: 'merchant', type: 'address' },
      { indexed: true, name: 'customer', type: 'address' }
    ],
    name: 'VoucherRedeemed',
    type: 'event',
  },
] as const;

/**
 * Aggregator ABI - Essential functions
 */
export const AGGREGATOR_ABI = [
  // Batch execute transactions
  {
    inputs: [
      {
        components: [
          { name: 'to', type: 'address' },
          { name: 'value', type: 'uint256' },
          { name: 'data', type: 'bytes' }
        ],
        name: 'transactions',
        type: 'tuple[]'
      }
    ],
    name: 'batchExecute',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;

/**
 * RelayerRegistry ABI - Essential functions
 */
export const RELAYER_REGISTRY_ABI = [
  // Register relayer
  {
    inputs: [
      { name: 'endpoint', type: 'string' }
    ],
    name: 'registerRelayer',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  // Check if relayer is active
  {
    inputs: [{ name: 'relayer', type: 'address' }],
    name: 'isActiveRelayer',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;



