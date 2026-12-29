import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MAP, MAP_COLORS } from '@/config/map.js';
import { isPhone } from '@/config/screen.js';
import { nearbyText } from '@/features/nearby/nearbyText.js';
import { useI18n } from '@/i18n/I18n.jsx';
import { fmtDur, fmtKm } from '@/shared/lib/format.js';
import { haversineKm } from '@/shared/lib/geo.js';
import { placeId } from '@/shared/lib/place.js';
import { decodePolyline } from '@/shared/lib/polyline.js';
import { clearBadge } from './clearBadge.js';
import { clearOfCards } from './clearOfCards.js';
import { canAnimate, drawRoute } from './drawRoute.js';
import { useRide } from './useRide.js';
import { nearbyIcon, permitIcon, pinIcon, routeBadge, stopIcon } from './mapIcons.js';
import './RouteMap.css';
import './pins.css';
import { useShowTime } from '@/features/clock/ShowTime.jsx';
import { farKm } from '@/features/how-to-reach/journeySteps.js';
import { useReachTags } from '@/features/how-to-reach/useReachTags.js';
import { placeLabels } from '@/features/permits/placeLabels.js';
import '@/features/permits/PermitNote.css';
import '@/features/nearby/kinds.css';

const NO_PERMITS = [];
const NO_PLACES = [];
const BORDER_CREDIT = 'Borders &copy; <a href="https://projects.datameet.org/maps/" target="_blank" rel="noreferrer" title="CC BY 4.0, simplified">DataMeet</a> (CC BY)';
const PERMIT_TEXT = { all: 'permitAll', some: 'permitSome', fee: 'permitFee' };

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
 *  - main      : the train or flight of the trip (useJourney.js): a dashed line or a curve, and only the last part is drawn as a road
 *  - permits   : the states on the road that ask for a permit (usePermits.js)
 *  - reach     : the nearest stations, airports and bus stands to show (useReach.js)
 *  - roadFailed: there is no driving route, so a straight line is drawn
 */
