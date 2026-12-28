import { cityTitle } from '@/data/famousPlaces.js';

/** Names that were typed in small letters and saved by an older version: "delhi" → "Delhi". */
export const tidyName = (place) => (place?.name ? { ...place, name: cityTitle(place.name) } : place);

/** The same for a list, each name once. */
export const tidyPlaces = (list) => list.map(tidyName).filter((p, i, all) => all.findIndex((q) => q.name === p.name) === i);
