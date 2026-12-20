import { ArrowLeft, Flower2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Brand from '../components/Brand';
export default function NotFoundPage(){return <section className="not-found page-wrap"><div className="not-found-brand"><Brand/></div><span className="section-kicker">A LITTLE OFF THE BEATEN PATH</span><Flower2 className="not-found-flower" size={42} strokeWidth={1}/><h1>This page hasn’t<br/><em>been woven yet.</em></h1><p>Let’s take you back to the OORJA collection.</p><Link className="button button-dark" to="/shop"><ArrowLeft size={16}/> Explore the collection</Link></section>}
