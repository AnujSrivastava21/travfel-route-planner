/**
 * Recent plans: a route (From, To and its stops) saved when you press Search, so you can open it again.
 *  - At most 5 trips are kept (MAX_RECENT). A sixth needs one deleted first.
 *  - Starred trips are important: the 30-day expiry does not remove them, until you un-star them.
 */
export const KEEP_DAYS = 30;
export const MAX_RECENT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Stable id for a place. */
export const placeKey = (p) => (p ? `${p.name}|${p.lat}|${p.lng}` : '');

/** Stable id for a route between two places. Saving the same From → To again replaces the old entry. */
export function planKey(plan) {
  return `${placeKey(plan.from)}>${placeKey(plan.to)}`;
}

/** Drops un-starred plans older than KEEP_DAYS. Starred plans stay. */
export function pruneRecentPlans(list, now = Date.now()) {
  return list.filter((p) => p.starred || now - p.savedAt < KEEP_DAYS * DAY_MS);
}

/** Keeps at most MAX_RECENT trips, newest first. */
export function capRecent(list) {
  return list.slice(0, MAX_RECENT);
}

/** Adds a plan to the front. A same From → To route is replaced (keeping its star). */
export function addRecentPlan(list, plan) {
  const key = planKey(plan);
  const old = list.find((p) => planKey(p) === key);
  const fresh = { ...plan, starred: old?.starred ?? false, name: old?.name };
  return capRecent([fresh, ...list.filter((p) => planKey(p) !== key)]);
}

/** Changes the saved copy of one route (its stops, for example). Its position, star and name stay the same. */
export function updatePlan(list, key, changes) {
  return list.map((p) => (planKey(p) === key ? { ...p, ...changes } : p));
}

/** Gives a trip its own name (e.g. "Kashmir trip"). An empty name goes back to showing From → To. */
export function renamePlan(list, id, name) {
  const clean = name.trim().slice(0, 40) || undefined;
  return list.map((p) => (p.id === id ? { ...p, name: clean } : p));
}

/** Turns the star on or off for one plan. */
export function toggleStar(list, id) {
  return list.map((p) => (p.id === id ? { ...p, starred: !p.starred } : p));
}

/** "today", "1 day ago", "12 days ago". */
export function daysAgo(ts, now = Date.now()) {
  const days = Math.floor((now - ts) / DAY_MS);
  if (days <= 0) return 'today';
  return days === 1 ? '1 day ago' : `${days} days ago`;
}
