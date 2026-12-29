import { useEffect, useState } from 'react';
import './PlanSignature.css';

const LOGO = '/logo.svg'; // public/logo.svg: the picture is always light

/** The address of the website, as people type it. Empty while it runs on your own computer: localhost helps nobody. */
function siteAddress() {
  const host = window.location.hostname.replace(/^www\./, '');
  return host === 'localhost' || /^[\d.]+$|:|\.local$/.test(host) ? '' : host;
}

/**
 * The last line of the downloaded and shared plan: the address of the website and its logo in the bottom corner,
 * so people who get the picture know where it was made.
 */
export default function PlanSignature() {
  const [logo, setLogo] = useState(null); // null: not loaded yet, '': could not be loaded

  // A picture inside the picture cannot load a file by itself, so the logo is put into the page as data.
  useEffect(() => {
    let current = true;
    fetch(LOGO)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('no logo'))))
      .then((svg) => current && setLogo(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`))
      .catch(() => current && setLogo('')); // no connection: the name in letters
    return () => {
      current = false;
    };
  }, []);

  return (
    <div className="plan-signature" data-waiting={logo === null ? true : undefined}>
      <span>{siteAddress()}</span>
      {logo ? <img src={logo} alt="How Can I Go?" width="170" height="22" /> : <strong>How Can I Go?</strong>}
    </div>
  );
}
