import { useState, useEffect } from 'react';
import { 
  useWriteContract, 
  useWaitForTransactionReceipt,
  useReadContract,
  useAccount
} from 'wagmi';
import { parseUnits, formatUnits } from 'viem';
import { MERCHANT_ESCROW_ABI } from '@/lib/contract-abis';
import { ERC20_ABI } from '@/lib/contracts';
import { getContractAddresses } from '@/lib/contracts';
import { celoSepolia } from '@/lib/chains';

export interface MerchantInfo {
  isRegistered: boolean;
  name: string;
  serviceType: string;
  totalEarnings: bigint;
  registeredAt: bigint;
}

/**
 * Hook for interacting with MerchantEscrow contract
 */
export function useMerchantEscrow() {
  const { address: userAddress, chain } = useAccount();
  const [currentTxHash, setCurrentTxHash] = useState<`0x${string}` | undefined>();
  const [actionStep, setActionStep] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const chainId = chain?.id || celoSepolia.id;
  const contracts = getContractAddresses(chainId);

  // Write contract hook
  const { 
    writeContract, 
    writeContractAsync,
    data: txHash,
    isPending: isWritePending,
    error: writeError 
  } = useWriteContract();

  // Wait for transaction confirmation
  const { 
    isLoading: isConfirming, 
    isSuccess: isConfirmed,
    error: receiptError
  } = useWaitForTransactionReceipt({
    hash: currentTxHash,
  });

  // Get merchant info
  const { 
    data: merchantInfo, 
    isLoading: isLoadingMerchant,
    refetch: refetchMerchant 
  } = useReadContract({
    address: contracts.MerchantEscrow,
    abi: MERCHANT_ESCROW_ABI,
    functionName: 'getMerchant',
    args: userAddress ? [userAddress] : undefined,
  });

  // Get merchant balance
  const { 
    data: merchantBalance,
    isLoading: isLoadingBalance,
    refetch: refetchBalance 
  } = useReadContract({
    address: contracts.MerchantEscrow,
    abi: MERCHANT_ESCROW_ABI,
    functionName: 'getBalance',
    args: userAddress ? [userAddress, contracts.cUSD] : undefined,
  });

  /**
   * Register as merchant
   */
  const registerMerchant = async (name: string, serviceType: string) => {
    try {
      setErrorMessage('');
      setActionStep('processing');

      if (!name || !serviceType) {
        throw new Error('Name and service type are required');
      }

      writeContract({
        address: contracts.MerchantEscrow,
        abi: MERCHANT_ESCROW_ABI,
        functionName: 'registerMerchant',
        args: [name, serviceType],
      });

      return { success: true };
    } catch (error: any) {
      console.error('Register merchant error:', error);
      const errorMsg = error?.message || 'Failed to register merchant';
      setErrorMessage(errorMsg);
      setActionStep('error');
      return { success: false, error: errorMsg };
    }
  };

  /**
   * Deposit funds to escrow
   */
  const deposit = async (amount: string) => {
    try {
      setErrorMessage('');
      setActionStep('processing');

      if (!amount || parseFloat(amount) <= 0) {
        throw new Error('Invalid amount');
      }

      const amountInWei = parseUnits(amount, 18);

      // 1) Approve ERC20 spending by MerchantEscrow
      const approveHash = await writeContractAsync({
        address: contracts.cUSD,
        abi: ERC20_ABI as any,
        functionName: 'approve',
        args: [contracts.MerchantEscrow, amountInWei],
      });
      setCurrentTxHash(approveHash);

      // 2) Call deposit after approval tx is mined (handled by receipt watcher)
      const depositHash = await writeContractAsync({
        address: contracts.MerchantEscrow,
        abi: MERCHANT_ESCROW_ABI,
        functionName: 'deposit',
        args: [contracts.cUSD, amountInWei],
      });
      setCurrentTxHash(depositHash);

      return { success: true };
    } catch (error: any) {
      console.error('Deposit error:', error);
      const errorMsg = error?.message || 'Failed to deposit';
      setErrorMessage(errorMsg);
      setActionStep('error');
      return { success: false, error: errorMsg };
    }
  };

  /**
   * Withdraw funds from escrow
   */
  const withdraw = async (amount: string) => {
    try {
      setErrorMessage('');
      setActionStep('processing');

      if (!amount || parseFloat(amount) <= 0) {
        throw new Error('Invalid amount');
      }

      const amountInWei = parseUnits(amount, 18);

      // Check if merchant has sufficient balance
      if (merchantBalance && amountInWei > merchantBalance) {
        throw new Error('Insufficient escrow balance');
      }

      writeContract({
        address: contracts.MerchantEscrow,
        abi: MERCHANT_ESCROW_ABI,
        functionName: 'withdraw',
        args: [contracts.cUSD, amountInWei],
      });

      return { success: true };
    } catch (error: any) {
      console.error('Withdraw error:', error);
      const errorMsg = error?.message || 'Failed to withdraw';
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

  // Update step based on confirmation status
  useEffect(() => {
    if (isConfirmed && actionStep === 'processing') {
      setActionStep('success');
      // Refetch data after successful transaction
      refetchMerchant();
      refetchBalance();
    }
  }, [isConfirmed, actionStep, refetchMerchant, refetchBalance]);

  // Handle errors
  useEffect(() => {
    if ((writeError || receiptError) && actionStep !== 'error') {
      const error = writeError || receiptError;
      setErrorMessage(error?.message || 'Transaction failed');
      setActionStep('error');
    }
  }, [writeError, receiptError, actionStep]);

  // Format balance
  const formattedBalance = merchantBalance 
    ? formatUnits(merchantBalance, 18)
    : '0.00';

  // Parse merchant info
  const merchant: MerchantInfo | null = merchantInfo ? {
    isRegistered: (merchantInfo as any)[0],
    name: (merchantInfo as any)[1],
    serviceType: (merchantInfo as any)[2],
    totalEarnings: (merchantInfo as any)[3],
    registeredAt: (merchantInfo as any)[4],
  } : null;

  // Format total earnings
  const formattedEarnings = merchant?.totalEarnings 
    ? formatUnits(merchant.totalEarnings, 18)
    : '0.00';

  return {
    // Functions
    registerMerchant,
    deposit,
    withdraw,
    refetchMerchant,
    refetchBalance,

    // Merchant data
    merchant,
    isRegistered: merchant?.isRegistered || false,
    merchantName: merchant?.name || '',
    serviceType: merchant?.serviceType || '',
    totalEarnings: formattedEarnings,
    escrowBalance: formattedBalance,

    // State
    actionStep,
    errorMessage,
    txHash: currentTxHash,
    
    // Status flags
    isLoading: isWritePending || isConfirming,
    isLoadingMerchant,
    isLoadingBalance,
    isProcessing: actionStep === 'processing',
    isSuccess: actionStep === 'success',
    isError: actionStep === 'error',
    
    // Contract address
    contractAddress: contracts.MerchantEscrow,
  };
}

