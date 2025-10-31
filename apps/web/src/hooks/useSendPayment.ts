import { useState, useEffect } from 'react';
import {
  useWriteContract,
  useWaitForTransactionReceipt,
  useAccount,
  useReadContract
} from 'wagmi';
import { parseUnits, formatUnits, isAddress } from 'viem';
import { ERC20_ABI, getContractAddresses } from '@/lib/contracts';
import { celoSepolia } from '@/lib/chains';
import { TransactionService } from '@/lib/supabase';
import { useWallet } from './useWallet';

/**
 * Hook for sending cUSD payments
 * Handles token approval and transfer
 */
export function useSendPayment() {
  const { address: userAddress, chain } = useAccount();
  const { refreshBalances } = useWallet();
  const [currentTxHash, setCurrentTxHash] = useState<`0x${string}` | undefined>();
  const [step, setStep] = useState<'idle' | 'approving' | 'approved' | 'transferring' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [lastPersistedTx, setLastPersistedTx] = useState<string>('');
  const [pendingTxData, setPendingTxData] = useState<{ recipient: string; amount: string } | null>(null);

  const chainId = chain?.id || celoSepolia.id;
  const contracts = getContractAddresses(chainId);

  // Write contract hook for transactions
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
    error: receiptError
  } = useWaitForTransactionReceipt({
    hash: currentTxHash,
  });

  // Get cUSD balance
  const { data: balance } = useReadContract({
    address: contracts.cUSD,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: userAddress ? [userAddress] : undefined,
  });

  /**
   * Validate recipient address
   */
  const validateRecipient = (recipient: string): boolean => {
    if (!recipient) {
      setErrorMessage('Recipient address is required');
      return false;
    }
    if (!isAddress(recipient)) {
      setErrorMessage('Invalid recipient address');
      return false;
    }
    if (recipient.toLowerCase() === userAddress?.toLowerCase()) {
      setErrorMessage('Cannot send to yourself');
      return false;
    }
    return true;
  };

  /**
   * Validate amount
   */
  const validateAmount = (amount: string): boolean => {
    if (!amount || parseFloat(amount) <= 0) {
      setErrorMessage('Amount must be greater than 0');
      return false;
    }

    try {
      const amountInWei = parseUnits(amount, 18);
      if (balance && amountInWei > balance) {
        setErrorMessage('Insufficient balance');
        return false;
      }
      return true;
    } catch (error) {
      setErrorMessage('Invalid amount');
      return false;
    }
  };

  /**
   * Send cUSD payment
   * This is a direct transfer (no approval needed for simple transfers)
   */
  const sendPayment = async (recipient: string, amount: string) => {
    try {
      // Reset state
      setErrorMessage('');
      setStep('idle');
      setPendingTxData(null);

      // Validate inputs
      if (!validateRecipient(recipient)) {
        setStep('error');
        return { success: false, error: errorMessage };
      }

      if (!validateAmount(amount)) {
        setStep('error');
        return { success: false, error: errorMessage };
      }

      if (!userAddress) {
        setErrorMessage('Wallet not connected');
        setStep('error');
        return { success: false, error: 'Wallet not connected' };
      }

      // Store tx data for persistence
      setPendingTxData({ recipient, amount });

      // Convert amount to wei (18 decimals for cUSD)
      const amountInWei = parseUnits(amount, 18);

      // Execute transfer
      setStep('transferring');

      writeContract({
        address: contracts.cUSD,
        abi: ERC20_ABI,
        functionName: 'transfer',
        args: [recipient as `0x${string}`, amountInWei],
      });

      // The transaction hash will be available in txHash
      // and will trigger the wait for receipt

      return { success: true };
    } catch (error: any) {
      console.error('Send payment error:', error);
      const errorMsg = error?.message || 'Transaction failed';
      setErrorMessage(errorMsg);
      setStep('error');
      return { success: false, error: errorMsg };
    }
  };

  // Function to persist transaction to Supabase
  const persistTransaction = async (txHash: string) => {
    if (!pendingTxData || !userAddress) return;

    try {
      await TransactionService.createTransaction({
        buyer: userAddress,
        merchant: pendingTxData.recipient,
        product_id: 'direct', // Direct payment, no product
        amount: parseFloat(pendingTxData.amount),
        token: 'cUSD',
        tx_hash: txHash,
        status: 'completed',
      });
      console.log('Transaction persisted to Supabase');
    } catch (error) {
      console.error('Failed to persist transaction:', error);
      // Don't set error state here as the on-chain tx succeeded
    } finally {
      setPendingTxData(null);
    }
  };

  // Update current tx hash when write completes
  if (txHash && txHash !== currentTxHash) {
    setCurrentTxHash(txHash);
  }

  // Persist transaction to Supabase after successful confirmation
  useEffect(() => {
    if (isConfirmed && step === 'transferring' && currentTxHash && currentTxHash !== lastPersistedTx && pendingTxData) {
      persistTransaction(currentTxHash);
      setLastPersistedTx(currentTxHash);
    }
  }, [isConfirmed, step, currentTxHash, lastPersistedTx, pendingTxData]);

  // Update step based on confirmation status
  if (isConfirmed && step === 'transferring') {
    setStep('success');
    // Refresh balance after successful transaction
    refreshBalances();
  }

  // Handle errors
  if ((writeError || receiptError) && step !== 'error') {
    const error = writeError || receiptError;
    setErrorMessage(error?.message || 'Transaction failed');
    setStep('error');
  }

  // Format balance for display
  const formattedBalance = balance ? formatUnits(balance, 18) : '0';

  return {
    // Functions
    sendPayment,
    validateRecipient,
    validateAmount,

    // State
    step,
    errorMessage,
    txHash: currentTxHash,
    
    // Status flags
    isLoading: isWritePending || isConfirming,
    isTransferring: step === 'transferring',
    isSuccess: step === 'success',
    isError: step === 'error',
    
    // Data
    balance: formattedBalance,
    userAddress,
  };
}

