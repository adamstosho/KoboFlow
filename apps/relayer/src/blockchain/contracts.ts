import { ethers, Contract, Wallet } from 'ethers';
import config from '../config/index.js';
import logger from '../utils/logger.js';

// ABI fragments for the contracts
const VOUCHER_REGISTRY_ABI = [
  'function redeemVoucher((address buyer, address merchant, address token, uint256 amount, uint256 nonce, uint256 expiry) voucher, bytes signature, address relayer) external',
  'function batchRedeemVouchers((address buyer, address merchant, address token, uint256 amount, uint256 nonce, uint256 expiry)[] vouchers, bytes[] signatures, address relayer) external',
  'function verifyVoucherSignature((address buyer, address merchant, address token, uint256 amount, uint256 nonce, uint256 expiry) voucher, bytes signature) external view returns (bool)',
  'function getNextNonce(address buyer) external view returns (uint256)',
  'function isNonceUsed(address buyer, uint256 nonce) external view returns (bool)',
  'event VoucherRedeemed(address indexed buyer, address indexed merchant, address indexed token, uint256 amount, uint256 nonce, address relayer)',
];

const RELAYER_REGISTRY_ABI = [
  'function isRelayerAllowed(address relayer) external view returns (bool)',
  'function getRelayerFeeBps(address relayer) external view returns (uint256)',
  'function calculateFee(address relayer, uint256 amount) external view returns (uint256)',
];

const MERCHANT_ESCROW_ABI = [
  'function getBalance(address merchant, address token) external view returns (uint256)',
  'function isTokenAllowed(address token) external view returns (bool)',
];

export class BlockchainService {
  private provider: ethers.JsonRpcProvider;
  private wallet: Wallet;
  private voucherRegistry: Contract;
  private relayerRegistry: Contract;
  private merchantEscrow: Contract;

  constructor() {
    // Initialize provider
    this.provider = new ethers.JsonRpcProvider(config.blockchain.rpcUrl);
    
    // Initialize wallet
    this.wallet = new Wallet(config.relayer.privateKey, this.provider);
    
    // Initialize contracts
    this.voucherRegistry = new Contract(
      config.contracts.voucherRegistry,
      VOUCHER_REGISTRY_ABI,
      this.wallet
    );
    
    this.relayerRegistry = new Contract(
      config.contracts.relayerRegistry,
      RELAYER_REGISTRY_ABI,
      this.wallet
    );
    
    this.merchantEscrow = new Contract(
      config.contracts.merchantEscrow,
      MERCHANT_ESCROW_ABI,
      this.wallet
    );

    logger.info('Blockchain service initialized', {
      relayerAddress: this.wallet.address,
      chainId: config.blockchain.chainId,
    });
  }

  /**
   * Get the relayer address
   */
  getRelayerAddress(): string {
    return this.wallet.address;
  }

  /**
   * Check if the relayer is active
   */
  async isRelayerActive(): Promise<boolean> {
    try {
      return await this.relayerRegistry.isRelayerAllowed(this.wallet.address);
    } catch (error) {
      logger.error('Error checking relayer status', { error });
      throw error;
    }
  }

  /**
   * Get the relayer's fee in basis points
   */
  async getRelayerFeeBps(): Promise<number> {
    try {
      const feeBps = await this.relayerRegistry.getRelayerFeeBps(this.wallet.address);
      return Number(feeBps);
    } catch (error) {
      logger.error('Error getting relayer fee', { error });
      throw error;
    }
  }

  /**
   * Calculate the fee for a given amount
   */
  async calculateFee(amount: bigint): Promise<bigint> {
    try {
      return await this.relayerRegistry.calculateFee(this.wallet.address, amount);
    } catch (error) {
      logger.error('Error calculating fee', { error });
      throw error;
    }
  }

  /**
   * Verify a voucher signature
   */
  async verifyVoucherSignature(voucher: any, signature: string): Promise<boolean> {
    try {
      return await this.voucherRegistry.verifyVoucherSignature(voucher, signature);
    } catch (error) {
      logger.error('Error verifying voucher signature', { error, voucher });
      return false;
    }
  }

  /**
   * Check if a nonce has been used
   */
  async isNonceUsed(buyer: string, nonce: bigint): Promise<boolean> {
    try {
      return await this.voucherRegistry.isNonceUsed(buyer, nonce);
    } catch (error) {
      logger.error('Error checking nonce', { error, buyer, nonce });
      throw error;
    }
  }

  /**
   * Get the next nonce for a buyer
   */
  async getNextNonce(buyer: string): Promise<bigint> {
    try {
      return await this.voucherRegistry.getNextNonce(buyer);
    } catch (error) {
      logger.error('Error getting next nonce', { error, buyer });
      throw error;
    }
  }

  /**
   * Check if a token is allowed
   */
  async isTokenAllowed(token: string): Promise<boolean> {
    try {
      return await this.merchantEscrow.isTokenAllowed(token);
    } catch (error) {
      logger.error('Error checking token', { error, token });
      throw error;
    }
  }

  /**
   * Get merchant's escrow balance
   */
  async getMerchantBalance(merchant: string, token: string): Promise<bigint> {
    try {
      return await this.merchantEscrow.getBalance(merchant, token);
    } catch (error) {
      logger.error('Error getting merchant balance', { error, merchant, token });
      throw error;
    }
  }

  /**
   * Redeem a single voucher
   */
  async redeemVoucher(voucher: any, signature: string): Promise<{ txHash: string; receipt: any }> {
    try {
      logger.info('Redeeming voucher', { voucher });

      const tx = await this.voucherRegistry.redeemVoucher(voucher, signature, this.wallet.address);
      
      logger.info('Voucher redemption transaction sent', { txHash: tx.hash });

      const receipt = await tx.wait();
      
      logger.info('Voucher redeemed successfully', { txHash: receipt.hash, gasUsed: receipt.gasUsed.toString() });

      return {
        txHash: receipt.hash,
        receipt,
      };
    } catch (error: any) {
      logger.error('Error redeeming voucher', { error: error.message, voucher });
      throw new Error(`Failed to redeem voucher: ${error.message}`);
    }
  }

  /**
   * Redeem multiple vouchers in a batch
   */
  async batchRedeemVouchers(
    vouchers: any[],
    signatures: string[]
  ): Promise<{ txHash: string; receipt: any }> {
    try {
      logger.info('Redeeming voucher batch', { count: vouchers.length });

      const tx = await this.voucherRegistry.batchRedeemVouchers(
        vouchers,
        signatures,
        this.wallet.address
      );
      
      logger.info('Batch redemption transaction sent', { txHash: tx.hash });

      const receipt = await tx.wait();
      
      logger.info('Batch redeemed successfully', { 
        txHash: receipt.hash, 
        gasUsed: receipt.gasUsed.toString(),
        vouchersCount: vouchers.length 
      });

      return {
        txHash: receipt.hash,
        receipt,
      };
    } catch (error: any) {
      logger.error('Error redeeming batch', { error: error.message, count: vouchers.length });
      throw new Error(`Failed to redeem batch: ${error.message}`);
    }
  }

  /**
   * Get wallet balance
   */
  async getBalance(): Promise<bigint> {
    try {
      return await this.provider.getBalance(this.wallet.address);
    } catch (error) {
      logger.error('Error getting wallet balance', { error });
      throw error;
    }
  }
}

// Singleton instance
export const blockchainService = new BlockchainService();


