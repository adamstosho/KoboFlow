"use client";

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, Info } from 'lucide-react';
import { useHealth } from '@/hooks/useHealth';

export function HealthBanner() {
  const { loading, issues, hasErrors, hasWarnings } = useHealth();

  if (loading || issues.length === 0) return null;

  return (
    <div className={`w-full ${hasErrors ? 'bg-danger-500/15 border-danger-500/40' : 'bg-accent-500/10 border-accent-500/30'} border-b`}> 
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 text-sm flex items-start gap-2">
        {hasErrors ? (
          <AlertTriangle className="w-4 h-4 mt-0.5 text-danger-500" />
        ) : (
          <Info className="w-4 h-4 mt-0.5 text-accent-500" />
        )}
        <div className="flex-1">
          <ul className="list-disc pl-5 space-y-1 text-text-80">
            {issues.map((i, idx) => (
              <li key={idx} className={i.level === 'error' ? 'text-danger-500' : ''}>{i.message}</li>
            ))}
          </ul>
        </div>
        <Link href="/session/diagnostics" className="underline text-primary-500 whitespace-nowrap">View details</Link>
      </div>
    </div>
  );
}



