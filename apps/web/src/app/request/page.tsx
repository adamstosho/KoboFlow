'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Copy,
  Share2,
  QrCode,
  MessageSquare,
  Clock,
  Users
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useWallet } from '@/hooks/useWallet';

type RequestStep = 'amount' | 'details' | 'share';

export default function RequestPaymentPage() {
  const router = useRouter();
  const { isConnected, address } = useWallet();

  const [currentStep, setCurrentStep] = useState<RequestStep>('amount');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [validationError, setValidationError] = useState('');

  // Redirect if not connected
  React.useEffect(() => {
    if (!isConnected) {
      router.push('/onboarding');
    }
  }, [isConnected, router]);

  const handleAmountChange = (value: string) => {
    // Only allow numbers and one decimal point
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setAmount(value);
      setValidationError('');
    }
  };

  const handleQuickAmount = (quickAmount: string) => {
    setAmount(quickAmount);
    setValidationError('');
  };

  const handleContinueToDetails = () => {
    setValidationError('');

    if (!amount || parseFloat(amount) <= 0) {
      setValidationError('Please enter an amount');
      return;
    }

    if (parseFloat(amount) > 1000) {
      setValidationError('Maximum request amount is 1000 cUSD');
      return;
    }

    setCurrentStep('details');
  };

  const handleCreateRequest = () => {
    setCurrentStep('share');
  };

  const handleCopyLink = () => {
    const requestLink = `${window.location.origin}/send?to=${address}&amount=${amount}${note ? `&note=${encodeURIComponent(note)}` : ''}`;
    navigator.clipboard.writeText(requestLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShare = async () => {
    const requestLink = `${window.location.origin}/send?to=${address}&amount=${amount}${note ? `&note=${encodeURIComponent(note)}` : ''}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Payment Request',
          text: `Please send me ${amount} cUSD${note ? ` for: ${note}` : ''}`,
          url: requestLink,
        });
      } catch (err) {
        // User cancelled share
      }
    } else {
      handleCopyLink();
    }
  };

  const shortAddr = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : '';

  // Progress indicator
  const steps = ['amount', 'details', 'share'];
  const currentStepIndex = steps.indexOf(currentStep);
  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-bg-900 text-text-100 flex items-center justify-center">
        <Card className="bg-surface-600 border-text-80/10 max-w-md">
          <CardContent className="p-8 text-center">
            <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-text-80">Connecting wallet...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <Link href="/dashboard/user">
          <Button
            variant="outline"
            size="sm"
            className="mb-6 border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
        </Link>

        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">
            Request <span className="text-gradient">Payment</span>
          </h1>
          <p className="text-text-80">Create a payment request link to share with others</p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-text-80">
              Step {currentStepIndex + 1} of 3
            </span>
            <span className="text-sm text-text-80">{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-surface-600 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary-500 to-primary-400 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Step 1: Amount */}
        {currentStep === 'amount' && (
          <Card className="bg-surface-600 border-text-80/10 animate-fade-in">
            <CardHeader className="border-b border-text-80/10">
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-primary-500" />
                Enter Amount
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Amount Input */}
              <div>
                <label className="text-sm font-medium mb-2 block">Amount to Request</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-4xl text-primary-500">
                    $
                  </span>
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => handleAmountChange(e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-14 pr-20 py-6 text-4xl font-bold rounded-lg bg-bg-800 border-2 border-primary-500/20 text-text-100 placeholder:text-text-60 focus:border-primary-500 focus:outline-none"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-lg text-text-80">
                    cUSD
                  </span>
                </div>
                <p className="text-sm text-text-80 mt-2">
                  Maximum request: 1000 cUSD
                </p>
                {validationError && (
                  <p className="text-sm text-danger-500 mt-2 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {validationError}
                  </p>
                )}
              </div>

              {/* Quick Amounts */}
              <div>
                <label className="text-sm font-medium mb-2 block">Quick amounts</label>
                <div className="grid grid-cols-4 gap-2">
                  {['5', '10', '25', '50'].map((quickAmount) => (
                    <button
                      key={quickAmount}
                      onClick={() => handleQuickAmount(quickAmount)}
                      className="px-4 py-3 rounded-lg bg-bg-800 border border-text-80/10 hover:border-primary-500 hover:bg-primary-500/10 transition-all"
                    >
                      ${quickAmount}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                onClick={handleContinueToDetails}
                disabled={!amount || parseFloat(amount) <= 0 || !!validationError}
                className="w-full bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold py-6 disabled:opacity-50"
              >
                Continue
                <MessageSquare className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Details */}
        {currentStep === 'details' && (
          <Card className="bg-surface-600 border-text-80/10 animate-fade-in">
            <CardHeader className="border-b border-text-80/10">
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary-500" />
                Add Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Request Summary */}
              <div className="p-4 rounded-lg bg-bg-800 border border-text-80/10">
                <p className="text-sm text-text-80 mb-1">Requesting</p>
                <p className="text-2xl font-bold text-gradient">{amount} cUSD</p>
                <p className="text-sm text-text-80 mt-1">To: {shortAddr}</p>
              </div>

              {/* Note */}
              <div>
                <label className="text-sm font-medium mb-2 block">Note (optional)</label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What's this payment for? (e.g. Coffee, Services, etc.)"
                  rows={3}
                  className="w-full px-4 py-3 rounded-lg bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                  maxLength={200}
                />
                <p className="text-xs text-text-60 mt-1">{note.length}/200 characters</p>
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={() => setCurrentStep('amount')}
                  variant="outline"
                  className="flex-1 border-text-80/20 hover:border-primary-500/50"
                >
                  Back
                </Button>
                <Button
                  onClick={handleCreateRequest}
                  className="flex-1 bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                >
                  Create Request
                  <Share2 className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Share */}
        {currentStep === 'share' && (
          <Card className="bg-gradient-to-br from-success-500/20 to-primary-500/20 border-success-500 animate-fade-in">
            <CardHeader className="border-b border-success-500/20">
              <CardTitle className="flex items-center gap-2">
                <Share2 className="w-5 h-5 text-success-500" />
                Share Payment Request
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Success Message */}
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-success-500/20 mx-auto mb-4 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-success-500" />
                </div>
                <h3 className="text-xl font-bold mb-2">Request Created!</h3>
                <p className="text-text-80">Share this link with anyone to request payment</p>
              </div>

              {/* Request Summary */}
              <div className="p-6 rounded-lg bg-bg-800/50 border border-text-80/10 space-y-3">
                <div className="flex justify-between">
                  <span className="text-text-80">Amount</span>
                  <span className="text-xl font-bold text-gradient">{amount} cUSD</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-80">To</span>
                  <span className="font-mono text-sm">{shortAddr}</span>
                </div>
                {note && (
                  <div className="flex justify-between">
                    <span className="text-text-80">Note</span>
                    <span className="italic">"{note}"</span>
                  </div>
                )}
              </div>

              {/* Payment Link */}
              <div className="p-4 rounded-lg bg-bg-800 border border-text-80/10">
                <p className="text-sm text-text-80 mb-2">Payment Link</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={`${window.location.origin}/send?to=${address}&amount=${amount}${note ? `&note=${encodeURIComponent(note)}` : ''}`}
                    readOnly
                    className="flex-1 px-3 py-2 text-sm font-mono bg-bg-900 border border-text-80/10 rounded text-text-60"
                  />
                  <Button
                    onClick={handleCopyLink}
                    variant="outline"
                    size="sm"
                    className="border-text-80/20 hover:border-primary-500/50"
                  >
                    {copiedLink ? (
                      <CheckCircle2 className="w-4 h-4 text-success-500" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* Share Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Button
                  onClick={handleShare}
                  className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                >
                  <Share2 className="mr-2 h-4 w-4" />
                  Share Link
                </Button>
                <Button
                  variant="outline"
                  className="border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800"
                >
                  <QrCode className="mr-2 h-4 w-4" />
                  Show QR Code
                </Button>
              </div>

              {/* Info */}
              <div className="flex items-start gap-3 p-4 rounded-lg bg-bg-800 border border-text-80/10">
                <Users className="w-5 h-5 text-primary-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold mb-1">How it works</p>
                  <p className="text-text-80">
                    Anyone with this link can send you exactly {amount} cUSD. They&apos;ll be redirected to the send page with the amount pre-filled.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={() => setCurrentStep('details')}
                  variant="outline"
                  className="border-text-80/20 hover:border-primary-500/50"
                >
                  Edit Request
                </Button>
                <Link href="/dashboard/user" className="flex-1">
                  <Button className="w-full bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold">
                    Back to Dashboard
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
