import { useCallback, useEffect, useMemo, useState } from 'react';
import { useWallet } from '@/hooks/useWallet';
import { 
  saveProductsToIndexedDB, 
  loadProductsFromIndexedDB,
  saveProductsToLocalStorage,
  loadProductsFromLocalStorage 
} from '@/lib/storage';
import { ProductService, supabase } from '@/lib/supabase';

export type ProductPricingType = 'fixed' | 'per-minute' | 'per-hour';

export interface Product {
  id: string;
  owner: string; // wallet address
  name: string;
  description: string;
  price: number; // in cUSD
  pricingType: ProductPricingType;
  category: string;
  imageDataUrl?: string; // base64 preview (placeholder for IPFS)
  status: 'active' | 'inactive';
  totalSessions?: number;
  revenue?: number;
  createdAt: string; // ISO date
  updatedAt: string; // ISO date
}

// Storage functions now imported from storage.ts

export function useProducts() {
  const { address } = useWallet();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load products for current owner from IndexedDB (with localStorage fallback)
  useEffect(() => {
    if (!address) return;
    setIsLoading(true);
    setError(null);
    
    const loadProducts = async () => {
      try {
        // Try IndexedDB first
        let list = await loadProductsFromIndexedDB(address);
        
        // If IndexedDB is empty, try localStorage as fallback
        if (list.length === 0) {
          list = loadProductsFromLocalStorage(address);
          // If we found data in localStorage, migrate to IndexedDB
          if (list.length > 0) {
            await saveProductsToIndexedDB(address, list);
          }
        }
        
        setProducts(list);
      } catch (e: any) {
        console.warn('Failed to load from IndexedDB, trying localStorage:', e);
        try {
          const list = loadProductsFromLocalStorage(address);
          setProducts(list);
        } catch (e2: any) {
          setError('Failed to load products');
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    loadProducts();
  }, [address]);

  // Persist to both IndexedDB and localStorage
  const persist = useCallback(async (list: Product[]) => {
    if (!address) return;
    
    // Save to both storage methods
    try {
      await saveProductsToIndexedDB(address, list);
      saveProductsToLocalStorage(address, list);
    } catch (error) {
      console.warn('Failed to persist products:', error);
      // Fallback to localStorage only
      saveProductsToLocalStorage(address, list);
    }
  }, [address]);

  const createProduct = useCallback(async (product: Omit<Product, 'id' | 'owner' | 'createdAt' | 'updatedAt'>) => {
    if (!address) throw new Error('Wallet not connected');
    const now = new Date().toISOString();
    const newProduct: Product = {
      ...product,
      id: crypto.randomUUID(),
      owner: address,
      createdAt: now,
      updatedAt: now,
    };
    setProducts((prev) => {
      const next = [newProduct, ...prev];
      persist(next);
      return next;
    });
    // Try to persist to Supabase if configured
    try {
      if (supabase) {
        await ProductService.createProduct({
          owner: newProduct.owner,
          name: newProduct.name,
          description: newProduct.description,
          price: newProduct.price,
          pricing_type: newProduct.pricingType,
          category: newProduct.category,
          image_ipfs_url: newProduct.imageDataUrl,
          status: newProduct.status,
          total_sessions: newProduct.totalSessions,
          revenue: newProduct.revenue,
        } as any);
      }
    } catch (e) {
      console.warn('Supabase createProduct failed, continuing with local storage only:', e);
    }
    return newProduct;
  }, [address, persist]);

  const updateProduct = useCallback(async (id: string, updates: Partial<Product>) => {
    setProducts((prev) => {
      const next = prev.map((p) => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p);
      persist(next);
      return next;
    });
    try {
      if (supabase) {
        const p = updates as any;
        await ProductService.updateProduct(id, {
          name: p.name,
          description: p.description,
          price: p.price,
          pricing_type: p.pricingType,
          category: p.category,
          image_ipfs_url: p.imageDataUrl,
          status: p.status,
          total_sessions: p.totalSessions,
          revenue: p.revenue,
        } as any);
      }
    } catch (e) {
      console.warn('Supabase updateProduct failed, continuing with local storage only:', e);
    }
  }, [persist]);

  const deleteProduct = useCallback(async (id: string) => {
    setProducts((prev) => {
      const next = prev.filter((p) => p.id !== id);
      persist(next);
      return next;
    });
    try {
      if (supabase) {
        await ProductService.deleteProduct(id);
      }
    } catch (e) {
      console.warn('Supabase deleteProduct failed, continuing with local storage only:', e);
    }
  }, [persist]);

  const clearAll = useCallback(async () => {
    setProducts([]);
    if (address) {
      // Clear from both storage methods
      try {
        await saveProductsToIndexedDB(address, []);
        saveProductsToLocalStorage(address, []);
      } catch (error) {
        console.warn('Failed to clear products:', error);
      }
    }
  }, [address]);

  const reload = useCallback(async () => {
    if (!address) return;
    setIsLoading(true);
    setError(null);

    try {
      // Try IndexedDB first
      let list = await loadProductsFromIndexedDB(address);

      // If IndexedDB is empty, try localStorage as fallback
      if (list.length === 0) {
        list = loadProductsFromLocalStorage(address);
        // If we found data in localStorage, migrate to IndexedDB
        if (list.length > 0) {
          await saveProductsToIndexedDB(address, list);
        }
      }

      setProducts(list);
    } catch (e: any) {
      console.warn('Failed to reload products:', e);
      setError('Failed to reload products');
    } finally {
      setIsLoading(false);
    }
  }, [address]);

  const activeProducts = useMemo(() => products.filter(p => p.status === 'active'), [products]);

  return {
    // data
    products,
    activeProducts,

    // status
    isLoading,
    error,

    // actions
    createProduct,
    updateProduct,
    deleteProduct,
    clearAll,
    reload,
  };
}


