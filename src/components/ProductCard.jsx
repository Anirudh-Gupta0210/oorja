import { ArrowRight, Flower2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { displayCategory, formatPrice } from '../lib/catalogue';

export default function ProductCard({ product }) {
  const hasDiscount = product.discount_price !== null && product.discount_price !== undefined && product.discount_price !== '';
  return <Link className="product-card" to={`/product/${encodeURIComponent(product.id)}`}>
    <div className="product-card-image">
      {product.image_urls?.[0] ? <img src={product.image_urls[0]} alt={product.name} loading="lazy"/> : <div className="product-placeholder"><Flower2 size={34}/><span>OORJA</span></div>}
      <span className="product-tag">{displayCategory(product.category)}</span><span className="product-card-arrow"><ArrowRight size={17}/></span>
    </div>
    <div className="product-card-info"><div><h3>{product.name}</h3><span>{product.colours?.join(' · ') || product.material || 'Thoughtfully selected'}</span><small className={`card-stock card-stock-${(product.stock_status || 'Out of Stock').toLowerCase().replaceAll(' ', '-')}`}>{product.stock_status || 'Out of Stock'}</small></div><strong>{hasDiscount ? <><del>{formatPrice(product.price)}</del><br/>{formatPrice(product.discount_price)}</> : formatPrice(product.price)}</strong></div>
  </Link>;
}
