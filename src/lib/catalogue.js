import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
export { MAIN_PHONE, SECONDARY_PHONE, productWhatsAppUrl, whatsappUrl } from './whatsapp';

export const PRODUCT_CATEGORIES = ['Kurtis', 'Leggings', 'Other Collections'];

export function displayCategory(category) {
  if (category === 'Kurtis' || category === 'Leggings') return category;
  return 'Other Collections';
}

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error: queryError } = await supabase.from('products').select('*').order('created_at', { ascending: false });
    if (queryError) setError(queryError.message);
    else {
      const [{ data: statuses, error: statusError }, { data: bestSellers }] = await Promise.all([
        supabase.rpc('public_product_stock_status'),
        supabase.rpc('public_bestseller_product_ids'),
      ]);
      const statusRows = statuses || []; const statusById = new Map();
      const bestsellerIds = new Set((bestSellers || []).map(row => String(row.product_id)));
      for (const row of statusRows) {
        const current = statusById.get(row.product_id); const rank = { 'In Stock': 2, 'Low Stock': 1, 'Out of Stock': 0 };
        if (!current || rank[row.stock_status] > rank[current]) statusById.set(row.product_id, row.stock_status);
      }
      setProducts((data || []).map(product => ({ ...product, is_bestseller: bestsellerIds.has(String(product.id)), stock_status: statusById.get(product.id) || 'Out of Stock', stock_variants: statusRows.filter(row => row.product_id === product.id) })));
      if (statusError) setError(statusError.message); else setError('');
    }
    setLoading(false);
  }, []);
  useEffect(() => {
    if (!supabase) return undefined;
    refresh();
    const channel = supabase.channel('oorja-products-live').on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, refresh).subscribe();
    const { data: authListener } = supabase.auth.onAuthStateChange(() => window.setTimeout(refresh, 0));
    return () => { supabase.removeChannel(channel); authListener.subscription.unsubscribe(); };
  }, [refresh]);
  return { products, loading, error, refresh };
}

export function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price || 0);
}
