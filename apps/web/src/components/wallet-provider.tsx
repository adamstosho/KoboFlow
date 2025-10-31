"use client";

import { RainbowKitProvider, connectorsForWallets, darkTheme } from "@rainbow-me/rainbowkit";
import "@rainbow-me/rainbowkit/styles.css";
import { 
  injectedWallet,
  walletConnectWallet,
  metaMaskWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { WagmiProvider, createConfig, http } from "wagmi";
import { celo } from "wagmi/chains";
import { celoSepolia } from "@/lib/chains";
import { createStorage, noopStorage } from "wagmi";

// WalletConnect Project ID - Get from https://cloud.walletconnect.com/
const projectId = process.env.NEXT_PUBLIC_WC_PROJECT_ID;

if (!projectId || projectId === "demo-project-id") {
  console.error("❌ NEXT_PUBLIC_WC_PROJECT_ID is not set or is using demo value. Please set a valid WalletConnect Project ID in your .env.local file");
}

const connectors = connectorsForWallets(
  [
    {
      groupName: "Recommended for Celo",
      wallets: [
        injectedWallet, // This covers MiniPay, Valora when injected
        ...(projectId && projectId !== "demo-project-id" ? [walletConnectWallet] : []),
        metaMaskWallet,
      ],
    },
  ],
  {
    appName: "KoboFlow",
    projectId: projectId || "demo-project-id", // Fallback for development
  }
);

const wagmiConfig = createConfig({
  chains: [celoSepolia, celo], // Celo Sepolia first for priority
  connectors,
  transports: {
    [celo.id]: http(process.env.NEXT_PUBLIC_CELO_RPC || "https://forno.celo.org"),
    [celoSepolia.id]: http(process.env.NEXT_PUBLIC_CELO_SEPOLIA_RPC || "https://forno.celo-sepolia.celo-testnet.org"),
  },
  storage: createStorage({
    storage: typeof window !== 'undefined' ? window.localStorage : noopStorage,
  }),
  ssr: false, // Disable SSR to prevent hydration issues with wallet connection
});

const queryClient = new QueryClient();

function WalletProviderInner({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Prevent hydration mismatch by not rendering wallet-dependent content on server
  if (!mounted) {
    return (
      <div className="min-h-screen bg-bg-900">
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          theme={darkTheme({
            accentColor: '#00d4b8',
            accentColorForeground: '#06060a',
            borderRadius: 'medium',
            fontStack: 'system',
          })}
          modalSize="compact"
        >
          <WalletProviderInner>{children}</WalletProviderInner>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

// Export wagmi config for use in other components
export { wagmiConfig };
