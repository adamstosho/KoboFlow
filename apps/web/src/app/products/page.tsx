'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useProducts } from '@/hooks/useProducts';
import { useWallet } from '@/hooks/useWallet';
import { Search, Plus, DollarSign, Users, Edit, Trash2, Eye } from 'lucide-react';

export default function ProductsPage() {
  const { address } = useWallet();
  const { products, isLoading, deleteProduct } = useProducts();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return products.filter(p => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }, [products, search]);

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold mb-2">Products</h1>
            <p className="text-text-80">Manage your products and services</p>
          </div>
          <Link href="/products/create">
            <Button className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold">
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Button>
          </Link>
        </div>

        {/* Search */}
        <Card className="bg-surface-600 border-text-80/10 mb-6">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-60" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-10 pr-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
              />
            </div>
          </CardContent>
        </Card>

        {/* List */}
        <Card className="bg-surface-600 border-text-80/10">
          <CardHeader className="border-b border-text-80/10">
            <CardTitle className="text-xl font-semibold">{filtered.length} item{filtered.length !== 1 ? 's' : ''}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-12 text-center text-text-80">Loading...</div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center text-text-60">No products yet</div>
            ) : (
              <div className="divide-y divide-text-80/10">
                {filtered.map((p, idx) => (
                  <div key={p.id} className="p-4 hover:bg-bg-800/50 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-16 h-16 rounded-md bg-bg-800 border border-text-80/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                          {p.imageDataUrl ? (
                            <img src={p.imageDataUrl} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <DollarSign className="w-5 h-5 text-text-60" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold truncate">{p.name}</h3>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${p.status === 'active' ? 'bg-success-500/20 text-success-500' : 'bg-text-80/20 text-text-60'}`}>
                              {p.status}
                            </span>
                          </div>
                          <p className="text-sm text-text-80 line-clamp-2 mb-2">{p.description}</p>
                          <div className="flex flex-wrap items-center gap-4 text-xs text-text-80">
                            <span className="flex items-center gap-1">
                              <DollarSign className="w-3 h-3" />
                              {p.pricingType === 'fixed' ? `$${p.price.toFixed(2)}` : p.pricingType === 'per-minute' ? `$${p.price.toFixed(2)}/min` : `$${p.price.toFixed(2)}/hr`}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {p.totalSessions || 0} sessions
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Link href={`/products/${p.id}`}>
                          <Button variant="outline" size="icon" className="h-8 w-8 border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800">
                            <Eye className="w-4 h-4" />
                          </Button>
                        </Link>
                        <Link href={`/products/${p.id}/edit`}>
                          <Button variant="outline" size="icon" className="h-8 w-8 border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800">
                            <Edit className="w-4 h-4" />
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => deleteProduct(p.id)}
                          className="h-8 w-8 border-text-80/20 hover:border-danger-500/50 hover:bg-bg-800"
                        >
                          <Trash2 className="w-4 h-4 text-danger-500" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}




