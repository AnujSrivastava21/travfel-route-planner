/** The nearest station, airport and bus stand. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { AIRPORTS } from '../src/data/reach/airports.js';
import { CITIES } from '../src/data/reach/cities.js';
import { STATIONS } from '../src/data/reach/stations.js';
import { findNearest } from '../src/features/how-to-reach/findNearest.js';
import { haversineKm } from '../src/shared/lib/geo.js';

const at = (name) => {
  const city = CITIES.find((c) => c.name === name);
  return { lat: city.at[0], lng: city.at[1] };
};
const codes = (point) => {
  const { train, flight } = findNearest(point);
  return [train?.code, flight?.code];
};

test('codes are written correctly and used once', () => {
  for (const [list, shape] of [[STATIONS, /^[A-Z]{2,5}$|^G$|^R$|^J$/], [AIRPORTS, /^[A-Z]{3}$/]]) {
    assert.equal(new Set(list.map((x) => x[0])).size, list.length);
    for (const [code, name, lat, lng] of list) {
      assert.match(code, shape);
      assert.ok(name && lat > 6 && lat < 36 && lng > 68 && lng < 97.5, code);
    }
  }
});

test('the cities use codes that exist, and a road that is possible', () => {
  for (const city of CITIES) {
    for (const [mode, list] of [['train', STATIONS], ['flight', AIRPORTS]]) {
      if (!city[mode]) continue;
      const [code, km] = city[mode];
      const entry = list.find((x) => x[0] === code);
      assert.ok(entry, `${city.name}: ${code}`);
      const straight = haversineKm({ lat: city.at[0], lng: city.at[1] }, { lat: entry[2], lng: entry[3] });
      assert.ok(km >= straight * 0.95 - 2 && km <= straight * 3 + 8, `${city.name} ${code}: ${km} km by road, ${Math.round(straight)} km straight`);
    }
  }
});

test('Prayagraj and Gangtok', () => {
  assert.deepEqual(codes(at('Prayagraj')), ['PRYJ', 'IXD']);
  assert.deepEqual(codes(at('Gangtok')), ['NJP', 'IXB']);
  assert.equal(findNearest(at('Gangtok')).bus.name, 'SNT Bus Stand');
  assert.deepEqual(findNearest(at('Gangtok')).train.far, { key: 'reachAbout', km: 120 });
});

test('the hills: no toy trains, and no airports without flights', () => {
  assert.deepEqual(codes(at('Shimla')), ['KLK', 'SLV']);
  assert.deepEqual(codes(at('Manali')), ['CDG', 'IXC']);
  assert.deepEqual(codes(at('Pahalgam')), ['ANT', 'SXR']);
  for (const code of ['PYG', 'KUU']) assert.ok(!AIRPORTS.some((a) => a[0] === code), code);
  for (const code of ['SML', 'JDNX', 'DJ', 'UAM']) assert.ok(!STATIONS.some((s) => s[0] === code), code);
});

test('a city that is not in the file gets the nearest ones, and no bus stand', () => {
  const satna = findNearest({ lat: 24.6, lng: 80.83 });
  assert.equal(satna.train.code, 'STA');
  assert.equal(satna.bus, null);
  assert.equal(findNearest({ lat: 13.629, lng: 79.419 }).train.code, 'TPTY'); // not the busier Renigunta, 10 km away
  assert.equal(findNearest({ lat: 26.914, lng: 70.913 }).train.code, 'JSM');
assert.equal(findNearest({ lat: 28.022, lng: 73.312 }).flight.far.key, 'reachMore'); // Bikaner: far, so no invented km
});

// Prayagraj - Ambala - Chandigarh - Kiratpur - Mandi - Kullu - Manali - Keylong, roughly
const TO_KEYLONG = [[25.44, 81.85], [26.85, 80.95], [28.98, 77.7], [30.38, 76.78], [30.7, 76.7], [31.19, 76.57], [31.71, 76.93], [31.96, 77.11], [32.24, 77.19], [32.57, 77.03]];
const back = (path) => [...path].reverse();

test('in the hills the station is on the road, not behind a mountain', () => {
  const road = { path: back(TO_KEYLONG), km: 1190 };
  assert.equal(findNearest({ lat: 32.571, lng: 77.032 }, road).train.code, 'CDG'); // was Kathua
  // Places that are not in cities.js
  const jispa = { lat: 32.64, lng: 77.35 };
  const jibhi = { lat: 31.59, lng: 77.35 };
  for (const place of [jispa, jibhi]) {
    const { train, flight } = findNearest(place, { path: [[place.lat, place.lng], ...road.path.slice(place === jispa ? 0 : 3)], km: 0 });
    assert.deepEqual([train.code, flight.code, train.far.key], ['CDG', 'IXC', 'reachAbout']);
  }
  assert.equal(findNearest(jispa).train.code, 'CDG'); // also when the road has no station, as from Leh
});

test('the km are measured when the station is on the road', () => {
  const road = { path: back(TO_KEYLONG.slice(0, -1)), km: 1120 };
  const { km } = findNearest(at('Manali'), road).train.far;
  assert.ok(km > 200 && km < 330 && km !== 290, String(km));
  assert.equal(findNearest(at('Manali')).train.far.km, 290);
});

test('outside India there is nothing', () => {
  assert.deepEqual(findNearest({ lat: 48.85, lng: 2.35 }), { train: null, flight: null, bus: null });
});

test('the steps of a trip by train and by bus', async () => {
  const { journeySteps } = await import('../src/features/how-to-reach/journeySteps.js');
  const rows = [
    { isFrom: true, legKm: '900 km', minutes: 800 },
    { stop: { id: 'delhi' }, legKm: '250 km', minutes: 240 },
    { stop: { id: 'manali' }, legKm: '70 km', minutes: 100 },
    { isTo: true, legKm: null, minutes: null },
  ];
  const [a, b] = [{ name: 'PRYJ' }, { name: 'CDG', far: { key: 'reachAbout', km: 356 } }];
  const leg = { stops: [{ id: 'manali' }], road: { legs: [{ distance: 286.4, duration: 400 }, { distance: 70, duration: 100 }] } };
  // Delhi is on the road that is not driven, so it is left out
  assert.deepEqual(journeySteps(rows, { mode: 'train', from: a, to: b, leg }), [
    { row: rows[0] }, { place: a }, { ride: 'train' }, { place: b }, { km: '286 km', minutes: 400 }, { row: rows[2] }, { km: '70 km', minutes: 100 }, { row: rows[3] },
  ]);
  assert.deepEqual(journeySteps(rows, { mode: 'train', from: a, to: b, leg: { stops: [], road: null } })[4], { km: '356 km', minutes: null });
  assert.equal(journeySteps(rows, { mode: 'flight', from: a, to: b, leg: null }).length, 5);
  assert.equal(journeySteps(rows, { mode: 'bus', from: a, to: null, leg: null }).filter((s) => s.row).length, 4);
});
