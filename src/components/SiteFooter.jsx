import { Instagram } from 'lucide-react';
import { Link } from 'react-router-dom';
import Brand from './Brand';
import { MAIN_PHONE, SECONDARY_PHONE, whatsappUrl } from '../lib/whatsapp';

export default function SiteFooter() {
  return <footer className="site-footer">
    <div className="footer-main"><Brand light/><p>Indian wear for every<br/>beautiful version of you.</p><a className="footer-social" href="https://instagram.com" target="_blank" rel="noreferrer"><Instagram size={17}/> Follow along</a></div>
    <div className="footer-links"><div><span className="footer-label">EXPLORE</span><Link to="/shop">Shop the collection</Link><Link to="/new-arrivals">New arrivals</Link><Link to="/about">Our story</Link><Link to="/wishlist">Wishlist</Link></div><div><span className="footer-label">INFORMATION</span><Link to="/shipping">Shipping and delivery</Link><Link to="/returns">Returns and exchanges</Link><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms and conditions</Link></div><div><span className="footer-label">SAY HELLO</span><a href={whatsappUrl('Namaste OORJA, I would love some help with your collection.', MAIN_PHONE)} target="_blank" rel="noreferrer">WhatsApp Â· +91 {MAIN_PHONE}</a><a href={whatsappUrl('Namaste OORJA, I would love some help with your collection.', SECONDARY_PHONE)} target="_blank" rel="noreferrer">WhatsApp Â· +91 {SECONDARY_PHONE}</a><Link to="/contact">Contact the team</Link></div></div>
    <div className="footer-bottom"><span>Â© {new Date().getFullYear()} OORJA Â· HOUSE OF ETHNIC WEAR</span><span>MADE WITH CARE, IN INDIA <b>âœ³</b></span><Link to="/admin">OWNER LOGIN</Link></div>
  </footer>;
}
