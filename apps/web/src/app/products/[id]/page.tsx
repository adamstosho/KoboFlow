'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCatalog } from '@/hooks/useCatalog';
import { useProducts } from '@/hooks/useProducts';
import { useWallet } from '@/hooks/useWallet';
import { useProfile } from '@/contexts/ProfileContext';
import { ArrowLeft, DollarSign, Users, Edit, Trash2, RefreshCw, Package } from 'lucide-react';
import { useRelayer } from '@/hooks/useRelayer';
import { ProductService } from '@/lib/supabase';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { products: catalogProducts, isLoading: catalogLoading } = useCatalog();
  const { products: merchantProducts, isLoading: merchantLoading, deleteProduct } = useProducts();
  const { address } = useWallet();
  const { profile } = useProfile();
  const { payMerchant, cUSD, lastTxHash, error } = useRelayer();

  // Combine products from both sources
  const allProducts = useMemo(() => {
    const combined = [...catalogProducts, ...merchantProducts];
    // Remove duplicates based on ID
    const unique = combined.filter((product, index, self) =>
      index === self.findIndex(p => p.id === product.id)
    );
    return unique;
  }, [catalogProducts, merchantProducts]);

  const [directProduct, setDirectProduct] = useState<any>(null);
  const [directLoading, setDirectLoading] = useState(false);

  const isLoading = catalogLoading || merchantLoading || directLoading;
  const product = useMemo(() => {
    const found = allProducts.find(p => p.id === params.id) || directProduct;
    // Debug logging
    if (!isLoading) {
      console.log('ProductDetail Debug:', {
        productId: params.id,
        totalProducts: allProducts.length,
        catalogProducts: catalogProducts.length,
        merchantProducts: merchantProducts.length,
        directProduct: !!directProduct,
        productFound: !!found,
        product: found ? { id: found.id, name: found.name, owner: found.owner } : null
      });
    }
    return found;
  }, [allProducts, params.id, isLoading, directProduct]);

  // Fallback: Try to load product directly from Supabase if not found
  useEffect(() => {
    if (isLoading || product || !params.id) return;

    const loadDirectProduct = async () => {
      try {
        setDirectLoading(true);
        console.log('Attempting direct product load for ID:', params.id);
        const directProductData = await ProductService.getProduct(params.id);
        if (directProductData) {
          // Convert Supabase format to our Product format
          const convertedProduct = {
            id: directProductData.id,
            owner: directProductData.owner,
            name: directProductData.name,
            description: directProductData.description,
            price: directProductData.price,
            pricingType: directProductData.pricing_type,
            category: directProductData.category,
            imageDataUrl: directProductData.image_ipfs_url,
            status: directProductData.status,
            totalSessions: directProductData.total_sessions,
            revenue: directProductData.revenue,
            createdAt: directProductData.created_at,
            updatedAt: directProductData.updated_at,
          };
          setDirectProduct(convertedProduct);
          console.log('Direct product loaded:', convertedProduct);
        }
      } catch (error) {
        console.error('Failed to load product directly:', error);
      } finally {
        setDirectLoading(false);
      }
    };

    loadDirectProduct();
  }, [params.id, isLoading, product]);

  const [isProcessing, setIsProcessing] = useState(false);

  const handleDelete = async () => {
    if (!product) return;
    await deleteProduct(product.id);
    router.push('/products');
  };

  const handleBuy = async () => {
    if (!product) return;
    setIsProcessing(true);
    try {
      await payMerchant({
        merchant: product.owner as `0x${string}`,
        amount: String(product.price),
      });
      // Simple UX feedback (replace with nicer toast in future)
      if (lastTxHash) {
        // eslint-disable-next-line no-alert
        alert(`Purchase submitted. Tx: ${lastTxHash}`);
      }
    } catch (e: any) {
      // eslint-disable-next-line no-alert
      alert(e?.message || 'Failed to purchase');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <Link href="/products">
            <Button
              variant="outline"
              size="sm"
              className="mb-4 border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Products
            </Button>
          </Link>
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">Product Details</h1>
          <p className="text-text-80">View information about this product</p>
        </div>

        <Card className="bg-surface-600 border-text-80/10">
          <CardHeader className="border-b border-text-80/10">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-semibold">
                {isLoading ? 'Loading...' : product ? product.name : 'Not found'}
              </CardTitle>
              {product && address && profile?.role === 'merchant' && product.owner.toLowerCase() === address.toLowerCase() && (
                <div className="flex gap-2">
                  <Link href={`/products/${product.id}/edit`}>
                    <Button variant="outline" size="sm" className="border-text-80/20 hover:border-primary-500/50 hover:bg-bg-800">
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                  </Link>
                  <Button variant="outline" size="sm" onClick={handleDelete} className="border-text-80/20 hover:border-danger-500/50 hover:bg-bg-800">
                    <Trash2 className="mr-2 h-4 w-4 text-danger-500" />
                    Delete
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {isLoading ? (
              <div className="text-center py-12">
                <RefreshCw className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-4" />
                <p className="text-text-80">Loading product...</p>
              </div>
            ) : !product ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-text-80/10 flex items-center justify-center mx-auto mb-4">
                  <Package className="w-8 h-8 text-text-60" />
                </div>
                <h3 className="text-xl font-semibold text-text-100 mb-2">Product Not Found</h3>
                <p className="text-text-80 mb-4">The product you're looking for doesn't exist or has been removed.</p>
                <Link href="/products">
                  <Button variant="outline">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Products
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                <div className="flex items-start gap-4">
                  <div className="w-28 h-28 rounded-md bg-bg-800 border border-text-80/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {product.imageDataUrl ? (
                      <img src={product.imageDataUrl} alt={product.name} className="w-full h-full object-cover" />
                    ) : (
                      <DollarSign className="w-6 h-6 text-text-60" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-text-80 mb-1">Category</p>
                    <p className="font-semibold mb-3">{product.category}</p>
                    <p className="text-sm text-text-80 mb-1">Description</p>
                    <p className="leading-relaxed">{product.description}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-md bg-bg-800 border border-text-80/10">
                    <p className="text-sm text-text-80 mb-1">Pricing</p>
                    <p className="font-semibold">
                      {product.pricingType === 'fixed' ? `$${product.price.toFixed(2)}` : product.pricingType === 'per-minute' ? `$${product.price.toFixed(2)}/min` : `$${product.price.toFixed(2)}/hr`}
                    </p>
                  </div>
                  <div className="p-4 rounded-md bg-bg-800 border border-text-80/10">
                    <p className="text-sm text-text-80 mb-1">Status</p>
                    <p className={`font-semibold ${product.status === 'active' ? 'text-success-500' : 'text-text-60'}`}>{product.status}</p>
                  </div>
                </div>

                <div>
                  <Button
                    onClick={handleBuy}
                    disabled={isProcessing || !product || product.status !== 'active'}
                    className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                  >
                    {isProcessing ? 'Processing...' : 'Pay Now'}
                  </Button>
                  {error ? (
                    <p className="mt-2 text-sm text-danger-500">{error}</p>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-md bg-bg-800 border border-text-80/10">
                    <p className="text-sm text-text-80 mb-1">Total Sessions</p>
                    <p className="font-semibold flex items-center gap-1"><Users className="w-4 h-4" /> {product.totalSessions || 0}</p>
                  </div>
                  <div className="p-4 rounded-md bg-bg-800 border border-text-80/10">
                    <p className="text-sm text-text-80 mb-1">Revenue</p>
                    <p className="font-semibold">${(product.revenue || 0).toFixed(2)}</p>
                  </div>
                </div>

                <div className="text-xs text-text-60">
                  <p>Created: {new Date(product.createdAt).toLocaleString()}</p>
                  <p>Updated: {new Date(product.updatedAt).toLocaleString()}</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


