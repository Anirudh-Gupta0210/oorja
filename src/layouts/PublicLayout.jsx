import { Outlet } from 'react-router-dom';
import SiteFooter from '../components/SiteFooter';
import SiteHeader from '../components/SiteHeader';
import WhatsAppFloatingButton from '../components/WhatsAppFloatingButton';

export default function PublicLayout() {
  return <><SiteHeader/><main className="public-main"><Outlet/></main><SiteFooter/><WhatsAppFloatingButton/></>;
}
