import { ArrowRight, Flower2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../lib/catalogue';

export default function ProductCard({ product }) {
  return <Link className="product-card" to={`/product/${encodeURIComponent(product.id)}`}>
    <div className="product-card-image">
      {product.image_urls?.[0] ? <img src={product.image_urls[0]} alt={product.name} loading="lazy"/> : <div className="product-placeholder"><Flower2 size={34}/><span>OORJA</span></div>}
      <span className="product-tag">{product.category || 'OORJA EDIT'}</span><span className="product-card-arrow"><ArrowRight size={17}/></span>
    </div>
    <div className="product-card-info"><div><h3>{product.name}</h3><span>{product.colours?.join(' · ') || 'Thoughtfully selected'}</span></div><strong>{formatPrice(product.price)}</strong></div>
  </Link>;
}
