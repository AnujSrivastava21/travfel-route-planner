/** The clock of a trip. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { clockText, dayText, onLine, openClock, timeAtKm, toMs, toText, tripTimes } from '../src/features/clock/tripClock.js';

const road = (...legs) => ({ legs: legs.map(([distance, duration]) => ({ distance, duration })) });
const at = (times) => times.map((t) => toText(t.arrive).slice(5));
const NOW = toMs('2026-12-29T00:30');

test('a new trip starts at the next 6 in the morning', () => {
  assert.equal(openClock(null, NOW).leave, '2026-12-29T06:00');
  assert.equal(openClock(null, toMs('2026-12-29T09:00')).leave, '2026-12-30T06:00');
});

test('a saved day that has passed moves on, at the same time; bad values are left out', () => {
  assert.equal(openClock({ leave: '2026-12-01T08:30', stays: {} }, NOW).leave, '2026-12-29T08:30');
  assert.equal(openClock({ leave: '2027-02-01T08:30' }, NOW).leave, '2027-02-01T08:30');
  assert.deepEqual(openClock({ leave: '2027-02-01T08:30', stays: { a: 60, b: 'x', c: 'night' } }, NOW).stays, { a: 60, c: 'night' });
  assert.equal(openClock({ leave: '2027-99-01T08:30' }, NOW).leave, '2026-12-29T06:00');
});

test('driving and stays add up', () => {
  const clock = { leave: '2026-12-29T06:00', stays: { a: 60 } };
  assert.deepEqual(at(tripTimes(clock, [{ id: 'a' }], road([100, 120], [50, 30]))), ['12-29T06:00', '12-29T08:00', '12-29T09:30']);
  assert.equal(tripTimes(clock, [], road([1, 1], [1, 1])), null); // the road of other stops
});

test('after a night you drive on in the morning, with at least 5 hours of rest', () => {
  const nights = (minutes) => at(tripTimes({ leave: '2026-12-29T06:00', stays: { a: 'night' } }, [{ id: 'a' }], road([1, minutes], [1, 60])))[2];
  assert.equal(nights(12 * 60), '12-30T07:00');
  assert.equal(nights(18 * 60 + 30), '12-30T07:00'); // reached at half past midnight
  assert.equal(nights(22 * 60), '12-31T07:00'); // reached at 4 in the morning
});

test('the time between two places', () => {
  const times = tripTimes({ leave: '2026-12-29T06:00', stays: { a: 60 } }, [{ id: 'a' }], road([100, 120], [50, 30]));
  assert.equal(clockText(timeAtKm(times, 50)), '7:00 AM');
  assert.equal(clockText(timeAtKm(times, 100)), '8:00 AM');
  assert.equal(clockText(timeAtKm(times, 125)), '9:15 AM');
  assert.equal(clockText(timeAtKm(times, 999)), '9:30 AM');
  const line = onLine(times, [0, 104, 150]); // the trip line puts the stop at 104 km
  assert.equal(clockText(timeAtKm(line, 104)), '8:00 AM');
});

test('texts', () => {
  assert.equal(clockText(toMs('2026-12-29T00:05')), '12:05 AM');
  assert.equal(clockText(toMs('2026-12-29T12:00')), '12:00 PM');
  assert.match(dayText(NOW), /Tue.*29/);
});
