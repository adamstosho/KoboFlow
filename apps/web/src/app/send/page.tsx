'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  ArrowLeft,
  Send,
  User,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  ExternalLink,
  QrCode,
  Users,
  Clock,
  Shield,
  Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useWallet } from '@/hooks/useWallet';
import { useSendPayment } from '@/hooks/useSendPayment';
import { isAddress } from 'viem';
import { ProductService, TransactionService } from '@/lib/supabase';

type PaymentStep = 'recipient' | 'amount' | 'confirm' | 'processing' | 'success' | 'error';

type Contact = { id: string; name: string; address: string; avatar?: string };

function SendPaymentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { cUSDBalance, isConnected, address: userAddress, chain } = useWallet();
  const {
    sendPayment,
    validateRecipient,
    validateAmount,
    step: txStep,
    errorMessage: txError,
    txHash,
    isLoading,
    isSuccess,
    isError
  } = useSendPayment();

  const [currentStep, setCurrentStep] = useState<PaymentStep>('recipient');
  const [recipient, setRecipient] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [copiedTx, setCopiedTx] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsError, setContactsError] = useState<string | null>(null);
  const [isLoadingContacts, setIsLoadingContacts] = useState<boolean>(false);

  // Redirect if not connected
  useEffect(() => {
    if (!isConnected) {
      router.push('/onboarding');
    }
  }, [isConnected, router]);

  // Pre-fill form from URL parameters (for payment requests)
  useEffect(() => {
    const toParam = searchParams.get('to');
    const amountParam = searchParams.get('amount');
    const noteParam = searchParams.get('note');

    if (toParam) {
      setRecipient(toParam);
      setRecipientName(`Payment Request`);
    }

    if (amountParam) {
      setAmount(amountParam);
      setCurrentStep('confirm'); // Skip to confirm if both recipient and amount are provided
    }

    if (noteParam) {
      setNote(decodeURIComponent(noteParam));
    }
  }, [searchParams]);

  // Update step based on transaction status
  useEffect(() => {
    if (txStep === 'transferring') {
      setCurrentStep('processing');
    } else if (txStep === 'success') {
      setCurrentStep('success');
    } else if (txStep === 'error') {
      setCurrentStep('error');
    }
  }, [txStep]);

  const handleSelectContact = (contact: Contact) => {
    setRecipient(contact.address);
    setRecipientName(contact.name);
    setValidationError('');
  };

  const handleRecipientChange = (value: string) => {
    setRecipient(value);
    setValidationError('');
    // Try to validate as they type
    if (value && !isAddress(value)) {
      setValidationError('Invalid address format');
    }
  };

  const handleContinueToAmount = () => {
    setValidationError('');
    
    if (!recipient.trim()) {
      setValidationError('Please enter a recipient address');
      return;
    }

    if (!validateRecipient(recipient)) {
      setValidationError('Invalid recipient address');
      return;
    }

    setCurrentStep('amount');
  };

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

  const handleContinueToConfirm = () => {
    setValidationError('');

    if (!amount || parseFloat(amount) <= 0) {
      setValidationError('Please enter an amount');
      return;
    }

    if (!validateAmount(amount)) {
      setValidationError('Invalid amount or insufficient balance');
      return;
    }

    setCurrentStep('confirm');
  };

  const handleSendPayment = async () => {
    setValidationError('');
    
    const result = await sendPayment(recipient, amount);
    
    if (!result.success && result.error) {
      setValidationError(result.error);
    }
  };

  const handleCopyTxHash = () => {
    if (txHash) {
      navigator.clipboard.writeText(txHash);
      setCopiedTx(true);
      setTimeout(() => setCopiedTx(false), 2000);
    }
  };

  const handleNewPayment = () => {
    setCurrentStep('recipient');
    setRecipient('');
    setRecipientName('');
    setAmount('');
    setNote('');
    setValidationError('');
  };

  const shortAddr = (v: string) => `${v.slice(0, 6)}...${v.slice(-4)}`;

  const loadContacts = async () => {
    try {
      setIsLoadingContacts(true);
      setContactsError(null);
      const map = new Map<string, Contact>();

      // Merchants from products
      try {
        const products = await ProductService.getProducts();
        for (const p of products || []) {
          if (!p.owner) continue;
          if (!map.has(p.owner)) {
            map.set(p.owner, {
              id: `owner:${p.owner}`,
              name: p.name || shortAddr(p.owner),
              address: p.owner,
              avatar: '🏪',
            });
          }
        }
      } catch (e) {
        // ignore if products table not present yet
      }

      // Recent counterparties from transactions
      if (userAddress) {
        try {
          const txs = [
            ...(await TransactionService.getTransactions(userAddress, undefined)),
            ...(await TransactionService.getTransactions(undefined, userAddress)),
          ];
          txs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
          for (const t of txs) {
            const counterparty = t.buyer?.toLowerCase() === userAddress.toLowerCase() ? t.merchant : t.buyer;
            if (!counterparty) continue;
            if (!map.has(counterparty)) {
              map.set(counterparty, {
                id: `tx:${t.id}:${counterparty}`,
                name: shortAddr(counterparty),
                address: counterparty,
                avatar: '👤',
              });
            }
          }
        } catch (e) {
          // ignore if transactions table not present yet
        }
      }

      setContacts(Array.from(map.values()).slice(0, 20));
    } catch (err: any) {
      setContactsError(err?.message || 'Failed to load contacts');
    } finally {
      setIsLoadingContacts(false);
    }
  };

  useEffect(() => {
    loadContacts();
    const id = setInterval(loadContacts, 20000);
    return () => clearInterval(id);
  }, [userAddress]);

  const getExplorerUrl = () => {
    if (!txHash || !chain) return '#';
    const baseUrl = chain.id === 11142220 
      ? 'https://celo-sepolia.blockscout.com' 
      : chain.id === 44787
      ? 'https://explorer.celo.org/alfajores'
      : 'https://explorer.celo.org/mainnet';
    return `${baseUrl}/tx/${txHash}`;
  };

  // Progress indicator
  const steps = ['recipient', 'amount', 'confirm'];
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
            Send <span className="text-gradient">Payment</span>
          </h1>
          <p className="text-text-80">Send cUSD to anyone on Celo network</p>
        </div>

        {/* Progress Bar */}
        {currentStep !== 'success' && currentStep !== 'error' && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-text-80">
                Step {Math.min(currentStepIndex + 1, 3)} of 3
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

        {/* Step 1: Recipient */}
        {currentStep === 'recipient' && (
          <Card className="bg-surface-600 border-text-80/10 animate-fade-in">
            <CardHeader className="border-b border-text-80/10">
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-primary-500" />
                Select Recipient
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Recent Contacts */}
              <div>
                <label className="text-sm font-medium mb-3 block">Recent Contacts</label>
                <div className="space-y-2">
                  {isLoadingContacts && contacts.length === 0 && (
                    <div className="text-sm text-text-80">Loading recipients...</div>
                  )}
                  {contactsError && (
                    <div className="text-sm text-danger-500">{contactsError}</div>
                  )}
                  {!isLoadingContacts && !contactsError && contacts.length === 0 && (
                    <div className="text-sm text-text-80">No recent contacts yet.</div>
                  )}
                  {contacts.map((contact) => (
                    <button
                      key={contact.id}
                      onClick={() => handleSelectContact(contact)}
                      className={`
                        w-full p-4 rounded-lg border transition-all duration-160
                        ${recipient === contact.address
                          ? 'border-primary-500 bg-primary-500/10'
                          : 'border-text-80/10 hover:border-primary-500/50 bg-bg-800'
                        }
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center text-xl">
                          {contact.avatar || '👤'}
                        </div>
                        <div className="flex-1 text-left">
                          <p className="font-semibold">{contact.name}</p>
                          <p className="text-sm text-text-60">{contact.address}</p>
                        </div>
                        {recipient === contact.address && (
                          <CheckCircle2 className="w-5 h-5 text-primary-500" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Manual Entry */}
              <div>
                <label className="text-sm font-medium mb-2 block">Or Enter Address Manually</label>
                <input
                  type="text"
                  value={recipient}
                  onChange={(e) => handleRecipientChange(e.target.value)}
                  placeholder="0x..."
                  className="w-full px-4 py-3 rounded-lg bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
                {validationError && (
                  <p className="text-sm text-danger-500 mt-2 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {validationError}
                  </p>
                )}
              </div>

              <Button
                onClick={handleContinueToAmount}
                disabled={!recipient || !!validationError}
                className="w-full bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold py-6 disabled:opacity-50"
              >
                Continue to Amount
                <Send className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Amount */}
        {currentStep === 'amount' && (
          <Card className="bg-surface-600 border-text-80/10 animate-fade-in">
            <CardHeader className="border-b border-text-80/10">
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-primary-500" />
                Enter Amount
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Recipient Info */}
              <div className="p-4 rounded-lg bg-bg-800 border border-text-80/10">
                <p className="text-sm text-text-80 mb-1">Sending to</p>
                <p className="font-semibold">{recipientName || recipient}</p>
              </div>

              {/* Amount Input */}
              <div>
                <label className="text-sm font-medium mb-2 block">Amount</label>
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
                  Available: {cUSDBalance} cUSD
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
                  {['5', '10', '20', '50'].map((quickAmount) => (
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

              {/* Note */}
              <div>
                <label className="text-sm font-medium mb-2 block">Note (optional)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What's this for?"
                  className="w-full px-4 py-3 rounded-lg bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                  maxLength={100}
                />
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={() => setCurrentStep('recipient')}
                  variant="outline"
                  className="flex-1 border-text-80/20 hover:border-primary-500/50"
                >
                  Back
                </Button>
                <Button
                  onClick={handleContinueToConfirm}
                  disabled={!amount || parseFloat(amount) <= 0 || !!validationError}
                  className="flex-1 bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold disabled:opacity-50"
                >
                  Continue
                  <Send className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Confirm */}
        {currentStep === 'confirm' && (
          <Card className="bg-surface-600 border-text-80/10 animate-fade-in">
            <CardHeader className="border-b border-text-80/10">
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary-500" />
                Confirm Transaction
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Transaction Summary */}
              <div className="p-6 rounded-lg bg-gradient-to-br from-primary-500/10 to-accent-500/10 border border-primary-500/20 space-y-4">
                <div className="flex justify-between">
                  <span className="text-text-80">From</span>
                  <span className="font-mono text-sm">{userAddress?.slice(0, 10)}...{userAddress?.slice(-8)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-80">To</span>
                  <span className="font-mono text-sm">{recipient.slice(0, 10)}...{recipient.slice(-8)}</span>
                </div>
                <div className="pt-4 border-t border-text-80/10">
                  <div className="flex justify-between items-center">
                    <span className="text-text-80">Amount</span>
                    <span className="text-3xl font-bold text-gradient">{amount} cUSD</span>
                  </div>
                </div>
                {note && (
                  <div className="flex justify-between">
                    <span className="text-text-80">Note</span>
                    <span className="italic">"{note}"</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-text-80">Network Fee</span>
                  <span className="text-success-500">~$0.001 CELO</span>
                </div>
              </div>

              {/* Security Info */}
              <div className="flex items-start gap-3 p-4 rounded-lg bg-bg-800 border border-text-80/10">
                <Shield className="w-5 h-5 text-primary-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold mb-1">Secure Transaction</p>
                  <p className="text-text-80">This transaction will be executed on the Celo blockchain. Please confirm in your wallet.</p>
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
                  onClick={() => setCurrentStep('amount')}
                  variant="outline"
                  className="flex-1 border-text-80/20 hover:border-primary-500/50"
                  disabled={isLoading}
                >
                  Back
                </Button>
                <Button
                  onClick={handleSendPayment}
                  disabled={isLoading}
                  className="flex-1 bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      Confirm & Send
                      <Zap className="ml-2 h-4 w-4" />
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
              <h3 className="text-2xl font-bold mb-3">Processing Payment...</h3>
              <p className="text-text-80 mb-6">
                Please approve the transaction in your wallet and wait for confirmation
              </p>
              {txHash && (
                <div className="p-4 rounded-lg bg-bg-800 border border-text-80/10">
                  <p className="text-xs text-text-80 mb-2">Transaction Hash</p>
                  <p className="text-xs font-mono text-text-60 break-all">{txHash}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Success */}
        {currentStep === 'success' && txHash && (
          <Card className="bg-gradient-to-br from-success-500/20 to-primary-500/20 border-success-500 animate-fade-in">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-success-500/20 mx-auto mb-6 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-success-500" />
              </div>
              <h3 className="text-3xl font-bold mb-3">Payment Successful!</h3>
              <p className="text-xl text-success-500 mb-6">{amount} cUSD sent</p>
              
              <div className="max-w-md mx-auto mb-8 space-y-4">
                <div className="p-4 rounded-lg bg-bg-800 border border-text-80/10 text-left">
                  <p className="text-sm text-text-80 mb-2">Transaction Hash</p>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-mono text-text-60 break-all flex-1">{txHash}</p>
                    <button
                      onClick={handleCopyTxHash}
                      className="p-2 hover:bg-surface-600 rounded transition-colors"
                    >
                      {copiedTx ? (
                        <CheckCircle2 className="w-4 h-4 text-success-500" />
                      ) : (
                        <Copy className="w-4 h-4 text-text-60" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm text-text-80">
                  <Clock className="w-4 h-4" />
                  <span>Confirmed on Celo blockchain</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <a
                  href={getExplorerUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block"
                >
                  <Button variant="outline" className="border-text-80/20 hover:border-primary-500/50">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    View on Explorer
                  </Button>
                </a>
                <Button
                  onClick={handleNewPayment}
                  className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                >
                  Send Another Payment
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

        {/* Error */}
        {currentStep === 'error' && (
          <Card className="bg-danger-500/10 border-danger-500 animate-fade-in">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-danger-500/20 mx-auto mb-6 flex items-center justify-center">
                <AlertCircle className="w-10 h-10 text-danger-500" />
              </div>
              <h3 className="text-3xl font-bold mb-3 text-danger-500">Transaction Failed</h3>
              <p className="text-text-80 mb-8 max-w-md mx-auto">
                {txError || validationError || 'The transaction could not be completed. Please try again.'}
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
                  onClick={handleNewPayment}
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

export default function SendPaymentPageWrapper() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-bg-900 text-text-100 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full"></div>
      </div>
    }>
      <SendPaymentPage />
    </Suspense>
  );
}
