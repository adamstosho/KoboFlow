import { useCallback, useMemo, useState } from 'react';
import { useAccount, useWriteContract } from 'wagmi';
import { Address, parseUnits } from 'viem';
import { getContractAddresses } from '@/lib/contracts';
import { TransactionService } from '@/lib/supabase';
import { ERC20_ABI } from '@/lib/contracts';

type DirectPaymentParams = {
  merchant: Address;
  amount: string; // human-readable amount, e.g. "1.23"
};

export function useRelayer() {
  const { address: buyer, isConnected } = useAccount();
  const contracts = useMemo(() => getContractAddresses(11142220), []); // Always use Sepolia

  const [isProcessing, setIsProcessing] = useState(false);
  const [lastTxHash, setLastTxHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { writeContractAsync, isPending } = useWriteContract();

  // Simple direct payment function - no vouchers, no nonces, no complex validation
  const payMerchant = useCallback(async ({ merchant, amount }: DirectPaymentParams) => {
    console.log('💰 Starting direct cUSD payment', { buyer, merchant, amount });

    if (!isConnected || !buyer) {
      throw new Error('Please connect your wallet first');
    }

    setIsProcessing(true);
    setError(null);
    setLastTxHash(null);

    try {
      const amountWei = parseUnits(amount, 18);

      console.log('🔄 Initiating cUSD transfer...', {
        from: buyer,
        to: merchant,
        amount: amountWei.toString(),
        token: contracts.cUSD
      });

      // Initiate the ERC20 transfer and wait for the transaction hash
      console.log('🔄 Initiating cUSD transfer...');
      const txHash = await writeContractAsync({
        address: contracts.cUSD,
        abi: ERC20_ABI,
        functionName: 'transfer',
        args: [merchant, amountWei],
      });

      console.log('✅ Transaction hash received:', txHash);

      // Save transaction to database
      try {
        await TransactionService.createTransaction({
          buyer: buyer as `0x${string}`,
          merchant: merchant as `0x${string}`,
          product_id: 'direct-payment',
          amount: parseFloat(amount),
          token: 'cUSD',
          tx_hash: txHash,
          status: 'completed',
        });
        console.log('💾 Transaction saved to database');
      } catch (dbError) {
        console.warn('⚠️ Database save failed, but payment succeeded:', dbError);
      }

      setLastTxHash(txHash);
      return { txHash };

    } catch (e: any) {
      console.error('❌ Payment failed:', e);
      setError(e?.message || 'Payment failed');
      throw e;
    } finally {
      setIsProcessing(false);
    }
  }, [buyer, isConnected, contracts.cUSD, writeContractAsync]);

  return {
    payMerchant, // New simplified function name
    isProcessing: isProcessing || isPending,
    lastTxHash,
    error,
    cUSD: contracts.cUSD,
  };
}