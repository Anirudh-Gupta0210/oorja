import { Link } from 'react-router-dom';

export default function Brand({ light = false }) {
  return <Link className={`brand ${light ? 'brand-light' : ''}`} to="/" aria-label="OORJA — House of Ethnic Wear home">
    <span className="brand-word">OORJA</span>
    <span className="brand-sub">HOUSE OF ETHNIC WEAR</span>
    <span className="brand-ornament" aria-hidden="true"><i/><svg viewBox="0 0 40 24"><path d="M20 21C14 16 12 9 20 2c8 7 6 14 0 19Zm0 0C12 14 6 13 3 15c4 6 10 8 17 6Zm0 0c8-7 14-8 17-6-4 6-10 8-17 6Zm-9-5c1-5 4-8 9-9m9 9c-1-5-4-8-9-9M20 21v2"/></svg><i/></span>
  </Link>;
}
