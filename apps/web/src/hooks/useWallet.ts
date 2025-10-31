import { useAccount, useBalance, useDisconnect, useEnsName } from 'wagmi';
import { celoSepolia } from '@/lib/chains';
import { getContractAddresses } from '@/lib/contracts';

/**
 * Custom hook for wallet functionality
 * Provides easy access to wallet state, balance, and actions
 */
export function useWallet() {
  const { address, isConnected, isConnecting, isDisconnected, chain } = useAccount();
  const { disconnect } = useDisconnect();
  const { data: ensName } = useEnsName({ address });

  // Get contract addresses for current chain
  const chainId = chain?.id || celoSepolia.id;
  const contracts = getContractAddresses(chainId);

  // Get cUSD balance (Celo Sepolia testnet)
  const { data: cUSDBalance, isLoading: isLoadingCUSD, refetch: refetchCUSD } = useBalance({
    address,
    token: contracts.cUSD, // cUSD on Celo Sepolia
    chainId: celoSepolia.id,
  });

  // Get CELO balance
  const { data: celoBalance, isLoading: isLoadingCELO, refetch: refetchCELO } = useBalance({
    address,
    chainId: celoSepolia.id,
  });

  // Format balance for display
  const formattedCUSDBalance = cUSDBalance 
    ? parseFloat(cUSDBalance.formatted).toFixed(2)
    : '0.00';

  const formattedCELOBalance = celoBalance
    ? parseFloat(celoBalance.formatted).toFixed(4)
    : '0.0000';

  // Shortened address for display
  const shortAddress = address 
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : '';

  // Check if on correct network
  const isCorrectNetwork = chain?.id === celoSepolia.id;

  // Refresh all balances
  const refreshBalances = () => {
    refetchCUSD();
    refetchCELO();
  };

  return {
    // Account info
    address,
    shortAddress,
    ensName,
    isConnected,
    isConnecting,
    isDisconnected,
    
    // Network info
    chain,
    isCorrectNetwork,
    
    // Balances
    cUSDBalance: formattedCUSDBalance,
    celoBalance: formattedCELOBalance,
    rawCUSDBalance: cUSDBalance,
    rawCELOBalance: celoBalance,
    isLoadingBalance: isLoadingCUSD || isLoadingCELO,
    
    // Actions
    disconnect,
    refreshBalances,
  };
}

