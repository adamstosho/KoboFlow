import { useState, useEffect } from 'react';
import {
  useWriteContract,
  useWaitForTransactionReceipt,
  useReadContract,
  useAccount,
} from 'wagmi';
import { parseUnits, formatUnits } from 'viem';
import { MERCHANT_ESCROW_ABI } from '@/lib/contract-abis';
import { ERC20_ABI, getContractAddresses } from '@/lib/contracts';
import { celoSepolia } from '@/lib/chains';

export function useBuyerEscrow() {
  const { address: userAddress, chain } = useAccount();
  const [currentTxHash, setCurrentTxHash] = useState<`0x${string}` | undefined>();
  const [actionStep, setActionStep] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const chainId = chain?.id || celoSepolia.id;
  const contracts = getContractAddresses(chainId);

  const {
    writeContract,
    writeContractAsync,
    data: txHash,
    isPending: isWritePending,
    error: writeError,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: receiptError,
  } = useWaitForTransactionReceipt({ hash: currentTxHash });

  // Buyer escrow balance (indexed by buyer address)
  const {
    data: buyerEscrowBalance,
    isLoading: isLoadingBalance,
    refetch: refetchBalance,
  } = useReadContract({
    address: contracts.MerchantEscrow,
    abi: MERCHANT_ESCROW_ABI,
    functionName: 'getBalance',
    args: userAddress ? [userAddress, contracts.cUSD] : undefined,
  });

  const deposit = async (amount: string) => {
    try {
      setErrorMessage('');
      setActionStep('processing');
      if (!amount || parseFloat(amount) <= 0) throw new Error('Invalid amount');
      const amountInWei = parseUnits(amount, 18);

      // Approve cUSD for escrow contract
      const approveHash = await writeContractAsync({
        address: contracts.cUSD,
        abi: ERC20_ABI as any,
        functionName: 'approve',
        args: [contracts.MerchantEscrow, amountInWei],
      });
      setCurrentTxHash(approveHash);

      // Deposit into escrow (msg.sender is buyer)
      const depositHash = await writeContractAsync({
        address: contracts.MerchantEscrow,
        abi: MERCHANT_ESCROW_ABI,
        functionName: 'deposit',
        args: [contracts.cUSD, amountInWei],
      });
      setCurrentTxHash(depositHash);

      return { success: true };
    } catch (error: any) {
      setErrorMessage(error?.message || 'Failed to deposit');
      setActionStep('error');
      return { success: false, error: errorMessage };
    }
  };

  useEffect(() => {
    if (txHash && txHash !== currentTxHash) setCurrentTxHash(txHash);
  }, [txHash, currentTxHash]);

  useEffect(() => {
    if (isConfirmed && actionStep === 'processing') {
      setActionStep('success');
      refetchBalance();
    }
  }, [isConfirmed, actionStep, refetchBalance]);

  useEffect(() => {
    if ((writeError || receiptError) && actionStep !== 'error') {
      const error = writeError || receiptError;
      setErrorMessage(error?.message || 'Transaction failed');
      setActionStep('error');
    }
  }, [writeError, receiptError, actionStep]);

  const formattedBalance = buyerEscrowBalance ? formatUnits(buyerEscrowBalance, 18) : '0.00';

  return {
    deposit,
    escrowBalance: formattedBalance,
    isLoading: isWritePending || isConfirming,
    isLoadingBalance,
    isProcessing: actionStep === 'processing',
    isSuccess: actionStep === 'success',
    isError: actionStep === 'error',
    errorMessage,
    txHash: currentTxHash,
  };
}


