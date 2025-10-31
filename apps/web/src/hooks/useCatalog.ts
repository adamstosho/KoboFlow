import { useEffect, useMemo, useState } from 'react';
import { Product } from '@/hooks/useProducts';
import { loadAllProductsFromIndexedDB, loadAllProductsFromLocalStorage } from '@/lib/storage';
import { ProductService, supabase } from '@/lib/supabase';

export function useCatalog() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    let cancelled = false;
      setIsLoading(true);
      setError(null);
      try {
        let list: Product[] = [];
        if (supabase) {
          const rows = await ProductService.getProducts();
          list = rows.map((r) => ({
            id: r.id,
            owner: r.owner,
            name: r.name,
            description: r.description,
            price: r.price,
            pricingType: r.pricing_type,
            category: r.category,
            imageDataUrl: r.image_ipfs_url,
            status: r.status,
            totalSessions: r.total_sessions,
            revenue: r.revenue,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          }));
        } else {
          list = await loadAllProductsFromIndexedDB();
          if (list.length === 0) {
            list = loadAllProductsFromLocalStorage();
          }
        }
        if (!cancelled) setProducts(list);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Failed to load catalog');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
  };

  useEffect(() => {
    let disposed = false;
    (async () => {
      if (!disposed) await load();
    })();
    return () => { disposed = true; };
  }, []);

  const activeProducts = useMemo(() => products.filter(p => p.status === 'active'), [products]);

  return {
    products,
    activeProducts,
    isLoading,
    error,
    reload: load,
  };
}


