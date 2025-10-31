import { Router, Request, Response } from 'express';
import { voucherService } from '../services/voucher.service.js';
import {
  voucherSubmissionSchema,
  batchVoucherSubmissionSchema,
} from '../types/voucher.js';
import logger from '../utils/logger.js';

const router = Router();

/**
 * POST /api/vouchers/redeem
 * Redeem a single voucher
 */
router.post('/redeem', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const { voucher, signature } = voucherSubmissionSchema.parse(req.body);

    logger.info('Received voucher redemption request', {
      buyer: voucher.buyer,
      merchant: voucher.merchant,
      amount: voucher.amount,
      nonce: voucher.nonce,
    });

    // Redeem voucher
    const result = await voucherService.redeemVoucher(voucher, signature);

    if (result.success) {
      return res.status(200).json({
        success: true,
        data: {
          txHash: result.txHash,
          status: result.status,
          timestamp: result.timestamp,
        },
      });
    } else {
      return res.status(400).json({
        success: false,
        error: result.error,
        status: result.status,
      });
    }
  } catch (error: any) {
    logger.error('Error in voucher redemption endpoint', { error: error.message });
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to redeem voucher',
    });
  }
});

/**
 * POST /api/vouchers/redeem/batch
 * Redeem multiple vouchers in a batch
 */
router.post('/redeem/batch', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const { vouchers, signatures } = batchVoucherSubmissionSchema.parse(req.body);

    logger.info('Received batch voucher redemption request', {
      count: vouchers.length,
    });

    // Redeem vouchers
    const results = await voucherService.batchRedeemVouchers(vouchers, signatures);

    const successCount = results.filter((r) => r.success).length;
    const failCount = results.length - successCount;

    logger.info('Batch redemption completed', {
      total: results.length,
      success: successCount,
      failed: failCount,
    });

    return res.status(200).json({
      success: true,
      data: {
        total: results.length,
        successful: successCount,
        failed: failCount,
        results: results.map((r) => ({
          success: r.success,
          txHash: r.txHash,
          error: r.error,
          status: r.status,
          voucher: {
            buyer: r.voucher.buyer,
            merchant: r.voucher.merchant,
            nonce: r.voucher.nonce,
          },
        })),
      },
    });
  } catch (error: any) {
    logger.error('Error in batch redemption endpoint', { error: error.message });
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to redeem batch',
    });
  }
});

/**
 * GET /api/vouchers/status/:buyer/:nonce
 * Get voucher status
 */
router.get('/status/:buyer/:nonce', async (req: Request, res: Response) => {
  try {
    const { buyer, nonce } = req.params;

    logger.info('Received status check request', { buyer, nonce });

    const status = await voucherService.getVoucherStatus(buyer, nonce);

    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error: any) {
    logger.error('Error in status check endpoint', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to check status',
    });
  }
});

export default router;

