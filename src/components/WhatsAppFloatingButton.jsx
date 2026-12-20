import { MessageCircle } from 'lucide-react';
import { MAIN_PHONE, SECONDARY_PHONE, whatsappUrl } from '../lib/whatsapp';

export default function WhatsAppFloatingButton() {
  const message = 'Namaste OORJA, I would love some help with your collection.';
  return <details className="whatsapp-float">
    <summary aria-label="Choose a WhatsApp contact"><MessageCircle size={21}/><span>WhatsApp us</span></summary>
    <div className="whatsapp-float-menu" aria-label="WhatsApp contacts">
      <a href={whatsappUrl(message, MAIN_PHONE)} target="_blank" rel="noreferrer">Main · +91 {MAIN_PHONE}</a>
      <a href={whatsappUrl(message, SECONDARY_PHONE)} target="_blank" rel="noreferrer">Secondary · +91 {SECONDARY_PHONE}</a>
    </div>
  </details>;
}
