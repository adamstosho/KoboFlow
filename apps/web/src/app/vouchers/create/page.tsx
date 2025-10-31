'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useWallet } from '@/hooks/useWallet';
import { useVoucherRegistry } from '@/hooks/useVoucherRegistry';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ArrowLeft,
  User,
  DollarSign,
  Clock,
  FileText,
  Loader2,
  ExternalLink,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function CreateVoucherPage() {
  const { address, isConnected } = useWallet();
  const {
    createVoucher,
    txHash,
    isProcessing,
    isSuccess,
    isError,
    errorMessage,
  } = useVoucherRegistry();

  const [customer, setCustomer] = useState('');
  const [amount, setAmount] = useState('');
  const [duration, setDuration] = useState<number>(3600);
  const [metadata, setMetadata] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const isAddress = (val: string) => /^0x[a-fA-F0-9]{40}$/.test(val);
  const isAmountValid = (val: string) => !!val && !isNaN(Number(val)) && Number(val) > 0;

  const isFormValid = useMemo(() => {
    if (!isConnected || !address) return false;
    if (!isAddress(customer)) return false;
    if (!isAmountValid(amount)) return false;
    if (!duration || duration <= 0) return false;
    return true;
  }, [isConnected, address, customer, amount, duration]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!isFormValid) {
      setFormError('Please fill all fields correctly');
      return;
    }
    try {
      await createVoucher(address!, customer, amount, duration, metadata);
    } catch (e: any) {
      setFormError(e?.message || 'Failed to create voucher');
    }
  };

  const explorerUrl = txHash ? `https://celo-sepolia.blockscout.com/tx/${txHash}` : '#';

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/dashboard/merchant">
            <Button
              variant="outline"
              size="sm"
              className="mb-4 border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>

          <h1 className="text-3xl sm:text-4xl font-bold mb-2">
            Create <span className="text-gradient">Voucher</span>
          </h1>
          <p className="text-text-80">Generate a voucher for a customer to redeem later</p>
        </div>

        <form onSubmit={handleCreate} className="space-y-6">
          <Card className="bg-surface-600 border-text-80/10">
            <CardHeader className="border-b border-text-80/10">
              <CardTitle className="text-xl font-semibold">Voucher Details</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Customer Address */}
              <div>
                <label className="text-sm font-medium mb-2 block">Customer Address</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-60" />
                  <input
                    type="text"
                    value={customer}
                    onChange={(e) => setCustomer(e.target.value)}
                    placeholder="0x..."
                    className="w-full pl-10 pr-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                  />
                </div>
                {!customer || isAddress(customer) ? null : (
                  <p className="text-xs text-danger-500 mt-1">Invalid address</p>
                )}
              </div>

              {/* Amount */}
              <div>
                <label className="text-sm font-medium mb-2 block">Amount (cUSD)</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-60" />
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                    placeholder="0.00"
                    className="w-full pl-10 pr-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                  />
                </div>
                {!amount || isAmountValid(amount) ? null : (
                  <p className="text-xs text-danger-500 mt-1">Enter a valid amount</p>
                )}
              </div>

              {/* Duration */}
              <div>
                <label className="text-sm font-medium mb-2 block">Expiry (in hours)</label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-60" />
                  <input
                    type="number"
                    min={1}
                    value={Math.floor(duration / 3600)}
                    onChange={(e) => setDuration(Math.max(1, Number(e.target.value)) * 3600)}
                    className="w-full pl-10 pr-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Metadata */}
              <div>
                <label className="text-sm font-medium mb-2 block">Note (optional)</label>
                <div className="relative">
                  <FileText className="absolute left-3 top-3 w-4 h-4 text-text-60" />
                  <textarea
                    value={metadata}
                    onChange={(e) => setMetadata(e.target.value)}
                    placeholder="Describe the voucher purpose or constraints"
                    rows={3}
                    className="w-full pl-10 pr-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                  />
                </div>
              </div>

              {formError && (
                <div className="flex items-start gap-2 p-3 rounded-md bg-danger-500/10 border border-danger-500">
                  <AlertCircle className="w-4 h-4 text-danger-500 mt-0.5" />
                  <p className="text-sm text-danger-500">{formError}</p>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={!isFormValid || isProcessing}
                  className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Voucher'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>

        {/* Transaction States */}
        {(isProcessing || isSuccess || isError) && (
          <Card className="bg-surface-600 border-text-80/10 mt-6">
            <CardContent className="p-6">
              {isProcessing && (
                <div className="flex items-center gap-3 text-text-80">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing... confirm in your wallet</span>
                </div>
              )}
              {isSuccess && (
                <div className="flex items-center gap-3 text-success-500">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Voucher created successfully</span>
                </div>
              )}
              {isError && (
                <div className="flex items-center gap-3 text-danger-500">
                  <AlertCircle className="w-4 h-4" />
                  <span>{errorMessage || 'Transaction failed'}</span>
                </div>
              )}

              {txHash && (
                <div className="mt-4 p-3 rounded-md bg-bg-800 border border-text-80/10 flex items-center justify-between gap-2">
                  <div className="text-xs text-text-80">
                    <p className="mb-1">Transaction Hash</p>
                    <p className="font-mono text-text-60 break-all">{txHash}</p>
                  </div>
                  <a
                    href={explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-primary-500 hover:text-primary-400"
                  >
                    View
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}




