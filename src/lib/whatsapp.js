export const MAIN_PHONE = '9886704215';
export const SECONDARY_PHONE = '9886388924';

export function whatsappUrl(message, phone = MAIN_PHONE) {
  return `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
}

export function isStockVariantAvailable(variants, size, colour) {
  const match = variants?.find(row => row.size === size && row.colour === colour);
  return Boolean(match && match.stock_status !== 'Out of Stock');
}

export function productWhatsAppMessage(product, productUrl = globalThis.location?.href || '') {
  const discounted = product.discount_price !== null && product.discount_price !== undefined && product.discount_price !== '';
  const price = discounted ? product.discount_price : product.price;
  const details = [
    `Namaste OORJA, I would like to ${product.negotiation_enabled ? 'discuss the price of' : 'enquire about'} ${product.name}.`,
    price !== null && price !== undefined ? `Price: INR ${price}${discounted ? ` (discounted from INR ${product.price})` : ''}.` : '',
    `Size: ${product.selectedSize || product.sizes?.[0] || 'Not specified'}.`,
    `Colour: ${product.selectedColour || product.colours?.[0] || 'Not specified'}.`,
    productUrl ? `Product: ${productUrl}` : '',
  ].filter(Boolean);
  return details.join('\n');
}

export function productWhatsAppUrl(product, phone = MAIN_PHONE, productUrl) {
  return whatsappUrl(productWhatsAppMessage(product, productUrl), phone);
}
