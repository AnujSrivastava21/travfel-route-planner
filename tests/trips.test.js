/** Tests of the rules for stops and saved trips. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { isSameCity } from '../src/shared/lib/place.js';
import { insertStop } from '../src/features/trip/insertStop.js';
import { addRecentPlan, daysAgo, MAX_RECENT, planKey, pruneRecentPlans, renamePlan, toggleStar } from '../src/features/recent-plans/recentPlans.js';

const at = (name, lat, lng) => ({ name, lat, lng });
const DAY = 24 * 60 * 60 * 1000;
const plan = (n, savedAt = 0) => ({ id: String(n), savedAt, from: at(`A${n}`, 20 + n, 78), to: at('B', 25, 80), stops: [] });

test('a new stop goes where the detour is the shortest', () => {
  const from = at('Delhi', 28.61, 77.21);
  const to = at('Mumbai', 19.08, 72.88);
  const list = insertStop([at('Udaipur', 24.58, 73.71)], at('Jaipur', 26.91, 75.79), from, to);
  assert.deepEqual(list.map((s) => s.name), ['Jaipur', 'Udaipur']);
});

test('recent plans: newest first, never more than the limit', () => {
  let list = [];
  for (let n = 0; n < MAX_RECENT + 2; n++) list = addRecentPlan(list, plan(n));
  assert.equal(list.length, MAX_RECENT);
  assert.equal(list[0].from.name, `A${MAX_RECENT + 1}`);
});

test('recent plans: the same trip is replaced and keeps its star and name', () => {
  let list = renamePlan(toggleStar(addRecentPlan([], plan(1)), '1'), '1', ' Kashmir trip ');
  list = addRecentPlan(list, { ...plan(1), id: 'new' });
  assert.equal(list.length, 1);
  assert.equal(list[0].starred, true);
  assert.equal(list[0].name, 'Kashmir trip');
  assert.equal(planKey(list[0]), planKey(plan(1)));
});

test('recent plans: old trips go away, starred ones stay', () => {
  const now = 100 * DAY;
  const list = [plan(1, now - 31 * DAY), { ...plan(2, now - 31 * DAY), starred: true }, plan(3, now - DAY)];
  assert.deepEqual(pruneRecentPlans(list, now).map((p) => p.id), ['2', '3']);
  assert.equal(daysAgo(now - DAY, now), '1 day ago');
});

test('From and To may not be the same city', () => {
  const same = (a, b) => isSameCity({ place: a, text: a.name }, { place: b, text: b.name });
  const typed = (a, b) => isSameCity({ place: null, text: a }, { place: null, text: b });
  assert.equal(same(at('Bombay', 19.076, 72.877), at('Mumbai', 19.076, 72.877)), true);
  assert.equal(same(at('Delhi', 28.61, 77.21), at('Agra', 27.18, 78.01)), false);
  assert.equal(same(at('Aurangabad', 19.88, 75.34), at('Aurangabad', 24.75, 84.37)), false); // two real cities
  assert.equal(typed('delhi ', 'Delhi'), true);
  assert.equal(typed('', ''), false);
});
