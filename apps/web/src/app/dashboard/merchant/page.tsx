'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  DollarSign,
  Users,
  Package,
  Plus,
  MoreVertical,
  Download,
  Settings,
  Bell,
  Eye,
  Edit,
  Trash2,
  Clock,
  CheckCircle2,
  Activity,
  BarChart3,
  ArrowUpRight,
  Store,
  Zap,
  Calendar,
  RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMerchantEscrow } from '@/hooks/useMerchantEscrow';
import { useWallet } from '@/hooks/useWallet';
import { useProducts } from '@/hooks/useProducts';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { TransactionService } from '@/lib/supabase';

// Mock data (chart & lists remain placeholder until backend/indexer integration)

const mockRevenueData = [
  { day: 'Mon', amount: 35 },
  { day: 'Tue', amount: 42 },
  { day: 'Wed', amount: 38 },
  { day: 'Thu', amount: 51 },
  { day: 'Fri', amount: 45 },
  { day: 'Sat', amount: 48 },
  { day: 'Sun', amount: 29 }
];

const mockProducts = [
  {
    id: '1',
    name: 'Coffee Service',
    description: 'Premium coffee per minute',
    pricePerMinute: 0.05,
    priceType: 'per-minute',
    status: 'active',
    totalSessions: 127,
    totalRevenue: 89.50
  },
  {
    id: '2',
    name: 'Consultation Service',
    description: 'Expert business consultation',
    pricePerHour: 25.00,
    priceType: 'per-hour',
    status: 'active',
    totalSessions: 45,
    totalRevenue: 1125.00
  },
  {
    id: '3',
    name: 'Design Service',
    description: 'Professional graphic design',
    priceFixed: 150.00,
    priceType: 'fixed',
    status: 'inactive',
    totalSessions: 12,
    totalRevenue: 1800.00
  }
];

