'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Smartphone,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Phone,
  CreditCard,
  Loader2,
  Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useWallet } from '@/hooks/useWallet';

type AirtimeStep = 'details' | 'confirm' | 'processing' | 'success' | 'error';

interface NetworkProvider {
  id: string;
  name: string;
  color: string;
  logo: string;
}

const networkProviders: NetworkProvider[] = [
  { id: 'mtn', name: 'MTN', color: 'bg-yellow-500', logo: '📱' },
  { id: 'airtel', name: 'Airtel', color: 'bg-red-500', logo: '📱' },
  { id: 'glo', name: 'Glo', color: 'bg-green-500', logo: '📱' },
  { id: '9mobile', name: '9Mobile', color: 'bg-blue-500', logo: '📱' },
];

export default function BuyAirtimePage() {
  const router = useRouter();
  const { isConnected, cUSDBalance, address } = useWallet();

  const [currentStep, setCurrentStep] = useState<AirtimeStep>('details');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedNetwork, setSelectedNetwork] = useState<string>('');
  const [amount, setAmount] = useState('');
  const [validationError, setValidationError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Redirect if not connected
  React.useEffect(() => {
    if (!isConnected) {
      router.push('/onboarding');
    }
  }, [isConnected, router]);

  const handlePhoneChange = (value: string) => {
    // Only allow Nigerian phone numbers
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length <= 11) {
      setPhoneNumber(cleaned);
      setValidationError('');
    }

    // Auto-detect network
    if (cleaned.length >= 4) {
      const prefix = cleaned.substring(0, 4);
      if (prefix.startsWith('0803') || prefix.startsWith('0806') || prefix.startsWith('0703') || prefix.startsWith('0706') || prefix.startsWith('0813') || prefix.startsWith('0816') || prefix.startsWith('0903') || prefix.startsWith('0906')) {
        setSelectedNetwork('mtn');
      } else if (prefix.startsWith('0802') || prefix.startsWith('0808') || prefix.startsWith('0708') || prefix.startsWith('0812') || prefix.startsWith('0902') || prefix.startsWith('0908')) {
        setSelectedNetwork('airtel');
      } else if (prefix.startsWith('0805') || prefix.startsWith('0807') || prefix.startsWith('0705') || prefix.startsWith('0815') || prefix.startsWith('0811') || prefix.startsWith('0905')) {
        setSelectedNetwork('glo');
      } else if (prefix.startsWith('0809') || prefix.startsWith('0817') || prefix.startsWith('0818') || prefix.startsWith('0909') || prefix.startsWith('0908')) {
        setSelectedNetwork('9mobile');
      }
    }
  };

  const handleAmountChange = (value: string) => {
    // Only allow numbers
    if (value === '' || /^\d+$/.test(value)) {
      setAmount(value);
      setValidationError('');
    }
  };

  const handleQuickAmount = (quickAmount: string) => {
    setAmount(quickAmount);
    setValidationError('');
  };

  const validateForm = () => {
    if (!phoneNumber || phoneNumber.length < 11) {
      setValidationError('Please enter a valid 11-digit phone number');
      return false;
    }

    if (!selectedNetwork) {
      setValidationError('Please select a network provider');
      return false;
    }

    if (!amount || parseInt(amount) < 100) {
      setValidationError('Minimum airtime amount is 100 Naira');
      return false;
    }

    if (!cUSDBalance || parseFloat(cUSDBalance) < (parseInt(amount) / 1000)) { // Rough conversion: 1 cUSD ≈ 1000 NGN
      setValidationError('Insufficient balance for this purchase');
      return false;
    }

    return true;
  };

  const handleContinueToConfirm = () => {
    if (validateForm()) {
      setCurrentStep('confirm');
    }
  };

  const handlePurchase = async () => {
    setIsProcessing(true);
    setCurrentStep('processing');

    try {
      // Simulate API call to airtime provider
      await new Promise(resolve => setTimeout(resolve, 3000));

      // In a real implementation, this would call an airtime provider API
      // For now, we'll simulate success
      setCurrentStep('success');
    } catch (error) {
      setValidationError('Purchase failed. Please try again.');
      setCurrentStep('error');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatPhoneNumber = (number: string) => {
    if (number.length === 11) {
      return `${number.slice(0, 4)} ${number.slice(4, 7)} ${number.slice(7)}`;
    }
    return number;
  };

  const selectedProvider = networkProviders.find(p => p.id === selectedNetwork);

  // Progress indicator
  const steps = ['details', 'confirm'];
  const currentStepIndex = steps.indexOf(currentStep as string);
  const progress = currentStep === 'processing' || currentStep === 'success' || currentStep === 'error'
    ? 100
    : ((currentStepIndex + 1) / steps.length) * 100;

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-bg-900 text-text-100 flex items-center justify-center">
        <Card className="bg-surface-600 border-text-80/10 max-w-md">
          <CardContent className="p-8 text-center">
            <Loader2 className="w-12 h-12 text-primary-500 animate-spin mx-auto mb-4" />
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
            Buy <span className="text-gradient">Airtime</span>
          </h1>
          <p className="text-text-80">Purchase mobile airtime with cUSD</p>
        </div>

        {/* Progress Bar */}
        {currentStep !== 'success' && currentStep !== 'error' && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-text-80">
                Step {Math.min(currentStepIndex + 1, 2)} of 2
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
        )}

        {/* Step 1: Details */}
        {currentStep === 'details' && (
          <Card className="bg-surface-600 border-text-80/10 animate-fade-in">
            <CardHeader className="border-b border-text-80/10">
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-primary-500" />
                Airtime Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Phone Number */}
              <div>
                <label className="text-sm font-medium mb-2 block">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-60" />
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="08012345678"
                    className="w-full pl-10 pr-4 py-3 rounded-lg bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                    maxLength={11}
                  />
                </div>
                <p className="text-xs text-text-60 mt-1">Enter Nigerian mobile number (11 digits)</p>
              </div>

              {/* Network Provider */}
              <div>
                <label className="text-sm font-medium mb-3 block">Network Provider</label>
                <div className="grid grid-cols-2 gap-3">
                  {networkProviders.map((provider) => (
                    <button
                      key={provider.id}
                      onClick={() => setSelectedNetwork(provider.id)}
                      className={`
                        p-4 rounded-lg border transition-all duration-160
                        ${selectedNetwork === provider.id
                          ? 'border-primary-500 bg-primary-500/10'
                          : 'border-text-80/10 hover:border-primary-500/50 bg-bg-800'
                        }
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center text-lg">
                          {provider.logo}
                        </div>
                        <div className="text-left">
                          <p className="font-semibold">{provider.name}</p>
                          <p className="text-xs text-text-60">Mobile Network</p>
                        </div>
                        {selectedNetwork === provider.id && (
                          <CheckCircle2 className="w-5 h-5 text-primary-500 ml-auto" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className="text-sm font-medium mb-2 block">Amount (₦)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl text-primary-500">
                    ₦
                  </span>
                  <input
                    type="text"
                    value={amount}
                    onChange={(e) => handleAmountChange(e.target.value)}
                    placeholder="100"
                    className="w-full pl-10 pr-4 py-3 rounded-lg bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                  />
                </div>
                <p className="text-xs text-text-60 mt-1">
                  Available balance: {cUSDBalance} cUSD (≈ ₦{parseFloat(cUSDBalance || '0') * 1000})
                </p>
              </div>

              {/* Quick Amounts */}
              <div>
                <label className="text-sm font-medium mb-2 block">Quick amounts</label>
                <div className="grid grid-cols-4 gap-2">
                  {['100', '200', '500', '1000'].map((quickAmount) => (
                    <button
                      key={quickAmount}
                      onClick={() => handleQuickAmount(quickAmount)}
                      className="px-4 py-3 rounded-lg bg-bg-800 border border-text-80/10 hover:border-primary-500 hover:bg-primary-500/10 transition-all text-sm"
                    >
                      ₦{quickAmount}
                    </button>
                  ))}
                </div>
              </div>

              {validationError && (
                <div className="flex items-start gap-3 p-4 rounded-lg bg-danger-500/10 border border-danger-500">
                  <AlertCircle className="w-5 h-5 text-danger-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-danger-500">{validationError}</p>
                </div>
              )}

              {/* Info */}
              <div className="flex items-start gap-3 p-4 rounded-lg bg-bg-800 border border-text-80/10">
                <Info className="w-5 h-5 text-primary-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold mb-1">About Airtime Purchase</p>
                  <p className="text-text-80">
                    Airtime will be delivered instantly to the specified number. 1 cUSD ≈ ₦1000 (approximate rate).
                  </p>
                </div>
              </div>

              <Button
                onClick={handleContinueToConfirm}
                disabled={!phoneNumber || !selectedNetwork || !amount}
                className="w-full bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold py-6 disabled:opacity-50"
              >
                Continue to Payment
                <CreditCard className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Confirm */}
        {currentStep === 'confirm' && (
          <Card className="bg-surface-600 border-text-80/10 animate-fade-in">
            <CardHeader className="border-b border-text-80/10">
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary-500" />
                Confirm Purchase
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Purchase Summary */}
              <div className="p-6 rounded-lg bg-gradient-to-br from-primary-500/10 to-accent-500/10 border border-primary-500/20 space-y-4">
                <div className="flex justify-between">
                  <span className="text-text-80">Phone Number</span>
                  <span className="font-semibold">{formatPhoneNumber(phoneNumber)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-80">Network</span>
                  <span className="font-semibold flex items-center gap-2">
                    <span className="text-lg">{selectedProvider?.logo}</span>
                    {selectedProvider?.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-80">Airtime Amount</span>
                  <span className="text-xl font-bold text-gradient">₦{amount}</span>
                </div>
                <div className="pt-4 border-t border-text-80/10">
                  <div className="flex justify-between items-center">
                    <span className="text-text-80">Payment Amount</span>
                    <span className="text-xl font-bold text-gradient">
                      {(parseInt(amount) / 1000).toFixed(2)} cUSD
                    </span>
                  </div>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-80">Network Fee</span>
                  <span className="text-success-500">Free</span>
                </div>
              </div>

              {/* Security Info */}
              <div className="flex items-start gap-3 p-4 rounded-lg bg-bg-800 border border-text-80/10">
                <CheckCircle2 className="w-5 h-5 text-success-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold mb-1">Instant Delivery</p>
                  <p className="text-text-80">Airtime will be credited to your phone immediately after payment confirmation.</p>
                </div>
              </div>

              {validationError && (
                <div className="flex items-start gap-3 p-4 rounded-lg bg-danger-500/10 border border-danger-500">
                  <AlertCircle className="w-5 h-5 text-danger-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-danger-500">{validationError}</p>
                </div>
              )}

              <div className="flex gap-3">
                <Button
                  onClick={() => setCurrentStep('details')}
                  variant="outline"
                  className="flex-1 border-text-80/20 hover:border-primary-500/50"
                  disabled={isProcessing}
                >
                  Back
                </Button>
                <Button
                  onClick={handlePurchase}
                  disabled={isProcessing}
                  className="flex-1 bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      Confirm Purchase
                      <Smartphone className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Processing */}
        {currentStep === 'processing' && (
          <Card className="bg-surface-600 border-accent-500 animate-fade-in">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-accent-500/20 mx-auto mb-6 flex items-center justify-center animate-pulse-glow">
                <Loader2 className="w-10 h-10 text-accent-500 animate-spin" />
              </div>
              <h3 className="text-2xl font-bold mb-3">Processing Purchase...</h3>
              <p className="text-text-80 mb-6">
                Please wait while we process your airtime purchase
              </p>
              <div className="max-w-md mx-auto">
                <div className="p-4 rounded-lg bg-bg-800 border border-text-80/10">
                  <p className="text-sm text-text-80 mb-2">Purchasing airtime for</p>
                  <p className="font-semibold">{formatPhoneNumber(phoneNumber)}</p>
                  <p className="text-sm text-text-60">Amount: ₦{amount}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Success */}
        {currentStep === 'success' && (
          <Card className="bg-gradient-to-br from-success-500/20 to-primary-500/20 border-success-500 animate-fade-in">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-success-500/20 mx-auto mb-6 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-success-500" />
              </div>
              <h3 className="text-3xl font-bold mb-3">Airtime Purchased!</h3>
              <p className="text-xl text-success-500 mb-6">₦{amount} airtime sent</p>

              <div className="max-w-md mx-auto mb-8 space-y-4">
                <div className="p-4 rounded-lg bg-bg-800 border border-text-80/10">
                  <p className="text-sm text-text-80 mb-2">Delivered to</p>
                  <p className="font-semibold">{formatPhoneNumber(phoneNumber)}</p>
                  <p className="text-sm text-text-60">{selectedProvider?.name} Network</p>
                </div>

                <div className="flex items-center gap-2 text-sm text-text-80 justify-center">
                  <CheckCircle2 className="w-4 h-4 text-success-500" />
                  <span>Delivered instantly</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  onClick={() => {
                    setCurrentStep('details');
                    setPhoneNumber('');
                    setSelectedNetwork('');
                    setAmount('');
                  }}
                  variant="outline"
                  className="border-text-80/20 hover:border-primary-500/50"
                >
                  Buy More Airtime
                </Button>
                <Link href="/dashboard/user">
                  <Button className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold">
                    Back to Dashboard
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Error */}
        {currentStep === 'error' && (
          <Card className="bg-danger-500/10 border-danger-500 animate-fade-in">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-danger-500/20 mx-auto mb-6 flex items-center justify-center">
                <AlertCircle className="w-10 h-10 text-danger-500" />
              </div>
              <h3 className="text-3xl font-bold mb-3 text-danger-500">Purchase Failed</h3>
              <p className="text-text-80 mb-8 max-w-md mx-auto">
                {validationError || 'The airtime purchase could not be completed. Please try again.'}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  onClick={() => setCurrentStep('confirm')}
                  variant="outline"
                  className="border-danger-500/50 text-danger-500 hover:bg-danger-500/10"
                >
                  Try Again
                </Button>
                <Button
                  onClick={() => setCurrentStep('details')}
                  className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                >
                  Start Over
                </Button>
                <Link href="/dashboard/user">
                  <Button variant="outline" className="border-text-80/20 hover:border-primary-500/50">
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
