import { Heart, Home, MessageCircle, Search } from 'lucide-react';
import { NavLink } from 'react-router-dom';
const items=[['Home','/',Home],['Shop','/shop?focusSearch=1',Search],['Wishlist','/wishlist',Heart],['Contact','/contact',MessageCircle]];
export default function BottomNavigation(){return <nav className="mobile-bottom-nav" aria-label="Quick navigation">{items.map(([label,to,Icon])=><NavLink key={label} to={to} end={label==='Home'} aria-label={label} className={({isActive})=>isActive?'active':''}><Icon size={19} strokeWidth={1.7}/><span>{label}</span></NavLink>)}</nav>}
