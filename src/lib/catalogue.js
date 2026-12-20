import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
    if (queryError) setError(queryError.message);
    else {
      setProducts(data || []);
      setError('');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;
    refresh();
    const channel = supabase
      .channel('oorja-products-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, refresh)
      .subscribe();
    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      window.setTimeout(refresh, 0);
    });
    return () => {
      supabase.removeChannel(channel);
      authListener.subscription.unsubscribe();
    };
  }, [refresh]);

  return { products, loading, error, refresh };
}

export const MAIN_PHONE = '9886704215';
export const SECONDARY_PHONE = '9886388924';

export function productWhatsAppUrl(product, phone = MAIN_PHONE) {
  const details = [
    `Namaste OORJA, I’d love to know more about ${product.name}.`,
    product.price ? `Price: ₹${product.price}.` : '',
    product.sizes?.length ? `Sizes: ${product.sizes.join(', ')}.` : '',
    product.colours?.length ? `Colours: ${product.colours.join(', ')}.` : '',
    'Please share the details.',
  ].filter(Boolean).join(' ');
  return `https://wa.me/91${phone}?text=${encodeURIComponent(details)}`;
}

export function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(price || 0);
}
