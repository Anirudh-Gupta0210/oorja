import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import Brand from './Brand';

const links = [
  ['Home', '/'], ['Shop', '/shop'], ['New Arrivals', '/new-arrivals'],
  ['About Us', '/about'], ['Contact', '/contact'],
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return <>
    <div className="announcement"><span>CRAFTED FOR YOUR MOST BEAUTIFUL MOMENTS</span><b aria-hidden="true">âœ¦</b><span>PERSONAL STYLE, TIMELESS SOUL</span></div>
    <header className="site-header">
      <button className="menu-toggle" type="button" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? <X/> : <Menu/>}</button>
      <nav className="desktop-nav" aria-label="Main navigation">{links.map(([label, to]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}</nav>
      <Brand/>
      <NavLink className="header-enquire" to="/contact">Letâ€™s talk <span aria-hidden="true">â†—</span></NavLink>
      <nav className={`mobile-nav ${open ? 'mobile-nav-open' : ''}`} aria-label="Mobile navigation" aria-hidden={!open}>
        <div className="mobile-nav-top"><span className="section-kicker">EXPLORE OORJA</span><button type="button" className="menu-close" aria-label="Close navigation" onClick={close}><X/></button></div>
        {links.map(([label, to], index) => <NavLink key={to} to={to} end={to === '/'} onClick={close}><small>0{index + 1}</small>{label}<span aria-hidden="true">â†—</span></NavLink>)}<NavLink to="/wishlist" onClick={close}><small>06</small>Wishlist<span aria-hidden="true">â†—</span></NavLink>
        <NavLink className="mobile-admin-link" to="/admin" onClick={close}>Owner login</NavLink>
      </nav>
    </header>
    {open && <button className="mobile-nav-scrim" aria-label="Close navigation" onClick={close}/>}
  </>;
}
