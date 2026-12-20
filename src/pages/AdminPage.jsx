import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BarChart3, Boxes, Copy, MessageSquare, FileText, Eye, Flower2, LayoutDashboard, LogOut, Menu, Package2, Plus, Trash2, Upload, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import Brand from '../components/Brand';
import { displayCategory, formatPrice, PRODUCT_CATEGORIES, useProducts } from '../lib/catalogue';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { bestSellers, csvReport, salesSummary } from '../lib/adminReports';
import ReviewModeration from '../components/ReviewModeration';
import PolicyAdmin from '../components/PolicyAdmin';

const emptyProduct = () => ({ name: '', sku: '', category: 'Kurtis', description: '', material: '', price: '', discount_price: '', sizes: [], colours: [], image_urls: [], available: true, sold: false, negotiation_enabled: false, featured: false, is_new_arrival: false });
const toForm = product => product ? { ...product, category: displayCategory(product.category), sizes: product.sizes || [], colours: product.colours || [], image_urls: product.image_urls || [], material: product.material || '', discount_price: product.discount_price ?? '' } : emptyProduct();
const listValue = value => Array.isArray(value) ? value.join(', ') : value || '';
const parseList = value => (Array.isArray(value) ? value : String(value || '').split(',')).map(item => item.trim()).filter(Boolean);
const variantKey = (size, colour) => `${size}\u0000${colour}`;
const storagePath = url => { try { return decodeURIComponent(new URL(url).pathname.split('/product-images/')[1] || ''); } catch { return ''; } };
function downloadReport(csv, filename) {
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url);
}

async function optimizeImage(file) {
  if (file.size < 1_200_000 || !('createImageBitmap' in window)) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d', { alpha: false }).drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.88));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp', lastModified: Date.now() });
}

