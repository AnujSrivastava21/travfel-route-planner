/** Permits on the road. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PERMITS } from '../src/data/permits.js';
import { findPermits, isInside } from '../src/features/permits/findPermits.js';

const areas = JSON.parse(readFileSync(new URL('../src/data/permitAreas.json', import.meta.url)));
const CITY = {
  guwahati: [26.14, 91.74], tezpur: [26.63, 92.8], tawang: [27.59, 91.87], itanagar: [27.08, 93.61], dimapur: [25.91, 93.73], kohima: [25.67, 94.11],
  imphal: [24.82, 93.94], silchar: [24.83, 92.78], aizawl: [23.73, 92.72], siliguri: [26.73, 88.4], gangtok: [27.33, 88.61], manali: [32.24, 77.19],
  leh: [34.15, 77.58], srinagar: [34.08, 74.8], shillong: [25.58, 91.89], delhi: [28.61, 77.21], agra: [27.18, 78.01], jorhat: [26.75, 94.2], dibrugarh: [27.48, 94.91], agartala: [23.83, 91.28],
};
const trip = (...names) => {
  const points = names.map((n) => CITY[n]);
  const path = points.flatMap((p, i) => (i ? Array.from({ length: 80 }, (_, k) => [points[i - 1][0] + ((p[0] - points[i - 1][0]) * (k + 1)) / 80, points[i - 1][1] + ((p[1] - points[i - 1][1]) * (k + 1)) / 80]) : [p]));
  return findPermits(path, points.map(([lat, lng]) => ({ lat, lng })), areas).map((p) => p.state);
};

test('every permit has a border, a label and an official link', () => {
  for (const { state, link, need, places } of PERMITS) {
    assert.ok(areas[state].rings.length && areas[state].label.length === 2, state);
    assert.match(link, /^https:\/\/[\w.]+(\.gov\.in|lahdclehpermit\.in)\//);
    assert.equal(need === 'all', !places, state);
  }
});

test('cities are in the right state', () => {
  const where = Object.fromEntries(Object.entries(CITY).map(([name, p]) => [name, PERMITS.find((x) => isInside(p, areas[x.state]))?.state]));
  assert.deepEqual(where, {
    guwahati: undefined, tezpur: undefined, tawang: 'Arunachal Pradesh', itanagar: 'Arunachal Pradesh', dimapur: 'Nagaland', kohima: 'Nagaland',
    imphal: 'Manipur', silchar: undefined, aizawl: 'Mizoram', siliguri: undefined, gangtok: 'Sikkim', manali: undefined, leh: 'Ladakh', srinagar: undefined,
    shillong: undefined, delhi: undefined, agra: undefined, jorhat: undefined, dibrugarh: undefined, agartala: undefined,
  });
});

test('trips: the states in driving order, and none where no permit is needed', () => {
  assert.deepEqual(trip('delhi', 'agra'), []);
  assert.deepEqual(trip('guwahati', 'shillong'), []);
  assert.deepEqual(trip('guwahati', 'tezpur', 'tawang'), ['Arunachal Pradesh']);
  assert.deepEqual(trip('guwahati', 'dimapur', 'kohima', 'imphal'), ['Nagaland', 'Manipur']);
  assert.deepEqual(trip('manali', 'leh'), ['Ladakh']);
});

test('a road that only touches a border does not count', () => {
  const [lat, lng] = areas.Mizoram.label;
  const short = [[lat, lng], [lat + 0.01, lng]]; // about 1 km
  assert.deepEqual(findPermits(short, [{ lat: 20, lng: 78 }], areas), []);
  assert.equal(findPermits(short, [{ lat, lng }], areas).length, 1); // but a stop there does
});
