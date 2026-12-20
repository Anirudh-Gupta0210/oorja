import { ArrowRight, Flower2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductCard from './ProductCard';

export default function ProductGrid({ products, loading, error, emptyTitle = 'The collection is being lovingly curated.', emptyText = 'Check back soon, or get in touch and we’ll help you find something lovely.' }) {
  if (loading) return <div className="product-grid-loading" role="status" aria-label="Loading products"><span className="sr-only">Loading products</span><div className="product-grid">{Array.from({ length: 4 }, (_, index) => <article className="product-skeleton" key={index} aria-hidden="true"><div className="product-skeleton-image"/><div className="product-skeleton-title"/><div className="product-skeleton-caption"/><div className="product-skeleton-price"/></article>)}</div></div>;
  if (error) return <div className="catalogue-message" role="alert"><span className="empty-flower">✳</span><h2>We couldn’t load the collection.</h2><p>Please try again in a moment.</p></div>;
  if (!products.length) return <div className="catalogue-message"><span className="empty-flower"><Flower2 size={29}/></span><span className="section-kicker">A NEW CHAPTER IS COMING</span><h2>{emptyTitle}</h2><p>{emptyText}</p><Link className="text-link" to="/contact">Ask us about the collection <ArrowRight size={15}/></Link></div>;
  return <div className="product-grid">{products.map(product => <ProductCard key={product.id} product={product}/>)}</div>;
}
