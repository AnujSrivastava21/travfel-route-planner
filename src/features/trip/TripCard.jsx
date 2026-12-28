import NightNote from '@/features/day-night/NightNote.jsx';
import AddStop from './AddStop.jsx';
import ChosenPlaces from './ChosenPlaces.jsx';
import TripActions from './TripActions.jsx';
import TripRows from './TripRows.jsx';
import TripTotals from './TripTotals.jsx';
import { useFarCheck } from './useFarCheck.js';
import { useTripRows } from './useTripRows.js';
import './TripCard.css';

/**
 * The kilometre card. From top to bottom: the distance and time, the driving in the dark, the places to visit, From → stops → To with their times,
 * "Add a stop", and Plan, Share and Compare. Each part is a file in this folder.
 */
export default function TripCard({ from, to, stops, endLocal, places, clock, times, night, onLeave, onStay, road, roadLoading, roadError, onAdd, onRemove, onAddLocal, onRemoveLocal, getLink, showToast }) {
  const rows = useTripRows({ from, to, stops, endLocal, road, times });
  const farKm = useFarCheck({ from, to, stops, road });
  const chosen = rows.flatMap((row) => row.locals.map((l) => ({ name: l.name, city: row.point.name })));

  return (
    <section className="stops-panel" aria-label="Route with stops">
      <TripTotals road={road} loading={roadLoading} error={roadError} />
      <NightNote night={night} onLeave={onLeave} />
      <ChosenPlaces places={chosen} />
      <TripRows rows={rows} leave={clock.leave} onLeave={onLeave} onStay={onStay} knownPlaces={places} hideLegs={roadLoading && !road} onRemove={onRemove} onAddLocal={onAddLocal} onRemoveLocal={onRemoveLocal} showToast={showToast} />
      <AddStop rows={rows} farKm={farKm} onAdd={onAdd} onRemove={onRemove} onAddLocal={onAddLocal} onRemoveLocal={onRemoveLocal} />
      <TripActions from={from} to={to} rows={rows} leave={clock.leave} road={road} getLink={getLink} showToast={showToast} />
    </section>
  );
}
