/** Mode groups used for filtering, the same groups the app's tabs use. */
const GROUP_OF = { train: 'train', toytrain: 'train', flight: 'train', bus: 'bus', car: 'bus' };

/**
 * Filters and sorts route options. Works on the full cached result, so one cache entry serves every filter.
 *   modes=train,bus       keep options that use at least one leg of these groups
 *   maxChanges=1          keep options with at most this many changes
 *   sort=fastest|cheapest|fewest
 */
export function applyFilters(data, p) {
  let options = data.options;
  const modes = p.get('modes')?.split(',').filter(Boolean) || [];
  if (modes.length) options = options.filter((o) => o.legs.some((l) => modes.includes(GROUP_OF[l.mode])));

  const maxChanges = Number(p.get('maxChanges'));
  if (p.get('maxChanges') !== null && !Number.isNaN(maxChanges)) {
    options = options.filter((o) => o.legs.length - 1 <= maxChanges);
  }

  const sumOf = (o, key) => o.legs.reduce((sum, l) => sum + (l[key] || 0), 0);
  const sort = p.get('sort');
  if (sort === 'fastest') options = [...options].sort((a, b) => sumOf(a, 'duration') - sumOf(b, 'duration'));
  if (sort === 'cheapest') options = [...options].sort((a, b) => sumOf(a, 'price') - sumOf(b, 'price'));
  if (sort === 'fewest') options = [...options].sort((a, b) => a.legs.length - b.legs.length);

  return { ...data, options };
}
