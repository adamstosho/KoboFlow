import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  // Server
  PORT: z.string().default('3001'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  // Blockchain
  CHAIN_ID: z.string().default('11142220'),
  RPC_URL: z.string().url(),

  // Contracts
  VOUCHER_REGISTRY_ADDRESS: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  MERCHANT_ESCROW_ADDRESS: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  RELAYER_REGISTRY_ADDRESS: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  AGGREGATOR_ADDRESS: z.string().regex(/^0x[a-fA-F0-9]{40}$/),

  // Relayer
  RELAYER_PRIVATE_KEY: z.string().regex(/^(0x)?[a-fA-F0-9]{64}$/),
  RELAYER_FEE_BPS: z.string().default('100'),

  // Optional
  REDIS_URL: z.string().url().optional(),
  API_KEY: z.string().optional(),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  ENABLE_METRICS: z.string().default('false'),
});

const parseEnv = () => {
  try {
    return envSchema.parse(process.env);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('❌ Invalid environment variables:');
      error.errors.forEach((err) => {
        console.error(`  - ${err.path.join('.')}: ${err.message}`);
      });
      process.exit(1);
    }
    throw error;
  }
};

export const config = parseEnv();

export default {
  server: {
    port: parseInt(config.PORT, 10),
    env: config.NODE_ENV,
  },
  blockchain: {
    chainId: parseInt(config.CHAIN_ID, 10),
    rpcUrl: config.RPC_URL,
  },
  contracts: {
    voucherRegistry: config.VOUCHER_REGISTRY_ADDRESS,
    merchantEscrow: config.MERCHANT_ESCROW_ADDRESS,
    relayerRegistry: config.RELAYER_REGISTRY_ADDRESS,
    aggregator: config.AGGREGATOR_ADDRESS,
  },
  relayer: {
    privateKey: config.RELAYER_PRIVATE_KEY.startsWith('0x')
      ? config.RELAYER_PRIVATE_KEY
      : `0x${config.RELAYER_PRIVATE_KEY}`,
    feeBps: parseInt(config.RELAYER_FEE_BPS, 10),
  },
  redis: {
    url: config.REDIS_URL,
  },
  security: {
    apiKey: config.API_KEY,
  },
  logging: {
    level: config.LOG_LEVEL,
  },
  metrics: {
    enabled: config.ENABLE_METRICS === 'true',
  },
};


