import { Router, Request, Response } from 'express';
import { blockchainService } from '../blockchain/contracts.js';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import { ethers } from 'ethers';

const router = Router();

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      service: 'koboflow-relayer',
      version: '1.0.0',
    };

    res.status(200).json(health);
  } catch (error: any) {
    logger.error('Health check failed', { error: error.message });
    res.status(503).json({
      status: 'unhealthy',
      error: error.message,
    });
  }
});

/**
 * GET /api/health/detailed
 * Detailed health check including blockchain connectivity
 */
router.get('/detailed', async (_req: Request, res: Response) => {
  try {
    const startTime = Date.now();

    // Check blockchain connectivity
    const [balance, isActive, feeBps] = await Promise.all([
      blockchainService.getBalance(),
      blockchainService.isRelayerActive(),
      blockchainService.getRelayerFeeBps().catch(() => null),
    ]);

    const duration = Date.now() - startTime;

    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      service: 'koboflow-relayer',
      version: '1.0.0',
      blockchain: {
        connected: true,
        chainId: config.blockchain.chainId,
        rpcUrl: config.blockchain.rpcUrl,
        responseTime: `${duration}ms`,
      },
      relayer: {
        address: blockchainService.getRelayerAddress(),
        balance: ethers.formatEther(balance),
        balanceWei: balance.toString(),
        isActive,
        feeBps,
      },
      contracts: {
        voucherRegistry: config.contracts.voucherRegistry,
        merchantEscrow: config.contracts.merchantEscrow,
        relayerRegistry: config.contracts.relayerRegistry,
        aggregator: config.contracts.aggregator,
      },
    };

    res.status(200).json(health);
  } catch (error: any) {
    logger.error('Detailed health check failed', { error: error.message });
    res.status(503).json({
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/health/ready
 * Readiness probe
 */
router.get('/ready', async (_req: Request, res: Response) => {
  try {
    // Check if relayer is active
    const isActive = await blockchainService.isRelayerActive();

    if (!isActive) {
      return res.status(503).json({
        ready: false,
        reason: 'Relayer is not active',
      });
    }

    return res.status(200).json({
      ready: true,
    });
  } catch (error: any) {
    logger.error('Readiness check failed', { error: error.message });
    return res.status(503).json({
      ready: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/health/live
 * Liveness probe
 */
router.get('/live', (_req: Request, res: Response) => {
  res.status(200).json({
    alive: true,
    timestamp: new Date().toISOString(),
  });
});

export default router;

