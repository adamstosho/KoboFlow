import type { Metadata } from 'next';
import './globals.css';

import { Navbar } from '@/components/navbar';
import { HealthBanner } from '@/components/HealthBanner';
import { WalletProvider } from "@/components/wallet-provider";
import { ProfileProvider } from "@/contexts/ProfileContext";

export const metadata: Metadata = {
  title: 'KoboFlow - Micropayments Made Simple',
  description: 'Stream payments per-second to merchants and creators. No fees, instant settlement, powered by Celo blockchain.',
  icons: {
    icon: '/favicon.svg',
    apple: '/logo-large.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans">
        {/* Navbar is included on all pages */}
        <div className="relative flex min-h-screen flex-col bg-bg-900">
          <WalletProvider>
            <ProfileProvider>
              <Navbar />
              <HealthBanner />
              <main className="flex-1">
                {children}
              </main>
            </ProfileProvider>
          </WalletProvider>
        </div>
      </body>
    </html>
  );
}
