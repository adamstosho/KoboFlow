'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useProducts, ProductPricingType } from '@/hooks/useProducts';
import { useCatalog } from '@/hooks/useCatalog';
import { ProductService } from '@/lib/supabase';
import { ArrowLeft, Tag, FileText, DollarSign, Upload, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { products: merchantProducts, updateProduct, isLoading: merchantLoading } = useProducts();
  const { products: catalogProducts, isLoading: catalogLoading } = useCatalog();
  const [directProduct, setDirectProduct] = useState<any>(null);
  const [directLoading, setDirectLoading] = useState(false);

  // Combine products from both sources
  const allProducts = useMemo(() => {
    const combined = [...catalogProducts, ...merchantProducts];
    // Remove duplicates based on ID
    const unique = combined.filter((product, index, self) =>
      index === self.findIndex(p => p.id === product.id)
    );
    return unique;
  }, [catalogProducts, merchantProducts]);

  const isLoading = catalogLoading || merchantLoading || directLoading;
  const product = useMemo(() => {
    const found = allProducts.find(p => p.id === params.id) || directProduct;
    // Debug logging
    if (!isLoading) {
      console.log('EditProduct Debug:', {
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
        console.log('Attempting direct product load for edit:', params.id);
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
          console.log('Direct product loaded for edit:', convertedProduct);
        }
      } catch (error) {
        console.error('Failed to load product directly for edit:', error);
      } finally {
        setDirectLoading(false);
      }
    };

    loadDirectProduct();
  }, [params.id, isLoading, product]);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [pricingType, setPricingType] = useState<ProductPricingType>('fixed');
  const [category, setCategory] = useState('General');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>();
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  // Populate form fields when product loads
  useEffect(() => {
    if (product) {
      setName(product.name || '');
      setDescription(product.description || '');
      setPrice(product.price ? String(product.price) : '');
      setPricingType(product.pricingType || 'fixed');
      setCategory(product.category || 'General');
      setImageDataUrl(product.imageDataUrl);
      setStatus(product.status || 'active');
    }
  }, [product]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  const isValid = useMemo(() => {
    return (
      name.trim().length >= 3 &&
      description.trim().length >= 10 &&
      !!price && !isNaN(Number(price)) && Number(price) > 0
    );
  }, [name, description, price]);

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Show preview immediately
    const reader = new FileReader();
    reader.onloadend = () => setImageDataUrl(reader.result as string);
    reader.readAsDataURL(file);

    // For editing, we can keep the base64 preview
    // IPFS upload happens during save if needed
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !isValid) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await updateProduct(product.id, {
        name,
        description,
        price: Number(price),
        pricingType,
        category,
        imageDataUrl,
        status,
      });
      setSuccess(true);
      setTimeout(() => router.push(`/products/${product.id}`), 800);
    } catch (e: any) {
      setError(e?.message || 'Failed to update product');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <Link href={`/products/${params.id}`}>
            <Button
              variant="outline"
              size="sm"
              className="mb-4 border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Product
            </Button>
          </Link>
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">
            Edit <span className="text-gradient">{product?.name || 'Product'}</span>
          </h1>
          <p className="text-text-80">Update your product details</p>
        </div>

        {isLoading ? (
          <Card className="bg-surface-600 border-text-80/10">
            <CardContent className="p-12">
              <div className="text-center">
                <RefreshCw className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-text-100 mb-2">Loading Product...</h3>
                <p className="text-text-80">Fetching product details for editing</p>
              </div>
            </CardContent>
          </Card>
        ) : !product ? (
          <Card className="bg-surface-600 border-text-80/10">
            <CardContent className="p-12">
              <div className="text-center">
                <AlertCircle className="w-16 h-16 text-text-60 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-text-100 mb-2">Product Not Found</h3>
                <p className="text-text-80 mb-6">The product you're trying to edit doesn't exist or has been removed.</p>
                <Link href="/products">
                  <Button variant="outline">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Products
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <Card className="bg-surface-600 border-text-80/10">
              <CardHeader className="border-b border-text-80/10">
                <CardTitle className="text-xl font-semibold">Edit Product Details</CardTitle>
              </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Name */}
              <div>
                <label className="text-sm font-medium mb-2 block">Name</label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-60" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Coffee Service"
                    className="w-full pl-10 pr-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="text-sm font-medium mb-2 block">Description</label>
                <div className="relative">
                  <FileText className="absolute left-3 top-3 w-4 h-4 text-text-60" />
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Explain what the product/service offers"
                    rows={3}
                    className="w-full pl-10 pr-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Price & Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Price (cUSD)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-60" />
                    <input
                      type="text"
                      value={price}
                      onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ''))}
                      placeholder="0.00"
                      className="w-full pl-10 pr-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 placeholder:text-text-60 focus:border-primary-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Pricing Type</label>
                  <select
                    value={pricingType}
                    onChange={(e) => setPricingType(e.target.value as ProductPricingType)}
                    className="w-full px-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 focus:border-primary-400 focus:outline-none"
                  >
                    <option value="fixed">Fixed</option>
                    <option value="per-minute">Per Minute</option>
                    <option value="per-hour">Per Hour</option>
                  </select>
                </div>
              </div>

              {/* Category & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 focus:border-primary-400 focus:outline-none"
                  >
                    {['General', 'Food & Beverage', 'Retail', 'Services', 'Digital Goods', 'Entertainment', 'Education', 'Other'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                    className="w-full px-4 py-3 rounded-md bg-bg-800 border border-text-80/10 text-text-100 focus:border-primary-400 focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Image */}
              <div>
                <label className="text-sm font-medium mb-2 block">Image (optional)</label>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-md bg-bg-800 border border-text-80/10 flex items-center justify-center overflow-hidden">
                    {imageDataUrl ? (
                      <img src={imageDataUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Upload className="w-6 h-6 text-text-60" />
                    )}
                  </div>
                  <div>
                    <input type="file" id="image-upload" accept="image/*" className="hidden" onChange={handleImage} />
                    <label htmlFor="image-upload">
                      <Button variant="outline" size="sm" className="border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600 cursor-pointer">
                        <Upload className="mr-2 h-4 w-4" />
                        Upload Image
                      </Button>
                    </label>
                  </div>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-md bg-danger-500/10 border border-danger-500">
                  <AlertCircle className="w-4 h-4 text-danger-500 mt-0.5" />
                  <p className="text-sm text-danger-500">{error}</p>
                </div>
              )}

              {success && (
                <div className="flex items-start gap-2 p-3 rounded-md bg-success-500/10 border border-success-500">
                  <CheckCircle2 className="w-4 h-4 text-success-500 mt-0.5" />
                  <p className="text-sm text-success-500">Product updated</p>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={!isValid || isSubmitting}
                  className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
        )}
      </div>
    </div>
  );
}




