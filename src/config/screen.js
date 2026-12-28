/**
 * Screen sizes and settings that JavaScript asks for. The style files have the same numbers in their @media lines:
 * change them together.
 */
const asks = (query) => window.matchMedia(query).matches;

/** Phones and small tablets: the trip is a panel that is pulled up over the map. */
export const isPhone = () => asks('(max-width: 860px)');

/** Wide enough for the trip line as a card of its own under the map (TripLine.css). */
export const hasTripLineCard = () => asks('(min-width: 1000px)');

/** The user asked the device for less movement. */
export const wantsCalm = () => asks('(prefers-reduced-motion: reduce)');
