import { useEffect, useState } from 'react';
import { STORAGE } from '@/config/storageKeys.js';
import { useI18n } from '@/i18n/I18n.jsx';
import { load, save } from '@/shared/lib/storage.js';
import { addRecentPlan, capRecent, MAX_RECENT, planKey, pruneRecentPlans, renamePlan, toggleStar, updatePlan } from './recentPlans.js';

/**
 * The saved trips, kept in the browser.
 *   tidyName  : corrects a name that an older version saved
 *   showToast : says that a trip was saved, or that the list is full
 */
export function useRecentPlans({ tidyName, showToast }) {
  const { t } = useI18n();
  const [plans, setPlans] = useState(() => pruneRecentPlans(load(STORAGE.recentPlans, [])).map((p) => ({ ...p, from: tidyName(p.from), to: tidyName(p.to) })));
  const [saved, setSaved] = useState(null); // the last save, for the animation: { at, time, label }
  const [warning, setWarning] = useState(null); // shown when the list is full

  useEffect(() => {
    save(STORAGE.recentPlans, plans);
  }, [plans]);

  // Another tab of the app changed the list: take it, so this tab does not overwrite it with an old one.
  useEffect(() => {
    function onStorage(e) {
      if (e.key === STORAGE.recentPlans) setPlans(pruneRecentPlans(load(STORAGE.recentPlans, [])));
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const find = (key) => plans.find((p) => planKey(p) === key);

  // Saves a trip: { from, to, stops, endLocal, clock }. Returns false when the list is full.
  function add(trip) {
    const plan = { ...trip, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, savedAt: Date.now() };
    const isUpdate = Boolean(find(planKey(plan)));
    if (!isUpdate && plans.length >= MAX_RECENT) {
      setWarning(t('tripsFull', { n: MAX_RECENT }));
      showToast(t('tripsFull', { n: MAX_RECENT })); // the list itself stays folded
      return false;
    }
    setWarning(null);
    setPlans((list) => addRecentPlan(pruneRecentPlans(list), plan));
    setSaved({ at: plan.id, time: Date.now(), label: isUpdate ? null : `${trip.from.name} → ${trip.to.name}` });
    showToast(`Saved ${trip.from.name} → ${trip.to.name} to Recent plans`, { saved: true });
    return true;
  }

  // Changes the saved copy of a trip, such as its stops.
  const update = (key, changes) => setPlans((list) => updatePlan(list, key, changes));

  function remove(id) {
    setPlans((list) => list.filter((p) => p.id !== id));
    setWarning(null);
  }

  // A starred trip is kept even when it is older than 30 days.
  const star = (id) => setPlans((list) => capRecent(toggleStar(list, id)));

  // A trip gets its own name, such as "Kashmir trip". An empty name shows From → To again.
  const rename = (id, name) => setPlans((list) => renamePlan(list, id, name));

  // Shows the tick on the button, when a place was added to a saved trip.
  const showTick = () => setSaved({ at: Date.now(), time: Date.now(), label: null });

  return { plans, saved, warning, find, add, update, remove, star, rename, showTick };
}
