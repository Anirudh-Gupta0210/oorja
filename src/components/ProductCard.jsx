import { ArrowRight, Flower2, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { displayCategory, formatPrice } from '../lib/catalogue';
import { readWishlist, subscribeCustomerLists, toggleWishlist } from '../lib/customerLists';

export default function ProductCard({ product }) {
  const hasDiscount = product.discount_price !== null && product.discount_price !== undefined && product.discount_price !== '';
  const badges = [product.is_new_arrival && 'New arrival', hasDiscount && 'Sale', product.is_bestseller && 'Bestseller'].filter(Boolean);
  const [saved, setSaved] = useState(() => readWishlist().includes(String(product.id)));
  useEffect(() => subscribeCustomerLists(() => setSaved(readWishlist().includes(String(product.id)))), [product.id]);
  return <article className="product-card">
    <div className="product-card-image">
      {product.image_urls?.[0] ? <img src={product.image_urls[0]} alt={product.name} loading="lazy"/> : <div className="product-placeholder"><Flower2 size={34}/><span>OORJA</span></div>}
      <span className="product-tag">{displayCategory(product.category)}</span>
      {badges.length > 0 && <div className="product-badges" aria-label={badges.join(', ')}>{badges.map(badge => <span className={`product-badge product-badge-${badge.toLowerCase().replaceAll(' ', '-')}`} key={badge}>{badge}</span>)}</div>}
      <button type="button" className={`product-wishlist ${saved ? 'is-saved' : ''}`} aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`} aria-pressed={saved} onClick={() => setSaved(toggleWishlist(product.id).includes(String(product.id)))}><Heart size={17} fill={saved ? 'currentColor' : 'none'}/></button>
      <Link className="product-card-open" to={`/product/${encodeURIComponent(product.id)}`} aria-label={`View ${product.name}`}><ArrowRight size={17}/></Link>
    </div>
    <Link className="product-card-info" to={`/product/${encodeURIComponent(product.id)}`}><div><h3>{product.name}</h3><span>{product.colours?.join(' · ') || product.material || 'Thoughtfully selected'}</span><small className={`card-stock card-stock-${(product.stock_status || 'Out of Stock').toLowerCase().replaceAll(' ', '-')}`}>{product.stock_status || 'Out of Stock'}</small></div><strong className="product-card-price">{hasDiscount ? <><del>{formatPrice(product.price)}</del><span>{formatPrice(product.discount_price)}</span></> : <span>{formatPrice(product.price)}</span>}</strong></Link>
  </article>;
}