export default function RouteMap({ from, to, stops = [], road = null, main = null, roadFailed = false, permits = NO_PERMITS, reach = NO_PLACES, focus = null, onPick, sheet = null }) {
  const { t } = useI18n();
  const { showTime } = useShowTime();
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const pinsRef = useRef(null);
  const hadTripRef = useRef(false);
  const flyUntilRef = useRef(0); // when the map stands still again
  const routeRef = useRef(null); // the route line and its distance badge
  const drawnRef = useRef({}); // the trip whose route was drawn last: a new trip is animated, a new stop is not
  const [phase, setPhase] = useState('fly'); // a new trip: 'fly' to it, 'draw' the road, 'done'
  const permitDrawRef = useRef(null); // draws the states apart from the road, so they do not slow each other down
  const permitRef = useRef(null); // the states that ask for a permit
  const nearbyRef = useRef(null); // pins of the places along the route
  const markersRef = useRef(new Map()); // the same pins, by place
  const pickRef = useRef(onPick); // the newest onPick, for the pins
  pickRef.current = onPick;
  const stopsRef = useRef(null); // numbered stop tags

  // 1) Create the map once.
  useEffect(() => {
    const map = L.map(containerRef.current, { zoomControl: false }).setView(MAP.center, MAP.zoom);
    // On phones the +/- buttons are hidden (pinch to zoom still works), so they don't cover the Recent plans × buttons.
    if (!isPhone()) L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomright', imperial: false }).addTo(map); // distance reference
    L.tileLayer(MAP.tiles, {
      attribution: MAP.attribution,
      className: 'muted-tiles',
    }).addTo(map);

    map.createPane('permits').style.zIndex = 390; // just under the road
    permitDrawRef.current = L.svg({ pane: 'permits', padding: 0.5 });
    permitRef.current = L.layerGroup().addTo(map);
    pinsRef.current = L.layerGroup().addTo(map);
    routeRef.current = L.layerGroup().addTo(map);
    nearbyRef.current = L.layerGroup().addTo(map);
    stopsRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => map.remove();
  }, []);

  function showBounds(points, duration) {
    const bounds = L.latLngBounds(points).pad(0.05);
    flyUntilRef.current = performance.now() + duration * 1000 + 100;
    mapRef.current.flyToBounds(bounds, { duration, ...clearOfCards() });
  }

  // 2) FROM pin: drop green pin and fly there.
  useEffect(() => {
    if (!mapRef.current) return;
    pinsRef.current.eachLayer((l) => l.options.kind === 'from' && pinsRef.current.removeLayer(l));
    if (!from) return;
    L.marker([from.lat, from.lng], { icon: pinIcon(MAP_COLORS.from, from.name), kind: 'from' }).addTo(pinsRef.current);
    mapRef.current.flyTo([from.lat, from.lng], 7, { duration: 1.2 });
  }, [from]);

  // 3) TO pin: drop red pin and fit both pins in view.
  useEffect(() => {
    if (!mapRef.current) return;
    pinsRef.current.eachLayer((l) => l.options.kind === 'to' && pinsRef.current.removeLayer(l));
    if (!to) {
      if (hadTripRef.current) mapRef.current.flyTo(MAP.center, MAP.zoom, { duration: 1.2 }); // the trip was cleared
      hadTripRef.current = false;
      return;
    }
    hadTripRef.current = true;
    L.marker([to.lat, to.lng], { icon: pinIcon(MAP_COLORS.to, to.name), kind: 'to' }).addTo(pinsRef.current);
    if (from) {
      showBounds([[from.lat, from.lng], [to.lat, to.lng]], 1.2);
    } else {
      mapRef.current.flyTo([to.lat, to.lng], 7, { duration: 1.2 });
    }
  }, [to]); // eslint-disable-line react-hooks/exhaustive-deps

  useRide({ mapRef, from, main, flyUntilRef });

  /** By train or flight only the road from the last station is drawn, with its km. The ride itself: useRide.js */
  function drawMain() {
    if (!main.leg) return;
    const last = main.leg.road;
    const path = last?.encodedPath ? decodePolyline(last.encodedPath) : [[main.to.lat, main.to.lng], [to.lat, to.lng]];
    L.polyline(path, { color: MAP_COLORS.routeEdge, weight: 10, opacity: 0.9, lineCap: 'round' }).addTo(routeRef.current);
    L.polyline(path, { color: MAP_COLORS.route, weight: 6, opacity: 1, lineCap: 'round' }).addTo(routeRef.current);
    const text = last ? `${fmtKm(last.distance)}${showTime ? ` · ${fmtDur(last.duration)}` : ''}` : farKm(main.to);
    L.marker(path[Math.floor((path.length - 1) / 2)], { interactive: false, zIndexOffset: 1000, icon: routeBadge('road', text) }).addTo(routeRef.current);
  }

  // 4) The route: From → stops in order → To. Follows roads when Google gave a road route.
  useEffect(() => {
    routeRef.current.clearLayers();
    if (!from || !to) {
      setPhase('fly');
      drawnRef.current = {};
      return undefined;
    }
    const isNew = drawnRef.current.from !== from || drawnRef.current.to !== to;
    if (isNew) setPhase('fly');
    // A new trip waits for its own road, so a straight line does not flash up first.
    if (isNew && !roadFailed && !(road?.points?.[0] === from && road.points[road.points.length - 1] === to)) return undefined;
    drawnRef.current = { from, to };

    if (main) {
      drawMain();
      const timer = setTimeout(() => setPhase('done'), Math.max(0, flyUntilRef.current - performance.now()));
      return () => clearTimeout(timer);
    }

    const points = [from, ...stops, to];
    const path = road?.encodedPath ? decodePolyline(road.encodedPath) : points.map((p) => [p.lat, p.lng]);

    const lines = [
      L.polyline(path, { color: MAP_COLORS.routeEdge, weight: 10, opacity: 0.9, lineCap: 'round' }).addTo(routeRef.current),
      L.polyline(path, { color: MAP_COLORS.route, weight: 6, opacity: 1, lineCap: 'round' }).addTo(routeRef.current),
    ];

    // The label, for the share of the route that is drawn.
    const km = road ? road.distance : straightKm(points);
    const text = (done) => {
      if (!road) return `${fmtKm(km * done)} (straight line)`;
      return showTime ? `${fmtKm(km * done)} · ${fmtDur(Math.round(road.duration * done))}` : fmtKm(km * done);
    };
    // The distance stands in the middle of the road, or a little aside when an added petrol pump or other place is there.
    const at = (share) => path[Math.floor((path.length - 1) * share)];
    const near = haversineKm({ lat: path[0][0], lng: path[0][1] }, { lat: at(1)[0], lng: at(1)[1] }) * 0.14;
    const mid = at([0.5, 0.4, 0.6, 0.3, 0.7].find((share) => stops.every((s) => haversineKm(s, { lat: at(share)[0], lng: at(share)[1] }) > near)) ?? 0.5);
    const badge = L.marker(mid, {
      interactive: false,
      zIndexOffset: 1000, // above the pins of petrol pumps and other places
      icon: routeBadge(road ? 'road' : 'ruler', text(1)),
    }).addTo(routeRef.current);

    if (!isNew || !canAnimate()) {
      setPhase('done');
      return undefined;
    }
    const label = badge.getElement().querySelector('span');
    const toPin = pinsRef.current.getLayers().find((l) => l.options.kind === 'to');
    toPin?.setOpacity(0); // the destination appears when the line gets there
    return drawRoute({
      map: mapRef.current,
      lines: lines.map((l) => l.getElement()),
      onStart: () => setPhase('draw'),
      onStep: (done) => {
        label.textContent = text(done);
      },
      onEnd: () => {
        toPin?.setIcon(pinIcon(MAP_COLORS.to, to.name)); // a fresh icon plays its drop
        toPin?.setOpacity(1);
        setPhase('done');
      },
    });
  }, [from, to, stops, road, main, roadFailed, showTime]); // eslint-disable-line react-hooks/exhaustive-deps

  // The states that ask for a permit. Nothing is added while the map flies, so the flight stays smooth:
  // the area fades in when the map stands still, and the label when the road is drawn.
  const permitStates = permits.map((p) => p.state).join();
  useEffect(() => {
    if (!permitStates || phase === 'fly') return undefined;
    const layer = permitRef.current;
    for (const { area } of permits) {
      L.polygon(area.rings, { className: 'permit-area', pane: 'permits', renderer: permitDrawRef.current, interactive: false, attribution: BORDER_CREDIT }).addTo(layer);
    }
    return () => layer.clearLayers();
  }, [permitStates, phase === 'fly']); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!permitStates || phase !== 'done') return undefined;
    const map = mapRef.current;
    const labels = permits.map(({ state, need, area }) => {
      const icon = permitIcon(state, t(PERMIT_TEXT[need]));
      return { area, marker: L.marker(area.label, { icon, interactive: false, keyboard: false, zIndexOffset: -200 }).addTo(map) };
    });
    let timer = 0;
    const place = () => {
      clearTimeout(timer);
      timer = setTimeout(() => placeLabels(map, labels), 150); // when the map and the cards stand still
    };
    place();
    map.on('moveend resize', place);
    return () => {
      clearTimeout(timer);
      map.off('moveend resize', place);
      labels.forEach(({ marker }) => marker.remove());
    };
  }, [permitStates, phase, stops, t]); // eslint-disable-line react-hooks/exhaustive-deps

  // The label with km and time keeps off the names of From and To.
  useEffect(() => {
    if (phase !== 'done') return undefined;
    const map = mapRef.current;
    const clear = () => clearBadge(map);
    clear();
    map.on('moveend resize', clear);
    return () => map.off('moveend resize', clear);
  }, [phase, road, main, stops, showTime]);

  useReachTags({ mapRef, from, to, stops, groups: reach, ready: phase === 'done' });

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
    if (!from || !to || !sheet || sheet === 'full' || !isPhone()) return undefined;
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
      icon: nearbyIcon(place.kind),
    })
      .bindPopup(popup, { offset: [0, -14], closeButton: false, autoPan: false, closeOnClick: false })
      .on('click', () => pickRef.current?.({ ...place, onMap: true }))
      .on('popupopen', () => marker.getElement()?.classList.add('near-on'))
      .on('popupclose', () => marker.getElement()?.classList.remove('near-on'));
    markersRef.current.set(placeId(place), marker);
    return marker;
  }

  // 6) The chosen place, from the list or the trip strip: its pin with its name. Only this one and the places that were
  // added to the trip are on the map: a pin for each of the 70 that were found would hide the road.
  useEffect(() => {
    const map = mapRef.current;
    nearbyRef.current.clearLayers();
    map.closePopup();
    if (!focus) return;
    const added = stops.some((s) => placeId(s) === placeId(focus));
    const marker = added ? markersRef.current.get(placeId(focus)) : placePin(focus).addTo(nearbyRef.current);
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
