'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useProducts, ProductPricingType } from '@/hooks/useProducts';
import { useWallet } from '@/hooks/useWallet';
import { hybridStorage } from '@/lib/hybrid-storage';
import {
  ArrowLeft,
  Tag,
  FileText,
  DollarSign,
  Upload,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function CreateProductPage() {
  const { isConnected, address } = useWallet();
  const { reload } = useProducts();
  const router = useRouter();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [pricingType, setPricingType] = useState<ProductPricingType>('fixed');
  const [category, setCategory] = useState('General');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>();
  const [imageFile, setImageFile] = useState<File | undefined>();
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);

  const isValid = useMemo(() => {
    const valid = (
      name.trim().length >= 3 &&
      description.trim().length >= 10 &&
      !!price && !isNaN(Number(price)) && Number(price) > 0
    );
    console.log('Form validation:', { 
      name: name.trim().length, 
      description: description.trim().length, 
      price, 
      valid 
    });
    return valid;
  }, [name, description, price]);

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    console.log('File selected:', file); // Debug log
    
    if (!file) {
      console.log('No file selected');
      return;
    }
    
    // Validate file size (5MB max for IPFS)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file');
      return;
    }
    
    setError(null); // Clear any previous errors
    setImageFile(file);
    setIsUploadingImage(true);
    
    // Show preview immediately
    const reader = new FileReader();
    reader.onloadend = () => {
      console.log('Image loaded successfully');
      setImageDataUrl(reader.result as string);
    };
    reader.onerror = () => {
      console.error('Error reading file');
      setError('Error reading image file');
      setIsUploadingImage(false);
    };
    reader.readAsDataURL(file);
    
    // Upload to IPFS with retry logic
    let ipfsUrl: string | null = null;
    try {
      console.log('Starting IPFS upload...');
      const result = await hybridStorage.uploadImage(file);

      if (result.data && result.data.startsWith('ipfs://')) {
        ipfsUrl = result.data;
        setImageDataUrl(ipfsUrl);
        console.log('✅ Image uploaded to IPFS successfully:', ipfsUrl);
      } else if (result.error) {
        console.warn('IPFS upload failed:', result.error);
      }
    } catch (error) {
      console.warn('IPFS upload error:', error);
    }

    // If IPFS upload failed, keep the base64 preview
    if (!ipfsUrl) {
      console.log('Using local base64 preview (IPFS upload failed)');
    }

    setIsUploadingImage(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    
    if (!isConnected) {
      setError('Please connect your wallet first');
      return;
    }
    
    setIsSubmitting(true);
    setError(null);
    try {
      // Use hybrid storage for creation
      const result = await hybridStorage.createProduct({
        name,
        description,
        price: Number(price),
        pricingType,
        category,
        imageDataUrl,
        status,
      }, address!);

      if (result.error) {
        console.warn('Storage warning:', result.error);
      }

      // Refresh products list to show the newly created product
      // The hybrid storage already handles all persistence layers
      await reload();
      
      setSuccess(true);
      
      // Reset form after successful creation and navigate
      setTimeout(() => {
        setName('');
        setDescription('');
        setPrice('');
        setImageDataUrl(undefined);
        setImageFile(undefined);
        setSuccess(false);
        setError(null);
        // Navigate to products list or dashboard
        router.push('/explore');
      }, 2000); // Reset after 2 seconds
      
    } catch (e: any) {
      setError(e?.message || 'Failed to create product');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-900 text-text-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <Link href="/dashboard/merchant">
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
            Create <span className="text-gradient">Product</span>
          </h1>
          <p className="text-text-80">Add a new product or service for your store</p>
          {!isConnected && (
            <div className="mt-4 p-3 rounded-md bg-warning-500/10 border border-warning-500/20">
              <p className="text-sm text-warning-500">
                ⚠️ Please connect your wallet to create products
              </p>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="bg-surface-600 border-text-80/10">
            <CardHeader className="border-b border-text-80/10">
              <CardTitle className="text-xl font-semibold">Details</CardTitle>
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

              {/* Price */}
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
                    <Button 
                      type="button"
                      variant="outline" 
                      size="sm" 
                      className="border-text-80/20 hover:border-primary-500/50 hover:bg-surface-600 cursor-pointer"
                      onClick={() => document.getElementById('image-upload')?.click()}
                      disabled={isUploadingImage}
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      {isUploadingImage ? 'Uploading...' : 'Upload Image'}
                    </Button>
                    <p className="text-xs text-text-60 mt-2">
                      JPG, PNG. Max 5MB. {imageDataUrl?.includes('ipfs://') ? '✅ Stored on IPFS' : '📱 Local preview'}
                    </p>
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
                <div className="flex items-start gap-2 p-4 rounded-md bg-success-500/10 border border-success-500">
                  <CheckCircle2 className="w-5 h-5 text-success-500 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-success-500">Product created successfully!</p>
                    <p className="text-xs text-success-400 mt-1">Redirecting to products list...</p>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={!isValid || isSubmitting}
                  className="bg-gradient-to-r from-primary-500 to-primary-400 hover:shadow-glow-primary text-bg-900 font-semibold"
                >
                  {isSubmitting ? 'Creating...' : 'Create Product'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  );
}



