import test from 'node:test';
import assert from 'node:assert/strict';
import { isStockVariantAvailable, MAIN_PHONE, SECONDARY_PHONE, productWhatsAppUrl, whatsappUrl } from '../src/lib/whatsapp.js';

function decoded(url) {
  const parsed = new URL(url);
  return { number: parsed.pathname, message: parsed.searchParams.get('text') };
}

test('product enquiry defaults to the main contact and includes selected product details and URL', () => {
  const url = productWhatsAppUrl({ name: 'Floral Kurti', price: 1499, selectedSize: 'M', selectedColour: 'Indigo' }, MAIN_PHONE, 'https://oorja.example/oorja/product/42');
  const result = decoded(url);
  assert.equal(result.number, `/91${MAIN_PHONE}`);
  assert.match(result.message, /Floral Kurti/);
  assert.match(result.message, /INR 1499/);
  assert.match(result.message, /Size: M/);
  assert.match(result.message, /Colour: Indigo/);
  assert.match(result.message, /https:\/\/oorja\.example\/oorja\/product\/42/);
  assert.match(result.message, /enquire about/);
});

test('discounted negotiation enquiry uses the chosen secondary contact', () => {
  const result = decoded(productWhatsAppUrl({ name: 'Cotton Set', price: 2000, discount_price: 1700, selectedSize: 'L', selectedColour: 'Rose', negotiation_enabled: true }, SECONDARY_PHONE, 'https://oorja.example/product/7'));
  assert.equal(result.number, `/91${SECONDARY_PHONE}`);
  assert.match(result.message, /INR 1700 \(discounted from INR 2000\)/);
  assert.match(result.message, /Size: L/);
  assert.match(result.message, /Colour: Rose/);
  assert.match(result.message, /discuss the price of Cotton Set/);
  assert.match(result.message, /https:\/\/oorja\.example\/product\/7/);
});

test('public contact actions generate working main and secondary WhatsApp links', () => {
  const message = 'Namaste OORJA, I would love some help with your collection.';
  assert.equal(decoded(whatsappUrl(message, MAIN_PHONE)).number, `/91${MAIN_PHONE}`);
  assert.equal(decoded(whatsappUrl(message, SECONDARY_PHONE)).number, `/91${SECONDARY_PHONE}`);
  assert.equal(decoded(whatsappUrl(message)).message, message);
});

test('product enquiry makes an unavailable size or colour explicit in the message', () => {
  const result = decoded(productWhatsAppUrl({ name: 'Kurti', price: 900, selectedSize: 'XL', selectedColour: 'Green' }, MAIN_PHONE, 'https://oorja.example/product/9'));
  assert.match(result.message, /Size: XL/);
  assert.match(result.message, /Colour: Green/);
});

test('out of stock and missing size-colour combinations are never treated as available', () => {
  const variants = [{ size: 'M', colour: 'Blue', stock_status: 'Low Stock' }, { size: 'L', colour: 'Blue', stock_status: 'Out of Stock' }];
  assert.equal(isStockVariantAvailable(variants, 'M', 'Blue'), true);
  assert.equal(isStockVariantAvailable(variants, 'L', 'Blue'), false);
  assert.equal(isStockVariantAvailable(variants, 'M', 'Pink'), false);
});
