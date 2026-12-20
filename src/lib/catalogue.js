import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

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
      const { data: statuses, error: statusError } = await supabase.rpc('public_product_stock_status');
      const statusRows = statuses || []; const statusById = new Map();
      for (const row of statusRows) {
        const current = statusById.get(row.product_id); const rank = { 'In Stock': 2, 'Low Stock': 1, 'Out of Stock': 0 };
        if (!current || rank[row.stock_status] > rank[current]) statusById.set(row.product_id, row.stock_status);
      }
      setProducts((data || []).map(product => ({ ...product, stock_status: statusById.get(product.id) || 'Out of Stock', stock_variants: statusRows.filter(row => row.product_id === product.id) })));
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

export const MAIN_PHONE = '9886704215';
export const SECONDARY_PHONE = '9886388924';

export function productWhatsAppUrl(product, phone = MAIN_PHONE) {
  const hasDiscount = product.discount_price !== null && product.discount_price !== undefined && product.discount_price !== '';
  const currentPrice = hasDiscount ? product.discount_price : product.price;
  const details = [
    `Namaste OORJA, I would love to know more about ${product.name}.`,
    currentPrice !== null && currentPrice !== undefined ? `Price: INR ${currentPrice}${hasDiscount ? ` (discounted from INR ${product.price})` : ''}.` : '',
    product.sizes?.length ? `Size: ${product.sizes.join(', ')}.` : '',
    product.colours?.length ? `Colour: ${product.colours.join(', ')}.` : '',
    product.material ? `Material: ${product.material}.` : '',
    product.negotiation_enabled ? 'I would like to discuss the price.' : 'Please share the details.',
  ].filter(Boolean).join(' ');
  return `https://wa.me/91${phone}?text=${encodeURIComponent(details)}`;
}

export function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price || 0);
}
