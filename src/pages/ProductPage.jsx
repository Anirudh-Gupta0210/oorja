import { ArrowLeft, ArrowRight, Flower2, X, ZoomIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { displayCategory, formatPrice, productWhatsAppUrl, useProducts } from '../lib/catalogue';
import { isStockVariantAvailable, MAIN_PHONE, SECONDARY_PHONE } from '../lib/whatsapp';
import { recordRecentlyViewed } from '../lib/customerLists';
import ProductGrid from '../components/ProductGrid';
import WishlistButton from '../components/WishlistButton';
import { ReviewSection } from '../components/ReviewSection';

export default function ProductPage() {
  const { id } = useParams();
  const { products, loading, error } = useProducts();
  const product = products.find(item => String(item.id) === decodeURIComponent(id));
  const images = product?.image_urls || [];
  const [imageIndex, setImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColour, setSelectedColour] = useState('');
  const [selectedPhone, setSelectedPhone] = useState(MAIN_PHONE);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  useEffect(() => { setImageIndex(0); setSelectedSize(''); setSelectedColour(''); setSelectedPhone(MAIN_PHONE); }, [id]);
  useEffect(() => {
    if (!product?.stock_variants?.length || selectedSize || selectedColour) return;
    const available = product.stock_variants.find(row => row.stock_status !== 'Out of Stock');
    if (available) { setSelectedSize(available.size || ''); setSelectedColour(available.colour || ''); }
  }, [product, selectedSize, selectedColour]);
  useEffect(() => { if (product?.id && product.available && !product.sold) recordRecentlyViewed(product.id); }, [product?.id, product?.available, product?.sold]);
  useEffect(() => {
    if (!zoomOpen) return undefined;
    const onKeyDown = event => { if (event.key === 'Escape') setZoomOpen(false); if (event.key === 'ArrowRight') setImageIndex(index => (index + 1) % Math.max(images.length, 1)); if (event.key === 'ArrowLeft') setImageIndex(index => (index - 1 + Math.max(images.length, 1)) % Math.max(images.length, 1)); };
    window.addEventListener('keydown', onKeyDown); return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen, images.length]);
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
    <div className="product-detail-image-area"><button className="product-detail-image" type="button" onClick={()=>images.length&&setZoomOpen(true)} aria-label="Open product image zoom">{images.length ? <img src={images[imageIndex]} alt={`${product.name}${images.length > 1 ? `, image ${imageIndex + 1}` : ''}`}/> : <div className="product-placeholder"><Flower2 size={50}/><span>OORJA</span></div>}<span className="zoom-hint"><ZoomIn size={16}/> Tap to zoom</span></button>{images.length > 1 && <div className="product-thumbnails" aria-label="Product photos">{images.map((src, index) => <button key={`${src}-${index}`} type="button" className={index === imageIndex ? 'selected' : ''} onClick={() => setImageIndex(index)} aria-label={`View product image ${index + 1}`}><img src={src} alt=""/></button>)}</div>}</div>
    <div className="product-detail-copy"><Link className="back-link" to="/shop"><ArrowLeft size={15}/> Back to the collection</Link><span className="section-kicker">{displayCategory(product.category)}</span><h1>{product.name}</h1><WishlistButton product={product}/><strong className="detail-price">{hasDiscount ? <><del>{formatPrice(product.price)}</del> {formatPrice(product.discount_price)}</> : formatPrice(product.price)}</strong><p className="detail-description">{product.description || 'A thoughtfully selected piece from OORJA. Reach out to us for details on fabric, fit and styling.'}</p>{product.material && <div className="detail-spec"><b>Material</b><span>{product.material}</span></div>}
      {product.sizes?.length > 0 && <label className="product-option">Size<select value={size} onChange={event => setSelectedSize(event.target.value)}>{product.sizes.map(option => <option key={option} value={option}>{option}</option>)}</select><button type="button" className="size-guide-trigger" onClick={()=>setSizeGuideOpen(true)}>Size guidance</button></label>}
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
    {zoomOpen && <div className="image-zoom-backdrop" role="dialog" aria-modal="true" aria-label={`${product.name} photo viewer`} onClick={()=>setZoomOpen(false)}><button type="button" className="zoom-close" aria-label="Close photo viewer" onClick={()=>setZoomOpen(false)}><X size={23}/></button>{images.length>1&&<button type="button" className="zoom-prev" aria-label="Previous photo" onClick={event=>{event.stopPropagation();setImageIndex(index=>(index-1+images.length)%images.length);}}>‹</button>}<img src={images[imageIndex]} alt={`${product.name}, enlarged photo ${imageIndex+1}`} onClick={event=>event.stopPropagation()}/>{images.length>1&&<button type="button" className="zoom-next" aria-label="Next photo" onClick={event=>{event.stopPropagation();setImageIndex(index=>(index+1)%images.length);}}>›</button>}</div>}
    {sizeGuideOpen && <div className="dialog-backdrop" role="presentation" onClick={()=>setSizeGuideOpen(false)}><section className="size-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="size-guide-title" onClick={event=>event.stopPropagation()}><button type="button" className="dialog-close" aria-label="Close size guidance" onClick={()=>setSizeGuideOpen(false)}><X size={20}/></button><span className="section-kicker">A PERSONAL FIT CHECK</span><h2 id="size-guide-title">Size guidance</h2><p>Available sizes for this piece: <strong>{product.sizes?.join(', ') || 'One size'}</strong>.</p><p>Fit and measurements can vary by style. Message OORJA for garment measurements before choosing if you would like help finding the right fit.</p>{canEnquire?<a className="button button-dark" href={productWhatsAppUrl(enquiryProduct, selectedPhone, productUrl)} target="_blank" rel="noreferrer">Ask about the fit <ArrowRight size={16}/></a>:<p role="status">The selected size and colour are out of stock. Choose another available combination before enquiring.</p>}</section></div>}
    <ReviewSection product={product}/>
    {products.filter(item=>item.id!==product.id&&item.available&&!item.sold&&item.category===product.category).length>0&&<section className="related-products page-wrap"><div className="page-heading"><div><span className="section-kicker">IN THE SAME COLLECTION</span><h2>You may also <em>love.</em></h2></div></div><ProductGrid products={products.filter(item=>item.id!==product.id&&item.available&&!item.sold&&item.category===product.category).slice(0,4)} /></section>}
  </section>;
}
