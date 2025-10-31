"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAccount } from 'wagmi';

export interface UserProfile {
  username: string;
  displayName: string;
  role: 'user' | 'merchant';
  serviceType?: string;
  profilePhoto?: string;
  createdAt: string;
  walletAddress: string;
}

interface ProfileContextType {
  profile: UserProfile | null;
  isLoading: boolean;
  setProfile: (profile: UserProfile | null) => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  clearProfile: () => void;
  hasProfile: boolean;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const { address, isConnected } = useAccount();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load profile from localStorage when wallet connects
  useEffect(() => {
    if (isConnected && address) {
      const savedProfile = localStorage.getItem(`profile_${address}`);
      if (savedProfile) {
        try {
          const parsedProfile = JSON.parse(savedProfile);
          // Verify the profile belongs to the current wallet
          if (parsedProfile.walletAddress === address) {
            setProfile(parsedProfile);
          } else {
            // Profile doesn't match current wallet, clear it
            localStorage.removeItem(`profile_${address}`);
            setProfile(null);
          }
        } catch (error) {
          console.error('Error parsing saved profile:', error);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
    } else {
      setProfile(null);
    }
    setIsLoading(false);
  }, [isConnected, address]);

  // Persist profile to localStorage whenever it changes for the current address
  useEffect(() => {
    try {
      if (address && profile && profile.walletAddress === address) {
        localStorage.setItem(`profile_${address}`, JSON.stringify(profile));
      }
    } catch (error) {
      console.error('Error saving profile:', error);
    }
  }, [address, profile]);

  const updateProfile = (updates: Partial<UserProfile>) => {
    if (!profile || !address) return;
    
    const updatedProfile = { ...profile, ...updates };
    setProfile(updatedProfile);
    
    // Save to localStorage
    localStorage.setItem(`profile_${address}`, JSON.stringify(updatedProfile));
  };

  const clearProfile = () => {
    if (address) {
      localStorage.removeItem(`profile_${address}`);
    }
    setProfile(null);
  };

  const hasProfile = profile !== null;

  return (
    <ProfileContext.Provider
      value={{
        profile,
        isLoading,
        setProfile,
        updateProfile,
        clearProfile,
        hasProfile,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
}


