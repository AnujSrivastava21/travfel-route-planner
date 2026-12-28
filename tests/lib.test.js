/** Tests of the small helpers that the app shares. Run them with: npm test */
import test from 'node:test';
import assert from 'node:assert/strict';
import { distanceToPathKm, haversineKm } from '../src/shared/lib/geo.js';
import { fmtDur, fmtKm } from '../src/shared/lib/format.js';
import { decodePolyline, encodePolyline } from '../src/shared/lib/polyline.js';
import { hasTrip, readTrip, tripLink } from '../src/shared/lib/shareTrip.js';

const DELHI = { name: 'Delhi', lat: 28.61, lng: 77.21 };
const AGRA = { name: 'आगरा', lat: 27.18, lng: 78.01 };

test('distance: Delhi to Agra is about 177 km in a straight line', () => {
  assert.ok(Math.abs(haversineKm(DELHI, AGRA) - 177) < 3);
});

test('distance: a place on the road is 0 km away, one beside it is not', () => {
  const road = [[28, 77], [28, 78]];
  assert.ok(distanceToPathKm({ lat: 28, lng: 77.5 }, road) < 0.1);
  assert.ok(Math.abs(distanceToPathKm({ lat: 28.1, lng: 77.5 }, road) - 11.1) < 0.3);
});

test('text: times and kilometres', () => {
  assert.equal(fmtDur(582), '9h 42m');
  assert.equal(fmtDur(120), '2h');
  assert.equal(fmtKm(1234.4), '1,234 km');
});

test('polyline: what is encoded comes back the same', () => {
  const points = [[28.61, 77.21], [27.18, 78.01], [-1.5, -0.25]];
  assert.deepEqual(decodePolyline(encodePolyline(points)), points);
});

test('share link: the trip comes back the same, with Hindi names', () => {
  const fort = { name: 'Red Fort', lat: 28.65, lng: 77.24 };
  const stop = { name: 'Mathura', lat: 27.49, lng: 77.67, local: [fort] };
  const link = tripLink({ from: DELHI, to: AGRA, stops: [stop], endLocal: { from: [fort], to: [] } }, 'https://x/');
  const trip = readTrip(new URL(link).hash);
  assert.equal(trip.to.name, 'आगरा');
  assert.equal(trip.stops[0].local[0].name, 'Red Fort');
  assert.equal(trip.endLocal.from.length, 1);
});

test('share link: a damaged link is refused', () => {
  assert.equal(hasTrip('#trip=abc'), true);
  assert.equal(readTrip('#trip=abc'), null);
  assert.equal(readTrip(''), null);
});
