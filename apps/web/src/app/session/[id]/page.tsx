'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft,
  Play,
  Pause,
  Square,
  Clock,
  DollarSign,
  TrendingUp,
  Zap,
  Store,
  MapPin,
  Star,
  AlertCircle,
  CheckCircle2,
  Activity,
  Download
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type SessionStatus = 'idle' | 'active' | 'paused' | 'ended';

// Mock merchant data
const mockMerchant = {
  id: '1',
  name: 'Coffee Shop',
  category: 'Food & Drink',
  rating: 4.8,
  location: '0.2 km away',
  pricePerSecond: 0.000833, // $0.05 per minute = $0.000833 per second
  description: 'Premium coffee and workspace access'
};

export default function LiveSessionPage({ params }: { params: { id: string } }) {
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (sessionStatus === 'active') {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
        setTotalAmount((prev) => prev + mockMerchant.pricePerSecond);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [sessionStatus]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStart = () => {
    setSessionStatus('active');
  };

  const handlePause = () => {
    setSessionStatus('paused');
  };

  const handleResume = () => {
    setSessionStatus('active');
  };

  const handleEnd = () => {
    setShowEndConfirm(true);
  };

  const confirmEnd = () => {
    setSessionStatus('ended');
    setShowEndConfirm(false);
  };

  const cancelEnd = () => {
    setShowEndConfirm(false);
  };

  const pricePerMinute = mockMerchant.pricePerSecond * 60;
  const pricePerHour = mockMerchant.pricePerSecond * 3600;

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/dashboard/user">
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
            Live <span className="text-gradient">Session</span>
          </h1>
          <p className="text-text-80">Pay per second for what you use</p>
        </div>

        {/* Merchant Info */}
        <Card className="bg-surface-600 border-text-80/10 mb-6 animate-fade-in">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-lg bg-primary-500/10 flex items-center justify-center flex-shrink-0">
                <Store className="w-8 h-8 text-primary-500" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-bold mb-1">{mockMerchant.name}</h2>
                <p className="text-sm text-text-80 mb-2">{mockMerchant.description}</p>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <span className="flex items-center gap-1 text-text-80">
                    <MapPin className="w-4 h-4" />
                    {mockMerchant.location}
                  </span>
                  <span className="flex items-center gap-1 text-success-500">
                    <Star className="w-4 h-4 fill-success-500" />
                    {mockMerchant.rating}
                  </span>
                  <span className="px-2 py-1 rounded-full bg-primary-500/20 text-primary-500 text-xs font-semibold">
                    {mockMerchant.category}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {sessionStatus !== 'ended' ? (
          <>
            {/* Live Counter */}
            <Card className="bg-gradient-to-br from-primary-500/10 to-accent-500/10 border-primary-500/20 mb-6 overflow-hidden relative animate-fade-in" style={{ animationDelay: '0.1s' }}>
              <div className={`absolute inset-0 bg-gradient-to-r from-primary-500/5 to-accent-500/5 ${sessionStatus === 'active' ? 'animate-pulse-glow' : ''}`} />
              <CardContent className="p-8 sm:p-12 relative z-10">
                {/* Status Indicator */}
                <div className="flex items-center justify-center gap-2 mb-6">
                  {sessionStatus === 'active' && (
                    <>
                      <div className="w-3 h-3 rounded-full bg-success-500 animate-pulse" />
                      <span className="text-sm font-semibold text-success-500">LIVE</span>
                    </>
                  )}
                  {sessionStatus === 'paused' && (
                    <>
                      <div className="w-3 h-3 rounded-full bg-accent-500" />
                      <span className="text-sm font-semibold text-accent-500">PAUSED</span>
                    </>
                  )}
                  {sessionStatus === 'idle' && (
                    <>
                      <div className="w-3 h-3 rounded-full bg-text-60" />
                      <span className="text-sm font-semibold text-text-60">READY</span>
                    </>
                  )}
                </div>

                {/* Timer */}
                <div className="text-center mb-8">
                  <p className="text-sm text-text-80 mb-2">Session Duration</p>
                  <div className="text-6xl sm:text-7xl md:text-8xl font-bold text-gradient font-mono tracking-tight">
                    {formatTime(elapsedSeconds)}
                  </div>
                </div>

                {/* Amount */}
                <div className="text-center mb-8">
                  <p className="text-sm text-text-80 mb-2">Total Amount</p>
                  <div className={`text-4xl sm:text-5xl md:text-6xl font-bold transition-all duration-300 ${sessionStatus === 'active' ? 'text-primary-500 animate-transaction-tick' : 'text-text-100'}`}>
                    ${totalAmount.toFixed(4)}
                  </div>
                  <p className="text-sm text-text-60 mt-2">
                    ~${(totalAmount).toFixed(2)} cUSD
                  </p>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center justify-center gap-4">
                  {sessionStatus === 'idle' && (
                    <Button
                      onClick={handleStart}
                      size="lg"
                      className="px-8 py-6 text-lg font-semibold bg-gradient-to-r from-success-500 to-primary-500 hover:shadow-glow-primary text-bg-900 rounded-md transition-all duration-160 transform hover:scale-105 active:scale-[0.98]"
                    >
                      <Play className="mr-2 h-6 w-6" />
                      Start Session
                    </Button>
                  )}

                  {sessionStatus === 'active' && (
                    <>
                      <Button
                        onClick={handlePause}
                        size="lg"
                        className="px-8 py-6 text-lg font-semibold bg-gradient-to-r from-accent-500 to-primary-500 hover:shadow-glow-primary text-bg-900 rounded-md transition-all duration-160 transform hover:scale-105 active:scale-[0.98]"
                      >
                        <Pause className="mr-2 h-6 w-6" />
                        Pause
                      </Button>
                      <Button
                        onClick={handleEnd}
                        size="lg"
                        variant="outline"
                        className="px-8 py-6 text-lg font-semibold border-2 border-danger-500 text-danger-500 hover:bg-danger-500 hover:text-text-100 rounded-md transition-all duration-160 transform hover:scale-105 active:scale-[0.98]"
                      >
                        <Square className="mr-2 h-6 w-6" />
                        End Session
                      </Button>
                    </>
                  )}

                  {sessionStatus === 'paused' && (
                    <>
                      <Button
                        onClick={handleResume}
                        size="lg"
                        className="px-8 py-6 text-lg font-semibold bg-gradient-to-r from-success-500 to-primary-500 hover:shadow-glow-primary text-bg-900 rounded-md transition-all duration-160 transform hover:scale-105 active:scale-[0.98]"
                      >
                        <Play className="mr-2 h-6 w-6" />
                        Resume
                      </Button>
                      <Button
                        onClick={handleEnd}
                        size="lg"
                        variant="outline"
                        className="px-8 py-6 text-lg font-semibold border-2 border-danger-500 text-danger-500 hover:bg-danger-500 hover:text-text-100 rounded-md transition-all duration-160 transform hover:scale-105 active:scale-[0.98]"
                      >
                        <Square className="mr-2 h-6 w-6" />
                        End Session
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Pricing Info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6 animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <Card className="bg-surface-600 border-text-80/10">
                <CardContent className="p-4 text-center">
                  <Clock className="w-6 h-6 text-primary-500 mx-auto mb-2" />
                  <p className="text-xs text-text-80 mb-1">Per Second</p>
                  <p className="text-lg font-bold">${mockMerchant.pricePerSecond.toFixed(6)}</p>
                </CardContent>
              </Card>

              <Card className="bg-surface-600 border-text-80/10">
                <CardContent className="p-4 text-center">
                  <Activity className="w-6 h-6 text-success-500 mx-auto mb-2" />
                  <p className="text-xs text-text-80 mb-1">Per Minute</p>
                  <p className="text-lg font-bold">${pricePerMinute.toFixed(4)}</p>
                </CardContent>
              </Card>

              <Card className="bg-surface-600 border-text-80/10">
                <CardContent className="p-4 text-center">
                  <TrendingUp className="w-6 h-6 text-accent-500 mx-auto mb-2" />
                  <p className="text-xs text-text-80 mb-1">Per Hour</p>
                  <p className="text-lg font-bold">${pricePerHour.toFixed(2)}</p>
                </CardContent>
              </Card>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <Card className="bg-surface-600 border-text-80/10">
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Zap className="w-5 h-5 text-primary-500" />
                    How it Works
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-text-80">
                  <p>• Payment is calculated per second</p>
                  <p>• You can pause anytime</p>
                  <p>• Only pay for time used</p>
                  <p>• Instant settlement when you end</p>
                </CardContent>
              </Card>

              <Card className="bg-surface-600 border-text-80/10">
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-accent-500" />
                    Important
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-text-80">
                  <p>• Keep this tab open during session</p>
                  <p>• Ensure stable internet connection</p>
                  <p>• Payment processes automatically</p>
                  <p>• Receipt available after session</p>
                </CardContent>
              </Card>
            </div>

            {/* End Confirmation Modal */}
            {showEndConfirm && (
              <div className="fixed inset-0 bg-bg-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
                <Card className="bg-surface-600 border-text-80/10 max-w-md w-full animate-slide-up">
                  <CardHeader className="border-b border-text-80/10">
                    <CardTitle className="flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-accent-500" />
                      End Session?
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <p className="text-text-80 mb-6">
                      Are you sure you want to end this session? Your payment will be processed immediately.
                    </p>
                    <div className="space-y-3 mb-6">
                      <div className="flex justify-between text-sm">
                        <span className="text-text-80">Duration</span>
                        <span className="font-semibold">{formatTime(elapsedSeconds)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-text-80">Total Amount</span>
                        <span className="font-semibold text-primary-500">${totalAmount.toFixed(4)}</span>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Button
                        onClick={cancelEnd}
                        variant="outline"
                        className="flex-1 border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={confirmEnd}
                        className="flex-1 bg-gradient-to-r from-danger-500 to-danger-500 hover:shadow-glow-primary text-text-100 font-semibold"
                      >
                        End & Pay
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </>
        ) : (
          /* Session Ended - Receipt */
          <Card className="bg-surface-600 border-text-80/10 animate-slide-up">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-success-500/20 flex items-center justify-center mx-auto mb-6 animate-pulse">
                <CheckCircle2 className="w-10 h-10 text-success-500" />
              </div>
              <h3 className="text-2xl font-bold mb-2">Session Complete!</h3>
              <p className="text-text-80 mb-8">Payment processed successfully</p>

              {/* Receipt */}
              <div className="max-w-md mx-auto space-y-4 mb-8">
                <div className="p-4 rounded-md bg-bg-800 border border-text-80/10 text-left">
                  <p className="text-xs text-text-80 mb-1">Merchant</p>
                  <p className="font-semibold">{mockMerchant.name}</p>
                  <p className="text-sm text-text-60">{mockMerchant.category}</p>
                </div>

                <div className="p-4 rounded-md bg-bg-800 border border-text-80/10 text-left">
                  <p className="text-xs text-text-80 mb-1">Session Duration</p>
                  <p className="text-2xl font-bold text-primary-500">{formatTime(elapsedSeconds)}</p>
                </div>

                <div className="p-4 rounded-md bg-gradient-to-br from-success-500/10 to-primary-500/10 border border-success-500/20">
                  <p className="text-xs text-text-80 mb-1">Total Paid</p>
                  <p className="text-3xl font-bold text-success-500">${totalAmount.toFixed(4)}</p>
                  <p className="text-sm text-text-60 mt-1">~${totalAmount.toFixed(2)} cUSD</p>
                </div>

                <div className="p-4 rounded-md bg-bg-800 border border-text-80/10 text-left space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-text-80">Rate</span>
                    <span className="font-semibold">${mockMerchant.pricePerSecond.toFixed(6)}/sec</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-80">Seconds</span>
                    <span className="font-semibold">{elapsedSeconds}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-text-80/10">
                    <span className="text-text-80">Network Fee</span>
                    <span className="font-semibold">~$0.001</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
                <Button
                  variant="outline"
                  className="flex-1 border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download Receipt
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



