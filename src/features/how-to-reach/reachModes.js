/** The ways to travel in "Show nearest", in their order. A new one needs: a line here, an icon in Icon.jsx, its text, and data in findNearest.js. */
export const REACH_MODES = [
  { id: 'train', label: 'reachTrain' },
  { id: 'flight', label: 'reachFlight' },
  { id: 'bus', label: 'reachBus' },
];

/** What is ticked on the first visit: nothing, so the trip is shown by road. For example ['train'] would tick the train. */
export const FIRST_VISIT = [];
