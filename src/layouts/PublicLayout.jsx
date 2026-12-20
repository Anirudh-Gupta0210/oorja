import { Outlet, useLocation } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter';
import SiteHeader from '../components/SiteHeader';
import WhatsAppFloatingButton from '../components/WhatsAppFloatingButton';
import BottomNavigation from '../components/BottomNavigation';
import BackToTopButton from '../components/BackToTopButton';
export default function PublicLayout(){const {pathname}=useLocation();return <><SiteHeader/><main className="public-main"><div key={pathname} className="route-transition"><Outlet/></div></main><SiteFooter/><WhatsAppFloatingButton/><BackToTopButton/><BottomNavigation/></>}
