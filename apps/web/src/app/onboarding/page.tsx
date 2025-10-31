'use client';

// Force dynamic rendering to avoid SSR issues with Wagmi hooks
export const dynamic = 'force-dynamic';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Wallet, 
  Shield, 
  Zap, 
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Globe,
  ArrowLeft
} from 'lucide-react';
import { useAccount, useDisconnect } from 'wagmi';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useProfile } from '@/contexts/ProfileContext';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useWallet } from '@/hooks/useWallet';

export default function OnboardingPage() {
  const router = useRouter();

  // Prevent SSR issues with Wagmi hooks
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { profile, hasProfile, isLoading: profileLoading } = useProfile();
  const { isConnecting } = useWallet();

  // Redirect logic based on connection and profile status
  useEffect(() => {
    if (!mounted) return; // ensure consistent hook order; guard inside effect
    if (isConnected && address && !profileLoading) {
      if (hasProfile) {
        const dashboardPath = profile?.role === 'merchant' ? '/dashboard/merchant' : '/dashboard/user';
        router.push(dashboardPath);
      } else {
        router.push('/onboarding/profile');
      }
    }
  }, [mounted, isConnected, address, hasProfile, profile, profileLoading, router]);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
            <p className="text-text-80">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <Link href="/">
          <Button
            variant="outline"
            size="sm"
            className="mb-6 border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Button>
        </Link>

        {/* Header */}
        <div className="text-center mb-12 animate-fade-in">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">
            Connect Your <span className="text-gradient">Wallet</span>
          </h1>
          <p className="text-lg text-text-80 max-w-2xl mx-auto">
            Choose your preferred wallet to get started with KoboFlow. Your wallet is your key to the decentralized economy.
          </p>
        </div>

        {/* Wallet Connection */}
        <div className="mb-8 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <Card className="bg-surface-600 border-text-80/10">
            <CardContent className="p-8 text-center">
              <div className="w-20 h-20 rounded-full bg-primary-500/10 mx-auto mb-6 flex items-center justify-center">
                <Wallet className="w-10 h-10 text-primary-500" />
              </div>
              <h3 className="text-2xl font-semibold mb-4">Connect Your Wallet</h3>
              <p className="text-text-80 mb-8 max-w-md mx-auto">
                Choose your preferred wallet to get started with KoboFlow. We support MetaMask, MiniPay, Valora, and other Celo-compatible wallets.
              </p>

              <div className="flex flex-col items-center gap-4">
                <ConnectButton.Custom>
                  {({
                    account,
                    openConnectModal,
                    mounted,
                  }) => {
                    const ready = mounted;
                    // Derive connection solely from wagmi to avoid stale RainbowKit state
                    const connected = ready && isConnected && !!address;

                    if (connected) {
                      return (
                        <div className="text-center">
                          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success-500/20 border border-success-500/50 mb-2">
                            <CheckCircle2 className="w-5 h-5 text-success-500" />
                            <span className="text-success-500 font-medium">Wallet Connected</span>
                          </div>
                          <p className="text-text-80 mb-4">
                            {(account?.displayName || address) as string}
                          </p>
                          <Button
                            variant="outline"
                            onClick={async () => {
                              // Provide a visible way to fully reset connection
                              try {
                                await disconnect();
                              } catch {}
                            }}
                            className="border-text-80/20"
                          >
                            Disconnect
                          </Button>
                        </div>
                      );
                    }

                    return (
                      <Button
                        onClick={openConnectModal}
                        className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold py-4 px-8 text-lg"
                      >
                        <Wallet className="mr-2 h-5 w-5" />
                        Connect Wallet
                      </Button>
                    );
                  }}
                </ConnectButton.Custom>
                {!isConnected && (
                  <Button
                    variant="outline"
                    onClick={async () => {
                      // Defensive cleanup if a connector leaves stale state
                      try {
                        await disconnect();
                      } catch {}
                      if (typeof window !== 'undefined') {
                        try {
                          Object.keys(localStorage).forEach((k) => {
                            if (k.startsWith('wagmi') || k.startsWith('walletconnect') || k.startsWith('rainbowkit')) localStorage.removeItem(k);
                          });
                          Object.keys(sessionStorage).forEach((k) => {
                            if (k.startsWith('wagmi') || k.startsWith('walletconnect') || k.startsWith('rainbowkit')) sessionStorage.removeItem(k);
                          });
                        } catch {}
                      }
                    }}
                    className="border-text-80/20"
                  >
                    Reset Connection
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 animate-fade-in" style={{ animationDelay: '0.4s' }}>
          <Card className="bg-surface-600 border-text-80/10">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-primary-500/10 mx-auto mb-4 flex items-center justify-center">
                <Shield className="w-6 h-6 text-primary-500" />
              </div>
              <h3 className="font-semibold mb-2">Secure & Private</h3>
              <p className="text-sm text-text-80">
                Your keys, your crypto. We never have access to your funds.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-surface-600 border-text-80/10">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-success-500/10 mx-auto mb-4 flex items-center justify-center">
                <Zap className="w-6 h-6 text-success-500" />
              </div>
              <h3 className="font-semibold mb-2">Lightning Fast</h3>
              <p className="text-sm text-text-80">
                Instant transactions on the Celo blockchain with minimal fees.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-surface-600 border-text-80/10">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-accent-500/10 mx-auto mb-4 flex items-center justify-center">
                <Globe className="w-6 h-6 text-accent-500" />
              </div>
              <h3 className="font-semibold mb-2">Global Access</h3>
              <p className="text-sm text-text-80">
                Send and receive payments anywhere in the world, anytime.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Help Section */}
        <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.5s' }}>
          <CardHeader>
            <CardTitle className="text-xl">Need Help?</CardTitle>
            <CardDescription>Don't have a wallet yet? Download one of these:</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <a
                href="https://www.opera.com/products/minipay"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-4 rounded-md bg-bg-800 hover:bg-bg-700 transition-colors group"
              >
                <div>
                  <p className="font-semibold">Download MiniPay</p>
                  <p className="text-sm text-text-80">For Opera Mini users</p>
                </div>
                <ChevronRight className="w-5 h-5 text-text-60 group-hover:text-primary-500 transition-colors" />
              </a>

              <a
                href="https://valoraapp.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-4 rounded-md bg-bg-800 hover:bg-bg-700 transition-colors group"
              >
                <div>
                  <p className="font-semibold">Download Valora</p>
                  <p className="text-sm text-text-80">Popular Celo wallet</p>
                </div>
                <ChevronRight className="w-5 h-5 text-text-60 group-hover:text-primary-500 transition-colors" />
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


