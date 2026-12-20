import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductGrid from '../components/ProductGrid';
import { displayCategory, PRODUCT_CATEGORIES, useProducts } from '../lib/catalogue';

export default function ShopPage({ arrivals = false }) {
  const { products, loading, error } = useProducts();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const requestedCategory = params.get('category');
  const selectedCategory = requestedCategory ? (PRODUCT_CATEGORIES.includes(requestedCategory) ? requestedCategory : 'Other Collections') : 'All pieces';
  const categories = PRODUCT_CATEGORIES;
  const filtered = useMemo(() => {
    let result = products.filter(p => p.available && !p.sold && (!arrivals || p.is_new_arrival));
    if (selectedCategory !== 'All pieces') result = result.filter(p => displayCategory(p.category) === selectedCategory);
    if (query) result = result.filter(p => `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(query.trim().toLowerCase()));
    return result;
  }, [products, selectedCategory, query, arrivals]);
  const heading = arrivals ? 'New arrivals' : 'The collection';
  return <section className="catalogue-page page-wrap">
    <div className="catalogue-page-heading"><span className="section-kicker">{arrivals ? 'JUST ARRIVED AT OORJA' : 'THE OORJA COLLECTION'}</span><h1>{arrivals ? <>Freshly <em>found.</em></> : <>Pieces we <em>love.</em></>}</h1><p>{arrivals ? 'A fresh edit of pieces, selected with care and ready to become part of your story.' : 'Every piece has a story. Find the one that feels like yours.'}</p></div>
    <div className="catalogue-controls"><div className="category-tabs" role="group" aria-label="Filter products by category">{['All pieces', ...categories].map(category => <button type="button" key={category} aria-pressed={selectedCategory===category} className={selectedCategory===category?'active':''} onClick={() => {const next=new URLSearchParams(params);if(category==='All pieces')next.delete('category');else next.set('category',category);setParams(next,{replace:true});}}>{category}</button>)}</div><label className="catalogue-search"><Search size={16}/><span className="sr-only">Search products</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search the collection"/>{query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X size={15}/></button>}</label></div>
    <div className="catalogue-count"><span>{loading ? 'Finding pieces…' : `${filtered.length} ${filtered.length===1?'piece':'pieces'}`}</span><span><SlidersHorizontal size={14}/>{selectedCategory}</span></div>
    <ProductGrid products={filtered} loading={loading} error={error} emptyTitle={query?'No pieces match your search.':'Our collection is being lovingly curated.'} emptyText={query?'Try a different name or category.':'Check back soon, or get in touch and we’ll help you find something lovely.'}/>
    <span className="sr-only">{heading}</span>
  </section>;
}
