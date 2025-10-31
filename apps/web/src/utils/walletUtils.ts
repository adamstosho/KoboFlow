/**
 * Utility functions for wallet connection management
 */

export const clearWalletConnection = () => {
  // Clear localStorage wallet connection data
  if (typeof window !== 'undefined') {
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith('wagmi') || key.startsWith('walletconnect') || key.startsWith('rainbowkit')) {
        localStorage.removeItem(key);
      }
    });
    
    // Clear sessionStorage as well
    const sessionKeys = Object.keys(sessionStorage);
    sessionKeys.forEach(key => {
      if (key.startsWith('wagmi') || key.startsWith('walletconnect') || key.startsWith('rainbowkit')) {
        sessionStorage.removeItem(key);
      }
    });
  }
};

export const resetWalletState = async (disconnect: () => void) => {
  try {
    // Disconnect from wagmi
    await disconnect();
    
    // Clear storage
    clearWalletConnection();
    
    // Wait a bit for state to clear
    await new Promise(resolve => setTimeout(resolve, 500));
    
    console.log('Wallet state reset successfully');
  } catch (error) {
    console.error('Error resetting wallet state:', error);
  }
};



