import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductGrid from '../components/ProductGrid';
import { useProducts } from '../lib/catalogue';

const heroImage = `${import.meta.env.BASE_URL}oorja-hero.png`;
const collections = [
  { name: 'Kurtis', note: 'Ease with a little grace' },
  { name: 'Leggings', note: 'The perfect everyday pair' },
  { name: 'Langas', note: 'Made for the moment' },
];

export default function HomePage() {
  const { products, loading, error } = useProducts();
  const featured = products.filter(product => product.available && !product.sold && product.featured).slice(0, 4);
  return <>
    <section className="home-hero"><div className="home-hero-photo" style={{ backgroundImage: `url("${heroImage}")` }} role="img" aria-label="OORJA Indian ethnic wear campaign"/><div className="home-hero-wash"/><div className="home-hero-copy"><p className="eyebrow"><span/> ROOTED IN HERITAGE, MADE FOR TODAY</p><h1>Wear the<br/><em>occasion.</em></h1><p>A considered collection of Indian wear for the moments that become memories.</p><Link className="button button-dark" to="/shop">Discover the collection <ArrowRight size={16}/></Link><span className="hero-note">PIECES TO TREASURE · MOMENTS TO REMEMBER</span></div><div className="hero-side-note">THE ART OF DRESSING WELL <span>—</span> EST. WITH LOVE</div><div className="hero-stamp"><span>THE</span><b>O</b><span>EDIT</span></div></section>
    <section className="home-intro page-wrap"><span className="section-kicker">A LITTLE ABOUT US</span><div className="home-intro-grid"><h2>Indian artistry,<br/><em>in every thread.</em></h2><div className="home-intro-copy"><i className="gold-rule"/><p>At OORJA, we believe what you wear should feel like you. Our handpicked pieces bring together beautiful craftsmanship, thoughtful detail and the joy of dressing up.</p><Link className="text-link" to="/about">Our story <ArrowRight size={15}/></Link></div></div><span className="intro-flower" aria-hidden="true">✳</span></section>
    <section className="home-collections"><div className="page-wrap collection-heading"><div><span className="section-kicker">FIND YOUR SOMETHING SPECIAL</span><h2>Curated for <em>every you.</em></h2></div><p>From the glow of a celebration to the grace of an everyday ritual.</p></div><div className="collection-grid">{collections.map((item, index) => { const photo = products.find(product => product.category?.toLowerCase() === item.name.toLowerCase() && product.available && !product.sold && product.image_urls?.[0])?.image_urls[0]; return <Link className={`collection-card${photo ? '' : ' collection-card-ornament'}`} key={item.name} to={`/shop?category=${encodeURIComponent(item.name)}`}>{photo ? <img src={photo} alt={`Explore OORJA ${item.name}`} loading="lazy"/> : <span className="collection-initial" aria-hidden="true">O</span>}<span className="collection-shade"/><span className="collection-number">0{index + 1}</span><span className="collection-copy"><small>{item.note}</small><strong>{item.name}</strong><span>EXPLORE <ArrowUpRight size={15}/></span></span></Link>; })}</div><div className="collection-caption page-wrap">SELECTED WITH CARE <b>✳</b> WORN WITH JOY</div></section>
    <section className="home-featured page-wrap"><div className="page-heading"><div><span className="section-kicker">THE OORJA COLLECTION</span><h2>Pieces we <em>love.</em></h2></div><p>Every piece has a story.<br/>Find the one that feels like yours.</p></div><ProductGrid products={featured} loading={loading} error={error} emptyTitle="Our featured pieces are being selected." emptyText="Visit the collection to discover every available OORJA piece."/><div className="center-action"><Link className="button button-outline" to="/shop">Explore all pieces <ArrowRight size={16}/></Link></div></section>
    <section className="home-quote"><span className="section-kicker">A NOTE FROM OORJA</span><blockquote>“The finest things are the ones<br/>that make you feel <em>like yourself.</em>”</blockquote><span>With love, OORJA</span></section>
  </>;
}
