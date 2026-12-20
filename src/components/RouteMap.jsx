import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MODES } from '../data/modes.js';
import { STATIONS } from '../data/stations.js';
import { groupOf } from './Legend.jsx';
import { curvedPath, screenAngle, haversineKm } from '../utils/geo.js';
import { fmtDur, fmtKm } from '../utils/format.js';
import { decodePolyline } from '../utils/polyline.js';
import { lookupStation } from '../services/routeApi.js';
import './route-extras.css';
import './station-extras.css';

const INDIA_CENTER = [22.5, 79];
const INDIA_ZOOM = 5;
const LEG_DURATION_MS = 2800; // time one moving icon takes to travel a leg

/** Pin icon (green = from, red = to) with a drop-bounce animation. */
function pinIcon(color, name) {
  return L.divIcon({
    className: 'pin-wrapper',
    html: `<div class="pin pin-bounce" style="background:${color}"></div><div class="pin-label">${name}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
  });
}

function stopIcon(name) {
  return L.divIcon({
    className: 'stop-wrapper',
    html: `<div class="stop-dot"></div><span class="stop-label">${name}</span>`,
    iconSize: [0, 0],
  });
}

/** Station (train) or bus-stop marker with its name, shown on hover. */
function stationIcon(kind, name) {
  return L.divIcon({
    className: 'station-wrapper',
    html: `<div class="station-tag"><span class="station-emoji ${kind}">${kind === 'train' ? '🚉' : '🚏'}</span>${name}</div>`,
    iconSize: null,
  });
}

/**
 * The map, controlled by props from App:
 *  - from / to   : selected city objects (or null)
 *  - searched    : true after Search is clicked
 *  - direct      : { road, train } trip estimates (or null)
 *  - options     : route options from the API
 *  - selectedId  : highlighted option (others dimmed)
 *  - animMode    : 'sequence' | 'all'
 *  - hoverLeg    : { from, to, mode } of the leg under the mouse, or null
 *  - cities      : city list (for coordinates)
 */
export default function RouteMap({ from, to, searched, direct, options, selectedId, animMode, hoverLegs, highlight, cities, reduceMotion = false, playing = true, speed = 1, focusId = null, modeFilter = 'all' }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const pinsRef = useRef(null);
  const googleRef = useRef(null); // Google-style source→destination line
  const optionsRef = useRef(null); // route option lines + moving icons
  const stationsRef = useRef(null); // station / bus-stop markers on hover
  const animRef = useRef({ frame: null, markers: [] });
  const playRef = useRef({ playing, speed });

  // Playback settings are read by the running animation, so changing them does not restart it.
  useEffect(() => {
    playRef.current = { playing, speed };
  }, [playing, speed]);

  // 1) Create the map once.
  useEffect(() => {
    const map = L.map(containerRef.current, { zoomControl: false }).setView(INDIA_CENTER, INDIA_ZOOM);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomright', imperial: false }).addTo(map); // distance reference
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      className: 'muted-tiles',
    }).addTo(map);

    pinsRef.current = L.layerGroup().addTo(map);
    googleRef.current = L.layerGroup().addTo(map);
    optionsRef.current = L.layerGroup().addTo(map);
    stationsRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      cancelAnimationFrame(animRef.current.frame);
      map.remove();
    };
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

  // 4) Google-Maps-style line between source and destination, with a distance/time badge.
  useEffect(() => {
    googleRef.current.clearLayers();
    if (!searched || !from || !to) return;

    const dim = Boolean(selectedId);
    const path = direct?.road?.encodedPath ? decodePolyline(direct.road.encodedPath) : curvedPath(from, to, 0.06, 80);

    L.polyline(path, { color: '#ffffff', weight: 10, opacity: dim ? 0.3 : 0.9, lineCap: 'round' }).addTo(googleRef.current);
    L.polyline(path, { color: '#1a73e8', weight: 6, opacity: dim ? 0.3 : 1, lineCap: 'round' }).addTo(googleRef.current);

    const text = direct
      ? `🛣️ ${fmtKm(direct.road.distance)} · ${fmtDur(direct.road.duration)}`
      : `📏 ${fmtKm(haversineKm(from, to))} (straight line)`;
    const mid = path[Math.floor(path.length / 2)];
    L.marker(mid, {
      interactive: false,
      icon: L.divIcon({ className: 'route-badge-wrapper', html: `<div class="route-badge">${text}</div>`, iconSize: null }),
    }).addTo(googleRef.current);
  }, [from, to, searched, direct, selectedId]);

  // 5) Route options: coloured lines per mode + moving transport icons.
  useEffect(() => {
    const map = mapRef.current;
    cancelAnimationFrame(animRef.current.frame);
    animRef.current.markers.forEach((m) => m.remove());
    animRef.current.markers = [];
    optionsRef.current.clearLayers();
    if (!map || !from || !to || !searched || !options.length) return;

    const selected = options.find((o) => o.id === selectedId);

    // Focus on hover: draw only the hovered option. Otherwise draw them all.
    const focusOpt = focusId ? options.find((o) => o.id === focusId) : null;
    // Train or Bus tab with a selected option: show only that option on the map.
    const tabbed = modeFilter !== 'all' && selected ? [selected] : null;
    const visible = focusOpt ? [focusOpt] : tabbed || options;
    visible.forEach((opt) => {
      const isSel = Boolean(focusOpt) || !selected || opt.id === selected.id;
      drawOption(opt, isSel);
    });
    const animTarget = focusOpt || selected;
    if (animTarget) animateOption(animTarget);

    function drawOption(opt, isSelected) {
      opt.legs.forEach((leg, i) => {
        if (modeFilter !== 'all' && groupOf(leg.mode) !== modeFilter) return; // tabs: draw only the chosen mode
        const a = cities.find((c) => c.name === leg.from);
        const b = cities.find((c) => c.name === leg.to);
        if (!a || !b) return;
        const mode = MODES[leg.mode];
        L.polyline(leg.encodedPath ? decodePolyline(leg.encodedPath) : curvedPath(a, b, mode.curve), {
          color: mode.color,
          weight: isSelected ? 5 : 3,
          dashArray: mode.dash,
          opacity: isSelected && (!highlight || groupOf(leg.mode) === highlight) ? 0.95 : 0.12,
        })
          .bindTooltip(`${mode.label} · ${fmtKm(leg.distance)} · ${fmtDur(leg.duration)} · ₹${leg.price}`)
          .addTo(optionsRef.current);

        if (isSelected && i < opt.legs.length - 1) {
          L.marker([b.lat, b.lng], { icon: stopIcon(b.name), interactive: false }).addTo(optionsRef.current);
        }
      });
    }

    function animateOption(opt) {
      const legs = opt.legs
        .filter((leg) => modeFilter === 'all' || groupOf(leg.mode) === modeFilter)
        .map((leg) => {
          const a = cities.find((c) => c.name === leg.from);
          const b = cities.find((c) => c.name === leg.to);
          if (!a || !b) return null;
          const mode = MODES[leg.mode];
          const path = leg.encodedPath ? decodePolyline(leg.encodedPath) : curvedPath(a, b, mode.curve, 80);
          const marker = L.marker(path[0], {
            interactive: false,
            icon: L.divIcon({
              className: 'moving-wrapper',
              html: `<div class="moving-icon">${mode.icon}</div>`,
              iconSize: [32, 32],
              iconAnchor: [16, 16],
            }),
          }).addTo(optionsRef.current);
          animRef.current.markers.push(marker);
          return { path, marker };
        })
        .filter(Boolean);

      // Reduce motion: no looping. Each icon sits still at the middle of its leg.
      if (reduceMotion) {
        legs.forEach((leg) => leg.marker.setLatLng(leg.path[Math.floor(leg.path.length / 2)]));
        return;
      }

      // Progress moves with real time × speed, only while playing, so pausing holds the icons still.
      let progress = 0;
      let last = performance.now();

      function tick(now) {
        const dt = now - last;
        last = now;
        if (playRef.current.playing) progress += dt * playRef.current.speed;
        const elapsed = progress;
        const cycle = legs.length * LEG_DURATION_MS;

        legs.forEach((leg, idx) => {
          let t;
          let visible = true;
          if (animMode === 'sequence') {
            const slot = Math.floor((elapsed % cycle) / LEG_DURATION_MS);
            visible = slot === idx;
            t = ((elapsed % cycle) - idx * LEG_DURATION_MS) / LEG_DURATION_MS;
          } else {
            t = (elapsed % LEG_DURATION_MS) / LEG_DURATION_MS;
          }
          t = Math.min(Math.max(t, 0), 1);

          const pts = leg.path;
          const pos = Math.min(Math.floor(t * (pts.length - 1)), pts.length - 2);
          const p = pts[pos];
          const q = pts[pos + 1];
          leg.marker.setLatLng(p);

          const el = leg.marker.getElement();
          if (el) {
            el.style.display = visible ? '' : 'none';
            const angle = screenAngle(map.latLngToLayerPoint(p), map.latLngToLayerPoint(q));
            const inner = el.querySelector('.moving-icon');
            if (inner) inner.style.transform = `rotate(${angle}deg)`;
          }
        });

        animRef.current.frame = requestAnimationFrame(tick);
      }
      animRef.current.frame = requestAnimationFrame(tick);
    }
  }, [from, to, searched, options, selectedId, animMode, highlight, cities, reduceMotion, focusId, modeFilter]);

  // 6) Hover over an option card: show every train station / bus stop of its legs,
  //    and draw each leg bold in its mode colour. Cities without a built-in list
  //    get their station looked up through the server (Places API).
  useEffect(() => {
    const map = mapRef.current;
    stationsRef.current.clearLayers();
    if (!map || !hoverLegs || !hoverLegs.length) return undefined;

    let cancelled = false;
    const seen = new Set();
    const points = [];
    const pending = [];

    function addStation(place, kind) {
      if (cancelled || seen.has(place.name)) return;
      seen.add(place.name);
      points.push([place.lat, place.lng]);
      L.marker([place.lat, place.lng], { icon: stationIcon(kind, place.name), interactive: false }).addTo(stationsRef.current);
    }

    hoverLegs.forEach((leg) => {
      const mode = MODES[leg.mode];

      // Bold route line for this leg (train = solid blue, bus = dashed orange, etc.).
      const a = cities.find((c) => c.name === leg.from);
      const b = cities.find((c) => c.name === leg.to);
      if (a && b && mode) {
        L.polyline(curvedPath(a, b, mode.curve), {
          color: mode.color,
          weight: 7,
          dashArray: mode.dash,
          opacity: 0.9,
        }).addTo(stationsRef.current);
      }

      // Bus and car legs use bus stops; train and toy-train legs use stations. Flights have no marker.
      const kind = leg.mode === 'bus' || leg.mode === 'car' ? 'bus' : leg.mode === 'flight' ? null : 'train';
      if (!kind) return;

      [leg.from, leg.to].forEach((cityName) => {
        const known = STATIONS[cityName]?.[kind];
        if (known) {
          addStation(known, kind);
        } else {
          pending.push(
            lookupStation(cityName, kind)
              .then((found) => found && addStation(found, kind))
              .catch(() => {}) // no key or no answer: skip this station
          );
        }
      });
    });

    // Hover must never change the zoom. If no marker is on screen, pan to the first one.
    function panIfNeeded() {
      if (!cancelled && points.length && !points.some((p) => map.getBounds().contains(p))) {
        map.panTo(points[0], { animate: true, duration: 0.6 });
      }
    }
    panIfNeeded();
    if (pending.length) Promise.all(pending).then(panIfNeeded);

    return () => {
      cancelled = true;
    };
  }, [hoverLegs, cities]);

  return <div ref={containerRef} className="map" />;
}
