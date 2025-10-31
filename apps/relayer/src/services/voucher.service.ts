import { blockchainService } from '../blockchain/contracts.js';
import logger from '../utils/logger.js';
import {
  Voucher,
  VoucherStatus,
  VoucherRedemptionResult,
} from '../types/voucher.js';

export class VoucherService {
  /**
   * Validate voucher before redemption
   */
  async validateVoucher(voucher: Voucher, signature: string): Promise<{ valid: boolean; error?: string }> {
    try {
      // 1. Check expiry
      const now = Math.floor(Date.now() / 1000);
      if (voucher.expiry < now) {
        return { valid: false, error: 'Voucher has expired' };
      }

      // Note: We don't pre-validate nonce usage here to avoid race conditions.
      // The contract will atomically check and mark the nonce as used during redemption.
      // If the nonce is already used, the contract transaction will revert.

      // 3. Check if token is allowed
      // TODO: Re-enable token validation once cUSD is properly configured in MerchantEscrow
      /*
      const tokenAllowed = await blockchainService.isTokenAllowed(voucher.token);
      if (!tokenAllowed) {
        return { valid: false, error: 'Token not allowed' };
      }
      */

      // 4. Verify signature
      const signatureValid = await blockchainService.verifyVoucherSignature(voucher, signature);
      if (!signatureValid) {
        return { valid: false, error: 'Invalid signature' };
      }

      // 5. Escrow balance check
      // Note: Funds are transferred from buyer escrow to merchant in VoucherRegistry._redeemVoucher.
      // We cannot reliably pre-check buyer escrow with current ABI; let the contract enforce balance.

      return { valid: true };
    } catch (error: any) {
      logger.error('Error validating voucher', { error: error.message, voucher });
      return { valid: false, error: `Validation error: ${error.message}` };
    }
  }

  /**
   * Redeem a single voucher
   */
  async redeemVoucher(voucher: Voucher, signature: string): Promise<VoucherRedemptionResult> {
    const startTime = Date.now();
    
    try {
      logger.info('Starting voucher redemption', { voucher });

      // Validate voucher
      const validation = await this.validateVoucher(voucher, signature);
      if (!validation.valid) {
        logger.warn('Voucher validation failed', { voucher, error: validation.error });
        return {
          success: false,
          error: validation.error,
          voucher,
          signature,
          status: VoucherStatus.FAILED,
          timestamp: Date.now(),
        };
      }

      // Redeem voucher on blockchain
      const { txHash, receipt } = await blockchainService.redeemVoucher(voucher, signature);

      const duration = Date.now() - startTime;
      logger.info('Voucher redeemed successfully', {
        txHash,
        gasUsed: receipt.gasUsed.toString(),
        duration: `${duration}ms`,
      });

      return {
        success: true,
        txHash,
        voucher,
        signature,
        status: VoucherStatus.COMPLETED,
        timestamp: Date.now(),
      };
    } catch (error: any) {
      const duration = Date.now() - startTime;
      logger.error('Voucher redemption failed', {
        error: error.message,
        voucher,
        duration: `${duration}ms`,
      });

      // Check if this is a nonce-related revert from the contract
      let errorMessage = error.message;
      if (error.message.includes('NonceAlreadyUsed') ||
          error.message.includes('nonce already used') ||
          error.message.includes('Nonce already used')) {
        errorMessage = 'Nonce already used';
      }

      return {
        success: false,
        error: errorMessage,
        voucher,
        signature,
        status: VoucherStatus.FAILED,
        timestamp: Date.now(),
      };
    }
  }

  /**
   * Redeem multiple vouchers in a batch
   */
  async batchRedeemVouchers(
    vouchers: Voucher[],
    signatures: string[]
  ): Promise<VoucherRedemptionResult[]> {
    const startTime = Date.now();
    
    try {
      logger.info('Starting batch voucher redemption', { count: vouchers.length });

      // Validate all vouchers
      const validations = await Promise.all(
        vouchers.map((voucher, index) =>
          this.validateVoucher(voucher, signatures[index])
        )
      );

      // Filter out invalid vouchers
      const validVouchers: Voucher[] = [];
      const validSignatures: string[] = [];
      const results: VoucherRedemptionResult[] = [];

      vouchers.forEach((voucher, index) => {
        if (validations[index].valid) {
          validVouchers.push(voucher);
          validSignatures.push(signatures[index]);
        } else {
          results.push({
            success: false,
            error: validations[index].error,
            voucher,
            signature: signatures[index],
            status: VoucherStatus.FAILED,
            timestamp: Date.now(),
          });
        }
      });

      // If no valid vouchers, return early
      if (validVouchers.length === 0) {
        logger.warn('No valid vouchers in batch');
        return results;
      }

      // Redeem valid vouchers
      try {
        const { txHash, receipt } = await blockchainService.batchRedeemVouchers(
          validVouchers,
          validSignatures
        );

        const duration = Date.now() - startTime;
        logger.info('Batch redeemed successfully', {
          txHash,
          count: validVouchers.length,
          gasUsed: receipt.gasUsed.toString(),
          duration: `${duration}ms`,
        });

        // Add successful results
        validVouchers.forEach((voucher, index) => {
          results.push({
            success: true,
            txHash,
            voucher,
            signature: validSignatures[index],
            status: VoucherStatus.COMPLETED,
            timestamp: Date.now(),
          });
        });
      } catch (error: any) {
        logger.error('Batch redemption failed', { error: error.message });

        // Mark all valid vouchers as failed
        validVouchers.forEach((voucher, index) => {
          results.push({
            success: false,
            error: error.message,
            voucher,
            signature: validSignatures[index],
            status: VoucherStatus.FAILED,
            timestamp: Date.now(),
          });
        });
      }

      return results;
    } catch (error: any) {
      const duration = Date.now() - startTime;
      logger.error('Batch validation failed', {
        error: error.message,
        duration: `${duration}ms`,
      });

      // Return all as failed
      return vouchers.map((voucher, index) => ({
        success: false,
        error: error.message,
        voucher,
        signature: signatures[index],
        status: VoucherStatus.FAILED,
        timestamp: Date.now(),
      }));
    }
  }

  /**
   * Get voucher status (check if nonce is used)
   */
  async getVoucherStatus(buyer: string, nonce: string): Promise<{ status: VoucherStatus }> {
    try {
      const isUsed = await blockchainService.isNonceUsed(buyer, BigInt(nonce));
      return {
        status: isUsed ? VoucherStatus.COMPLETED : VoucherStatus.PENDING,
      };
    } catch (error: any) {
      logger.error('Error getting voucher status', { error: error.message, buyer, nonce });
      throw error;
    }
  }
}

export const voucherService = new VoucherService();