function MerchantDashboardContent() {
  const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'week' | 'month'>('week');
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isLoadingRevenue, setIsLoadingRevenue] = useState(false);
  const [merchantStats, setMerchantStats] = useState({
    totalEarnings: 0,
    escrowBalance: 0,
    isLoading: false
  });
  const { address, cUSDBalance } = useWallet();
  const {
    merchantName,
    isRegistered,
    totalEarnings,
    escrowBalance,
    isLoading: escrowLoading,
    refetchMerchant,
    refetchBalance,
  } = useMerchantEscrow();
  const { products, isLoading: isLoadingProducts, reload: reloadProducts } = useProducts();

  // Fetch real transaction data for revenue calculation
  useEffect(() => {
    const fetchTransactions = async () => {
      if (!address) return;

      setIsLoadingRevenue(true);
      setMerchantStats(prev => ({ ...prev, isLoading: true }));

      try {
        const txns = await TransactionService.getTransactions(undefined, address);
        setTransactions(txns);

        // Calculate merchant stats from transactions
        const completedTxns = txns.filter(tx => tx.status === 'completed');
        const totalEarnings = completedTxns.reduce((sum, tx) => sum + tx.amount, 0);

        // For now, escrow balance equals total earnings (since direct payments go to merchants)
        // In a real escrow system, this would be different
        const escrowBalance = totalEarnings;

        setMerchantStats({
          totalEarnings,
          escrowBalance,
          isLoading: false
        });

      } catch (error) {
        console.error('Failed to fetch transactions:', error);
        setMerchantStats(prev => ({ ...prev, isLoading: false }));
      } finally {
        setIsLoadingRevenue(false);
      }
    };

    fetchTransactions();
  }, [address]);

  // Calculate real revenue data based on selected period
  const revenueData = useMemo(() => {
    if (!transactions.length) return mockRevenueData; // Fallback to mock data if no transactions

    const now = new Date();
    const periodStart = new Date();

    // Set period start date based on selection
    switch (selectedPeriod) {
      case 'today':
        periodStart.setHours(0, 0, 0, 0);
        break;
      case 'week':
        periodStart.setDate(now.getDate() - 7);
        break;
      case 'month':
        periodStart.setMonth(now.getMonth() - 1);
        break;
    }

    // Filter transactions by period and completed status
    const periodTransactions = transactions.filter(tx =>
      tx.status === 'completed' &&
      new Date(tx.created_at) >= periodStart
    );

    if (selectedPeriod === 'today') {
      // For today, show hourly data (mock for now since we don't have hourly data)
      return mockRevenueData.map(item => ({
        ...item,
        amount: periodTransactions.length > 0
          ? Math.round(periodTransactions.reduce((sum, tx) => sum + tx.amount, 0) / 7)
          : item.amount
      }));
    } else {
      // For week/month, group by day
      const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayAmounts: { [key: string]: number } = {};

      periodTransactions.forEach(tx => {
        const date = new Date(tx.created_at);
        const dayName = daysOfWeek[date.getDay()];
        dayAmounts[dayName] = (dayAmounts[dayName] || 0) + tx.amount;
      });

      return daysOfWeek.map(day => ({
        day,
        amount: Math.round(dayAmounts[day] || 0)
      }));
    }
  }, [transactions, selectedPeriod]);

  // Calculate total revenue for the selected period
  const totalRevenue = useMemo(() => {
    return revenueData.reduce((sum, d) => sum + d.amount, 0);
  }, [revenueData]);

  const maxRevenue = Math.max(...revenueData.map(d => d.amount), 1); // Minimum of 1 to avoid division by zero

  // Export functionality
  const handleExportData = () => {
    const exportData = {
      merchantInfo: {
        address: address || '',
        totalEarnings: merchantStats.totalEarnings,
        escrowBalance: merchantStats.escrowBalance,
        totalProducts: products.length,
        activeProducts: products.filter(p => p.status === 'active').length,
        totalSessions: products.reduce((sum, p) => sum + (p.totalSessions || 0), 0),
        exportDate: new Date().toISOString()
      },
      products: products.map(p => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.price,
        pricingType: p.pricingType,
        category: p.category,
        status: p.status,
        totalSessions: p.totalSessions || 0,
        revenue: p.revenue || 0,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt
      })),
      transactions: transactions.map(tx => ({
        id: tx.id,
        buyer: tx.buyer,
        merchant: tx.merchant,
        productId: tx.product_id,
        amount: tx.amount,
        token: tx.token,
        txHash: tx.tx_hash,
        status: tx.status,
        createdAt: tx.created_at
      })),
      revenue: revenueData.map(d => ({
        day: d.day,
        amount: d.amount
      }))
    };

    // Convert to CSV format
    const csvContent = generateMerchantCSV(exportData);

    // Download the file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `koboflow-merchant-data-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Generate CSV content for merchant data
  const generateMerchantCSV = (data: any) => {
    let csv = 'KoboFlow Merchant Data Export\n';
    csv += `Export Date: ${data.merchantInfo.exportDate}\n\n`;

    // Merchant Info Section
    csv += '=== MERCHANT INFO ===\n';
    csv += `Address,${data.merchantInfo.address}\n`;
    csv += `Total Earnings,${data.merchantInfo.totalEarnings}\n`;
    csv += `Escrow Balance,${data.merchantInfo.escrowBalance}\n`;
    csv += `Total Products,${data.merchantInfo.totalProducts}\n`;
    csv += `Active Products,${data.merchantInfo.activeProducts}\n`;
    csv += `Total Sessions,${data.merchantInfo.totalSessions}\n\n`;

    // Products Section
    csv += '=== PRODUCTS ===\n';
    if (data.products.length > 0) {
      csv += 'ID,Name,Description,Price,Pricing Type,Category,Status,Sessions,Revenue,Created,Updated\n';
      data.products.forEach((p: any) => {
        csv += `"${p.id}","${p.name}","${p.description}",${p.price},"${p.pricingType}","${p.category}","${p.status}",${p.totalSessions},${p.revenue},"${p.createdAt}","${p.updatedAt}"\n`;
      });
    } else {
      csv += 'No products found\n';
    }
    csv += '\n';

    // Transactions Section
    csv += '=== TRANSACTIONS ===\n';
    if (data.transactions.length > 0) {
      csv += 'ID,Buyer,Merchant,Product ID,Amount,Token,TX Hash,Status,Created\n';
      data.transactions.forEach((tx: any) => {
        csv += `"${tx.id}","${tx.buyer}","${tx.merchant}","${tx.productId}",${tx.amount},"${tx.token}","${tx.txHash}","${tx.status}","${tx.createdAt}"\n`;
      });
    } else {
      csv += 'No transactions found\n';
    }
    csv += '\n';

    // Revenue Section
    csv += '=== REVENUE DATA ===\n';
    if (data.revenue.length > 0) {
      csv += 'Day,Amount\n';
      data.revenue.forEach((r: any) => {
        csv += `"${r.day}",${r.amount}\n`;
      });
    } else {
      csv += 'No revenue data found\n';
    }

    return csv;
  };

  return (
    <div className="min-h-screen bg-bg-900 text-text-100">
      {/* Header */}
      <header className="border-b border-surface-600 bg-bg-900/80 backdrop-blur-md sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Store className="w-8 h-8 text-primary-500" />
              <div>
                <h1 className="text-xl font-semibold text-text-100">Merchant Dashboard</h1>
                <p className="text-sm text-text-80">
                  {merchantName ? `Welcome back, ${merchantName}` : 'Manage your services and earnings'}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => reloadProducts()}
                disabled={isLoadingProducts}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingProducts ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportData}
                disabled={isLoadingProducts || isLoadingRevenue}
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
              <Link href="/settings">
                <Button variant="outline" size="sm">
                  <Settings className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-surface-600 border-text-80/10 animate-fade-in">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-text-80">Total Earnings</p>
                  <p className="text-2xl font-bold text-primary-400">
                    ${merchantStats.totalEarnings.toFixed(2)}
                  </p>
                </div>
                <DollarSign className="w-8 h-8 text-primary-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-text-80">Escrow Balance</p>
                  <p className="text-2xl font-bold text-green-400">
                    ${merchantStats.escrowBalance.toFixed(2)}
                  </p>
                  <p className="text-xs text-text-60 mt-1">
                    Marketplace earnings
                  </p>
                </div>
                <Activity className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-text-80">Wallet Balance</p>
                  <p className="text-2xl font-bold text-blue-400">
                    ${cUSDBalance}
                  </p>
                  <p className="text-xs text-text-60 mt-1">
                    Total cUSD in wallet
                  </p>
                </div>
                <DollarSign className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-text-80">Active Products</p>
                  <p className="text-2xl font-bold text-blue-400">
                    {products.filter(p => p.status === 'active').length}
                  </p>
                </div>
                <Package className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.4s' }}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-text-80">Total Sessions</p>
                  <p className="text-2xl font-bold text-purple-400">
                    {products.reduce((sum, p) => sum + (p.totalSessions || 0), 0)}
                  </p>
                </div>
                <Users className="w-8 h-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Revenue & Products */}
          <div className="lg:col-span-2 space-y-6">
            {/* Revenue Chart */}
            <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.1s' }} data-revenue-chart>
              <CardHeader className="border-b border-text-80/10">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-semibold">Revenue Overview</CardTitle>
                  <div className="flex gap-2">
                    {(['today', 'week', 'month'] as const).map((period) => (
                      <button
                        key={period}
                        onClick={() => setSelectedPeriod(period)}
                        className={`
                          px-3 py-1 text-xs rounded-md transition-all duration-160
                          ${selectedPeriod === period
                            ? 'bg-primary-500 text-bg-900 font-semibold'
                            : 'bg-bg-800 text-text-80 hover:bg-bg-700'
                          }
                        `}
                      >
                        {period === 'today' ? 'Today' : period === 'week' ? 'Week' : 'Month'}
                      </button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {isLoadingRevenue ? (
                  <div className="flex items-center justify-center h-48">
                    <RefreshCw className="w-6 h-6 animate-spin text-primary-500" />
                    <span className="ml-2 text-text-80">Loading revenue data...</span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-end justify-between gap-2 h-48">
                      {revenueData.map((data, index) => (
                        <div key={data.day} className="flex-1 flex flex-col items-center gap-2">
                          <div className="relative w-full flex items-end justify-center h-full">
                            <div
                              className="w-full bg-gradient-to-t from-primary-500 to-primary-400 rounded-t-md transition-all duration-300 hover:from-primary-400 hover:to-primary-500 cursor-pointer"
                              style={{ height: `${(data.amount / maxRevenue) * 100}%` }}
                              title={`$${data.amount}`}
                            />
                          </div>
                          <span className="text-xs text-text-80">{data.day}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-6 flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-primary-500" />
                        <span className="text-text-80">Daily Revenue</span>
                      </div>
                      <span className="font-semibold">
                        Total: ${totalRevenue.toFixed(2)}
                      </span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Products/Services */}
            <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <CardHeader className="border-b border-text-80/10">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-semibold">Your Products & Services</CardTitle>
                  <Link href="/products/create">
                    <Button size="sm" className="bg-primary-500 hover:bg-primary-600">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Product
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {isLoadingProducts ? (
                  <div className="flex items-center justify-center py-12">
                    <RefreshCw className="w-6 h-6 animate-spin text-primary-500" />
                  </div>
                ) : products.length === 0 ? (
                  <div className="text-center py-12">
                    <Package className="w-12 h-12 text-text-60 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-text-100 mb-2">No products yet</h3>
                    <p className="text-text-80 mb-4">Create your first product to start earning</p>
                    <Link href="/products/create">
                      <Button className="bg-primary-500 hover:bg-primary-600">
                        <Plus className="w-4 h-4 mr-2" />
                        Create Product
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {products.map((product, index) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between p-4 rounded-lg bg-bg-800 border border-text-80/10 animate-fade-in"
                        style={{ animationDelay: `${index * 0.05}s` }}
                      >
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 rounded-lg bg-primary-500/10 flex items-center justify-center">
                            <Package className="w-6 h-6 text-primary-500" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-text-100">{product.name}</h4>
                            <p className="text-sm text-text-80">{product.description}</p>
                            <div className="flex items-center gap-4 mt-1">
                              <span className="text-sm text-primary-400">
                                {product.pricingType === 'fixed'
                                  ? `$${product.price.toFixed(2)}`
                                  : product.pricingType === 'per-minute'
                                    ? `$${(product.price * 60).toFixed(2)}/hour`
                                    : `$${product.price.toFixed(2)}/hour`
                                }
                              </span>
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                product.status === 'active'
                                  ? 'bg-green-500/10 text-green-400'
                                  : 'bg-red-500/10 text-red-400'
                              }`}>
                                {product.status}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Link href={`/products/${product.id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Link href={`/products/${product.id}/edit`}>
                            <Button variant="ghost" size="sm">
                              <Edit className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Activity & Actions */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <CardHeader className="border-b border-text-80/10">
                <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-3">
                <Link href="/products/create">
                  <Button className="w-full justify-start bg-primary-500 hover:bg-primary-600">
                    <Plus className="w-4 h-4 mr-2" />
                    Create New Product
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => {
                    // Scroll to revenue chart
                    document.querySelector('[data-revenue-chart]')?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center'
                    });
                  }}
                >
                  <BarChart3 className="w-4 h-4 mr-2" />
                  View Analytics
                </Button>
                <Link href="/transactions">
                  <Button variant="outline" className="w-full justify-start">
                    <Users className="w-4 h-4 mr-2" />
                    View Transactions
                  </Button>
                </Link>
                <Link href="/products">
                  <Button variant="outline" className="w-full justify-start">
                    <Package className="w-4 h-4 mr-2" />
                    Manage Products
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card className="bg-surface-600 border-text-80/10 animate-fade-in" style={{ animationDelay: '0.4s' }}>
              <CardHeader className="border-b border-text-80/10">
                <CardTitle className="text-lg font-semibold">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-text-100">Payment received</p>
                      <p className="text-xs text-text-80">2 minutes ago</p>
                    </div>
                    <span className="text-sm font-semibold text-green-400">+$5.00</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center">
                      <Users className="w-4 h-4 text-blue-500" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-text-100">New customer</p>
                      <p className="text-xs text-text-80">1 hour ago</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center">
                      <Package className="w-4 h-4 text-purple-500" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-text-100">Product created</p>
                      <p className="text-xs text-text-80">3 hours ago</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function MerchantDashboard() {
  return (
    <ProtectedRoute requireProfile={true} allowedRoles={['merchant']}>
      <MerchantDashboardContent />
    </ProtectedRoute>
  );
}