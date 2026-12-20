import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductGrid from '../components/ProductGrid';
import { displayCategory, PRODUCT_CATEGORIES, useProducts } from '../lib/catalogue';

export default function ShopPage({ arrivals = false }) {
  const { products, loading, error } = useProducts();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [sizeFilter, setSizeFilter] = useState('');
  const [colourFilter, setColourFilter] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const requestedCategory = params.get('category');
  const selectedCategory = requestedCategory ? (PRODUCT_CATEGORIES.includes(requestedCategory) ? requestedCategory : 'Other Collections') : 'All pieces';
  const categories = PRODUCT_CATEGORIES;
  const filtered = useMemo(() => {
    let result = products.filter(p => p.available && !p.sold && (!arrivals || p.is_new_arrival));
    if (selectedCategory !== 'All pieces') result = result.filter(p => displayCategory(p.category) === selectedCategory);
    if (query) result = result.filter(p => `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(query.trim().toLowerCase()));
    if (sizeFilter) result = result.filter(p => p.sizes?.includes(sizeFilter));
    if (colourFilter) result = result.filter(p => p.colours?.includes(colourFilter));
    if (minPrice !== '') result = result.filter(p => Number(p.discount_price ?? p.price) >= Number(minPrice));
    if (maxPrice !== '') result = result.filter(p => Number(p.discount_price ?? p.price) <= Number(maxPrice));
    return result;
  }, [products, selectedCategory, query, arrivals, sizeFilter, colourFilter, minPrice, maxPrice]);
  const sizes = [...new Set(products.flatMap(product => product.sizes || []))].sort();
  const colours = [...new Set(products.flatMap(product => product.colours || []))].sort();
  const suggestions = products.filter(p => p.available && !p.sold && (!arrivals || p.is_new_arrival)).slice(0, 8);
  const heading = arrivals ? 'New arrivals' : 'The collection';
  return <section className="catalogue-page page-wrap">
    <div className="catalogue-page-heading"><span className="section-kicker">{arrivals ? 'JUST ARRIVED AT OORJA' : 'THE OORJA COLLECTION'}</span><h1>{arrivals ? <>Freshly <em>found.</em></> : <>Pieces we <em>love.</em></>}</h1><p>{arrivals ? 'A fresh edit of pieces, selected with care and ready to become part of your story.' : 'Every piece has a story. Find the one that feels like yours.'}</p></div>
    <div className="catalogue-controls"><div className="category-tabs" role="group" aria-label="Filter products by category">{['All pieces', ...categories].map(category => <button type="button" key={category} aria-pressed={selectedCategory===category} className={selectedCategory===category?'active':''} onClick={() => {const next=new URLSearchParams(params);if(category==='All pieces')next.delete('category');else next.set('category',category);setParams(next,{replace:true});}}>{category}</button>)}</div><label className="catalogue-search"><Search size={16}/><span className="sr-only">Search products</span><input list="catalogue-suggestions" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search the collection"/><datalist id="catalogue-suggestions">{suggestions.map(product=><option key={product.id} value={product.name}/>)}</datalist>{query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X size={15}/></button>}</label></div>
    <div className="catalogue-filter-row" aria-label="Additional product filters"><label>Size<select value={sizeFilter} onChange={event=>setSizeFilter(event.target.value)}><option value="">Any size</option>{sizes.map(size=><option key={size}>{size}</option>)}</select></label><label>Colour<select value={colourFilter} onChange={event=>setColourFilter(event.target.value)}><option value="">Any colour</option>{colours.map(colour=><option key={colour}>{colour}</option>)}</select></label><label>From ₹<input inputMode="numeric" type="number" min="0" value={minPrice} onChange={event=>setMinPrice(event.target.value)} aria-label="Minimum price"/></label><label>To ₹<input inputMode="numeric" type="number" min="0" value={maxPrice} onChange={event=>setMaxPrice(event.target.value)} aria-label="Maximum price"/></label><button type="button" className="filter-clear" onClick={()=>{setSizeFilter('');setColourFilter('');setMinPrice('');setMaxPrice('');}}>Clear filters</button></div>
    <div className="catalogue-count"><span>{loading ? 'Finding pieces…' : `${filtered.length} ${filtered.length===1?'piece':'pieces'}`}</span><span><SlidersHorizontal size={14}/>{selectedCategory}</span></div>
    <ProductGrid products={filtered} loading={loading} error={error} emptyTitle={query?'No pieces match your search.':'Our collection is being lovingly curated.'} emptyText={query?'Try a different name or category.':'Check back soon, or get in touch and we’ll help you find something lovely.'}/>
    <span className="sr-only">{heading}</span>
  </section>;
}
