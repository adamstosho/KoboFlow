'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCatalog } from '@/hooks/useCatalog';
import { useWallet } from '@/hooks/useWallet';
import { useRelayer } from '@/hooks/useRelayer';
import {
  Search,
  Filter,
  DollarSign,
  Users,
  Clock,
  ShoppingCart,
  Package,
  Star,
  TrendingUp
} from 'lucide-react';

export default function ExplorePage() {
  const { address, isConnected } = useWallet();
  const { products, isLoading, error: catalogError, reload } = useCatalog();
  const { payMerchant, cUSD, error: relayerError } = useRelayer();

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'recent'>('recent');
  const [processingProducts, setProcessingProducts] = useState<Set<string>>(new Set());
  const [processingProduct, setProcessingProduct] = useState<string | null>(null);

  const categories = ['All', 'General', 'Food & Beverage', 'Retail', 'Services', 'Digital Goods', 'Entertainment', 'Education', 'Other'];

  const filteredProducts = useMemo(() => {
    let filtered = products.filter(product => product.status === 'active');
    
    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Filter by category
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(product => product.category === selectedCategory);
    }
    
    // Sort products
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'price':
          return a.price - b.price;
        case 'recent':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
    
    return filtered;
  }, [products, searchTerm, selectedCategory, sortBy]);

  const handleBuy = async (product: any) => {
    console.log('🛒 handleBuy called for product:', product.id, product.name);

    // Early validation checks
    if (!isConnected) {
      console.log('❌ Not connected');
      alert('Please connect your wallet first');
      return;
    }

    // Prevent merchants from buying their own products
    if (address && product.owner.toLowerCase() === address.toLowerCase()) {
      console.log('❌ Cannot buy own product');
      alert('You cannot purchase your own products');
      return;
    }

    console.log('✅ Starting purchase for product:', product.id);
    // Set this specific product as processing
    setProcessingProduct(product.id);

    try {
      console.log('🚀 Making direct payment...');
      await payMerchant({
        merchant: product.owner as `0x${string}`,
        amount: String(product.price),
      });
      console.log('🎉 Payment successful!');
      alert('Payment completed successfully!');
    } catch (e: any) {
      console.error('❌ Payment failed:', e);
      alert(e?.message || 'Payment failed');
    } finally {
      // Clear processing state for this product
      setProcessingProduct(null);
    }
  };

  // Prevent hydration mismatch by not rendering wallet-dependent content until mounted
  if (!mounted) {
    return (
      <div className="min-h-screen bg-bg-900">
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">
            Explore <span className="text-gradient">Products</span>
          </h1>
          <p className="text-text-80">Discover amazing products and services from merchants</p>
        </div>

        {/* Search and Filters */}
        <Card className="bg-surface-600 border-text-80/10 mb-8">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Search */}
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-60" />
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                  />
                </div>
              </div>
              
              {/* Category Filter */}
              <div className="lg:w-48">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 focus:border-primary-400 focus:outline-none"
                >
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              
              {/* Sort */}
              <div className="lg:w-48">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full px-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 focus:border-primary-400 focus:outline-none"
                >
                  <option value="recent">Most Recent</option>
                  <option value="name">Name A-Z</option>
                  <option value="price">Price Low-High</option>
                </select>
              </div>

              {/* Refresh */}
              <div className="lg:w-40">
                <Button
                  onClick={() => reload()}
                  variant="outline"
                  className="w-full border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600"
                >
                  Refresh
                </Button>
              </div>
            </div>
            {catalogError && (
              <div className="mt-4 text-sm text-danger-500">{catalogError}</div>
            )}
          </CardContent>
        </Card>

        {/* Products Grid */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-text-80">Loading products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <Card className="bg-surface-600 border-text-80/10">
            <CardContent className="p-12 text-center">
              <Package className="w-16 h-16 text-text-60 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No products found</h3>
              <p className="text-text-80 mb-6">
                {searchTerm || selectedCategory !== 'All' 
                  ? 'Try adjusting your search or filters'
                  : 'No products available yet'
                }
              </p>
              {!isConnected && (
                <Button
                  onClick={() => window.location.href = '/onboarding'}
                  className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                >
                  Connect Wallet to View Products
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product, index) => (
              <Card
                key={product.id}
                className="bg-surface-600 border-text-80/10 hover:border-primary-500/30 transition-all duration-160 hover:shadow-elevation-2 group animate-fade-in"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <CardHeader className="p-0">
                  <div className="aspect-square rounded-t-lg bg-bg-800 border-b border-text-80/10 overflow-hidden">
                    {product.imageDataUrl ? (
                      <img 
                        src={product.imageDataUrl} 
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="w-12 h-12 text-text-60" />
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="mb-3">
                    <div className="flex items-start justify-between mb-1">
                      <h3 className="font-semibold text-lg line-clamp-1">{product.name}</h3>
                      <span className="text-xs px-2 py-1 rounded-full bg-primary-500/20 text-primary-500 flex-shrink-0 ml-2">
                        {product.category}
                      </span>
                    </div>
                    <p className="text-sm text-text-80 line-clamp-2">{product.description}</p>
                  </div>
                  
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1">
                      <DollarSign className="w-4 h-4 text-primary-500" />
                      <span className="font-bold text-lg">
                        {product.pricingType === 'per-minute' 
                          ? `$${product.price.toFixed(2)}/min`
                          : product.pricingType === 'per-hour' 
                            ? `$${product.price.toFixed(2)}/hr`
                            : `$${product.price.toFixed(2)}`
                        }
                      </span>
                    </div>
                    {product.totalSessions && product.totalSessions > 0 && (
                      <div className="flex items-center gap-1 text-xs text-text-80">
                        <Users className="w-3 h-3" />
                        <span>{product.totalSessions}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex gap-2">
                    <Link href={`/products/${product.id}`} className="flex-1">
                      <Button
                        variant="outline"
                        className="w-full border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600"
                      >
                        View Details
                      </Button>
                    </Link>
                    {(() => {
                      const isDisabled = processingProduct === product.id || !isConnected;
                      const buttonText = processingProduct === product.id
                        ? 'Processing...'
                        : !isConnected
                          ? 'Connect Wallet'
                          : 'Pay Now';

                      console.log(`🎛️ Button state for ${product.id}:`, {
                        isDisabled,
                        processingProduct,
                        isConnected,
                        buttonText
                      });

                      return (
                        <Button
                          onClick={() => handleBuy(product)}
                          disabled={isDisabled}
                          className="flex-1 bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                        >
                          {buttonText}
                        </Button>
                      );
                    })()}
                  </div>
                  
                  {relayerError && (
                    <p className="mt-2 text-xs text-danger-500">{relayerError}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Stats */}
        {filteredProducts.length > 0 && (
          <Card className="bg-surface-600 border-text-80/10 mt-8">
            <CardContent className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-primary-500">{filteredProducts.length}</div>
                  <div className="text-sm text-text-80">Products Found</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-success-500">
                    {filteredProducts.reduce((sum, p) => sum + (p.totalSessions || 0), 0)}
                  </div>
                  <div className="text-sm text-text-80">Total Sessions</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-accent-500">
                    ${filteredProducts.reduce((sum, p) => sum + (p.revenue || 0), 0).toFixed(2)}
                  </div>
                  <div className="text-sm text-text-80">Total Revenue</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-primary-400">
                    {new Set(filteredProducts.map(p => p.owner)).size}
                  </div>
                  <div className="text-sm text-text-80">Merchants</div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
