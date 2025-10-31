// Hybrid storage system: Local + IPFS + Supabase
// Provides fallback layers for maximum reliability

import { Product } from '@/hooks/useProducts';
import { simpleIPFS } from './simple-ipfs';
import { ProductService, ProductRecord } from './supabase';
import { 
  saveProductsToIndexedDB, 
  loadProductsFromIndexedDB,
  saveProductsToLocalStorage,
  loadProductsFromLocalStorage 
} from './storage';

export interface StorageResult<T> {
  data: T;
  source: 'local' | 'ipfs' | 'supabase' | 'hybrid';
  error?: string;
}

export class HybridStorageService {
  private static instance: HybridStorageService;
  
  static getInstance(): HybridStorageService {
    if (!HybridStorageService.instance) {
      HybridStorageService.instance = new HybridStorageService();
    }
    return HybridStorageService.instance;
  }

  // Convert Product to ProductRecord
  private productToRecord(product: Product): Omit<ProductRecord, 'id' | 'created_at' | 'updated_at'> {
    // Handle different image types
    let image_ipfs_hash: string | undefined;
    let image_ipfs_url: string | undefined;

    if (product.imageDataUrl) {
      if (product.imageDataUrl.includes('ipfs://')) {
        // IPFS URL - extract hash
        image_ipfs_url = product.imageDataUrl;
        image_ipfs_hash = product.imageDataUrl.split('/').pop();
      } else if (product.imageDataUrl.startsWith('data:')) {
        // Base64 data URL - store as is
        image_ipfs_url = product.imageDataUrl;
        // No hash for base64 images
      }
    }

    return {
      owner: product.owner,
      name: product.name,
      description: product.description,
      price: product.price,
      pricing_type: product.pricingType,
      category: product.category,
      image_ipfs_hash,
      image_ipfs_url,
      status: product.status,
      total_sessions: product.totalSessions,
      revenue: product.revenue
    };
  }

  // Convert ProductRecord to Product
  private recordToProduct(record: ProductRecord): Product {
    return {
      id: record.id,
      owner: record.owner,
      name: record.name,
      description: record.description,
      price: record.price,
      pricingType: record.pricing_type,
      category: record.category,
      imageDataUrl: record.image_ipfs_url,
      status: record.status,
      totalSessions: record.total_sessions,
      revenue: record.revenue,
      createdAt: record.created_at,
      updatedAt: record.updated_at
    };
  }

  // Upload image to IPFS
  async uploadImage(file: File): Promise<StorageResult<string>> {
    try {
      const result = await simpleIPFS.upload(file);
      return {
        data: result.url,
        source: 'ipfs'
      };
    } catch (error) {
      return {
        data: '',
        source: 'local',
        error: `IPFS upload failed: ${error}`
      };
    }
  }

  // Create product with hybrid storage
  async createProduct(product: Omit<Product, 'id' | 'owner' | 'createdAt' | 'updatedAt'>, owner: string): Promise<StorageResult<Product>> {
    const now = new Date().toISOString();
    const newProduct: Product = {
      ...product,
      id: crypto.randomUUID(),
      owner,
      createdAt: now,
      updatedAt: now,
    };

    // Always save locally first
    try {
      const localProducts = await loadProductsFromIndexedDB(owner);
      const updatedProducts = [newProduct, ...localProducts];
      await saveProductsToIndexedDB(owner, updatedProducts);
      saveProductsToLocalStorage(owner, updatedProducts);
    } catch (error) {
      console.warn('Local save failed:', error);
    }

    // Try to save to Supabase
    try {
      const record = this.productToRecord(newProduct);
      const savedRecord = await ProductService.createProduct(record);

      // Update the local product with the Supabase-generated ID
      const savedProduct = {
        ...newProduct,
        id: savedRecord.id, // Use Supabase ID instead of local UUID
        createdAt: savedRecord.created_at,
        updatedAt: savedRecord.updated_at,
      };

      // Update local storage with the correct ID
      try {
        const localProducts = await loadProductsFromIndexedDB(owner);
        const updatedProducts = localProducts.map(p =>
          p.id === newProduct.id ? savedProduct : p
        );
        await saveProductsToIndexedDB(owner, updatedProducts);
        saveProductsToLocalStorage(owner, updatedProducts);
      } catch (localError) {
        console.warn('Failed to update local storage with Supabase ID:', localError);
      }

      return {
        data: savedProduct,
        source: 'supabase'
      };
    } catch (error) {
      console.warn('Supabase save failed:', error);
      return {
        data: newProduct,
        source: 'local',
        error: `Supabase save failed: ${error}`
      };
    }
  }

