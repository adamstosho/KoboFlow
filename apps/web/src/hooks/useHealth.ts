"use client";

import { useEffect, useMemo, useState } from 'react';
import { useAccount, useChainId } from 'wagmi';
import { relayerHealthDetailed } from '@/lib/relayer-api';
import { celoSepolia } from '@/lib/chains';
import { getContractAddresses } from '@/lib/contracts';

type HealthIssue = {
  level: 'error' | 'warn';
  message: string;
};

export function useHealth() {
  const chainId = useChainId();
  const { isConnected } = useAccount();

  const [loading, setLoading] = useState(true);
  const [issues, setIssues] = useState<HealthIssue[]>([]);
  const [relayerInfo, setRelayerInfo] = useState<any>(null);

  const env = useMemo(() => ({
    relayerUrl: process.env.NEXT_PUBLIC_RELAYER_URL,
    relayerApiKey: process.env.NEXT_PUBLIC_RELAYER_API_KEY,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  }), []);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      const newIssues: HealthIssue[] = [];

      // Env checks
      if (!env.relayerUrl) newIssues.push({ level: 'error', message: 'Relayer URL not set (NEXT_PUBLIC_RELAYER_URL).' });
      if (!env.supabaseUrl || !env.supabaseKey) newIssues.push({ level: 'warn', message: 'Supabase not configured; persistence disabled.' });

      // Network check
      const expectedChain = celoSepolia.id;
      if (chainId && chainId !== expectedChain) newIssues.push({ level: 'error', message: 'Wrong network. Switch to Celo Sepolia.' });

      // Contract address sanity
      const contracts = getContractAddresses(chainId || expectedChain);
      const bad = Object.entries(contracts).filter(([k, v]) => typeof v === 'string' && /^0x0{40}$/i.test(v as string));
      if (bad.length > 0) newIssues.push({ level: 'error', message: 'One or more contract addresses are unset.' });

      // Relayer health
      try {
        const health = await relayerHealthDetailed();
        setRelayerInfo(health);
        if (health?.relayer?.isActive === false) newIssues.push({ level: 'warn', message: 'Relayer is not active in RelayerRegistry.' });
        const bal = Number(health?.relayer?.balance || '0');
        if (!isNaN(bal) && bal < 0.05) newIssues.push({ level: 'warn', message: 'Relayer wallet balance is low.' });
      } catch (e: any) {
        newIssues.push({ level: 'error', message: 'Relayer not reachable. Check NEXT_PUBLIC_RELAYER_URL.' });
      }

      if (!cancelled) {
        setIssues(newIssues);
        setLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [env, chainId]);

  const hasErrors = issues.some(i => i.level === 'error');
  const hasWarnings = issues.some(i => i.level === 'warn');

  return {
    loading,
    issues,
    hasErrors,
    hasWarnings,
    relayerInfo,
    isConnected,
  };
}



