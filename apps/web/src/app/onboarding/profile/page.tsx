'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAccount } from 'wagmi';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useProfile } from '@/contexts/ProfileContext';

export default function ProfileOnboardingPage() {
  const router = useRouter();
  const { address, isConnected, isConnecting } = useAccount();
  const { profile, hasProfile, isLoading, setProfile } = useProfile();

  const [role, setRole] = useState<'user' | 'merchant'>('user');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // Guard: must be connected
  useEffect(() => {
    if (!mounted) return;
    // Avoid redirecting while wallet is in connecting state
    if (isConnecting) return;
    if (!isConnected || !address) {
      router.push('/onboarding');
    }
  }, [mounted, isConnecting, isConnected, address, router]);

  // If profile already exists, send to dashboard
  useEffect(() => {
    if (!mounted) return;
    if (hasProfile && profile) {
      const dashboardPath = profile.role === 'merchant' ? '/dashboard/merchant' : '/dashboard/user';
      router.replace(dashboardPath);
    }
  }, [mounted, hasProfile, profile, router]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) return;
    setSubmitting(true);

    const newProfile = {
      username: username || `user-${address.slice(2, 8)}`,
      displayName: displayName || username || `User ${address.slice(2, 6)}`,
      role,
      serviceType: role === 'merchant' ? (serviceType || 'general') : undefined,
      profilePhoto: undefined,
      createdAt: new Date().toISOString(),
      walletAddress: address,
    } as const;

    // Save to context and persist in localStorage for this address
    try {
      setProfile(newProfile as any);
      localStorage.setItem(`profile_${address}`, JSON.stringify(newProfile));
    } catch {}

    // Redirect after save
    const dashboardPath = role === 'merchant' ? '/dashboard/merchant' : '/dashboard/user';
    router.push(dashboardPath);
  };

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <Card className="bg-surface-600 border-text-80/10">
          <CardHeader>
            <CardTitle>Create your profile</CardTitle>
            <CardDescription>Choose a role and basic details to continue.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm text-text-80">Role</label>
                <div className="flex gap-3">
                  <Button type="button" variant={role === 'user' ? 'default' : 'outline'} onClick={() => setRole('user')}>
                    User
                  </Button>
                  <Button type="button" variant={role === 'merchant' ? 'default' : 'outline'} onClick={() => setRole('merchant')}>
                    Merchant
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm text-text-80">Username</label>
                <input
                  className="w-full rounded-md bg-bg-800 border border-text-80/20 px-3 py-2 outline-none focus:border-primary-500"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="your-username"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm text-text-80">Display name</label>
                <input
                  className="w-full rounded-md bg-bg-800 border border-text-80/20 px-3 py-2 outline-none focus:border-primary-500"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your Display Name"
                />
              </div>

              {role === 'merchant' && (
                <div className="space-y-2">
                  <label className="text-sm text-text-80">Service type</label>
                  <input
                    className="w-full rounded-md bg-bg-800 border border-text-80/20 px-3 py-2 outline-none focus:border-primary-500"
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    placeholder="e.g. consulting, design, tutoring"
                  />
                </div>
              )}

              <div className="pt-2">
                <Button type="submit" disabled={submitting} className="w-full bg-gradient-to-r from-primary-500 to-primary-400 text-bg-900">
                  {submitting ? 'Saving...' : 'Continue'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