  // Load products with hybrid fallback
  async loadProducts(owner?: string): Promise<StorageResult<Product[]>> {
    // Try Supabase first
    try {
      const records = await ProductService.getProducts(owner);
      const products = records.map(record => this.recordToProduct(record));
      
      // Sync to local storage
      if (owner) {
        await saveProductsToIndexedDB(owner, products);
        saveProductsToLocalStorage(owner, products);
      }
      
      return {
        data: products,
        source: 'supabase'
      };
    } catch (error) {
      console.warn('Supabase load failed, trying local:', error);
    }

    // Fallback to local storage
    if (owner) {
      try {
        let products = await loadProductsFromIndexedDB(owner);
        
        if (products.length === 0) {
          products = loadProductsFromLocalStorage(owner);
        }
        
        return {
          data: products,
          source: 'local'
        };
      } catch (error) {
        console.warn('Local load failed:', error);
      }
    }

    return {
      data: [],
      source: 'local',
      error: 'All storage methods failed'
    };
  }

  // Update product with hybrid storage
  async updateProduct(id: string, updates: Partial<Product>, owner: string): Promise<StorageResult<Product>> {
    // Update locally first
    try {
      const localProducts = await loadProductsFromIndexedDB(owner);
      const updatedProducts = localProducts.map(p => 
        p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
      );
      await saveProductsToIndexedDB(owner, updatedProducts);
      saveProductsToLocalStorage(owner, updatedProducts);
    } catch (error) {
      console.warn('Local update failed:', error);
    }

    // Try to update in Supabase
    try {
      const recordUpdates = this.productToRecord(updates as Product);
      const updatedRecord = await ProductService.updateProduct(id, recordUpdates);
      const updatedProduct = this.recordToProduct(updatedRecord);
      
      return {
        data: updatedProduct,
        source: 'supabase'
      };
    } catch (error) {
      console.warn('Supabase update failed:', error);
      return {
        data: { ...updates } as Product,
        source: 'local',
        error: `Supabase update failed: ${error}`
      };
    }
  }

  // Delete product with hybrid storage
  async deleteProduct(id: string, owner: string): Promise<StorageResult<void>> {
    // Delete locally first
    try {
      const localProducts = await loadProductsFromIndexedDB(owner);
      const updatedProducts = localProducts.filter(p => p.id !== id);
      await saveProductsToIndexedDB(owner, updatedProducts);
      saveProductsToLocalStorage(owner, updatedProducts);
    } catch (error) {
      console.warn('Local delete failed:', error);
    }

    // Try to delete from Supabase
    try {
      await ProductService.deleteProduct(id);
      return {
        data: undefined,
        source: 'supabase'
      };
    } catch (error) {
      console.warn('Supabase delete failed:', error);
      return {
        data: undefined,
        source: 'local',
        error: `Supabase delete failed: ${error}`
      };
    }
  }

  // Sync local data to Supabase
  async syncToSupabase(owner: string): Promise<StorageResult<void>> {
    try {
      const localProducts = await loadProductsFromIndexedDB(owner);
      
      for (const product of localProducts) {
        try {
          const record = this.productToRecord(product);
          await ProductService.createProduct(record);
        } catch (error) {
          console.warn(`Failed to sync product ${product.id}:`, error);
        }
      }
      
      return {
        data: undefined,
        source: 'supabase'
      };
    } catch (error) {
      return {
        data: undefined,
        source: 'local',
        error: `Sync failed: ${error}`
      };
    }
  }
}

// Export singleton instance
export const hybridStorage = HybridStorageService.getInstance();
