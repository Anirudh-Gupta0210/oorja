import { ArrowLeft, ArrowRight, Flower2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatPrice, productWhatsAppUrl, useProducts } from '../lib/catalogue';

export default function ProductPage() {
  const { id } = useParams();
  const { products, loading, error } = useProducts();
  const product = products.find(item => String(item.id) === decodeURIComponent(id));
  const [imageIndex, setImageIndex] = useState(0);
  const images = product?.image_urls || [];
  if (loading) return <section className="page-wrap product-state"><span className="empty-flower">✳</span><h1>Gathering the details…</h1></section>;
  if (error || !product || product.sold || !product.available) return <section className="page-wrap product-state"><span className="empty-flower"><Flower2 size={30}/></span><span className="section-kicker">THIS PIECE ISN’T AVAILABLE</span><h1>Let’s find you <em>another.</em></h1><p>{error ? 'We couldn’t load this piece just now.' : 'It may have found its forever home. Take a look at the collection.'}</p><Link className="button button-dark" to="/shop"><ArrowLeft size={16}/> Back to the collection</Link></section>;
  return <section className="product-detail page-wrap">
    <div className="product-detail-image-area"><div className="product-detail-image">{images.length ? <img src={images[imageIndex]} alt={`${product.name}${images.length>1?`, image ${imageIndex+1}`:''}`}/> : <div className="product-placeholder"><Flower2 size={50}/><span>OORJA</span></div>}</div>{images.length>1&&<div className="product-thumbnails" aria-label="Product photos">{images.map((src,index)=><button key={`${src}-${index}`} type="button" className={index===imageIndex?'selected':''} onClick={()=>setImageIndex(index)} aria-label={`View product image ${index+1}`}><img src={src} alt=""/></button>)}</div>}</div>
    <div className="product-detail-copy"><Link className="back-link" to="/shop"><ArrowLeft size={15}/> Back to the collection</Link><span className="section-kicker">{product.category || 'THE OORJA EDIT'}</span><h1>{product.name}</h1><strong className="detail-price">{formatPrice(product.price)}</strong><p className="detail-description">{product.description || 'A thoughtfully selected piece from OORJA. Reach out to us for details on fabric, fit and styling.'}</p>{product.sizes?.length>0&&<div className="detail-spec"><b>Available sizes</b><span>{product.sizes.join(' · ')}</span></div>}{product.colours?.length>0&&<div className="detail-spec"><b>Colours</b><span>{product.colours.join(' · ')}</span></div>}<div className="availability"><span/> Available · Ask us for details</div><a className="button button-dark detail-enquire" href={productWhatsAppUrl(product)} target="_blank" rel="noreferrer">Enquire on WhatsApp <ArrowRight size={16}/></a><p className="detail-footnote">No online payment · Just a personal conversation</p></div>
  </section>;
}
