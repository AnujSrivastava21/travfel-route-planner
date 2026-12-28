/** The pins and labels on the map. Their looks are in pins.css. */
import L from 'leaflet';
import { iconSvg } from '@/shared/components/Icon.jsx';

/** Names go into the marker's HTML, and can come from a shared link, so they must not be read as HTML. */
const escapeHtml = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);

/** Pin icon (green = from, red = to) with a drop-bounce animation. */
export function pinIcon(color, name) {
  return L.divIcon({
    className: 'pin-wrapper',
    html: `<div class="pin pin-bounce" style="background:${color}"></div><div class="pin-label">${escapeHtml(name)}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
  });
}

/** A stop on the route: gold tag with its order number and name. */
export function stopIcon(label) {
  const safe = escapeHtml(label);
  return L.divIcon({
    className: 'sight-wrapper',
    html: `<div class="sight-tag"><span class="sight-dot"></span>${safe}</div>`,
    iconSize: null,
  });
}

/** The round pin of a petrol pump, restaurant, hotel or charger. */
export function nearbyIcon(kind) {
  return L.divIcon({ className: '', html: `<div class="near-pin kind-${kind || 'petrol'}">${iconSvg(kind || 'check', 14)}</div>`, iconSize: [28, 28] });
}

/** The name of a state that asks for a permit. */
export function permitIcon(state, text) {
  return L.divIcon({ className: '', html: `<div class="permit-tag">${iconSvg('warning', 15)}<div><b>${escapeHtml(state)}</b><span>${escapeHtml(text)}</span></div></div>`, iconSize: null });
}

/** The distance and time on the route line. */
export function routeBadge(icon, text) {
  return L.divIcon({ className: 'route-badge-wrapper', html: `<div class="route-badge">${iconSvg(icon, 16)}<span>${text}</span></div>`, iconSize: null });
}
