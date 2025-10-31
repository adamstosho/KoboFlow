'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft,
  Search,
  Filter,
  Download,
  Calendar,
  ArrowUpRight,
  ArrowDownLeft,
  Copy,
  ExternalLink,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useWallet } from '@/hooks/useWallet';
import { getContractAddresses } from '@/lib/contracts';

type TransactionType = 'sent' | 'received' | 'session';
type TransactionStatus = 'completed' | 'pending' | 'failed';

interface Transaction {
  id: string;
  type: TransactionType;
  merchant: string;
  amount: number;
  currency: string;
  timestamp: string;
  date: string;
  status: TransactionStatus;
  txHash: string;
  note?: string;
}

// Helper for short address
const shortAddr = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

export default function TransactionsPage() {
  const { address, chain } = useWallet();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txs, setTxs] = useState<Transaction[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<TransactionType | 'all'>('all');
  const [copiedTx, setCopiedTx] = useState<string | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Fetch real cUSD transfers using Blockscout on Celo Sepolia
  useEffect(() => {
    const fetchTxs = async () => {
      if (!address || !chain) return;
      setIsLoading(true);
      setError(null);
      try {
        const contracts = getContractAddresses(chain.id);
        const apiBase = chain.id === 11142220
          ? 'https://celo-sepolia.blockscout.com'
          : chain.id === 44787
          ? 'https://explorer.celo.org/alfajores'
          : 'https://explorer.celo.org/mainnet';

        // Blockscout API: ERC-20 token txs for cUSD
        const url = `${apiBase}/api?module=account&action=tokentx&address=${address}&contractaddress=${contracts.cUSD}&sort=desc`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.status !== '1' && data.result?.length === 0) {
          setTxs([]);
          setIsLoading(false);
          return;
        }
        const result: any[] = data.result || [];
        const mapped: Transaction[] = result.map((r) => {
          const decimals = Number(r.tokenDecimal || 18);
          const amount = Number(r.value) / 10 ** decimals;
          const isSent = r.from?.toLowerCase() === address.toLowerCase();
          const type: TransactionType = isSent ? 'sent' : 'received';
          const ts = new Date(Number(r.timeStamp) * 1000);
          const date = ts.toISOString().slice(0, 10);
          const merchant = isSent ? (r.to ? shortAddr(r.to) : 'Unknown') : (r.from ? shortAddr(r.from) : 'Unknown');
          const status: TransactionStatus = 'completed';
          return {
            id: r.hash,
            type,
            merchant,
            amount,
            currency: 'cUSD',
            timestamp: ts.toLocaleString(),
            date,
            status,
            txHash: r.hash,
          };
        });
        setTxs(mapped);
      } catch (e: any) {
        setError('Failed to load transactions');
      } finally {
        setIsLoading(false);
      }
    };
    fetchTxs();
  }, [address, chain]);

  // Filter transactions
  const filteredTransactions = txs.filter((tx) => {
    const matchesSearch = tx.merchant.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         tx.txHash.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterType === 'all' || tx.type === filterType;
    return matchesSearch && matchesFilter;
  });

  // Pagination
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedTransactions = filteredTransactions.slice(startIndex, startIndex + itemsPerPage);

  // Export transactions to CSV
  const handleExportTransactions = () => {
    if (txs.length === 0) return;

    // Use filtered transactions if there's a search/filter, otherwise use all transactions
    const transactionsToExport = searchQuery || filterType !== 'all' ? filteredTransactions : txs;

    // Generate CSV content
    const csvContent = generateTransactionsCSV(transactionsToExport);

    // Create and download the file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `koboflow-transactions-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Generate CSV content for transactions
  const generateTransactionsCSV = (transactions: Transaction[]) => {
    let csv = 'KoboFlow Transaction History Export\n';
    csv += `Export Date: ${new Date().toISOString()}\n`;
    csv += `Total Transactions: ${transactions.length}\n\n`;

    // Add summary stats
    const sentTxs = transactions.filter(tx => tx.type === 'sent');
    const receivedTxs = transactions.filter(tx => tx.type === 'received');
    const totalSent = sentTxs.reduce((sum, tx) => sum + tx.amount, 0);
    const totalReceived = receivedTxs.reduce((sum, tx) => sum + tx.amount, 0);

    csv += '=== SUMMARY ===\n';
    csv += `Sent Transactions,${sentTxs.length}\n`;
    csv += `Received Transactions,${receivedTxs.length}\n`;
    csv += `Total Sent (cUSD),${totalSent.toFixed(2)}\n`;
    csv += `Total Received (cUSD),${totalReceived.toFixed(2)}\n`;
    csv += `Net Balance (cUSD),${(totalReceived - totalSent).toFixed(2)}\n\n`;

    // Add transaction details
    csv += '=== TRANSACTION DETAILS ===\n';
    csv += 'ID,Type,Merchant,Amount,Currency,Date,Time,Status,TX Hash\n';

    transactions.forEach(tx => {
      csv += `"${tx.id}","${tx.type}","${tx.merchant}",${tx.amount},"${tx.currency}","${tx.date}","${tx.timestamp}","${tx.status}","${tx.txHash}"\n`;
    });

    return csv;
  };

  const handleCopyTxHash = (txHash: string) => {
    navigator.clipboard.writeText(txHash);
    setCopiedTx(txHash);
    setTimeout(() => setCopiedTx(null), 2000);
  };

  const handleViewDetails = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
  };

  const handleCloseDetails = () => {
    setSelectedTransaction(null);
  };

  // Calculate totals
  const totalSent = txs
    .filter(tx => tx.type === 'sent' || tx.type === 'session')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const totalReceived = txs
    .filter(tx => tx.type === 'received')
    .reduce((sum, tx) => sum + tx.amount, 0);

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold mb-2">
                Transaction <span className="text-gradient">History</span>
              </h1>
              <p className="text-text-80">View all your payments and receipts</p>
            </div>
            <Button
              onClick={handleExportTransactions}
              disabled={isLoading || txs.length === 0}
              className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 animate-fade-in">
          <Card className="bg-surface-600 border-text-80/10">
            <CardContent className="p-6">
              <p className="text-sm text-text-80 mb-1">Total Transactions</p>
              <p className="text-3xl font-bold text-primary-500">{isLoading ? '—' : txs.length}</p>
            </CardContent>
          </Card>
          <Card className="bg-surface-600 border-text-80/10">
            <CardContent className="p-6">
              <p className="text-sm text-text-80 mb-1">Total Sent</p>
              <p className="text-3xl font-bold text-danger-500">${isLoading ? '—' : totalSent.toFixed(2)}</p>
            </CardContent>
          </Card>
          <Card className="bg-surface-600 border-text-80/10">
            <CardContent className="p-6">
              <p className="text-sm text-text-80 mb-1">Total Received</p>
              <p className="text-3xl font-bold text-success-500">${isLoading ? '—' : totalReceived.toFixed(2)}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="bg-surface-600 border-text-80/10 mb-6 animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-60" />
                <input
                  type="text"
                  placeholder="Search transactions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all duration-160"
                />
              </div>

              {/* Filter Buttons */}
              <div className="flex gap-2">
                {[
                  { value: 'all', label: 'All' },
                  { value: 'sent', label: 'Sent' },
                  { value: 'received', label: 'Received' },
                  { value: 'session', label: 'Sessions' }
                ].map((filter) => (
                  <button
                    key={filter.value}
                    onClick={() => setFilterType(filter.value as typeof filterType)}
                    className={`
                      px-4 py-2 rounded-md text-sm font-semibold transition-all duration-160
                      ${filterType === filter.value
                        ? 'bg-primary-500 text-bg-900'
                        : 'bg-bg-800 text-text-80 hover:bg-bg-700'
                      }
                    `}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transactions List */}
        <Card className="bg-surface-600 border-text-80/10 mb-6 animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <CardHeader className="border-b border-text-80/10">
            <CardTitle className="text-xl font-semibold">
              {filteredTransactions.length} Transaction{filteredTransactions.length !== 1 ? 's' : ''}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-12 text-center text-text-80">Loading transactions...</div>
            ) : error ? (
              <div className="p-12 text-center text-danger-500">{error}</div>
            ) : paginatedTransactions.length > 0 ? (
              <div className="divide-y divide-text-80/10">
                {paginatedTransactions.map((tx, index) => (
                  <div
                    key={tx.id}
                    className="p-4 hover:bg-bg-800/50 transition-colors duration-160 animate-fade-in"
                    style={{ animationDelay: `${0.3 + index * 0.05}s` }}
                  >
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div className={`
                        w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0
                        ${tx.type === 'sent' || tx.type === 'session'
                          ? 'bg-danger-500/10' 
                          : 'bg-success-500/10'
                        }
                      `}>
                        {tx.type === 'sent' || tx.type === 'session' ? (
                          <ArrowUpRight className="w-6 h-6 text-danger-500" />
                        ) : (
                          <ArrowDownLeft className="w-6 h-6 text-success-500" />
                        )}
                      </div>
                      
                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-semibold">{tx.merchant}</p>
                              {tx.type === 'session' && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-accent-500/20 text-accent-500">
                                  Session
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-text-80">{tx.timestamp}</p>
                            {tx.note && (
                              <p className="text-xs text-text-60 italic mt-1">"{tx.note}"</p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className={`font-semibold whitespace-nowrap text-lg ${
                              tx.type === 'sent' || tx.type === 'session' ? 'text-danger-500' : 'text-success-500'
                            }`}>
                              {tx.type === 'sent' || tx.type === 'session' ? '-' : '+'}{tx.amount.toFixed(2)} {tx.currency}
                            </p>
                            <span className={`
                              text-xs px-2 py-0.5 rounded-full
                              ${tx.status === 'completed' ? 'bg-success-500/20 text-success-500' : ''}
                              ${tx.status === 'pending' ? 'bg-accent-500/20 text-accent-500' : ''}
                              ${tx.status === 'failed' ? 'bg-danger-500/20 text-danger-500' : ''}
                            `}>
                              {tx.status}
                            </span>
                          </div>
                        </div>
                        
                        {/* Actions */}
                        <div className="flex flex-wrap items-center gap-3 mt-3">
                          <button
                            onClick={() => handleCopyTxHash(tx.txHash)}
                            className="text-xs text-text-60 hover:text-primary-500 transition-colors flex items-center gap-1"
                          >
                            {copiedTx === tx.txHash ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                {tx.txHash.slice(0, 10)}...{tx.txHash.slice(-8)}
                              </>
                            )}
                          </button>
                          <a
                            href={`https://celo-sepolia.blockscout.com/tx/${tx.txHash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-text-60 hover:text-primary-500 transition-colors flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Explorer
                          </a>
                          <button
                            onClick={() => handleViewDetails(tx)}
                            className="text-xs text-text-60 hover:text-primary-500 transition-colors flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            Details
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center text-text-60">
                <p>No transactions found</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <p className="text-sm text-text-80">
              Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredTransactions.length)} of {filteredTransactions.length}
            </p>
            <div className="flex gap-2">
              <Button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                variant="outline"
                size="sm"
                className="border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`
                      w-8 h-8 rounded-md text-sm font-semibold transition-all duration-160
                      ${currentPage === page
                        ? 'bg-primary-500 text-bg-900'
                        : 'bg-surface-600 text-text-80 hover:bg-bg-700'
                      }
                    `}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <Button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                variant="outline"
                size="sm"
                className="border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Transaction Details Modal */}
        {selectedTransaction && (
          <div className="fixed inset-0 bg-bg-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
            <Card className="bg-surface-600 border-text-80/10 max-w-lg w-full animate-slide-up">
              <CardHeader className="border-b border-text-80/10">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    Transaction Details
                  </CardTitle>
                  <button
                    onClick={handleCloseDetails}
                    className="p-2 rounded-md hover:bg-bg-800 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                {/* Type & Status */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`
                      w-10 h-10 rounded-full flex items-center justify-center
                      ${selectedTransaction.type === 'sent' || selectedTransaction.type === 'session'
                        ? 'bg-danger-500/10' 
                        : 'bg-success-500/10'
                      }
                    `}>
                      {selectedTransaction.type === 'sent' || selectedTransaction.type === 'session' ? (
                        <ArrowUpRight className="w-5 h-5 text-danger-500" />
                      ) : (
                        <ArrowDownLeft className="w-5 h-5 text-success-500" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold capitalize">{selectedTransaction.type}</p>
                      <p className="text-xs text-text-80">{selectedTransaction.timestamp}</p>
                    </div>
                  </div>
                  <span className={`
                    text-xs px-3 py-1 rounded-full font-semibold
                    ${selectedTransaction.status === 'completed' ? 'bg-success-500/20 text-success-500' : ''}
                  `}>
                    {selectedTransaction.status}
                  </span>
                </div>

                {/* Amount */}
                <div className="p-4 rounded-md bg-gradient-to-br from-primary-500/10 to-accent-500/10 border border-primary-500/20 text-center">
                  <p className="text-sm text-text-80 mb-1">Amount</p>
                  <p className={`text-4xl font-bold ${
                    selectedTransaction.type === 'sent' || selectedTransaction.type === 'session' 
                      ? 'text-danger-500' 
                      : 'text-success-500'
                  }`}>
                    {selectedTransaction.type === 'sent' || selectedTransaction.type === 'session' ? '-' : '+'}
                    {selectedTransaction.amount.toFixed(2)} {selectedTransaction.currency}
                  </p>
                </div>

                {/* Details */}
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-text-80">Merchant/Recipient</span>
                    <span className="font-semibold">{selectedTransaction.merchant}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-80">Date</span>
                    <span className="font-semibold">{selectedTransaction.date}</span>
                  </div>
                  {selectedTransaction.note && (
                    <div className="flex justify-between">
                      <span className="text-text-80">Note</span>
                      <span className="font-semibold italic">"{selectedTransaction.note}"</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-text-80/10">
                    <p className="text-text-80 mb-2">Transaction Hash</p>
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-text-60 break-all flex-1">{selectedTransaction.txHash}</p>
                      <button
                        onClick={() => handleCopyTxHash(selectedTransaction.txHash)}
                        className="p-2 rounded-md hover:bg-bg-800 transition-colors flex-shrink-0"
                      >
                        {copiedTx === selectedTransaction.txHash ? (
                          <CheckCircle2 className="w-4 h-4 text-success-500" />
                        ) : (
                          <Copy className="w-4 h-4 text-text-60" />
                        )}
                      </button>
                      <a
                        href={`https://explorer.celo.org/tx/${selectedTransaction.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-md hover:bg-bg-800 transition-colors flex-shrink-0"
                      >
                        <ExternalLink className="w-4 h-4 text-text-60" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleCloseDetails}
                    variant="outline"
                    className="flex-1 border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800"
                  >
                    Close
                  </Button>
                  <Button
                    className="flex-1 bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download Receipt
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

