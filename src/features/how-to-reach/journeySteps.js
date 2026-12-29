/** What a train and a flight say in place of a time: the app does not know the timetables. */
export const NO_TIME = { train: 'timeTrain', flight: 'timeFlight' };

/** "356 km" from a station to its city, "220+ km" when it is only known to be more, or null when it is in the city. */
export function farKm(place) {
  if (!place || place.far.key === 'reachInCity') return null;
  return `${place.far.km.toLocaleString('en-IN')}${place.far.key === 'reachMore' ? '+' : ''} km`;
}

/**
 * The trip by train, flight or bus as a list from top to bottom. Each step is one of
 *   { row }                    a city: From, a stop or To (useTripRows.js)
 *   { place }                  a station, airport or bus stand (findNearest.js)
 *   { ride: 'train' }          the train or flight itself
 *   { km, minutes }            a drive. km is a text, minutes is null when not known
 * By train and flight only the stops on the last drive are in it: the others are on a road that is not used.
 */
export function journeySteps(rows, { mode, from, to, leg }) {
  const [first, last] = [rows[0], rows[rows.length - 1]];
  if (mode === 'bus') {
    const middle = rows.slice(1, -1).flatMap((row) => [{ row }, { km: row.legKm, minutes: row.minutes }]);
    return [{ row: first }, { place: from }, { km: first.legKm, minutes: first.minutes }, ...middle, { place: to }, { row: last }];
  }
  const start = [{ row: first }, { place: from }, { ride: mode }, { place: to }];
  if (!leg) return [...start, { row: last }];
  const stops = rows.filter((row) => row.stop && leg.stops.some((stop) => stop.id === row.stop.id));
  const drives = leg.road?.legs?.length === stops.length + 1 ? leg.road.legs : null;
  const drive = (i) => ({ km: drives ? `${Math.round(drives[i].distance).toLocaleString('en-IN')} km` : i === 0 ? farKm(to) : null, minutes: drives ? drives[i].duration : null });
  return [...start, drive(0), ...stops.flatMap((row, i) => [{ row }, drive(i + 1)]), { row: last }];
}
