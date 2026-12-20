import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductGrid from '../components/ProductGrid';
import { useProducts } from '../lib/catalogue';

const heroImage = `${import.meta.env.BASE_URL}oorja-hero.png`;
const collections = [
  { name:'Sarees', note:'A timeless drape', photo:'photo-1610030469983-98e550d6193c' },
  { name:'Lehengas', note:'Made for the moment', photo:'photo-1597983073493-88cd35cf93a0' },
  { name:'Salwar suits', note:'Effortlessly elegant', photo:'photo-1583391733956-6c78276477e8' },
];

export default function HomePage() {
  const { products, loading, error } = useProducts();
  const featured = products.filter(p => p.available && !p.sold).slice(0, 4);
  return <>
    <section className="home-hero"><div className="home-hero-photo" style={{backgroundImage:`url("${heroImage}")`}} role="img" aria-label="Woman wearing a burgundy and gold silk saree in a heritage haveli"/><div className="home-hero-wash"/><div className="home-hero-copy"><p className="eyebrow"><span/> ROOTED IN HERITAGE, MADE FOR TODAY</p><h1>Wear the<br/><em>occasion.</em></h1><p>A considered collection of Indian wear for the moments that become memories.</p><Link className="button button-dark" to="/shop">Discover the collection <ArrowRight size={16}/></Link><span className="hero-note">PIECES TO TREASURE · MOMENTS TO REMEMBER</span></div><div className="hero-side-note">THE ART OF DRESSING WELL <span>—</span> EST. WITH LOVE</div><div className="hero-stamp"><span>THE</span><b>O</b><span>EDIT</span></div></section>
    <section className="home-intro page-wrap"><span className="section-kicker">A LITTLE ABOUT US</span><div className="home-intro-grid"><h2>Indian artistry,<br/><em>in every thread.</em></h2><div className="home-intro-copy"><i className="gold-rule"/><p>At OORJA, we believe what you wear should feel like you. Our handpicked pieces bring together beautiful craftsmanship, thoughtful detail and the joy of dressing up.</p><Link className="text-link" to="/about">Our story <ArrowRight size={15}/></Link></div></div><span className="intro-flower" aria-hidden="true">✳</span></section>
    <section className="home-collections"><div className="page-wrap collection-heading"><div><span className="section-kicker">FIND YOUR SOMETHING SPECIAL</span><h2>Curated for <em>every you.</em></h2></div><p>From the glow of a celebration to the grace of an everyday ritual.</p></div><div className="collection-grid">{collections.map((item,i) => <Link className="collection-card" key={item.name} to={`/shop?category=${encodeURIComponent(item.name)}`}><img src={`https://images.unsplash.com/${item.photo}?auto=format&fit=crop&w=1000&q=85`} alt={`Explore ${item.name}`} loading="lazy"/><span className="collection-shade"/><span className="collection-number">0{i+1}</span><span className="collection-copy"><small>{item.note}</small><strong>{item.name}</strong><span>EXPLORE <ArrowUpRight size={15}/></span></span></Link>)}</div><div className="collection-caption page-wrap">SELECTED WITH CARE <b>✳</b> WORN WITH JOY</div></section>
    <section className="home-featured page-wrap"><div className="page-heading"><div><span className="section-kicker">THE OORJA COLLECTION</span><h2>Pieces we <em>love.</em></h2></div><p>Every piece has a story.<br/>Find the one that feels like yours.</p></div><ProductGrid products={featured} loading={loading} error={error}/><div className="center-action"><Link className="button button-outline" to="/shop">Explore all pieces <ArrowRight size={16}/></Link></div></section>
    <section className="home-quote"><span className="section-kicker">A NOTE FROM OORJA</span><blockquote>“The finest things are the ones<br/>that make you feel <em>like yourself.</em>”</blockquote><span>With love, OORJA</span></section>
  </>;
}
