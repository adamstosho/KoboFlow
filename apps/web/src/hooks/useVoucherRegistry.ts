import { useState, useEffect } from 'react';
import { 
  useWriteContract, 
  useWaitForTransactionReceipt,
  useReadContract,
  useAccount
} from 'wagmi';
import { parseUnits, formatUnits, keccak256, toHex } from 'viem';
import { VOUCHER_REGISTRY_ABI } from '@/lib/contract-abis';
import { getContractAddresses } from '@/lib/contracts';
import { celoSepolia } from '@/lib/chains';

export interface Voucher {
  merchant: string;
  customer: string;
  amount: bigint;
  token: string;
  createdAt: bigint;
  expiresAt: bigint;
  isRedeemed: boolean;
  metadata: string;
}

/**
 * Hook for interacting with VoucherRegistry contract
 */
export function useVoucherRegistry() {
  const { address: userAddress, chain } = useAccount();
  const [currentTxHash, setCurrentTxHash] = useState<`0x${string}` | undefined>();
  const [actionStep, setActionStep] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [latestVoucherId, setLatestVoucherId] = useState<`0x${string}` | null>(null);

  const chainId = chain?.id || celoSepolia.id;
  const contracts = getContractAddresses(chainId);

  // Write contract hook
  const { 
    writeContract, 
    data: txHash,
    isPending: isWritePending,
    error: writeError 
  } = useWriteContract();

  // Wait for transaction confirmation
  const { 
    isLoading: isConfirming, 
    isSuccess: isConfirmed,
    error: receiptError,
    data: receipt
  } = useWaitForTransactionReceipt({
    hash: currentTxHash,
  });

  // Get voucher info (if we have a voucher ID)
  const { 
    data: voucherData, 
    isLoading: isLoadingVoucher,
    refetch: refetchVoucher 
  } = useReadContract({
    address: contracts.VoucherRegistry,
    abi: VOUCHER_REGISTRY_ABI,
    functionName: 'getVoucher',
    args: latestVoucherId ? [latestVoucherId] : undefined,
  });

  // Check if voucher is valid
  const { 
    data: isVoucherValid,
    refetch: refetchValidity 
  } = useReadContract({
    address: contracts.VoucherRegistry,
    abi: VOUCHER_REGISTRY_ABI,
    functionName: 'isVoucherValid',
    args: latestVoucherId ? [latestVoucherId] : undefined,
  });

  /**
   * Create a voucher
   */
  const createVoucher = async (
    merchant: string,
    customer: string,
    amount: string,
    durationInSeconds: number = 3600, // 1 hour default
    metadata: string = ''
  ) => {
    try {
      setErrorMessage('');
      setActionStep('processing');

      if (!merchant || !customer || !amount) {
        throw new Error('Merchant, customer, and amount are required');
      }

      const amountInWei = parseUnits(amount, 18);
      const expiresAt = Math.floor(Date.now() / 1000) + durationInSeconds;

      writeContract({
        address: contracts.VoucherRegistry,
        abi: VOUCHER_REGISTRY_ABI,
        functionName: 'createVoucher',
        args: [
          merchant as `0x${string}`,
          customer as `0x${string}`,
          amountInWei,
          contracts.cUSD,
          BigInt(expiresAt),
          metadata
        ],
      });

      return { success: true };
    } catch (error: any) {
      console.error('Create voucher error:', error);
      const errorMsg = error?.message || 'Failed to create voucher';
      setErrorMessage(errorMsg);
      setActionStep('error');
      return { success: false, error: errorMsg };
    }
  };

  /**
   * Redeem a voucher
   */
  const redeemVoucher = async (voucherId: `0x${string}`, signature: `0x${string}`) => {
    try {
      setErrorMessage('');
      setActionStep('processing');

      if (!voucherId || !signature) {
        throw new Error('Voucher ID and signature are required');
      }

      writeContract({
        address: contracts.VoucherRegistry,
        abi: VOUCHER_REGISTRY_ABI,
        functionName: 'redeemVoucher',
        args: [voucherId, signature],
      });

      return { success: true };
    } catch (error: any) {
      console.error('Redeem voucher error:', error);
      const errorMsg = error?.message || 'Failed to redeem voucher';
      setErrorMessage(errorMsg);
      setActionStep('error');
      return { success: false, error: errorMsg };
    }
  };

  // Update current tx hash when write completes
  useEffect(() => {
    if (txHash && txHash !== currentTxHash) {
      setCurrentTxHash(txHash);
    }
  }, [txHash, currentTxHash]);

  // Extract voucher ID from transaction receipt
  useEffect(() => {
    if (isConfirmed && receipt && actionStep === 'processing') {
      // Try to extract voucher ID from logs
      // This is a simplified version - in production, parse the VoucherCreated event
      const logs = receipt.logs;
      if (logs && logs.length > 0) {
        // The voucher ID would be in the event logs
        // For now, we'll set it from the return value or logs
        // In a real implementation, you'd parse the VoucherCreated event
      }
      
      setActionStep('success');
      if (latestVoucherId) {
        refetchVoucher();
        refetchValidity();
      }
    }
  }, [isConfirmed, receipt, actionStep, latestVoucherId, refetchVoucher, refetchValidity]);

  // Handle errors
  useEffect(() => {
    if ((writeError || receiptError) && actionStep !== 'error') {
      const error = writeError || receiptError;
      setErrorMessage(error?.message || 'Transaction failed');
      setActionStep('error');
    }
  }, [writeError, receiptError, actionStep]);

  // Parse voucher data
  const voucher: Voucher | null = voucherData ? {
    merchant: (voucherData as any)[0],
    customer: (voucherData as any)[1],
    amount: (voucherData as any)[2],
    token: (voucherData as any)[3],
    createdAt: (voucherData as any)[4],
    expiresAt: (voucherData as any)[5],
    isRedeemed: (voucherData as any)[6],
    metadata: (voucherData as any)[7],
  } : null;

  // Format voucher amount
  const formattedAmount = voucher?.amount 
    ? formatUnits(voucher.amount, 18)
    : '0.00';

  return {
    // Functions
    createVoucher,
    redeemVoucher,
    refetchVoucher,
    refetchValidity,
    setLatestVoucherId,

    // Voucher data
    voucher,
    voucherId: latestVoucherId,
    voucherAmount: formattedAmount,
    isValid: isVoucherValid || false,

    // State
    actionStep,
    errorMessage,
    txHash: currentTxHash,
    
    // Status flags
    isLoading: isWritePending || isConfirming,
    isLoadingVoucher,
    isProcessing: actionStep === 'processing',
    isSuccess: actionStep === 'success',
    isError: actionStep === 'error',
    
    // Contract address
    contractAddress: contracts.VoucherRegistry,
  };
}

