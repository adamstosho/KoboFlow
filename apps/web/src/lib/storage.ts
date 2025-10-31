import { Product } from '@/hooks/useProducts';

const DB_NAME = 'KoboFlowDB';
const DB_VERSION = 1;
const STORE_NAME = 'products';

// IndexedDB helper - check if we're in browser
function isBrowser() {
  return typeof window !== 'undefined' && typeof indexedDB !== 'undefined';
}

async function openDB(): Promise<IDBDatabase> {
  if (!isBrowser()) {
    throw new Error('IndexedDB not available in server environment');
  }
  
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('owner', 'owner', { unique: false });
      }
    };
  });
}

export async function saveProductsToIndexedDB(owner: string, products: Product[]): Promise<void> {
  if (!isBrowser()) {
    console.warn('IndexedDB not available, skipping save');
    return;
  }
  
  try {
    const db = await openDB();
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    
    // Clear existing products for this owner
    const index = store.index('owner');
    const getReq = index.getAll(owner);
    await new Promise((resolve, reject) => {
      getReq.onsuccess = () => {
        const deletePromises = getReq.result.map((item: any) => 
          new Promise((res, rej) => {
            const delReq = store.delete(item.id);
            delReq.onsuccess = () => res(undefined);
            delReq.onerror = () => rej(delReq.error);
          })
        );
        Promise.all(deletePromises).then(resolve).catch(reject);
      };
      getReq.onerror = () => reject(getReq.error);
    });
    
    // Add new products
    const addPromises = products.map(product => 
      new Promise((resolve, reject) => {
        const addReq = store.add(product);
        addReq.onsuccess = () => resolve(undefined);
        addReq.onerror = () => reject(addReq.error);
      })
    );
    await Promise.all(addPromises);
  } catch (error) {
    console.warn('Failed to save to IndexedDB:', error);
  }
}

export async function loadProductsFromIndexedDB(owner: string): Promise<Product[]> {
  if (!isBrowser()) {
    return [];
  }
  
  try {
    const db = await openDB();
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const index = store.index('owner');
    
    return new Promise((resolve, reject) => {
      const request = index.getAll(owner);
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.warn('Failed to load from IndexedDB:', error);
    return [];
  }
}

export async function loadAllProductsFromIndexedDB(): Promise<Product[]> {
  if (!isBrowser()) {
    return [];
  }
  try {
    const db = await openDB();
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.warn('Failed to load all from IndexedDB:', error);
    return [];
  }
}

// localStorage fallback
const STORAGE_KEY_PREFIX = 'products_';

function getStorageKey(address: string) {
  return `${STORAGE_KEY_PREFIX}${address.toLowerCase()}`;
}

export function saveProductsToLocalStorage(owner: string, products: Product[]): void {
  if (!isBrowser()) {
    return;
  }
  
  try {
    const key = getStorageKey(owner);
    localStorage.setItem(key, JSON.stringify(products));
  } catch (error) {
    console.warn('Failed to save to localStorage:', error);
  }
}

export function loadProductsFromLocalStorage(owner: string): Product[] {
  if (!isBrowser()) {
    return [];
  }
  
  try {
    const key = getStorageKey(owner);
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.warn('Failed to load from localStorage:', error);
    return [];
  }
}

export function loadAllProductsFromLocalStorage(): Product[] {
  if (!isBrowser()) {
    return [];
  }
  try {
    const all: Product[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) as string;
      if (key && key.startsWith(STORAGE_KEY_PREFIX)) {
        const raw = localStorage.getItem(key);
        if (raw) {
          try {
            const list = JSON.parse(raw) as Product[];
            all.push(...list);
          } catch {}
        }
      }
    }
    return all;
  } catch (error) {
    console.warn('Failed to load all from localStorage:', error);
    return [];
  }
}
