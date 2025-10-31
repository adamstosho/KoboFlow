// Supabase client for decentralized backend
// Free tier: 500MB database, 50MB file storage, 2GB bandwidth

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseKey) {
  console.warn('Supabase credentials not configured. Using local storage only.');
}

export const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

// Database types
export interface ProductRecord {
  id: string;
  owner: string;
  name: string;
  description: string;
  price: number;
  pricing_type: 'fixed' | 'per-minute' | 'per-hour';
  category: string;
  image_ipfs_hash?: string;
  image_ipfs_url?: string;
  status: 'active' | 'inactive';
  total_sessions?: number;
  revenue?: number;
  created_at: string;
  updated_at: string;
}

export interface TransactionRecord {
  id: string;
  buyer: string;
  merchant: string;
  product_id: string;
  amount: number;
  token: string;
  tx_hash: string;
  status: 'pending' | 'completed' | 'failed';
  created_at: string;
}

export interface NotificationRecord {
  id: string;
  user_address: string;
  type: 'transaction_success' | 'transaction_failed' | 'new_product' | 'product_sold' | 'payment_received' | 'system';
  title: string;
  message: string;
  data?: any;
  read: boolean;
  created_at: string;
}

// Product operations
export class ProductService {
  static async createProduct(product: Omit<ProductRecord, 'id' | 'created_at' | 'updated_at'>): Promise<ProductRecord> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { data, error } = await supabase
      .from('products')
      .insert([{
        ...product,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create product: ${error.message}`);
    }

    // Create notification for product creation
    try {
      await NotificationService.createNotification({
        user_address: product.owner,
        type: 'new_product',
        title: 'Product Listed',
        message: `Your product "${product.name}" has been successfully listed on the marketplace`,
        data: { product_id: data.id, product_name: product.name },
        read: false
      });
    } catch (notificationError) {
      console.warn('Failed to create product notification:', notificationError);
      // Don't fail product creation if notification fails
    }

    return data;
  }

  static async getProducts(owner?: string): Promise<ProductRecord[]> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    let query = supabase.from('products').select('*');
    
    if (owner) {
      query = query.eq('owner', owner);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch products: ${error.message}`);
    }

    return data || [];
  }

  static async getProduct(id: string): Promise<ProductRecord | null> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Not found
      }
      throw new Error(`Failed to fetch product: ${error.message}`);
    }

    return data;
  }

  static async updateProduct(id: string, updates: Partial<ProductRecord>): Promise<ProductRecord> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { data, error } = await supabase
      .from('products')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update product: ${error.message}`);
    }

    return data;
  }

  static async deleteProduct(id: string): Promise<void> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete product: ${error.message}`);
    }
  }
}

// Transaction operations
export class TransactionService {
  static async createTransaction(transaction: Omit<TransactionRecord, 'id' | 'created_at'>): Promise<TransactionRecord> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { data, error } = await supabase
      .from('transactions')
      .insert([{
        ...transaction,
        created_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create transaction: ${error.message}`);
    }

    // Create notifications for buyer and merchant
    try {
      // Notification for buyer
      await NotificationService.createNotification({
        user_address: transaction.buyer,
        type: transaction.status === 'completed' ? 'transaction_success' : 'transaction_failed',
        title: transaction.status === 'completed' ? 'Payment Successful' : 'Payment Failed',
        message: transaction.status === 'completed'
          ? `You successfully purchased for ${transaction.amount} ${transaction.token}`
          : `Your payment of ${transaction.amount} ${transaction.token} failed`,
        data: { tx_hash: transaction.tx_hash, amount: transaction.amount, token: transaction.token },
        read: false
      });

      // Notification for merchant
      if (transaction.buyer !== transaction.merchant) { // Don't create duplicate for self-purchases
        await NotificationService.createNotification({
          user_address: transaction.merchant,
          type: 'payment_received',
          title: 'Payment Received',
          message: `You received ${transaction.amount} ${transaction.token} from a customer`,
          data: { tx_hash: transaction.tx_hash, amount: transaction.amount, token: transaction.token, buyer: transaction.buyer },
          read: false
        });

        // Also notify about product sale if we have product info
        if (transaction.product_id) {
          try {
            const product = await ProductService.getProduct(transaction.product_id);
            if (product) {
              await NotificationService.createNotification({
                user_address: transaction.merchant,
                type: 'product_sold',
                title: 'Product Sold!',
                message: `Your product "${product.name}" was purchased for ${transaction.amount} ${transaction.token}`,
                data: {
                  tx_hash: transaction.tx_hash,
                  amount: transaction.amount,
                  token: transaction.token,
                  buyer: transaction.buyer,
                  product_id: transaction.product_id,
                  product_name: product.name
                },
                read: false
              });
            }
          } catch (productError) {
            console.warn('Failed to create product sold notification:', productError);
          }
        }
      }
    } catch (notificationError) {
      console.warn('Failed to create transaction notifications:', notificationError);
      // Don't fail the transaction if notifications fail
    }

    return data;
  }

  static async getTransactions(buyer?: string, merchant?: string): Promise<TransactionRecord[]> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    let query = supabase.from('transactions').select('*');
    
    if (buyer) {
      query = query.eq('buyer', buyer);
    }
    
    if (merchant) {
      query = query.eq('merchant', merchant);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch transactions: ${error.message}`);
    }

    return data || [];
  }
}

// Notification operations
export class NotificationService {
  static async createNotification(notification: Omit<NotificationRecord, 'id' | 'created_at'>): Promise<NotificationRecord> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { data, error } = await supabase
      .from('notifications')
      .insert([{
        ...notification,
        created_at: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create notification: ${error.message}`);
    }

    return data;
  }

  static async getNotifications(userAddress: string, limit: number = 50): Promise<NotificationRecord[]> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_address', userAddress)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to fetch notifications: ${error.message}`);
    }

    return data || [];
  }

  static async markAsRead(notificationId: string, userAddress: string): Promise<void> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId)
      .eq('user_address', userAddress);

    if (error) {
      throw new Error(`Failed to mark notification as read: ${error.message}`);
    }
  }

  static async markAllAsRead(userAddress: string): Promise<void> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_address', userAddress)
      .eq('read', false);

    if (error) {
      throw new Error(`Failed to mark all notifications as read: ${error.message}`);
    }
  }

  static async getUnreadCount(userAddress: string): Promise<number> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_address', userAddress)
      .eq('read', false);

    if (error) {
      throw new Error(`Failed to get unread count: ${error.message}`);
    }

    return count || 0;
  }

  static async deleteNotification(notificationId: string, userAddress: string): Promise<void> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId)
      .eq('user_address', userAddress);

    if (error) {
      throw new Error(`Failed to delete notification: ${error.message}`);
    }
  }
}

// File upload to Supabase Storage
export class FileService {
  static async uploadFile(file: File, bucket: string = 'product-images'): Promise<string> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const fileName = `${Date.now()}-${file.name}`;
    
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file);

    if (error) {
      throw new Error(`Failed to upload file: ${error.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return publicUrl;
  }

  static async deleteFile(fileName: string, bucket: string = 'product-images'): Promise<void> {
    if (!supabase) {
      throw new Error('Supabase not configured');
    }

    const { error } = await supabase.storage
      .from(bucket)
      .remove([fileName]);

    if (error) {
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }
}
