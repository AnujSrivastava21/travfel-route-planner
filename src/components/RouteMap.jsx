import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { haversineKm } from '../utils/geo.js';
import { fmtDur, fmtKm } from '../utils/format.js';
import { decodePolyline } from '../utils/polyline.js';
import { canAnimate, drawRoute } from '../utils/drawRoute.js';
import { iconSvg } from './icons.jsx';
import { nearbyText } from './TripTools.jsx';
import { useI18n } from '../i18n/I18n.jsx';
import './route-extras.css';

const INDIA_CENTER = [22.5, 80];
const INDIA_ZOOM = 5;

/** Names go into the marker's HTML, and can come from a shared link, so they must not be read as HTML. */
const escapeHtml = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);

const PHONE = '(max-width: 860px)';

/** How much of the map the cards cover on each side, so a route is centred in the part that can be seen. */
function clearOfCards() {
  const box = (selector) => document.querySelector(selector)?.getBoundingClientRect();
  const results = box('.results-wrap');
  if (window.matchMedia(PHONE).matches) {
    const covered = results ? Math.min(window.innerHeight - results.top, window.innerHeight * 0.6) : 0;
    return { paddingTopLeft: [36, 130], paddingBottomRight: [36, covered + 36] };
  }
  // The cards stand at the left.
  const search = box('.search-card') || { right: 324 };
  // The trip strip stands at the bottom of wide windows (strip.css). It may still be on its way, so its room is kept.
  const under = results && window.matchMedia('(min-width: 1000px)').matches ? 144 : 0;
  // At the right: the zoom buttons, or the list of petrol pumps, food, hotels or chargers while it is open.
  const list = box('.near-list');
  return { paddingTopLeft: [search.right + 40, 90], paddingBottomRight: [list ? window.innerWidth - list.left + 40 : 88, under + 60] };
}

