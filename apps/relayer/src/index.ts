import { createApp } from './app.js';
import config from './config/index.js';
import logger from './utils/logger.js';
import { blockchainService } from './blockchain/contracts.js';
import { ethers } from 'ethers';

async function startServer() {
  try {
    logger.info('🚀 Starting KoboFlow Relayer...');

    // Check blockchain connection
    logger.info('Checking blockchain connection...');
    const balance = await blockchainService.getBalance();
    const relayerAddress = blockchainService.getRelayerAddress();
    const isActive = await blockchainService.isRelayerActive();

    logger.info('Blockchain connection established', {
      relayerAddress,
      balance: ethers.formatEther(balance),
      chainId: config.blockchain.chainId,
      isActive,
    });

    if (!isActive) {
      logger.warn('⚠️  Relayer is not active in RelayerRegistry. Please register the relayer before processing vouchers.');
    }

    // Low balance warning
    if (balance < ethers.parseEther('0.1')) {
      logger.warn('⚠️  Low balance warning! Please fund the relayer wallet.', {
        balance: ethers.formatEther(balance),
      });
    }

    // Create Express app
    const app = createApp();

    // Start server
    const server = app.listen(config.server.port, () => {
      logger.info(`✅ KoboFlow Relayer is running!`, {
        port: config.server.port,
        environment: config.server.env,
        relayerAddress,
        endpoints: {
          health: `http://localhost:${config.server.port}/api/health`,
          vouchers: `http://localhost:${config.server.port}/api/vouchers`,
        },
      });

      logger.info('📋 Contract Addresses:', {
        voucherRegistry: config.contracts.voucherRegistry,
        merchantEscrow: config.contracts.merchantEscrow,
        relayerRegistry: config.contracts.relayerRegistry,
        aggregator: config.contracts.aggregator,
      });
    });

    // Graceful shutdown
    const gracefulShutdown = (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully...`);
      
      server.close(() => {
        logger.info('Server closed');
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Forcing shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error: any) {
    logger.error('❌ Failed to start server', { error: error.message, stack: error.stack });
    process.exit(1);
  }
}

// Start the server
startServer();


