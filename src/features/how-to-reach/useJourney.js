import { useMemo } from 'react';
import { useRoad } from '@/app/hooks/useRoad.js';
import { haversineKm } from '@/shared/lib/geo.js';

const NO_STOPS = [];

/** The drive from the station or airport to the destination, with the stops that are on it. Nothing when the station is in the city. */
function useLastPart({ group, to, stops, showToast }) {
  const station = group?.to && group.to.far.key !== 'reachInCity' ? group.to : null;
  const onIt = useMemo(
    () => (station && stops.length ? stops.filter((stop) => haversineKm(stop, to) < haversineKm(station, to)) : NO_STOPS),
    [station, stops, to],
  );
  const { road } = useRoad({ from: station, to: station ? to : null, stops: onIt, showToast });
  const fresh = station && road?.points?.[0] === station ? road : null;
  return useMemo(() => (station ? { stops: onIt, road: fresh } : null), [station, onIt, fresh]);
}

/**
 * How the trip is made, from what is ticked in "Show nearest".
 *   groups : those of useReach.js, each with `leg`: { stops, road } for the drive after the train or flight, or null when there is none.
 *            leg.road is null while it is looked up. It is one road search for each ticked train or flight, like adding a stop
 *   main   : the train or the flight that the whole screen follows (the first one that is ticked), or null when the trip is by road
 */
export function useJourney({ groups, to, stops, showToast }) {
  const train = groups.find((g) => g.mode === 'train');
  const flight = groups.find((g) => g.mode === 'flight');
  const afterTrain = useLastPart({ group: train, to, stops, showToast });
  const afterFlight = useLastPart({ group: flight, to, stops, showToast });

  return useMemo(() => {
    const all = groups.map((group) => {
      const leg = { train: afterTrain, flight: afterFlight }[group.mode] ?? null;
      if (!leg?.road) return { ...group, leg };
      return { ...group, leg, to: { ...group.to, far: { key: 'reachAbout', km: Math.round(leg.road.distance) } } }; // now measured
    });
    return { groups: all, main: all.find((g) => g.mode !== 'bus' && g.from && g.to) ?? null };
  }, [groups, afterTrain, afterFlight]);
}
