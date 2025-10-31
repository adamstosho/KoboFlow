"use client";

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAccount } from 'wagmi';
import { useProfile } from '@/contexts/ProfileContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireProfile?: boolean;
  allowedRoles?: ('user' | 'merchant')[];
}

export function ProtectedRoute({
  children,
  requireProfile = true,
  allowedRoles = ['user', 'merchant']
}: ProtectedRouteProps) {
  const router = useRouter();
  const { isConnected, address, status } = useAccount();
  const { profile, hasProfile, isLoading: profileLoading } = useProfile();
  const [isChecking, setIsChecking] = useState(true);
  const [mounted, setMounted] = useState(false);
  const reconnectionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Clear any existing timeout
    if (reconnectionTimeoutRef.current) {
      clearTimeout(reconnectionTimeoutRef.current);
      reconnectionTimeoutRef.current = null;
    }

    const checkAccess = async () => {
      // Defer until mounted
      if (!mounted) return;

      console.log('ProtectedRoute checkAccess:', { status, isConnected, address: address ? `${address.slice(0, 6)}...` : null });

      // If wagmi is actively connecting or reconnecting, wait
      if (status === 'connecting' || status === 'reconnecting') {
        console.log('Waiting for wagmi connection/reconnection...');
        return;
      }

      // If not connected and status is not actively connecting/reconnecting,
      // wait a bit for potential reconnection before redirecting
      if (!isConnected || !address) {
        console.log('Wallet not connected, waiting for potential reconnection...');
        // Set a timeout to check again after reconnection might complete
        const timeout = setTimeout(() => {
          console.log('Reconnection timeout reached, checking connection again...');
          // Double-check connection status after timeout
          if (!isConnected || !address) {
            console.log('Still not connected, redirecting to onboarding');
            router.push('/onboarding');
          } else {
            console.log('Connection restored, proceeding');
            setIsChecking(false);
          }
        }, 2000); // Wait 2 seconds for reconnection

        reconnectionTimeoutRef.current = timeout;
        return;
      }

      if (requireProfile && !profileLoading) {
        if (!hasProfile) {
          // No profile, redirect to profile setup
          router.push('/onboarding/profile');
          return;
        }

        if (allowedRoles.length > 0 && profile && !allowedRoles.includes(profile.role)) {
          // Wrong role, redirect to appropriate dashboard
          const dashboardPath = profile.role === 'merchant' ? '/dashboard/merchant' : '/dashboard/user';
          router.push(dashboardPath);
          return;
        }
      }

      setIsChecking(false);
    };

    checkAccess();

    // Cleanup timeout on unmount
    return () => {
      if (reconnectionTimeoutRef.current) {
        clearTimeout(reconnectionTimeoutRef.current);
        reconnectionTimeoutRef.current = null;
      }
    };
  }, [mounted, status, isConnected, address, hasProfile, profile, profileLoading, requireProfile, allowedRoles, router]);

  if (!mounted || (status === 'connecting' || status === 'reconnecting') || isChecking || profileLoading || reconnectionTimeoutRef.current) {
    return (
      <div className="min-h-screen bg-bg-900 text-text-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary-500" />
          <p className="text-text-80">Loading...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}



