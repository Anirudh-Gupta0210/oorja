import test from 'node:test';
import assert from 'node:assert/strict';
import { isStockVariantAvailable, MAIN_PHONE, SECONDARY_PHONE, productWhatsAppUrl, whatsappUrl } from '../src/lib/whatsapp.js';
import { readRecentlyViewed, readWishlist, recordRecentlyViewed, toggleWishlist } from '../src/lib/customerLists.js';
import { bestSellers, csvReport, salesSummary } from '../src/lib/adminReports.js';
import { readFileSync } from 'node:fs';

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

test('wishlist and recently viewed lists persist unique product ids locally', () => {
  const values = new Map();
  globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  assert.deepEqual(toggleWishlist('kurti-1'), ['kurti-1']);
  assert.deepEqual(toggleWishlist('kurti-2'), ['kurti-2', 'kurti-1']);
  assert.deepEqual(toggleWishlist('kurti-1'), ['kurti-2']);
  recordRecentlyViewed('a'); recordRecentlyViewed('b'); recordRecentlyViewed('a');
  assert.deepEqual(readWishlist(), ['kurti-2']);
  assert.deepEqual(readRecentlyViewed(), ['a', 'b']);
  delete globalThis.localStorage;
});

test('sales summaries use recorded sales only and best sellers rank by pieces', () => {
  const now = new Date('2026-12-20T12:00:00');
  const sales = [
    { product_id: 'a', product_name: 'Kurti A', quantity: 2, unit_price: 100, sold_at: '2026-12-20T10:00:00' },
    { product_id: 'a', product_name: 'Kurti A', quantity: 1, unit_price: 90, sold_at: '2026-12-18T10:00:00' },
    { product_id: 'b', product_name: 'Legging B', quantity: 4, unit_price: 50, sold_at: '2026-11-28T10:00:00' },
  ];
  const summary = salesSummary(sales, now);
  assert.deepEqual(summary.today, { orders: 1, pieces: 2, revenue: 200 });
  assert.deepEqual(summary.last7Days, { orders: 2, pieces: 3, revenue: 290 });
  assert.deepEqual(summary.month, { orders: 2, pieces: 3, revenue: 290 });
  assert.equal(bestSellers(sales)[0].product_name, 'Legging B');
  assert.equal(bestSellers(sales)[0].pieces, 4);
  assert.equal(csvReport(['Name', 'Note'], [['Kurti', 'A "fine" print']]), '"Name","Note"\r\n"Kurti","A ""fine"" print"');
});

test('business tools migration is additive and keeps sensitive reports private', () => {
  const migration = readFileSync(new URL('../supabase/migrations/20261223_business_tools.sql', import.meta.url), 'utf8');
  assert.match(migration, /add column if not exists sku/i);
  assert.match(migration, /create table if not exists public\.admin_activity_logs/i);
  assert.match(migration, /owners can read admin activity/i);
  assert.match(migration, /role.*in \('admin', 'owner'\)/i);
  assert.match(migration, /returns table\(product_id uuid\)/i);
  assert.doesNotMatch(migration, /drop table\s/i);
  assert.match(migration, /revoke all on public\.admin_activity_logs from anon, authenticated/i);
});
