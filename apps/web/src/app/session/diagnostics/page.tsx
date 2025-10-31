'use client';

import React from 'react';
import { useHealth } from '@/hooks/useHealth';

export default function DiagnosticsPage() {
  const { loading, issues, relayerInfo } = useHealth();

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-900 text-text-100 flex items-center justify-center">
        <div>Checking system health…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold mb-2">Diagnostics</h1>
          <p className="text-text-80">Environment, relayer, and network checks</p>
        </div>

        <div className="bg-surface-600 border border-text-80/10 rounded-md p-4">
          <h2 className="font-semibold mb-2">Issues</h2>
          {issues.length === 0 ? (
            <p className="text-success-500">No issues detected.</p>
          ) : (
            <ul className="list-disc pl-5 space-y-1">
              {issues.map((i, idx) => (
                <li key={idx} className={i.level === 'error' ? 'text-danger-500' : 'text-text-80'}>
                  {i.message}
                </li>
              ))}
            </ul>
          )}
        </div>

        {relayerInfo && (
          <div className="bg-surface-600 border border-text-80/10 rounded-md p-4">
            <h2 className="font-semibold mb-2">Relayer</h2>
            <pre className="text-xs whitespace-pre-wrap break-all text-text-80">{JSON.stringify(relayerInfo, null, 2)}</pre>
          </div>
        )}
      </div>
    </div>
  );
}



