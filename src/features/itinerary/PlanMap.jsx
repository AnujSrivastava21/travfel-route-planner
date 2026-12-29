import { useEffect, useRef, useState } from 'react';
import { drawPlanMap } from './drawPlanMap.js';

/** The map of the plan: the road, From, To and the stops, in the colours of the theme around it. data-waiting: not drawn yet.
 *  main: the train or flight of the trip (useJourney.js), or null when it is by road */
export default function PlanMap({ rows, road, main }) {
  const ref = useRef(null);
  const [picture, setPicture] = useState(null);

  useEffect(() => {
    let cancelled = false;
    drawPlanMap({ box: ref.current, rows, road, main })
      .then((url) => !cancelled && setPicture(url))
      .catch(() => !cancelled && setPicture('')); // no map: the plan is complete without it
    return () => {
      cancelled = true;
    };
  }, [rows, road, main]);

  if (picture === '') return null;
  if (!picture) return <div className="plan-map waiting" ref={ref} data-waiting />;
  return <img className="plan-map" ref={ref} src={picture} alt="" />;
}

/** Waits until the map and the logo inside an element are drawn, at most 6 seconds. For the picture that is shared. */
export async function mapsReady(element) {
  const end = Date.now() + 6000;
  while (element.querySelector('[data-waiting]') && Date.now() < end) await new Promise((next) => setTimeout(next, 60));
}
