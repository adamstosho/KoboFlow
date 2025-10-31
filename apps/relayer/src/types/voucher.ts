import { z } from 'zod';

// Ethereum address regex
const addressRegex = /^0x[a-fA-F0-9]{40}$/;

// Voucher schema for validation
export const voucherSchema = z.object({
  buyer: z.string().regex(addressRegex, 'Invalid buyer address'),
  merchant: z.string().regex(addressRegex, 'Invalid merchant address'),
  token: z.string().regex(addressRegex, 'Invalid token address'),
  amount: z.string().regex(/^\d+$/, 'Amount must be a valid number'),
  nonce: z.string().regex(/^\d+$/, 'Nonce must be a valid number'),
  expiry: z.number().int().positive('Expiry must be a positive timestamp'),
});

export const voucherSubmissionSchema = z.object({
  voucher: voucherSchema,
  signature: z.string().regex(/^0x[a-fA-F0-9]{130}$/, 'Invalid signature format'),
});

export const batchVoucherSubmissionSchema = z.object({
  vouchers: z.array(voucherSchema).min(1).max(50, 'Maximum 50 vouchers per batch'),
  signatures: z.array(z.string().regex(/^0x[a-fA-F0-9]{130}$/)).min(1),
}).refine((data) => data.vouchers.length === data.signatures.length, {
  message: 'Number of vouchers must match number of signatures',
});

export type Voucher = z.infer<typeof voucherSchema>;
export type VoucherSubmission = z.infer<typeof voucherSubmissionSchema>;
export type BatchVoucherSubmission = z.infer<typeof batchVoucherSubmissionSchema>;

// Voucher status enum
export enum VoucherStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

// Voucher redemption result
export interface VoucherRedemptionResult {
  success: boolean;
  txHash?: string;
  error?: string;
  voucher: Voucher;
  signature: string;
  status: VoucherStatus;
  timestamp: number;
}


