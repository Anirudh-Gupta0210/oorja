import { MessageCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { MAIN_PHONE, SECONDARY_PHONE, whatsappUrl } from '../lib/whatsapp';

export default function WhatsAppFloatingButton() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/product/')) return null;
  const message = 'Namaste OORJA, I would love some help with your collection.';
  return <details className="whatsapp-float">
    <summary aria-label="Choose a WhatsApp contact"><MessageCircle size={21}/><span>WhatsApp us</span></summary>
    <div className="whatsapp-float-menu" aria-label="WhatsApp contacts">
      <a href={whatsappUrl(message, MAIN_PHONE)} target="_blank" rel="noreferrer">Main Â· +91 {MAIN_PHONE}</a>
      <a href={whatsappUrl(message, SECONDARY_PHONE)} target="_blank" rel="noreferrer">Secondary Â· +91 {SECONDARY_PHONE}</a>
    </div>
  </details>;
}
