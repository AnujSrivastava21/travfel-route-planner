import { hasTripLineCard, isPhone } from '@/config/screen.js';

/** How much of the map the cards cover on each side, so a route is centred in the part that can be seen. */
export function clearOfCards() {
  const box = (selector) => document.querySelector(selector)?.getBoundingClientRect();
  const results = box('.results-wrap');
  if (isPhone()) {
    const covered = results ? Math.min(window.innerHeight - results.top, window.innerHeight * 0.6) : 0;
    return { paddingTopLeft: [36, 130], paddingBottomRight: [36, covered + 36] };
  }
  // The cards stand at the left.
  const search = box('.search-card') || { right: 324 };
  // The trip strip stands at the bottom of wide windows (TripLine.css). It may still be on its way, so its room is kept.
  const under = results && hasTripLineCard() ? 144 : 0;
  // At the right: the zoom buttons, or the list of petrol pumps, food, hotels or chargers while it is open.
  const list = box('.near-list');
  return { paddingTopLeft: [search.right + 40, 90], paddingBottomRight: [list ? window.innerWidth - list.left + 40 : 88, under + 60] };
}
