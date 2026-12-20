import { ArrowRight, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductGrid from '../components/ProductGrid';
import { useProducts } from '../lib/catalogue';
import { readWishlist, subscribeCustomerLists } from '../lib/customerLists';
export default function WishlistPage(){
 const {products,loading,error}=useProducts(); const [ids,setIds]=useState(readWishlist);
 useEffect(()=>subscribeCustomerLists(()=>setIds(readWishlist())),[]);
 const saved=ids.map(id=>products.find(p=>String(p.id)===id)).filter(p=>p?.available&&!p.sold);
 return <section className="catalogue-page page-wrap"><div className="catalogue-page-heading"><span className="section-kicker">SAVED FOR YOU</span><h1>Your <em>wishlist.</em></h1><p>Pieces you have saved on this device are gathered here.</p></div>{!loading&&!saved.length&&!error?<div className="catalogue-message"><Heart size={27} className="empty-flower"/><h2>Your wishlist is waiting.</h2><p>Save pieces you love with the heart on a product card.</p><Link to="/shop" className="button button-dark">Explore the collection <ArrowRight size={16}/></Link></div>:<ProductGrid products={saved} loading={loading} error={error} emptyTitle="Your saved pieces could not be loaded." emptyText="Please try again."/>}</section>
}
