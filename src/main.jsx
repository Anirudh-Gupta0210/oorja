import { lazy, Suspense, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import HomePage from './pages/HomePage';
import NewArrivalsPage from './pages/NewArrivalsPage';
import NotFoundPage from './pages/NotFoundPage';
import ProductPage from './pages/ProductPage';
import ShopPage from './pages/ShopPage';
import WishlistPage from './pages/WishlistPage';
import InformationPage from './pages/InformationPage';
import PublicLayout from './layouts/PublicLayout';
import ScrollToTop from './components/ScrollToTop';
import './styles.css';

const AdminPage = lazy(() => import('./pages/AdminPage'));

function DocumentTitle(){
  const {pathname}=useLocation();
  useEffect(()=>{
    const title=pathname.startsWith('/product/')?'Piece details':pathname==='/new-arrivals'?'New Arrivals':pathname==='/shop'?'Shop':pathname==='/about'?'About Us':pathname==='/contact'?'Contact':pathname==='/wishlist'?'Wishlist':pathname==='/shipping'?'Shipping':pathname==='/returns'?'Returns':pathname==='/privacy'?'Privacy':pathname==='/terms'?'Terms':pathname==='/admin'?'Owner Studio':'Home';
    document.title=`${title} | OORJA â€” House of Ethnic Wear`;
  },[pathname]);
  return null;
}

function App(){return <BrowserRouter basename={import.meta.env.BASE_URL}><ScrollToTop/><DocumentTitle/><Suspense fallback={<div className="page-wrap catalogue-message" role="status">Loading OORJA...</div>}><Routes><Route element={<PublicLayout/>}><Route path="/" element={<HomePage/>}/><Route path="/shop" element={<ShopPage/>}/><Route path="/new-arrivals" element={<NewArrivalsPage/>}/><Route path="/product/:id" element={<ProductPage/>}/><Route path="/about" element={<AboutPage/>}/><Route path="/contact" element={<ContactPage/>}/><Route path="/wishlist" element={<WishlistPage/>}/><Route path="/shipping" element={<InformationPage type="shipping"/>}/><Route path="/returns" element={<InformationPage type="returns"/>}/><Route path="/privacy" element={<InformationPage type="privacy"/>}/><Route path="/terms" element={<InformationPage type="terms"/>}/></Route><Route path="/admin" element={<AdminPage/>}/><Route path="*" element={<NotFoundPage/>}/></Routes></Suspense></BrowserRouter>}

createRoot(document.getElementById('root')).render(<App/>);
