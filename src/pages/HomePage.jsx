import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductGrid from '../components/ProductGrid';
import { useProducts } from '../lib/catalogue';
import { readRecentlyViewed, readWishlist, subscribeCustomerLists } from '../lib/customerLists';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const heroImage = `${import.meta.env.BASE_URL}oorja-hero.png`;
const collections = [
  { name: 'Kurtis', note: 'Cotton, print and quiet detail', image: `${import.meta.env.BASE_URL}categories/kurtis.jpg`, alt: 'Indian woman wearing a finely embroidered ivory kurti' },
  { name: 'Leggings', note: 'A colour for every day', image: `${import.meta.env.BASE_URL}categories/leggings.jpg`, alt: 'A clear catalogue view of leggings in several colours' },
  { name: 'Other Collections', note: 'Find your next favourite', image: `${import.meta.env.BASE_URL}categories/other-collections.jpg`, alt: 'A boutique collection of women’s everyday and ethnic clothing' },
];

export default function HomePage() {
  const { products, loading, error } = useProducts();
  const featured = products.filter(product => product.available && !product.sold && product.featured).slice(0, 4);
  const newArrivals = products.filter(product => product.available && !product.sold && product.is_new_arrival).slice(0, 4);
  const [savedIds, setSavedIds] = useState(readWishlist);
  const [recentIds, setRecentIds] = useState(readRecentlyViewed);
  const [bestsellerIds, setBestsellerIds] = useState([]);
  useEffect(() => subscribeCustomerLists(() => { setSavedIds(readWishlist()); setRecentIds(readRecentlyViewed()); }), []);
  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    supabase.rpc('public_bestseller_product_ids').then(({ data, error: queryError }) => { if (active && !queryError) setBestsellerIds((data || []).map(row => String(row.product_id))); });
    return () => { active = false; };
  }, []);
  const savedProducts = savedIds.map(id => products.find(product => String(product.id) === id)).filter(product => product?.available && !product.sold).slice(0, 4);
  const recentProducts = recentIds.map(id => products.find(product => String(product.id) === id)).filter(product => product?.available && !product.sold).slice(0, 4);
  const bestsellerProducts = bestsellerIds.map(id => products.find(product => String(product.id) === id)).filter(product => product?.available && !product.sold);
  const galleryProducts = products.filter(product => product.available && !product.sold && product.image_urls?.length).slice(0, 6);
  return <>
    <section className="home-hero"><div className="home-hero-photo" style={{ backgroundImage: `url("${heroImage}")` }} role="img" aria-label="OORJA Indian ethnic wear campaign"/><div className="home-hero-wash"/><div className="home-hero-copy"><p className="eyebrow"><span/> ROOTED IN HERITAGE, MADE FOR TODAY</p><h1>Wear the<br/><em>occasion.</em></h1><p>A considered collection of Indian wear for the moments that become memories.</p><Link className="button button-dark" to="/shop">Discover the collection <ArrowRight size={16}/></Link><span className="hero-note">PIECES TO TREASURE · MOMENTS TO REMEMBER</span></div><div className="hero-side-note">THE ART OF DRESSING WELL <span>—</span> EST. WITH LOVE</div><div className="hero-stamp"><span>THE</span><b>O</b><span>EDIT</span></div></section>
    <section className="home-intro page-wrap"><span className="section-kicker">A LITTLE ABOUT US</span><div className="home-intro-grid"><h2>Indian artistry,<br/><em>in every thread.</em></h2><div className="home-intro-copy"><i className="gold-rule"/><p>At OORJA, we believe what you wear should feel like you. Our handpicked pieces bring together beautiful craftsmanship, thoughtful detail and the joy of dressing up.</p><Link className="text-link" to="/about">Our story <ArrowRight size={15}/></Link></div></div><span className="intro-flower" aria-hidden="true">✳</span></section>
    <section className="home-collections"><div className="page-wrap collection-heading"><div><span className="section-kicker">FIND YOUR SOMETHING SPECIAL</span><h2>Curated for <em>every you.</em></h2></div><p>From the glow of a celebration to the grace of an everyday ritual.</p></div><div className="collection-grid">{collections.map((item, index) => <Link className={`collection-card collection-card-${item.name.toLowerCase().replaceAll(' ', '-')}`} key={item.name} to={`/shop?category=${encodeURIComponent(item.name)}`}><img src={item.image} alt={item.alt} loading="lazy" width="1400" height="1000"/><span className="collection-shade"/><span className="collection-number">0{index + 1}</span><span className="collection-copy"><small>{item.note}</small><strong>{item.name}</strong><span>EXPLORE <ArrowUpRight size={15}/></span></span></Link>)}</div><div className="collection-caption page-wrap">SELECTED WITH CARE <b>✳</b> WORN WITH JOY</div></section>
    <section className="home-featured page-wrap"><div className="page-heading"><div><span className="section-kicker">THE OORJA COLLECTION</span><h2>Pieces we <em>love.</em></h2></div><p>Every piece has a story.<br/>Find the one that feels like yours.</p></div><ProductGrid products={featured} loading={loading} error={error} emptyTitle="Our featured pieces are being selected." emptyText="Visit the collection to discover every available OORJA piece."/><div className="center-action"><Link className="button button-outline" to="/shop">Explore all pieces <ArrowRight size={16}/></Link></div></section>
    {newArrivals.length>0&&<section className="home-featured home-new-arrivals page-wrap"><div className="page-heading"><div><span className="section-kicker">JUST ADDED</span><h2>Newly <em>arrived.</em></h2></div><Link className="text-link" to="/new-arrivals">See all new arrivals <ArrowRight size={15}/></Link></div><ProductGrid products={newArrivals}/></section>}
    {bestsellerProducts.length>0&&<section className="home-featured page-wrap"><div className="page-heading"><div><span className="section-kicker">LOVED BY OORJA CUSTOMERS</span><h2>Best <em>sellers.</em></h2></div></div><ProductGrid products={bestsellerProducts}/></section>}
    {savedProducts.length>0&&<section className="home-personal page-wrap"><div className="page-heading"><div><span className="section-kicker">SAVED ON THIS DEVICE</span><h2>Your <em>wishlist.</em></h2></div></div><ProductGrid products={savedProducts}/></section>}
    {recentProducts.length>0&&<section className="home-personal home-recent page-wrap"><div className="page-heading"><div><span className="section-kicker">PICK UP WHERE YOU LEFT OFF</span><h2>Recently <em>viewed.</em></h2></div></div><ProductGrid products={recentProducts}/></section>}
    {galleryProducts.length>0&&<section className="social-gallery"><div className="page-wrap social-gallery-heading"><div><span className="section-kicker">A CLOSER LOOK AT OORJA</span><h2>In the <em>details.</em></h2></div><a className="text-link" href="https://instagram.com" target="_blank" rel="noreferrer">Find us on Instagram <ArrowUpRight size={15}/></a></div><div className="social-gallery-grid">{galleryProducts.map(product=><Link key={product.id} to={`/product/${encodeURIComponent(product.id)}`} aria-label={`View ${product.name}`}><img src={product.image_urls[0]} alt={product.name} loading="lazy"/><span>{product.name}</span></Link>)}</div></section>}
    <section className="home-quote"><span className="section-kicker">A NOTE FROM OORJA</span><blockquote>“The finest things are the ones<br/>that make you feel <em>like yourself.</em>”</blockquote><span>With love, OORJA</span></section>
  </>;
}
