import { ArrowLeft, ArrowRight, Flower2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { displayCategory, formatPrice, productWhatsAppUrl, useProducts } from '../lib/catalogue';
import { isStockVariantAvailable, MAIN_PHONE, SECONDARY_PHONE } from '../lib/whatsapp';

export default function ProductPage() {
  const { id } = useParams();
  const { products, loading, error } = useProducts();
  const product = products.find(item => String(item.id) === decodeURIComponent(id));
  const [imageIndex, setImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColour, setSelectedColour] = useState('');
  const [selectedPhone, setSelectedPhone] = useState(MAIN_PHONE);
  useEffect(() => { setImageIndex(0); setSelectedSize(''); setSelectedColour(''); setSelectedPhone(MAIN_PHONE); }, [id]);
  useEffect(() => {
    if (!product?.stock_variants?.length || selectedSize || selectedColour) return;
    const available = product.stock_variants.find(row => row.stock_status !== 'Out of Stock');
    if (available) { setSelectedSize(available.size || ''); setSelectedColour(available.colour || ''); }
  }, [product, selectedSize, selectedColour]);
  const images = product?.image_urls || [];
  if (loading) return <section className="page-wrap product-state"><span className="empty-flower">✳</span><h1>Gathering the details…</h1></section>;
  if (error || !product || product.sold || !product.available) return <section className="page-wrap product-state"><span className="empty-flower"><Flower2 size={30}/></span><span className="section-kicker">THIS PIECE ISN’T AVAILABLE</span><h1>Let’s find you <em>another.</em></h1><p>{error ? 'We couldn’t load this piece just now.' : 'It may have found its forever home. Take a look at the collection.'}</p><Link className="button button-dark" to="/shop"><ArrowLeft size={16}/> Back to the collection</Link></section>;
  const size = selectedSize || product.sizes?.[0] || '';
  const colour = selectedColour || product.colours?.[0] || '';
  const variant = product.stock_variants?.find(row => row.size === size && row.colour === colour);
  const availability = variant?.stock_status || 'Out of Stock';
  const canEnquire = isStockVariantAvailable(product.stock_variants, size, colour);
  const hasDiscount = product.discount_price !== null && product.discount_price !== undefined && product.discount_price !== '';
  const enquiryProduct = { ...product, selectedSize: size, selectedColour: colour };
  const productUrl = typeof window !== 'undefined' ? window.location.href : '';
  return <section className="product-detail page-wrap">
    <div className="product-detail-image-area"><div className="product-detail-image">{images.length ? <img src={images[imageIndex]} alt={`${product.name}${images.length > 1 ? `, image ${imageIndex + 1}` : ''}`}/> : <div className="product-placeholder"><Flower2 size={50}/><span>OORJA</span></div>}</div>{images.length > 1 && <div className="product-thumbnails" aria-label="Product photos">{images.map((src, index) => <button key={`${src}-${index}`} type="button" className={index === imageIndex ? 'selected' : ''} onClick={() => setImageIndex(index)} aria-label={`View product image ${index + 1}`}><img src={src} alt=""/></button>)}</div>}</div>
    <div className="product-detail-copy"><Link className="back-link" to="/shop"><ArrowLeft size={15}/> Back to the collection</Link><span className="section-kicker">{displayCategory(product.category)}</span><h1>{product.name}</h1><strong className="detail-price">{hasDiscount ? <><del>{formatPrice(product.price)}</del> {formatPrice(product.discount_price)}</> : formatPrice(product.price)}</strong><p className="detail-description">{product.description || 'A thoughtfully selected piece from OORJA. Reach out to us for details on fabric, fit and styling.'}</p>{product.material && <div className="detail-spec"><b>Material</b><span>{product.material}</span></div>}
      {product.sizes?.length > 0 && <label className="product-option">Size<select value={size} onChange={event => setSelectedSize(event.target.value)}>{product.sizes.map(option => <option key={option} value={option}>{option}</option>)}</select></label>}
      {product.colours?.length > 0 && <label className="product-option">Colour<select value={colour} onChange={event => setSelectedColour(event.target.value)}>{product.colours.map(option => <option key={option} value={option}>{option}</option>)}</select></label>}
      <div className={`availability availability-${availability.toLowerCase().replaceAll(' ', '-')}`}><span/>{availability}</div>
      {canEnquire ? <>
        <fieldset className="whatsapp-contact-picker"><legend>Choose WhatsApp contact</legend>
          <label><input type="radio" name="whatsapp-contact" value={MAIN_PHONE} checked={selectedPhone === MAIN_PHONE} onChange={() => setSelectedPhone(MAIN_PHONE)}/> Main · +91 {MAIN_PHONE}</label>
          <label><input type="radio" name="whatsapp-contact" value={SECONDARY_PHONE} checked={selectedPhone === SECONDARY_PHONE} onChange={() => setSelectedPhone(SECONDARY_PHONE)}/> Secondary · +91 {SECONDARY_PHONE}</label>
        </fieldset>
        <a className="button button-dark detail-enquire" href={productWhatsAppUrl(enquiryProduct, selectedPhone, productUrl)} target="_blank" rel="noreferrer">{product.negotiation_enabled ? 'Negotiate on WhatsApp' : 'Enquire on WhatsApp'} <ArrowRight size={16}/></a>
      </> : <p className="variant-unavailable" role="status">This size and colour are out of stock. Please select another available combination; OORJA will not receive an order enquiry for this variant.</p>}
      <p className="detail-footnote">No online payment · Just a personal conversation</p>
    </div>
  </section>;
}
