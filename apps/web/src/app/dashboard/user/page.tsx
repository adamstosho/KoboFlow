'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Wallet,
  Send,
  Download,
  Smartphone,
  TrendingUp,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  MapPin,
  Search,
  Filter,
  Bell,
  Settings,
  LogOut,
  Copy,
  ExternalLink,
  CheckCircle2,
  Store,
  Zap,
  RefreshCw,
  X,
  Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useWallet } from '@/hooks/useWallet';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { TransactionService, type TransactionRecord, ProductService, type ProductRecord, NotificationService, type NotificationRecord } from '@/lib/supabase';

// Real transactions will be fetched via Supabase. Removing mock list.

// Nearby merchants will be derived from real products (active listings)

function UserDashboardContent() {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedTx, setCopiedTx] = useState<string | null>(null);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(false);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [isLoadingTx, setIsLoadingTx] = useState<boolean>(false);
  const [txError, setTxError] = useState<string | null>(null);

  // Notifications state
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState<boolean>(false);
  const [notificationsError, setNotificationsError] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  
  // Get real wallet data
  const { 
    address,
    shortAddress,
    cUSDBalance,
    celoBalance,
    isLoadingBalance,
    isConnected,
    refreshBalances 
  } = useWallet();

  const shortAddr = useMemo(() => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }, [address]);

  const formatShort = (value: string) => `${value.slice(0, 6)}...${value.slice(-4)}`;
  const timeAgo = (iso: string) => {
    const diffMs = Date.now() - new Date(iso).getTime();
    const sec = Math.floor(diffMs / 1000);
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const d = Math.floor(hr / 24);
    return `${d}d ago`;
  };

  const loadTransactions = async () => {
    if (!address) return;
    try {
      setIsLoadingTx(true);
      setTxError(null);
      // Fetch transactions where the user is buyer OR merchant
      const [asBuyer, asMerchant] = await Promise.all([
        TransactionService.getTransactions(address, undefined),
        TransactionService.getTransactions(undefined, address),
      ]);
      // Merge and sort by created_at desc
      const merged = [...asBuyer, ...asMerchant].sort((a, b) => (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      ));
      setTransactions(merged);
    } catch (err: any) {
      setTxError(err?.message || 'Failed to load transactions');
    } finally {
      setIsLoadingTx(false);
    }
  };

  useEffect(() => {
    if (!address) return;
    loadTransactions();
    const id = setInterval(() => {
      loadTransactions();
    }, 15000); // refresh every 15s
    return () => clearInterval(id);
  }, [address]);

  const loadProducts = async () => {
    try {
      setIsLoadingProducts(true);
      setProductsError(null);
      const all = await ProductService.getProducts();
      // Include all products to avoid filtering out valid rows due to status mismatch/casing
      setProducts(all || []);
    } catch (err: any) {
      setProductsError(err?.message || 'Failed to load merchants');
    } finally {
      setIsLoadingProducts(false);
    }
  };

  useEffect(() => {
    loadProducts();
    const id = setInterval(loadProducts, 20000); // refresh every 20s
    return () => clearInterval(id);
  }, []);

  // Load notifications
  const loadNotifications = async () => {
    if (!address) return;
    try {
      setIsLoadingNotifications(true);
      setNotificationsError(null);
      const notifs = await NotificationService.getNotifications(address);
      setNotifications(notifs);

      // Update unread count
      const unread = await NotificationService.getUnreadCount(address);
      setUnreadCount(unread);
    } catch (err: any) {
      setNotificationsError(err?.message || 'Failed to load notifications');
    } finally {
      setIsLoadingNotifications(false);
    }
  };

  useEffect(() => {
    if (address) {
      loadNotifications();
      const id = setInterval(loadNotifications, 10000); // refresh every 10s
      return () => clearInterval(id);
    }
  }, [address]);

  // Close notifications dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (showNotifications && !target.closest('[data-notification-dropdown]')) {
        setShowNotifications(false);
      }
    };

    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showNotifications]);

  // Handle notification actions
  const handleMarkAsRead = async (notificationId: string) => {
    if (!address) return;
    try {
      await NotificationService.markAsRead(notificationId, address);
      // Update local state
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!address) return;
    try {
      await NotificationService.markAllAsRead(address);
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    if (!address) return;
    try {
      await NotificationService.deleteNotification(notificationId, address);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      // Update unread count if deleted notification was unread
      const deletedNotif = notifications.find(n => n.id === notificationId);
      if (deletedNotif && !deletedNotif.read) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  };

  const handleCopyTxHash = (txHash: string) => {
    navigator.clipboard.writeText(txHash);
    setCopiedTx(txHash);
    setTimeout(() => setCopiedTx(null), 2000);
  };

  const handleCopyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopiedTx(address);
      setTimeout(() => setCopiedTx(null), 2000);
    }
  };

  // Calculate real metrics from transactions
  const transactionMetrics = useMemo(() => {
    if (!transactions.length) {
      return {
        thisMonth: 0,
        totalTransactions: 0,
        avgPerDay: 0,
      };
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Filter transactions for current month
    const thisMonthTxns = transactions.filter(tx => {
      const txDate = new Date(tx.created_at);
      return txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
    });

    // Calculate total spent this month (only purchases, not sales)
    const thisMonthTotal = thisMonthTxns
      .filter(tx => address && tx.buyer?.toLowerCase() === address.toLowerCase())
      .reduce((sum, tx) => sum + (tx.amount || 0), 0);

    // Total transactions this month
    const totalThisMonth = thisMonthTxns.length;

    // Average per day (based on days since first transaction this month)
    let avgPerDay = 0;
    if (thisMonthTxns.length > 0) {
      const firstTxThisMonth = new Date(Math.min(...thisMonthTxns.map(tx => new Date(tx.created_at).getTime())));
      const daysDiff = Math.max(1, Math.ceil((now.getTime() - firstTxThisMonth.getTime()) / (1000 * 60 * 60 * 24)));
      avgPerDay = thisMonthTotal / daysDiff;
    }

    return {
      thisMonth: thisMonthTotal,
      totalTransactions: totalThisMonth,
      avgPerDay: avgPerDay,
    };
  }, [transactions, address]);

  return (
    <div className="min-h-screen bg-bg-900 text-text-100">
      {/* Header */}
      <header className="border-b border-surface-600 bg-bg-900/80 backdrop-blur-md sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Dashboard</h1>
              <p className="text-sm text-text-80 mt-1">Welcome back! 👋</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative" data-notification-dropdown>
                <Button
                  variant="outline"
                  size="icon"
                  className="border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600 relative"
                  onClick={() => setShowNotifications(!showNotifications)}
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-danger-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-semibold">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Button>

                {/* Notification Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-96 bg-surface-600 border border-text-80/10 rounded-lg shadow-xl z-50 max-h-96 overflow-hidden">
                    <div className="p-4 border-b border-text-80/10">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">Notifications</h3>
                        <div className="flex items-center gap-2">
                          {unreadCount > 0 && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-xs text-primary-500 hover:text-primary-400"
                              onClick={handleMarkAllAsRead}
                            >
                              Mark all read
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-text-60 hover:text-text-100"
                            onClick={() => setShowNotifications(false)}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div className="max-h-80 overflow-y-auto">
                      {isLoadingNotifications ? (
                        <div className="p-4 text-sm text-text-80">Loading notifications...</div>
                      ) : notificationsError ? (
                        <div className="p-4 text-sm text-danger-500">{notificationsError}</div>
                      ) : notifications.length === 0 ? (
                        <div className="p-4 text-sm text-text-80">No notifications yet.</div>
                      ) : (
                        notifications.map((notification, index) => (
                          <div
                            key={notification.id}
                            className={`p-4 border-b border-text-80/5 hover:bg-bg-800/50 transition-colors ${
                              !notification.read ? 'bg-primary-500/5 border-l-4 border-l-primary-500' : ''
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                                notification.type === 'transaction_success' ? 'bg-success-500/10' :
                                notification.type === 'transaction_failed' ? 'bg-danger-500/10' :
                                notification.type === 'payment_received' ? 'bg-primary-500/10' :
                                'bg-accent-500/10'
                              }`}>
                                {notification.type === 'transaction_success' ? <CheckCircle2 className="w-4 h-4 text-success-500" /> :
                                 notification.type === 'transaction_failed' ? <X className="w-4 h-4 text-danger-500" /> :
                                 notification.type === 'payment_received' ? <TrendingUp className="w-4 h-4 text-primary-500" /> :
                                 <Bell className="w-4 h-4 text-accent-500" />}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2 mb-1">
                                  <h4 className="font-semibold text-sm">{notification.title}</h4>
                                  <div className="flex items-center gap-1 flex-shrink-0">
                                    {!notification.read && (
                                      <button
                                        onClick={() => handleMarkAsRead(notification.id)}
                                        className="text-xs text-primary-500 hover:text-primary-400"
                                      >
                                        <Check className="w-3 h-3" />
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleDeleteNotification(notification.id)}
                                      className="text-xs text-text-60 hover:text-danger-500"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                                <p className="text-sm text-text-80 mb-2">{notification.message}</p>
                                <p className="text-xs text-text-60">{timeAgo(notification.created_at)}</p>

                                {notification.data?.tx_hash && (
                                  <div className="mt-2 flex items-center gap-2">
                                    <button
                                      onClick={() => handleCopyTxHash(notification.data.tx_hash)}
                                      className="text-xs text-text-60 hover:text-primary-500 transition-colors flex items-center gap-1"
                                    >
                                      {copiedTx === notification.data.tx_hash ? (
                                        <>
                                          <CheckCircle2 className="w-3 h-3" />
                                          Copied!
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3 h-3" />
                                          TX Hash
                                        </>
                                      )}
                                    </button>
                                    <a
                                      href={`https://explorer.celo.org/tx/${notification.data.tx_hash}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs text-text-60 hover:text-primary-500 transition-colors flex items-center gap-1"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      View
                                    </a>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
              <Button
                variant="outline"
                size="icon"
                className="border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600"
              >
                <Settings className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Balance Section */}
        <div className="mb-8 animate-fade-in">
          <Card className="bg-gradient-to-br from-primary-500/10 to-accent-500/10 border-primary-500/20 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-primary-500/5 to-accent-500/5 animate-pulse-glow" />
            <CardContent className="p-6 sm:p-8 relative z-10">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <p className="text-sm text-text-80 mb-2">Total Balance</p>
                  {isLoadingBalance ? (
                    <div className="h-12 w-48 bg-surface-600 animate-pulse rounded-md mb-2" />
                  ) : (
                    <h2 className="text-4xl sm:text-5xl font-bold text-gradient">
                      ${cUSDBalance} cUSD
                    </h2>
                  )}
                  {address && (
                    <button
                      onClick={handleCopyAddress}
                      className="text-xs text-text-60 hover:text-primary-500 transition-colors flex items-center gap-1 mt-2"
                    >
                      {copiedTx === address ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          {shortAddress || shortAddr}
                        </>
                      )}
                    </button>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={refreshBalances}
                  disabled={isLoadingBalance}
                  className="border-primary-500/50 hover:bg-primary-500/10"
                >
                  <RefreshCw className={`w-5 h-5 text-primary-500 ${isLoadingBalance ? 'animate-spin' : ''}`} />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-bg-900/50 rounded-lg p-4 backdrop-blur-sm">
                  <p className="text-xs text-text-80 mb-1">cUSD</p>
                  {isLoadingBalance ? (
                    <div className="h-7 w-20 bg-surface-600 animate-pulse rounded" />
                  ) : (
                    <p className="text-xl font-semibold">{cUSDBalance}</p>
                  )}
                </div>
                <div className="bg-bg-900/50 rounded-lg p-4 backdrop-blur-sm">
                  <p className="text-xs text-text-80 mb-1">CELO</p>
                  {isLoadingBalance ? (
                    <div className="h-7 w-20 bg-surface-600 animate-pulse rounded" />
                  ) : (
                    <p className="text-xl font-semibold">{celoBalance}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link href="/send" className="flex-1 min-w-[140px]">
                  <Button className="w-full bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold">
                    <Send className="mr-2 h-4 w-4" />
                    Send
                  </Button>
                </Link>
                <Link href="/request" className="flex-1 min-w-[140px]">
                  <Button
                    variant="outline"
                    className="w-full border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Request
                  </Button>
                </Link>
                <Link href="/airtime" className="flex-1 min-w-[140px]">
                  <Button
                    variant="outline"
                    className="w-full border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600"
                  >
                    <Smartphone className="mr-2 h-4 w-4" />
                    Buy Airtime
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Transactions */}
          <div className="lg:col-span-2 space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 animate-fade-in" style={{ animationDelay: '0.1s' }}>
              <Card className="bg-surface-600 border-text-80/10">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-success-500/10 flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-success-500" />
                    </div>
                    <div>
                      <p className="text-xs text-text-80">This Month</p>
                      <p className="text-lg font-semibold">${transactionMetrics.thisMonth.toFixed(2)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-surface-600 border-text-80/10">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-500/10 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-primary-500" />
                    </div>
                    <div>
                      <p className="text-xs text-text-80">Transactions</p>
                      <p className="text-lg font-semibold">{transactionMetrics.totalTransactions}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-surface-600 border-text-80/10 col-span-2 sm:col-span-1">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-accent-500/10 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-accent-500" />
                    </div>
                    <div>
                      <p className="text-xs text-text-80">Avg/Day</p>
                      <p className="text-lg font-semibold">${transactionMetrics.avgPerDay.toFixed(2)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Transactions */}
            <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <CardHeader className="border-b border-text-80/10">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-semibold">Recent Transactions</CardTitle>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={loadTransactions}
                      disabled={isLoadingTx}
                      className="border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800"
                    >
                      Refresh
                    </Button>
                    <Link href="/transactions">
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800"
                      >
                        View All
                        <ArrowUpRight className="ml-1 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-text-80/10">
                  {isLoadingTx && transactions.length === 0 && (
                    <div className="p-4 text-sm text-text-80">Loading transactions...</div>
                  )}
                  {txError && (
                    <div className="p-4 text-sm text-danger-500">{txError}</div>
                  )}
                  {!isLoadingTx && !txError && transactions.length === 0 && (
                    <div className="p-4 text-sm text-text-80">No transactions yet.</div>
                  )}
                  {transactions.slice(0, 10).map((tx, index) => {
                    const isSent = address && tx.buyer?.toLowerCase() === address.toLowerCase();
                    const counterparty = isSent ? tx.merchant : tx.buyer;
                    const displayCounterparty = counterparty ? formatShort(counterparty) : 'Unknown';
                    const token = tx.token?.toUpperCase?.() || 'cUSD';
                    return (
                      <div
                        key={tx.id}
                        className="p-4 hover:bg-bg-800/50 transition-colors duration-160 animate-fade-in"
                        style={{ animationDelay: `${0.3 + index * 0.03}s` }}
                      >
                        <div className="flex items-start gap-4">
                          <div className={`
                            w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0
                            ${isSent ? 'bg-danger-500/10' : 'bg-success-500/10'}
                          `}>
                            {isSent ? (
                              <ArrowUpRight className={`w-5 h-5 text-danger-500`} />
                            ) : (
                              <ArrowDownLeft className={`w-5 h-5 text-success-500`} />
                            )}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <div>
                                <p className="font-semibold">{displayCounterparty}</p>
                                <p className="text-xs text-text-80">{timeAgo(tx.created_at)}</p>
                              </div>
                              <p className={`font-semibold whitespace-nowrap ${
                                isSent ? 'text-danger-500' : 'text-success-500'
                              }`}>
                                {isSent ? '-' : '+'}{tx.amount?.toFixed?.(2) ?? tx.amount} {token}
                              </p>
                            </div>
                            
                            <div className="flex items-center gap-2 mt-2">
                              <button
                                onClick={() => handleCopyTxHash(tx.tx_hash)}
                                className="text-xs text-text-60 hover:text-primary-500 transition-colors flex items-center gap-1"
                              >
                                {copiedTx === tx.tx_hash ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3" />
                                    Copied!
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    {formatShort(tx.tx_hash)}
                                  </>
                                )}
                              </button>
                              <a
                                href={`https://explorer.celo.org/tx/${tx.tx_hash}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-text-60 hover:text-primary-500 transition-colors flex items-center gap-1"
                              >
                                <ExternalLink className="w-3 h-3" />
                                View
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Nearby Merchants */}
          <div className="space-y-6">
            {/* Search */}
            <div className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-60" />
                <input
                  type="text"
                  placeholder="Search merchants..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-md bg-surface-600 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all duration-160"
                />
              </div>
            </div>

            {/* Nearby Merchants */
            }
            <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <CardHeader className="border-b border-text-80/10">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-primary-500" />
                    Nearby Merchants
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={loadProducts}
                      disabled={isLoadingProducts}
                      className="h-8 w-8 border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800"
                    >
                      <RefreshCw className={`w-4 h-4 ${isLoadingProducts ? 'animate-spin' : ''}`} />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800"
                    >
                      <Filter className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-text-80/10">
                  {isLoadingProducts && products.length === 0 && (
                    <div className="p-4 text-sm text-text-80">Loading merchants...</div>
                  )}
                  {productsError && (
                    <div className="p-4 text-sm text-danger-500">{productsError}</div>
                  )}
                  {!isLoadingProducts && !productsError && products.length === 0 && (
                    <div className="p-4 text-sm text-text-80">No merchants found.</div>
                  )}
                  {products
                    .filter((p) => {
                      const q = searchQuery.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        p.name.toLowerCase().includes(q) ||
                        p.category.toLowerCase().includes(q)
                      );
                    })
                    .slice(0, 10)
                    .map((p, index) => {
                      const priceLabel = p.pricing_type === 'per-minute'
                        ? `$${p.price.toFixed(2)}/min`
                        : p.pricing_type === 'per-hour'
                        ? `$${p.price.toFixed(2)}/hr`
                        : `$${p.price.toFixed(2)}`;
                      return (
                        <div
                          key={p.id}
                          className="p-4 hover:bg-bg-800/50 transition-colors duration-160 cursor-pointer animate-fade-in"
                          style={{ animationDelay: `${0.3 + index * 0.05}s` }}
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-lg bg-primary-500/10 flex items-center justify-center flex-shrink-0">
                              <Store className="w-5 h-5 text-primary-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <div>
                                  <p className="font-semibold">{p.name}</p>
                                  <p className="text-xs text-text-80">{p.category}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-xs text-text-60">{timeAgo(p.created_at)}</p>
                                  {typeof p.total_sessions === 'number' && (
                                    <p className="text-xs text-success-500">{p.total_sessions} sessions</p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center justify-between mt-2">
                                <p className="text-xs text-text-80">{priceLabel}</p>
                                <Button
                                  size="sm"
                                  className="h-7 text-xs bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900"
                                >
                                  Start Session
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions Card */}
            <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link href="/transactions">
                  <Button
                    variant="outline"
                    className="w-full justify-start border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800"
                  >
                    <Clock className="mr-2 h-4 w-4" />
                    Transaction History
                  </Button>
                </Link>
                <Link href="/settings">
                  <Button
                    variant="outline"
                    className="w-full justify-start border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    Account Settings
                  </Button>
                </Link>
                <Link href="/">
                  <Button
                    variant="outline"
                    className="w-full justify-start border-text-80/20 hover:border-danger-500/50 hover:bg-bg-800 text-danger-500"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign Out
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UserDashboard() {
  return (
    <ProtectedRoute requireProfile={true} allowedRoles={['user']}>
      <UserDashboardContent />
    </ProtectedRoute>
  );
}

