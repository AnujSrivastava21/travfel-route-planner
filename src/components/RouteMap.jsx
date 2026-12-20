import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { haversineKm } from '../utils/geo.js';
import { fmtDur, fmtKm } from '../utils/format.js';
import { decodePolyline } from '../utils/polyline.js';
import './route-extras.css';

const INDIA_CENTER = [22.5, 79];
const INDIA_ZOOM = 5;

/** Pin icon (green = from, red = to) with a drop-bounce animation. */
function pinIcon(color, name) {
  return L.divIcon({
    className: 'pin-wrapper',
    html: `<div class="pin pin-bounce" style="background:${color}"></div><div class="pin-label">${name}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
  });
}

/** A stop on the route: gold tag with its order number and name. */
function stopIcon(label) {
  const safe = String(label).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
  return L.divIcon({
    className: 'sight-wrapper',
    html: `<div class="sight-tag"><span class="sight-dot"></span>${safe}</div>`,
    iconSize: null,
  });
}

/** Straight-line length of the points in order, in km. */
function straightKm(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += haversineKm(points[i - 1], points[i]);
  return total;
}

/**
 * The map, controlled by props from App:
 *  - from / to : selected places (or null)
 *  - stops     : stops on the route, in order
 *  - road      : { distance, duration, encodedPath } driving route, or null (then a straight line is drawn)
 */
export default function RouteMap({ from, to, stops = [], road = null }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const pinsRef = useRef(null);
  const routeRef = useRef(null); // the route line and its distance badge
  const stopsRef = useRef(null); // numbered stop tags

  // 1) Create the map once.
  useEffect(() => {
    const map = L.map(containerRef.current, { zoomControl: false }).setView(INDIA_CENTER, INDIA_ZOOM);
    // On phones the +/- buttons are hidden (pinch to zoom still works), so they don't cover the Recent plans × buttons.
    const isPhone = window.matchMedia('(max-width: 720px)').matches;
    if (!isPhone) L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomright', imperial: false }).addTo(map); // distance reference
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      className: 'muted-tiles',
    }).addTo(map);

    pinsRef.current = L.layerGroup().addTo(map);
    routeRef.current = L.layerGroup().addTo(map);
    stopsRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => map.remove();
  }, []);

  // 2) FROM pin: drop green pin and fly there.
  useEffect(() => {
    if (!from || !mapRef.current) return;
    pinsRef.current.eachLayer((l) => l.options.kind === 'from' && pinsRef.current.removeLayer(l));
    L.marker([from.lat, from.lng], { icon: pinIcon('#16a34a', from.name), kind: 'from' }).addTo(pinsRef.current);
    mapRef.current.flyTo([from.lat, from.lng], 7, { duration: 1.2 });
  }, [from]);

  // 3) TO pin: drop red pin and fit both pins in view.
  useEffect(() => {
    if (!to || !mapRef.current) return;
    pinsRef.current.eachLayer((l) => l.options.kind === 'to' && pinsRef.current.removeLayer(l));
    L.marker([to.lat, to.lng], { icon: pinIcon('#dc2626', to.name), kind: 'to' }).addTo(pinsRef.current);
    if (from) {
      mapRef.current.flyToBounds(
        L.latLngBounds([from.lat, from.lng], [to.lat, to.lng]).pad(0.35),
        { duration: 1.2 }
      );
    } else {
      mapRef.current.flyTo([to.lat, to.lng], 7, { duration: 1.2 });
    }
  }, [to]); // eslint-disable-line react-hooks/exhaustive-deps

  // 4) The route: From → stops in order → To. Follows roads when Google gave a road route.
  useEffect(() => {
    routeRef.current.clearLayers();
    if (!from || !to) return;

    const points = [from, ...stops, to];
    const path = road?.encodedPath ? decodePolyline(road.encodedPath) : points.map((p) => [p.lat, p.lng]);

    L.polyline(path, { color: '#ffffff', weight: 10, opacity: 0.9, lineCap: 'round' }).addTo(routeRef.current);
    L.polyline(path, { color: '#c9a24a', weight: 6, opacity: 1, lineCap: 'round' }).addTo(routeRef.current);

    const text = road
      ? `🛣️ ${fmtKm(road.distance)} · ${fmtDur(road.duration)}`
      : `📏 ${fmtKm(straightKm(points))} (straight line)`;
    const mid = path[Math.floor(path.length / 2)];
    L.marker(mid, {
      interactive: false,
      icon: L.divIcon({ className: 'route-badge-wrapper', html: `<div class="route-badge">${text}</div>`, iconSize: null }),
    }).addTo(routeRef.current);
  }, [from, to, stops, road]);

  // 5) Stops: numbered tags, and the map zooms to show the whole route when a stop is added or removed.
  useEffect(() => {
    if (!mapRef.current || !stopsRef.current) return;
    stopsRef.current.clearLayers();
    stops.forEach((s, i) => {
      if (s.lat == null || s.lng == null) return;
      L.marker([s.lat, s.lng], { icon: stopIcon(`${i + 1}. ${s.name}`), title: s.name }).addTo(stopsRef.current);
    });
    if (from && to && stops.length) {
      const pts = [from, ...stops, to].filter((p) => p.lat != null && p.lng != null).map((p) => [p.lat, p.lng]);
      mapRef.current.flyToBounds(L.latLngBounds(pts).pad(0.25), { duration: 0.8 });
    }
  }, [stops]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={containerRef} className="map" />;
}