/** Pin icon (green = from, red = to) with a drop-bounce animation. */
function pinIcon(color, name) {
  return L.divIcon({
    className: 'pin-wrapper',
    html: `<div class="pin pin-bounce" style="background:${color}"></div><div class="pin-label">${escapeHtml(name)}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
  });
}

const placeKey = (p) => `${p.name}|${p.lat}|${p.lng}`;

/** A stop on the route: gold tag with its order number and name. */
function stopIcon(label) {
  const safe = escapeHtml(label);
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
 *  - stops with poi are petrol pumps, food, hotels or EV chargers (kind says which)
 *  - focus     : the one of these that was chosen in the trip strip or the list; the map goes to it
 *  - onPick    : called when a pin of these places is clicked
 *  - sheet     : how far the panel is pulled up on phones, so the route can be moved clear of it
 *  - road      : { distance, duration, encodedPath, points } driving route, or null
 *  - roadFailed: there is no driving route, so a straight line is drawn
 */
export default function RouteMap({ from, to, stops = [], road = null, roadFailed = false, focus = null, onPick, sheet = null }) {
  const { t } = useI18n();
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const pinsRef = useRef(null);
  const hadTripRef = useRef(false);
  const routeRef = useRef(null); // the route line and its distance badge
  const drawnRef = useRef({}); // the trip whose route was drawn last: a new trip is animated, a new stop is not
  const nearbyRef = useRef(null); // pins of the places along the route
  const markersRef = useRef(new Map()); // the same pins, by place
  const pickRef = useRef(onPick); // the newest onPick, for the pins
  pickRef.current = onPick;
  const stopsRef = useRef(null); // numbered stop tags

  // 1) Create the map once.
  useEffect(() => {
    const map = L.map(containerRef.current, { zoomControl: false }).setView(INDIA_CENTER, INDIA_ZOOM);
    // On phones the +/- buttons are hidden (pinch to zoom still works), so they don't cover the Recent plans × buttons.
    const isPhone = window.matchMedia(PHONE).matches;
    if (!isPhone) L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomright', imperial: false }).addTo(map); // distance reference
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      className: 'muted-tiles',
    }).addTo(map);

    pinsRef.current = L.layerGroup().addTo(map);
    routeRef.current = L.layerGroup().addTo(map);
    nearbyRef.current = L.layerGroup().addTo(map);
    stopsRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => map.remove();
  }, []);

  function showBounds(points, duration) {
    const bounds = L.latLngBounds(points).pad(0.05);
    mapRef.current.flyToBounds(bounds, { duration, ...clearOfCards() });
  }

  // 2) FROM pin: drop green pin and fly there.
  useEffect(() => {
    if (!mapRef.current) return;
    pinsRef.current.eachLayer((l) => l.options.kind === 'from' && pinsRef.current.removeLayer(l));
    if (!from) return;
    L.marker([from.lat, from.lng], { icon: pinIcon('#1c8a4b', from.name), kind: 'from' }).addTo(pinsRef.current);
    mapRef.current.flyTo([from.lat, from.lng], 7, { duration: 1.2 });
  }, [from]);

  // 3) TO pin: drop red pin and fit both pins in view.
  useEffect(() => {
    if (!mapRef.current) return;
    pinsRef.current.eachLayer((l) => l.options.kind === 'to' && pinsRef.current.removeLayer(l));
    if (!to) {
      if (hadTripRef.current) mapRef.current.flyTo(INDIA_CENTER, INDIA_ZOOM, { duration: 1.2 }); // the trip was cleared
      hadTripRef.current = false;
      return;
    }
    hadTripRef.current = true;
    L.marker([to.lat, to.lng], { icon: pinIcon('#cf3327', to.name), kind: 'to' }).addTo(pinsRef.current);
    if (from) {
      showBounds([[from.lat, from.lng], [to.lat, to.lng]], 1.2);
    } else {
      mapRef.current.flyTo([to.lat, to.lng], 7, { duration: 1.2 });
    }
  }, [to]); // eslint-disable-line react-hooks/exhaustive-deps

  // 4) The route: From → stops in order → To. Follows roads when Google gave a road route.
  useEffect(() => {
    routeRef.current.clearLayers();
    if (!from || !to) {
      drawnRef.current = {};
      return undefined;
    }
    const isNew = drawnRef.current.from !== from || drawnRef.current.to !== to;
    // A new trip waits for its own road, so a straight line does not flash up first.
    if (isNew && !roadFailed && !(road?.points?.[0] === from && road.points[road.points.length - 1] === to)) return undefined;
    drawnRef.current = { from, to };

    const points = [from, ...stops, to];
    const path = road?.encodedPath ? decodePolyline(road.encodedPath) : points.map((p) => [p.lat, p.lng]);

    const lines = [
      L.polyline(path, { color: '#ffffff', weight: 10, opacity: 0.9, lineCap: 'round' }).addTo(routeRef.current),
      L.polyline(path, { color: '#c9a24a', weight: 6, opacity: 1, lineCap: 'round' }).addTo(routeRef.current),
    ];

    // The label, for the share of the route that is drawn.
    const km = road ? road.distance : straightKm(points);
    const text = (done) =>
      road ? `${fmtKm(km * done)} · ${fmtDur(Math.round(road.duration * done))}` : `${fmtKm(km * done)} (straight line)`;
    // The distance stands in the middle of the road, or a little aside when an added petrol pump or other place is there.
    const at = (share) => path[Math.floor((path.length - 1) * share)];
    const near = haversineKm({ lat: path[0][0], lng: path[0][1] }, { lat: at(1)[0], lng: at(1)[1] }) * 0.14;
    const mid = at([0.5, 0.4, 0.6, 0.3, 0.7].find((share) => stops.every((s) => haversineKm(s, { lat: at(share)[0], lng: at(share)[1] }) > near)) ?? 0.5);
    const badge = L.marker(mid, {
      interactive: false,
      zIndexOffset: 1000, // above the pins of petrol pumps and other places
      icon: L.divIcon({
        className: 'route-badge-wrapper',
        html: `<div class="route-badge">${iconSvg(road ? 'road' : 'ruler', 16)}<span>${text(1)}</span></div>`,
        iconSize: null,
      }),
    }).addTo(routeRef.current);

    if (!isNew || !canAnimate()) return undefined;
    const label = badge.getElement().querySelector('span');
    const toPin = pinsRef.current.getLayers().find((l) => l.options.kind === 'to');
    toPin?.setOpacity(0); // the destination appears when the line gets there
    return drawRoute({
      map: mapRef.current,
      lines: lines.map((l) => l.getElement()),
      onStep: (done) => {
        label.textContent = text(done);
      },
      onEnd: () => {
        toPin?.setIcon(pinIcon('#cf3327', to.name)); // a fresh icon plays its drop
        toPin?.setOpacity(1);
      },
    });
  }, [from, to, stops, road, roadFailed]);

  // 5) Stops: numbered tags, and the map zooms to show the whole route when a stop is added or removed.
  useEffect(() => {
    if (!mapRef.current || !stopsRef.current) return;
    stopsRef.current.clearLayers();
    markersRef.current.clear();
    stops.forEach((s, i) => {
      if (s.lat == null || s.lng == null) return;
      if (s.poi) placePin(s).addTo(stopsRef.current); // a petrol pump, restaurant, hotel or charger: its icon is enough
      else L.marker([s.lat, s.lng], { icon: stopIcon(`${i + 1}. ${s.name}`), title: s.name }).addTo(stopsRef.current);
    });
    if (from && to && stops.length) {
      const pts = [from, ...stops, to].filter((p) => p.lat != null && p.lng != null).map((p) => [p.lat, p.lng]);
      showBounds(pts, 0.8);
    }
  }, [stops]); // eslint-disable-line react-hooks/exhaustive-deps

  // Phones: when the panel is pulled up or down, the route moves into the part of the map that is left.
  useEffect(() => {
    if (!from || !to || !sheet || sheet === 'full' || !window.matchMedia(PHONE).matches) return undefined;
    const timer = setTimeout(() => {
      const pts = [from, ...stops, to].map((p) => [p.lat, p.lng]);
      showBounds(pts, 0.6);
    }, 320); // after the panel has moved
    return () => clearTimeout(timer);
  }, [sheet]); // eslint-disable-line react-hooks/exhaustive-deps

  // The round pin of a petrol pump, restaurant, hotel or charger. A click shows its name and where it is on the way.
  function placePin(place) {
    const popup = document.createElement('div');
    popup.className = 'near-popup';
    popup.append(Object.assign(document.createElement('strong'), { textContent: place.name }));
    const marker = L.marker([place.lat, place.lng], {
      title: place.name,
      icon: L.divIcon({ className: '', html: `<div class="near-pin kind-${place.kind || 'petrol'}">${iconSvg(place.kind || 'check', 14)}</div>`, iconSize: [28, 28] }),
    })
      .bindPopup(popup, { offset: [0, -14], closeButton: false, autoPan: false, closeOnClick: false })
      .on('click', () => pickRef.current?.({ ...place, onMap: true }))
      .on('popupopen', () => marker.getElement()?.classList.add('near-on'))
      .on('popupclose', () => marker.getElement()?.classList.remove('near-on'));
    markersRef.current.set(placeKey(place), marker);
    return marker;
  }

  // 6) The chosen place, from the list or the trip strip: its pin with its name. Only this one and the places that were
  // added to the trip are on the map: a pin for each of the 70 that were found would hide the road.
  useEffect(() => {
    const map = mapRef.current;
    nearbyRef.current.clearLayers();
    map.closePopup();
    if (!focus) return;
    const added = stops.some((s) => placeKey(s) === placeKey(focus));
    const marker = added ? markersRef.current.get(placeKey(focus)) : placePin(focus).addTo(nearbyRef.current);
    if (!marker) return;
    const where = focus.ref ? focus : focus.atKm != null && from ? { ref: from.name, refKm: focus.atKm, offKm: 0 } : null;
    const popup = marker.getPopup().getContent();
    popup.querySelector('span')?.remove();
    if (where) popup.append(Object.assign(document.createElement('span'), { textContent: nearbyText(t, where) }));
    marker.setZIndexOffset(1200).openPopup();
  }, [focus, stops]); // eslint-disable-line react-hooks/exhaustive-deps

  // 7) The map goes to it. A pin that was clicked is in view already.
  useEffect(() => {
    if (!focus || focus.onMap) return;
    const map = mapRef.current;
    map.flyToBounds(L.latLngBounds([focus.lat, focus.lng], [focus.lat, focus.lng]), { maxZoom: Math.max(11, map.getZoom()), duration: 0.9, ...clearOfCards() });
  }, [focus]);

  return <div ref={containerRef} className="map" />;
}
