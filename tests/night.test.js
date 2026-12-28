/** Day and night on the road. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { onLine, toMs, toText, tripTimes } from '../src/features/clock/tripClock.js';
import { betterLeave, nightDrive } from '../src/features/day-night/nightDrive.js';
import { isDark } from '../src/features/day-night/sun.js';

/** The minute of the day when it gets light or dark. */
function change(day, lat, lng, toDark) {
  for (let m = toDark ? 720 : 0; m < 1440; m++) if (isDark(toMs(`${day}T00:00`) + m * 60_000, lat, lng) === toDark) return m;
  return null;
}
const near = (got, clock) => assert.ok(Math.abs(got - (Number(clock.split(':')[0]) * 60 + Number(clock.split(':')[1]))) <= 3, `${Math.floor(got / 60)}:${got % 60} is not ${clock}`);

test('sunrise and sunset, compared with an astronomy library', () => {
  near(change('2026-12-29', 28.61, 77.21, false), '7:13'); // Delhi
  near(change('2026-12-29', 28.61, 77.21, true), '17:34');
  near(change('2026-06-21', 28.61, 77.21, false), '5:24');
  near(change('2026-06-21', 28.61, 77.21, true), '19:22');
  near(change('2026-06-21', 8.08, 77.55, true), '18:39'); // Kanyakumari
  near(change('2026-12-29', 27.08, 93.6, true), '16:31'); // Itanagar, an hour earlier than Delhi
});

// A straight road of 400 km to the east, 8 hours long.
const path = Array.from({ length: 41 }, (_, i) => [28, 77 + i * 0.1]);
const line = { at: path.map((_, i) => i * 10), scale: 1, km: 400, pointKms: [0, 400] };
const road = { legs: [{ distance: 400, duration: 480 }] };
const drive = (leave) => nightDrive(path, line, onLine(tripTimes({ leave, stays: {} }, [], road), line.pointKms));

test('the dark parts of the road', () => {
  assert.deepEqual(drive('2026-12-29T07:30'), { minutes: 0, parts: [] });
  const evening = drive('2026-12-29T12:00'); // dark from about 17:20 to 20:00
  assert.ok(Math.abs(evening.minutes - 160) < 12, String(evening.minutes));
  assert.equal(evening.parts.length, 1);
  assert.equal(evening.parts[0].toKm, 400);
  assert.deepEqual(evening.parts[0].points.at(-1), path.at(-1));
  assert.equal(drive('2026-12-29T22:00').parts.length, 1); // dark first, then light
});

test('a night in a hotel is no driving in the dark', () => {
  const stops = [{ id: 'a', kind: 'hotels' }];
  const two = { legs: [{ distance: 200, duration: 300 }, { distance: 200, duration: 300 }] };
  const times = tripTimes({ leave: '2026-12-29T08:00', stays: {} }, stops, two);
  assert.equal(nightDrive(path, { ...line, pointKms: [0, 200, 400] }, times).minutes, 0);
});

test('the tip: a better time on the same day, not in the past', () => {
  const tip = (leave, now) => betterLeave({ clock: { leave, stays: {} }, stops: [], road, now: toMs(now), dark: drive(leave).minutes, darkFor: (t) => nightDrive(path, line, t).minutes });
  assert.equal(tip('2026-12-29T12:00', '2026-12-29T01:00'), '2026-12-29T09:00'); // the closest one with daylight all the way
  assert.equal(tip('2026-12-29T07:30', '2026-12-29T01:00'), null);
  assert.equal(tip('2026-12-29T12:00', '2026-12-29T11:50'), null);
  assert.equal(toText(toMs('2026-12-29T07:30')), '2026-12-29T07:30');
});