export default function AdminPage() {
  const { products, loading, error: catalogueError, refresh } = useProducts();
  const [session, setSession] = useState(null); const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [form, setForm] = useState(emptyProduct); const [stockDraft, setStockDraft] = useState({}); const [editing, setEditing] = useState(false); const [editingId, setEditingId] = useState('');
  const [busy, setBusy] = useState(false); const [uploading, setUploading] = useState(false); const [uploadProgress, setUploadProgress] = useState(''); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [pendingImageDeletes, setPendingImageDeletes] = useState([]); const [showPreview, setShowPreview] = useState(false);
  const [newlyUploadedImages, setNewlyUploadedImages] = useState([]);
  const [search, setSearch] = useState(''); const [productCategoryFilter, setProductCategoryFilter] = useState('All'); const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [inventory, setInventory] = useState([]); const [movements, setMovements] = useState([]); const [inventoryLoading, setInventoryLoading] = useState(false); const [inventoryError, setInventoryError] = useState(''); const [inventoryNotice, setInventoryNotice] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All'); const [stockProduct, setStockProduct] = useState(''); const [stockSize, setStockSize] = useState(''); const [stockColour, setStockColour] = useState(''); const [amount, setAmount] = useState('1'); const [target, setTarget] = useState('');
  const [section, setSection] = useState('overview'); const [mobileNavOpen, setMobileNavOpen] = useState(false); const [activity, setActivity] = useState([]); const [activityError, setActivityError] = useState('');
  const [sales, setSales] = useState([]); const [salesLoading, setSalesLoading] = useState(false); const [salesError, setSalesError] = useState('');
  const localNow = new Date(); const [saleProduct, setSaleProduct] = useState(''); const [saleSize, setSaleSize] = useState(''); const [saleColour, setSaleColour] = useState(''); const [saleQuantity, setSaleQuantity] = useState('1'); const [salePrice, setSalePrice] = useState(''); const [saleDate, setSaleDate] = useState(new Date(localNow.getTime() - localNow.getTimezoneOffset() * 60000).toISOString().slice(0, 16)); const [saleNote, setSaleNote] = useState(''); const [saleSaving, setSaleSaving] = useState(false); const [salesProductFilter, setSalesProductFilter] = useState('All'); const [salesFrom, setSalesFrom] = useState(''); const [salesTo, setSalesTo] = useState('');
  const userRole = session?.user?.app_metadata?.role;
  const isAdmin = ['admin', 'owner', 'staff'].includes(userRole);
  const isOwner = ['admin', 'owner'].includes(userRole);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthLoading(false); });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => { setSession(next); setAuthLoading(false); });
    return () => data.subscription.unsubscribe();
  }, []);

  const refreshInventory = useCallback(async () => {
    if (!supabase) return;
    setInventoryLoading(true); setInventoryError('');
    const [{ data: rows, error: rowError }, { data: history, error: historyError }] = await Promise.all([
      supabase.from('product_inventory').select('*').order('updated_at', { ascending: false }),
      supabase.from('inventory_movements').select('*').order('created_at', { ascending: false }),
    ]);
    if (rowError || historyError) setInventoryError(rowError?.message || historyError?.message || 'Unable to load inventory.');
    else { setInventory(rows || []); setMovements(history || []); }
    setInventoryLoading(false);
  }, []);
  const refreshSales = useCallback(async () => {
    if (!supabase) return;
    setSalesLoading(true); setSalesError('');
    const { data, error: queryError } = await supabase.from('sales').select('*').order('sold_at', { ascending: false });
    if (queryError) { setSalesError(queryError.message); setSales([]); }
    else setSales(data || []);
    setSalesLoading(false);
  }, []);
  const refreshActivity = useCallback(async () => {
    if (!supabase) return;
    const { data, error: queryError } = await supabase.from('admin_activity_logs').select('id,action,entity_type,summary,created_at').order('created_at', { ascending: false }).limit(8);
    if (queryError) setActivityError(queryError.message); else { setActivity(data || []); setActivityError(''); }
  }, []);
  useEffect(() => { if (isAdmin) refreshInventory(); }, [isAdmin, refreshInventory]);
  useEffect(() => { if (isAdmin) refreshSales(); }, [isAdmin, refreshSales]);
  useEffect(() => {
    if (!isOwner || !supabase) return undefined;
    refreshActivity();
    const channel = supabase.channel('oorja-admin-activity-live').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'admin_activity_logs' }, refreshActivity).subscribe();
    return () => supabase.removeChannel(channel);
  }, [isOwner, refreshActivity]);
  useEffect(() => {
    if (!isAdmin || !supabase) return undefined;
    const channel = supabase.channel('oorja-admin-inventory-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'product_inventory' }, refreshInventory)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'inventory_movements' }, refreshInventory)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, refreshSales).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [isAdmin, refreshInventory, refreshSales]);

  async function login(event) {
    event.preventDefault(); setBusy(true); setError('');
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password }); setBusy(false);
    if (authError) setError(authError.message); else if (data.session?.user?.app_metadata?.role !== 'admin') { await supabase.auth.signOut(); setSession(null); setError('This account does not have OORJA owner access.'); }
  }
  async function logout() { await supabase.auth.signOut(); setSession(null); resetEditor(); }
  function resetEditor(discardUploads = true) {
    if (discardUploads && newlyUploadedImages.length) deleteStorageImages(newlyUploadedImages);
    setNewlyUploadedImages([]); setForm(emptyProduct()); setStockDraft({}); setEditing(false); setEditingId(''); setPendingImageDeletes([]); setShowPreview(false);
  }
  async function deleteStorageImages(urls) {
    const paths = urls.map(storagePath).filter(Boolean);
    if (!paths.length) return null;
    const { error: deleteError } = await supabase.storage.from('product-images').remove(paths);
    return deleteError;
  }
  async function uploadImages(event) {
    const files = Array.from(event.target.files || []); event.target.value = '';
    const accepted = files.filter(file => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type));
    if (!accepted.length) { if (files.length) setError('Choose JPG, PNG or WebP photos.'); return; }
    setUploading(true); setError(''); const uploaded = []; let done = 0;
    for (const file of accepted) {
      setUploadProgress(`Preparing ${done + 1} of ${accepted.length}: ${file.name}`);
      try {
        const optimized = await optimizeImage(file);
        if (optimized.size > 8 * 1024 * 1024) throw new Error('Photo exceeds the 8 MB storage limit, even after optimization. Choose a smaller image.');
        const path = `${crypto.randomUUID()}-${optimized.name.replace(/[^a-zA-Z0-9._-]/g, '')}`;
        const { error: uploadError } = await supabase.storage.from('product-images').upload(path, optimized, { upsert: false, contentType: optimized.type, cacheControl: '31536000' });
        if (uploadError) throw uploadError;
        uploaded.push(supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl); done++;
        setUploadProgress(`Uploaded ${done} of ${accepted.length} photos`);
      } catch (uploadError) { setError(`Could not upload ${file.name}: ${uploadError.message || 'Please try again.'}`); break; }
    }
    setForm(current => ({ ...current, image_urls: [...current.image_urls, ...uploaded] })); setNewlyUploadedImages(current => [...current, ...uploaded]); setUploading(false); window.setTimeout(() => setUploadProgress(''), 1800);
  }
  function removeImage(url) { setForm(current => ({ ...current, image_urls: current.image_urls.filter(item => item !== url) })); setPendingImageDeletes(current => [...current, url]); }
  function reorderImage(index, direction) {
    const nextIndex = index + direction; if (nextIndex < 0 || nextIndex >= form.image_urls.length) return;
    const next = [...form.image_urls]; [next[index], next[nextIndex]] = [next[nextIndex], next[index]]; setForm(current => ({ ...current, image_urls: next }));
  }
  async function beginEdit(product) {
    const { data: currentInventory, error: stockReadError } = await supabase.from('product_inventory').select('*').eq('product_id', product.id);
    if (stockReadError) { setError(`Could not load current variant stock: ${stockReadError.message}`); return; }
    const productRows = currentInventory || [];
    setInventory(current => [...current.filter(row => row.product_id !== product.id), ...productRows]);
    setForm(toForm(product)); setEditing(true); setEditingId(product.id); setError(''); setNotice(''); setPendingImageDeletes([]); setNewlyUploadedImages([]); setShowPreview(false);
    const draft = {}; for (const row of productRows) draft[variantKey(row.size, row.colour)] = row.quantity;
    setStockDraft(draft); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function duplicateProduct(product) {
    const copy = toForm(product); delete copy.id; delete copy.created_at; delete copy.updated_at;
    copy.name = `${product.name} (copy)`; copy.sku = ''; copy.featured = false; copy.is_new_arrival = false;
    setForm(copy); setStockDraft({}); setEditing(false); setEditingId(''); setPendingImageDeletes([]); setNewlyUploadedImages([]); setShowPreview(false); setError(''); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function saveProduct(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    const sizes = parseList(form.sizes); const colours = parseList(form.colours);
    const variants = (sizes.length ? sizes : ['']).flatMap(size => (colours.length ? colours : ['']).map(colour => ({ size, colour })));
    const price = Number(form.price); const discount = form.discount_price === '' ? null : Number(form.discount_price);
    if (discount !== null && (!Number.isFinite(discount) || discount < 0 || discount >= price)) { setError('Discount price must be lower than the selling price.'); setBusy(false); return; }
    const stockValues = variants.map(variant => ({ ...variant, quantity: Number(stockDraft[variantKey(variant.size, variant.colour)] ?? inventory.find(row => row.product_id === editingId && row.size === variant.size && row.colour === variant.colour)?.quantity ?? 0) }));
    const invalidStock = stockValues.find(variant => !Number.isInteger(variant.quantity) || variant.quantity < 0);
    if (invalidStock) { setError(`Enter a whole stock quantity of zero or more for ${invalidStock.size || 'one size'} / ${invalidStock.colour || 'default colour'}.`); setBusy(false); return; }
    const payload = { name: form.name.trim(), category: form.category, description: form.description.trim(), material: form.material.trim(), price, discount_price: discount, sizes, colours, image_urls: [...form.image_urls], available: form.available, sold: form.sold, negotiation_enabled: form.negotiation_enabled, featured: form.featured, is_new_arrival: form.is_new_arrival };
    if (form.sku?.trim()) payload.sku = form.sku.trim();
    const query = editing ? supabase.from('products').update(payload).eq('id', editingId).select().single() : supabase.from('products').insert(payload).select().single();
    const { data: saved, error: saveError } = await query;
    if (saveError) { setError(`Product could not be saved: ${saveError.message}`); setBusy(false); return; }
    let stockFailure = '';
    for (const variant of stockValues) {
      const { error: stockError } = await supabase.rpc('set_inventory_quantity', { p_product_id: saved.id, p_size: variant.size, p_colour: variant.colour, p_target_quantity: variant.quantity, p_reason: editing ? 'correction' : 'initial stock' });
      if (stockError) { stockFailure = `Product saved, but stock could not be saved for ${variant.size || 'one size'} / ${variant.colour || 'default colour'}: ${stockError.message}`; break; }
    }
    if (!stockFailure && editing) {
      const currentVariantKeys = new Set(variants.map(variant => variantKey(variant.size, variant.colour)));
      for (const oldVariant of inventory.filter(row => row.product_id === saved.id && !currentVariantKeys.has(variantKey(row.size, row.colour)))) {
        if (oldVariant.quantity === 0) continue;
        const { error: retireError } = await supabase.rpc('set_inventory_quantity', { p_product_id: saved.id, p_size: oldVariant.size, p_colour: oldVariant.colour, p_target_quantity: 0 });
        if (retireError) { stockFailure = `Product saved, but removed variant stock could not be cleared: ${retireError.message}`; break; }
      }
    }
    if (pendingImageDeletes.length) {
      const stillUsed = new Set(products.filter(product => product.id !== saved.id).flatMap(product => product.image_urls || []));
      const imageError = await deleteStorageImages(pendingImageDeletes.filter(url => !stillUsed.has(url)));
      if (imageError) setNotice(`Product saved. Some removed image files could not be deleted from storage: ${imageError.message}`);
    }
    await refresh(); await refreshInventory();
    setNewlyUploadedImages([]);
    if (stockFailure) { setError(stockFailure); setEditing(true); setEditingId(saved.id); setForm(toForm(saved)); }
    else { setNotice(editing ? 'Product updated and published.' : 'Product added and published.'); resetEditor(false); }
    setBusy(false);
  }
  async function removeProduct(product) {
    if (!window.confirm(`Permanently delete “${product.name}” and its uploaded photos? Stock history will be retained.`)) return;
    setError(''); const { error: removeError } = await supabase.from('products').delete().eq('id', product.id);
    if (removeError) setError(`Product could not be deleted: ${removeError.message}`);
    else { const stillUsed = new Set(products.filter(item => item.id !== product.id).flatMap(item => item.image_urls || [])); const imageError = await deleteStorageImages((product.image_urls || []).filter(url => !stillUsed.has(url))); setNotice(imageError ? `Product deleted, but image cleanup failed: ${imageError.message}` : 'Product deleted. Unshared photos removed; stock movement history is retained.'); await refresh(); await refreshInventory(); }
  }
  async function moveStock(change, reason) {
    const qty = Math.abs(Number(change));
    if (!stockProduct || !Number.isInteger(qty) || qty < 1) { setInventoryError('Choose a product and a whole number quantity.'); return; }
    setInventoryLoading(true); setInventoryError(''); setInventoryNotice('');
    const hasHistory = movements.some(item => item.product_id === stockProduct && item.size === stockSize.trim() && item.colour === stockColour.trim());
    const movementReason = reason === 'new stock' && !hasHistory ? 'initial stock' : reason;
    const { error: rpcError } = await supabase.rpc('record_inventory_movement', { p_product_id: stockProduct, p_size: stockSize.trim(), p_colour: stockColour.trim(), p_quantity_change: reason === 'sale' ? -qty : qty, p_reason: movementReason });
    if (rpcError) setInventoryError(rpcError.message); else { setInventoryNotice(reason === 'sale' ? 'Sale recorded and stock reduced.' : 'New stock recorded.'); await refreshInventory(); await refresh(); }
    setInventoryLoading(false);
  }
  async function correctStock() {
    const desired = Number(target); if (target === '' || !Number.isInteger(desired) || desired < 0) { setInventoryError('Enter a whole number of zero or more.'); return; }
    if (!stockProduct) { setInventoryError('Choose a product first.'); return; }
    setInventoryLoading(true); setInventoryError(''); setInventoryNotice('');
    const { error: rpcError } = await supabase.rpc('set_inventory_quantity', { p_product_id: stockProduct, p_size: stockSize.trim(), p_colour: stockColour.trim(), p_target_quantity: desired });
    if (rpcError) setInventoryError(rpcError.message); else { setInventoryNotice('Stock quantity corrected.'); await refreshInventory(); await refresh(); }
    setInventoryLoading(false);
  }
  async function recordSale(event) {
    event.preventDefault();
    const quantity = Number(saleQuantity); const unitPrice = Number(salePrice);
    if (!saleProduct || !Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(unitPrice) || unitPrice < 0 || !saleDate) { setSalesError('Choose a product and enter a valid quantity, selling price, and sale date.'); return; }
    setSaleSaving(true); setSalesError(''); setNotice('');
    const { error: saleError } = await supabase.rpc('record_sale', { p_product_id: saleProduct, p_size: saleSize, p_colour: saleColour, p_quantity: quantity, p_unit_price: unitPrice, p_sold_at: new Date(saleDate).toISOString(), p_note: saleNote.trim() });
    if (saleError) setSalesError(saleError.message);
    else { setNotice('Sale recorded and inventory updated.'); setSaleQuantity('1'); setSaleNote(''); await Promise.all([refreshSales(), refreshInventory(), refresh()]); }
    setSaleSaving(false);
  }

  const totals = useMemo(() => products.map(product => ({ product, quantity: inventory.filter(row => row.product_id === product.id).reduce((sum, row) => sum + row.quantity, 0) })), [products, inventory]);
  const totalPieces = inventory.reduce((sum, row) => sum + row.quantity, 0);
  const lowCount = totals.filter(row => row.product.available && !row.product.sold && inventory.some(item => item.product_id === row.product.id && item.quantity > 0 && item.quantity <= 3)).length;
  const outCount = totals.filter(row => row.product.available && !row.product.sold && !inventory.some(item => item.product_id === row.product.id && item.quantity > 0)).length;
  const displayedInventoryProducts = products.filter(product => categoryFilter === 'All' || displayCategory(product.category) === categoryFilter);
  const displayedProducts = products.filter(product => (!search || `${product.name} ${displayCategory(product.category)}`.toLowerCase().includes(search.trim().toLowerCase())) && (productCategoryFilter === 'All' || displayCategory(product.category) === productCategoryFilter) && (availabilityFilter === 'All' || availabilityFilter === 'Available' && product.available && !product.sold || availabilityFilter === 'Unavailable' && !product.available || availabilityFilter === 'Sold' && product.sold));
  const selectedProduct = products.find(product => product.id === stockProduct);
  const productName = id => products.find(product => product.id === id)?.name || 'Product';
  const chosenSaleProduct = products.find(product => product.id === saleProduct);
  const filteredSales = sales.filter(sale => (salesProductFilter === 'All' || sale.product_id === salesProductFilter) && (!salesFrom || sale.sold_at.slice(0, 10) >= salesFrom) && (!salesTo || sale.sold_at.slice(0, 10) <= salesTo));
  const totalSalesValue = sales.reduce((sum, sale) => sum + Number(sale.unit_price) * Number(sale.quantity), 0);
  const salesAnalytics = useMemo(() => salesSummary(sales), [sales]);
  const bestSellingProducts = useMemo(() => bestSellers(sales, 5), [sales]);
  function exportSalesReport() {
    const csv = csvReport(['Product', 'Size', 'Colour', 'Quantity', 'Price per piece (INR)', 'Total (INR)', 'Sold at', 'Note'], sales.map(sale => [sale.product_name, sale.size, sale.colour, sale.quantity, sale.unit_price, Number(sale.unit_price) * Number(sale.quantity), sale.sold_at, sale.note]));
    downloadReport(csv, `oorja-sales-${new Date().toISOString().slice(0, 10)}.csv`);
  }
  function exportInventoryReport() {
    const csv = csvReport(['Product', 'Category', 'Size', 'Colour', 'Quantity', 'Updated at'], inventory.map(row => [productName(row.product_id), displayCategory(products.find(product => product.id === row.product_id)?.category), row.size, row.colour, row.quantity, row.updated_at]));
    downloadReport(csv, `oorja-inventory-${new Date().toISOString().slice(0, 10)}.csv`);
  }
  const sizes = parseList(form.sizes); const colours = parseList(form.colours);
  const variantRows = (sizes.length ? sizes : ['']).flatMap(size => (colours.length ? colours : ['']).map(colour => ({ size, colour, key: variantKey(size, colour) })));

  return <div className="admin-page">
    <header className="admin-header"><Link className="admin-back" to="/" aria-label="Back to OORJA storefront"><ArrowLeft size={17}/><span>Back</span></Link><Brand/><span className="admin-header-label">PRIVATE OWNER STUDIO</span></header>
    {!isSupabaseConfigured ? <section className="admin-access-card"><Flower2 size={35}/><span className="section-kicker">OWNER ACCESS</span><h1>Set up your private studio.</h1><p>Configure Supabase in the local environment to continue.</p></section> : authLoading ? <div className="admin-access-card" role="status">Checking owner access…</div> : !isAdmin ? <form className="admin-login" onSubmit={login}><span className="section-kicker">PRIVATE OWNER ACCESS</span><h1>Welcome <em>back.</em></h1><p>Sign in to tend to your collection.</p><label>Email<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)}/></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-dark admin-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={16}/></button></form> :
      <main className="admin-dashboard admin-shell">
        <button className="admin-mobile-menu" type="button" aria-expanded={mobileNavOpen} onClick={() => setMobileNavOpen(value => !value)}><Menu size={18}/> {mobileNavOpen ? 'Close menu' : 'Dashboard menu'}</button>
        <aside className={`admin-sidebar ${mobileNavOpen ? 'admin-sidebar-open' : ''}`} aria-label="Dashboard navigation"><span className="admin-sidebar-label">OWNER STUDIO</span><nav>{[['overview', 'Overview', LayoutDashboard], ['products', 'Products', Package2], ['inventory', 'Inventory', Boxes], ['sales', 'Sales', BarChart3], ['reviews', 'Reviews', MessageSquare], ...(isOwner ? [['policies', 'Policies', FileText]] : [])].map(([id, label, Icon]) => <button key={id} type="button" className={section === id ? 'active' : ''} aria-current={section === id ? 'page' : undefined} onClick={() => { setSection(id); setMobileNavOpen(false); }}><Icon size={17}/><span>{label}</span>{id === 'products' && <small>{products.length}</small>}</button>)}</nav><Link to="/" className="admin-sidebar-store"><ArrowLeft size={15}/> Public website</Link></aside>
        <div className="admin-workspace"><div className="admin-title"><div><span className="section-kicker">OORJA OWNER STUDIO</span><h1>{section === 'overview' ? <>Good day, <em>OORJA.</em></> : section === 'products' ? <>Your <em>products.</em></> : section === 'inventory' ? <>Stock and <em>inventory.</em></> : <>Sales <em>records.</em></>}</h1></div><button type="button" className="admin-logout" onClick={logout}><LogOut size={15}/> Sign out</button></div>{(notice || error) && <p className={error ? 'form-error' : 'form-notice'} role={error ? 'alert' : 'status'}>{error || notice}</p>}
        {section === 'overview' && <section className="admin-overview"><div className="overview-intro"><div><span className="section-kicker">YOUR BUSINESS AT A GLANCE</span><h2>Everything in <em>good order.</em></h2><p>Manage your catalogue, stock and recorded sales from one place.</p></div><button className="button button-dark" type="button" onClick={() => { resetEditor(); setSection('products'); }}><Plus size={16}/> Add a product</button></div><div className="overview-metrics"><article><span>Total products</span><strong>{loading ? '...' : products.length}</strong><small>All catalogue items</small></article><article><span>Pieces in stock</span><strong>{inventoryLoading ? '...' : totalPieces}</strong><small>Across all variants</small></article><article className="metric-warning"><span>Low-stock products</span><strong>{inventoryLoading ? '...' : lowCount}</strong><small>Three pieces or fewer</small></article><article className="metric-alert"><span>Out of stock</span><strong>{inventoryLoading ? '...' : outCount}</strong><small>Available catalogue items</small></article><article><span>Recorded sales</span><strong>{salesError || salesLoading ? 'N/A' : sales.length}</strong><small>{salesError || salesLoading ? 'Sales unavailable' : `${sales.reduce((sum, sale) => sum + Number(sale.quantity), 0)} pieces sold`}</small></article><article><span>Sales value</span><strong>{salesError || salesLoading ? 'N/A' : formatPrice(totalSalesValue)}</strong><small>Based on recorded prices</small></article></div><section className="overview-sales-analytics"><div className="overview-panel-heading"><div><span className="section-kicker">RECORDED SALES</span><h2>Sales at a glance</h2></div><button type="button" className="text-link" onClick={exportSalesReport}>Download sales report <ArrowRight size={15}/></button></div><div className="sales-period-grid">{[['Today', salesAnalytics.today], ['Last 7 days', salesAnalytics.last7Days], ['This month', salesAnalytics.month]].map(([label, values])=><article key={label}><span>{label}</span><strong>{salesLoading || salesError ? '—' : formatPrice(values.revenue)}</strong><small>{salesLoading || salesError ? 'No data' : `${values.orders} sales · ${values.pieces} pieces`}</small></article>)}</div>{bestSellingProducts.length>0&&<div className="bestseller-list"><h3>Best-selling products</h3>{bestSellingProducts.map((row,index)=><div key={row.product_id||row.product_name}><span>{String(index+1).padStart(2,'0')}</span><b>{row.product_name}</b><small>{row.pieces} pieces</small></div>)}</div>}</section><div className="overview-lists"><section className="overview-panel"><div className="overview-panel-heading"><div><span className="section-kicker">LATEST ADDITIONS</span><h2>Recently added</h2></div><button type="button" className="text-link" onClick={() => setSection('products')}>View products <ArrowRight size={15}/></button></div>{products.slice(0, 5).map(product => <article className="overview-product" key={product.id}><div className="admin-row-image">{product.image_urls?.[0] && <img src={product.image_urls[0]} alt=""/>}</div><div><b>{product.name}</b><span>{displayCategory(product.category)} / {new Date(product.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span></div><strong>{formatPrice(product.discount_price ?? product.price)}</strong></article>)}{!products.length && <p className="admin-empty-copy">No products have been added yet.</p>}</section><section className="overview-panel"><div className="overview-panel-heading"><div><span className="section-kicker">LATEST CHANGES</span><h2>Stock activity</h2></div><button type="button" className="text-link" onClick={() => setSection('inventory')}>View inventory <ArrowRight size={15}/></button></div>{movements.slice(0, 6).map(row => <article className="overview-movement" key={row.id}><span className={row.quantity_change > 0 ? 'movement-plus' : 'movement-minus'}>{row.quantity_change > 0 ? '+' : ''}{row.quantity_change}</span><div><b>{row.product_name}</b><span>{row.size || 'One size'} / {row.colour || 'Default colour'} / {row.reason}</span></div><time>{new Date(row.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</time></article>)}{!movements.length && <p className="admin-empty-copy">No stock activity recorded yet.</p>}</section></div>{isOwner && <section className="overview-panel activity-log-panel"><div className="overview-panel-heading"><div><span className="section-kicker">OWNER AUDIT</span><h2>Recent admin activity</h2></div></div>{activityError ? <p className="admin-empty-copy">Activity log unavailable. Apply the business tools migration to enable it.</p> : activity.length ? activity.map(row=><article className="overview-movement" key={row.id}><span className="movement-plus">•</span><div><b>{row.summary}</b><span>{row.action} · {row.entity_type}</span></div><time>{new Date(row.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time></article>) : <p className="admin-empty-copy">No activity has been recorded yet.</p>}</section>}{salesError && <p className="form-error" role="alert">Sales overview unavailable: {salesError}. Apply the sales migration to enable this section.</p>}</section>}
        {section === 'products' && <div className="admin-section-body"><form className="admin-product-form management-form" onSubmit={saveProduct}><div className="management-form-heading"><div><span className="section-kicker">PRODUCT MANAGEMENT</span><h2>{editing ? 'Edit product' : 'Add a product'}</h2></div>{editing && <button type="button" className="cancel-edit" onClick={resetEditor}>Cancel editing</button>}</div>
        <div className="admin-form-grid"><label>Product name<input required maxLength="140" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })}/></label><label>Product code / SKU<input value={form.sku || ""} onChange={event => setForm({ ...form, sku: event.target.value })} placeholder="Leave blank to generate automatically"/></label><label>Category<select required value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{PRODUCT_CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></label><label>Selling price (₹)<input type="number" min="0" step="0.01" required value={form.price} onChange={event => setForm({ ...form, price: event.target.value })}/></label><label>Discount price (optional)<input type="number" min="0" step="0.01" value={form.discount_price} onChange={event => setForm({ ...form, discount_price: event.target.value })} placeholder="Leave blank for no discount"/></label><label>Material / fabric<input value={form.material} onChange={event => setForm({ ...form, material: event.target.value })} placeholder="e.g. Cotton silk"/></label><label>Available sizes<input value={listValue(form.sizes)} onChange={event => setForm({ ...form, sizes: event.target.value })} placeholder="S, M, L, XL"/></label><label>Available colours<input value={listValue(form.colours)} onChange={event => setForm({ ...form, colours: event.target.value })} placeholder="Ivory, Blue"/></label><label className="admin-form-wide">Product description<textarea rows="4" value={form.description} onChange={event => setForm({ ...form, description: event.target.value })}/></label></div>
        {variantRows.length > 0 && <fieldset className="variant-stock-editor"><legend>Initial / current stock by size and colour</legend><p>Each combination is saved separately and recorded in stock history.</p><div className="variant-stock-grid">{variantRows.map(variant => { const current = inventory.find(row => row.product_id === editingId && row.size === variant.size && row.colour === variant.colour)?.quantity ?? 0; return <label key={variant.key}><span>{variant.size || 'One size'} · {variant.colour || 'Default colour'}</span><input aria-label={`Stock for ${variant.size || 'one size'} ${variant.colour || 'default colour'}`} type="number" min="0" step="1" value={stockDraft[variant.key] ?? current} onChange={event => setStockDraft({ ...stockDraft, [variant.key]: event.target.value })}/></label>; })}</div></fieldset>}
        <div className="image-manager"><div className="image-manager-heading"><div><h3>Product photographs</h3><p>JPG, PNG and WebP · large files are resized and compressed before upload.</p></div><label className="admin-upload image-upload-button"><input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading} onChange={uploadImages}/><Upload size={16}/><span>{uploading ? 'Uploading…' : 'Add photos'}</span></label></div>{uploadProgress && <p className="upload-progress" role="status">{uploadProgress}</p>}{form.image_urls.length > 0 ? <div className="admin-image-previews">{form.image_urls.map((url, index) => <div className="managed-image" key={`${url}-${index}`}><img src={url} alt={`${form.name || 'Product'} photo ${index + 1}`}/><span>Photo {index + 1}</span><div><button type="button" aria-label={`Move photo ${index + 1} earlier`} disabled={index === 0} onClick={() => reorderImage(index, -1)}><ArrowUp size={15}/></button><button type="button" aria-label={`Move photo ${index + 1} later`} disabled={index === form.image_urls.length - 1} onClick={() => reorderImage(index, 1)}><ArrowDown size={15}/></button><button type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => removeImage(url)}><X size={15}/></button></div></div>)}</div> : <p className="image-empty">No photos added yet. Upload one or more product photos.</p>}</div>
        <div className="admin-toggles management-toggles"><label><input type="checkbox" checked={form.available} onChange={event => setForm({ ...form, available: event.target.checked })}/> Product available</label><label><input type="checkbox" checked={form.negotiation_enabled} onChange={event => setForm({ ...form, negotiation_enabled: event.target.checked })}/> Enable price negotiation</label><label><input type="checkbox" checked={form.featured} onChange={event => setForm({ ...form, featured: event.target.checked })}/> Feature on homepage</label><label><input type="checkbox" checked={form.is_new_arrival} onChange={event => setForm({ ...form, is_new_arrival: event.target.checked })}/> Show in New Arrivals</label><label><input type="checkbox" checked={form.sold} onChange={event => setForm({ ...form, sold: event.target.checked })}/> Mark sold / retired</label></div>
        <div className="admin-form-actions"><button type="button" className="button button-outline" onClick={() => setShowPreview(value => !value)}><Eye size={16}/>{showPreview ? 'Hide preview' : 'Preview before publishing'}</button><button className="button button-dark" disabled={busy || uploading}>{busy ? 'Saving product…' : editing ? 'Save product' : 'Publish product'} <ArrowRight size={16}/></button></div>
        {showPreview && <article className="product-preview"><span className="section-kicker">CUSTOMER PREVIEW</span><div>{form.image_urls[0] ? <img src={form.image_urls[0]} alt="Preview"/> : <div className="product-placeholder"><Flower2 size={30}/><span>Photo preview</span></div>}<div><small>{form.category}</small><h3>{form.name || 'Product name'}</h3><p>{form.description || 'Product description will appear here.'}</p>{form.material && <p>Material: {form.material}</p>}<strong>{form.discount_price ? <><del>{formatPrice(form.price)}</del> {formatPrice(form.discount_price)}</> : formatPrice(form.price)}</strong><p>Sizes: {sizes.join(', ') || 'Not specified'} · Colours: {colours.join(', ') || 'Not specified'}</p><span>{form.available && !form.sold ? 'Available' : 'Unavailable'} · {form.negotiation_enabled ? 'Negotiation enabled' : 'Standard enquiry'}</span></div></div></article>}
      </form><section className="product-management-list"><div className="management-list-heading"><div><span className="section-kicker">YOUR CATALOGUE</span><h2>Products <small>{products.length}</small></h2></div><div className="management-filters"><label className="management-search"><span className="sr-only">Search products</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search products"/></label><label><span className="sr-only">Filter category</span><select value={productCategoryFilter} onChange={event => setProductCategoryFilter(event.target.value)}><option>All</option><option>Kurtis</option><option>Leggings</option><option>Other Collections</option></select></label><label><span className="sr-only">Filter availability</span><select value={availabilityFilter} onChange={event => setAvailabilityFilter(event.target.value)}><option>All</option><option>Available</option><option>Unavailable</option><option>Sold</option></select></label></div></div>{catalogueError && <p className="form-error" role="alert">{catalogueError}</p>}{loading ? <p className="admin-empty-copy">Loading products…</p> : displayedProducts.length ? displayedProducts.map(product => <article className="admin-row managed-product-row" key={product.id}><div className="admin-row-image">{product.image_urls?.[0] && <img src={product.image_urls[0]} alt=""/>}</div><div className="admin-row-info"><b>{product.name}</b><span>{product.sku ? `SKU ${product.sku} · ` : ""}{displayCategory(product.category)} · {product.available && !product.sold ? 'Available' : product.sold ? 'Sold / retired' : 'Unavailable'}{product.featured ? ' · Featured' : ''}{product.is_new_arrival ? ' · New arrival' : ''}</span></div><button type="button" onClick={() => beginEdit(product)}>Edit</button><button type="button" aria-label={`Duplicate ${product.name}`} onClick={() => duplicateProduct(product)}><Copy size={15}/><span>Duplicate</span></button>{isOwner && <button type="button" className="delete-product" onClick={() => removeProduct(product)}><Trash2 size={15}/><span>Delete</span></button>}</article>) : <p className="admin-empty-copy">No products match those filters.</p>}</section></div>}
        {section === 'inventory' && <div className="admin-section-body"><section className="inventory-dashboard" aria-labelledby="inventory-heading"><div className="inventory-heading"><div><span className="section-kicker">STOCK AND SALES</span><h2 id="inventory-heading"><Boxes size={22}/> Inventory</h2></div><label>Filter category<select value={categoryFilter} onChange={event => setCategoryFilter(event.target.value)}><option>All</option><option>Kurtis</option><option>Leggings</option><option>Other Collections</option></select></label></div><div className="inventory-report-actions"><button type="button" className="button button-outline" onClick={exportInventoryReport}>Download inventory report</button></div><div className="inventory-metrics"><article><span>Total products</span><strong>{products.length}</strong></article><article><span>Total pieces in stock</span><strong>{totalPieces}</strong></article><article><span>Low-stock products</span><strong>{lowCount}</strong></article><article><span>Out-of-stock products</span><strong>{outCount}</strong></article></div>{inventoryError && <p className="form-error" role="alert">{inventoryError}</p>}{inventoryNotice && <p className="form-notice" role="status">{inventoryNotice}</p>}
        <div className="inventory-tools"><h3>Update a size and colour</h3><div className="inventory-form-grid"><label>Product<select value={stockProduct} onChange={event => { const product = products.find(item => item.id === event.target.value); setStockProduct(event.target.value); setStockSize(product?.sizes?.[0] || ''); setStockColour(product?.colours?.[0] || ''); }}><option value="">Choose product</option>{products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}</select></label><label>Size<input value={stockSize} onChange={event => setStockSize(event.target.value)} placeholder="e.g. M"/></label><label>Colour<input value={stockColour} onChange={event => setStockColour(event.target.value)} placeholder="e.g. Blue"/></label><label>Quantity<input type="number" min="1" step="1" value={amount} onChange={event => setAmount(event.target.value)}/></label></div><div className="inventory-actions"><button type="button" className="button button-dark" disabled={inventoryLoading} onClick={() => moveStock(Number(amount), 'new stock')}><Plus size={15}/> Add stock</button><label className="correction-field">Correct quantity to<input type="number" min="0" step="1" value={target} onChange={event => setTarget(event.target.value)}/></label><button type="button" className="button button-outline" disabled={inventoryLoading} onClick={correctStock}>Save correction</button></div></div>
        <div className="inventory-list"><div className="inventory-list-head"><h3>Variant stock</h3><span>{inventoryLoading ? 'Updating…' : `${displayedInventoryProducts.length} products`}</span></div>{displayedInventoryProducts.map(product => { const rows = inventory.filter(row => row.product_id === product.id); return <article className="inventory-product" key={product.id}><div className="inventory-product-title"><b>{product.name}</b><span>{displayCategory(product.category)}</span></div>{rows.length ? rows.map(row => <div className="inventory-variant" key={row.id}><span>{row.size || 'One size'} · {row.colour || 'Default colour'}</span><strong>{row.quantity}</strong><small>{row.quantity === 0 ? 'Out of stock' : row.quantity <= 3 ? 'Low stock' : 'In stock'}</small></div>) : <p className="admin-empty-copy">No variants yet. Choose a size and colour above and add stock.</p>}</article>; })}</div>
        <div className="inventory-list"><div className="inventory-list-head"><h3>Recently recorded sales</h3><span>Latest 12</span></div>{movements.filter(row => row.reason === 'sale').slice(0, 12).map(row => <div className="inventory-movement" key={row.id}><b>{row.product_name || productName(row.product_id)}</b><span>{row.size || 'One size'} · {row.colour || 'Default colour'}</span><strong>{row.quantity_change}</strong><time>{new Date(row.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time></div>)}{!movements.some(row => row.reason === 'sale') && <p className="admin-empty-copy">No recorded sales yet.</p>}<details className="inventory-history"><summary>View stock movement history</summary>{movements.map(row => <div className="inventory-movement" key={`history-${row.id}`}><b>{row.product_name || productName(row.product_id)}</b><span>{row.size || 'One size'} · {row.colour || 'Default colour'} · {row.reason}</span><strong>{row.quantity_change > 0 ? '+' : ''}{row.quantity_change}</strong><time>{new Date(row.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time></div>)}</details></div>
      </section></div>}
        {section === 'policies' && isOwner && <PolicyAdmin/>}
        {section === 'reviews' && <ReviewModeration/>}
        {section === 'sales' && <section className="sales-dashboard admin-section-body"><div className="sales-intro"><span className="section-kicker">RECORD A CONFIRMED SALE</span><h2>A sale from your <em>shop.</em></h2><p>WhatsApp enquiries do not change stock. Record the sale here once it is confirmed.</p></div>{salesError && <p className="form-error" role="alert">Could not load or save sales: {salesError}. Confirm that the additive sales migration has been applied in Supabase.</p>}<form className="sale-form" onSubmit={recordSale}><label>Product<select required value={saleProduct} onChange={event => { const next = products.find(product => product.id === event.target.value); setSaleProduct(event.target.value); setSaleSize(next?.sizes?.[0] || ''); setSaleColour(next?.colours?.[0] || ''); setSalePrice(String(next?.discount_price ?? next?.price ?? '')); }}><option value="">Choose a product</option>{products.map(product => <option key={product.id} value={product.id}>{product.name} / {displayCategory(product.category)}</option>)}</select></label><label>Size<select value={saleSize} onChange={event => setSaleSize(event.target.value)}><option value="">One size</option>{(chosenSaleProduct?.sizes || []).map(size => <option key={size}>{size}</option>)}</select></label><label>Colour<select value={saleColour} onChange={event => setSaleColour(event.target.value)}><option value="">Default colour</option>{(chosenSaleProduct?.colours || []).map(colour => <option key={colour}>{colour}</option>)}</select></label><label>Quantity sold<input type="number" min="1" step="1" required value={saleQuantity} onChange={event => setSaleQuantity(event.target.value)}/></label><label>Actual selling price per piece (INR)<input type="number" min="0" step="0.01" required value={salePrice} onChange={event => setSalePrice(event.target.value)}/></label><label>Sale date and time<input type="datetime-local" required value={saleDate} onChange={event => setSaleDate(event.target.value)}/></label><label className="sale-note-field">Note (optional)<textarea rows="3" maxLength="500" value={saleNote} onChange={event => setSaleNote(event.target.value)} placeholder="Add a short note for your records"/></label><div className="sale-submit"><span>{saleProduct ? <>Stock left: {inventory.find(row => row.product_id === saleProduct && row.size === saleSize && row.colour === saleColour)?.quantity ?? 0} pieces</> : 'Select a product and variant to view stock.'}</span><button className="button button-dark" disabled={saleSaving || !saleProduct}>{saleSaving ? 'Saving sale...' : 'Record sale and update stock'} <ArrowRight size={16}/></button></div></form><div className="sales-report-actions"><button type="button" className="button button-outline" onClick={exportSalesReport}>Download sales report (CSV for Excel)</button></div><div className="sales-history"><div className="sales-history-head"><div><span className="section-kicker">SALES LEDGER</span><h2>Recorded sales <small>{filteredSales.length}</small></h2></div><div className="sales-filters"><label><span className="sr-only">Filter sales by product</span><select value={salesProductFilter} onChange={event => setSalesProductFilter(event.target.value)}><option value="All">All products</option>{products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}</select></label><label><span className="sr-only">Sales from date</span><input aria-label="Sales from date" type="date" value={salesFrom} onChange={event => setSalesFrom(event.target.value)}/></label><label><span className="sr-only">Sales to date</span><input aria-label="Sales to date" type="date" value={salesTo} onChange={event => setSalesTo(event.target.value)}/></label></div></div>{salesLoading ? <p className="admin-empty-copy">Loading sales...</p> : filteredSales.length ? <div className="sales-table-wrap"><table className="sales-table"><thead><tr><th>Product</th><th>Size / colour</th><th>Qty</th><th>Price each</th><th>Total</th><th>Sale date</th><th>Note</th></tr></thead><tbody>{filteredSales.map(sale => <tr key={sale.id}><td>{sale.product_name}</td><td>{sale.size || 'One size'} / {sale.colour || 'Default colour'}</td><td>{sale.quantity}</td><td>{formatPrice(sale.unit_price)}</td><td>{formatPrice(Number(sale.unit_price) * Number(sale.quantity))}</td><td>{new Date(sale.sold_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td><td>{sale.note || '-'}</td></tr>)}</tbody></table></div> : <p className="admin-empty-copy">No sales match this view.</p>}</div></section>}
        </div>
      </main>}
  </div>;
}
