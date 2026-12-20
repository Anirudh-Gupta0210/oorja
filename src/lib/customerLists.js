const WISHLIST_KEY = 'oorja-wishlist-v1';
const RECENT_KEY = 'oorja-recent-products-v1';
const EVENT_NAME = 'oorja-customer-lists-updated';

function read(key) {
  try { const value = JSON.parse(globalThis.localStorage?.getItem(key) || '[]'); return Array.isArray(value) ? value : []; }
  catch { return []; }
}
function write(key, value) {
  try { globalThis.localStorage?.setItem(key, JSON.stringify(value)); globalThis.dispatchEvent?.(new Event(EVENT_NAME)); }
  catch { /* Private browsing or storage limits should not block browsing. */ }
}
export function readWishlist() { return read(WISHLIST_KEY); }
export function toggleWishlist(id) {
  const values = readWishlist();
  const next = values.includes(String(id)) ? values.filter(value => value !== String(id)) : [String(id), ...values];
  write(WISHLIST_KEY, next);
  return next;
}
export function readRecentlyViewed() { return read(RECENT_KEY); }
export function recordRecentlyViewed(id, limit = 8) {
  const next = [String(id), ...readRecentlyViewed().filter(value => value !== String(id))].slice(0, limit);
  write(RECENT_KEY, next);
  return next;
}
export function subscribeCustomerLists(callback) {
  globalThis.addEventListener?.(EVENT_NAME, callback);
  globalThis.addEventListener?.('storage', callback);
  return () => { globalThis.removeEventListener?.(EVENT_NAME, callback); globalThis.removeEventListener?.('storage', callback); };
}
