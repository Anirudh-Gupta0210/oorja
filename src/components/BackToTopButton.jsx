import { ArrowUp } from 'lucide-react';
import { useEffect,useState } from 'react';
import { useLocation } from 'react-router-dom';
export default function BackToTopButton(){const [visible,setVisible]=useState(false);const {pathname}=useLocation();useEffect(()=>{const update=()=>setVisible(window.scrollY>520);update();window.addEventListener('scroll',update,{passive:true});return()=>window.removeEventListener('scroll',update)},[]);return visible?<button className={`back-to-top ${pathname.startsWith('/product/')?'back-to-top-product':''}`} type="button" aria-label="Back to top" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}><ArrowUp size={18}/></button>:null}
