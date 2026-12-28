/** Settings of the map. */
export const MAP = {
  center: [22.5, 80], // India
  zoom: 5,
  tiles: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; OpenStreetMap contributors',
};

/** Colours that Leaflet needs as values. Everything else on the map gets its colours from the theme files. */
export const MAP_COLORS = {
  from: '#1c8a4b',
  to: '#cf3327',
  route: '#c9a24a',
  routeEdge: '#ffffff',
};
