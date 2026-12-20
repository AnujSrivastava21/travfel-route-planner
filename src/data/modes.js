/**
 * TRANSPORT MODES — icon, colour and line style for each mode.
 * dash: SVG/Leaflet dashArray (null = solid line).
 * curve: how far the line bows away from a straight path (0 = straight).
 */
export const MODES = {
  train: { label: 'Train', icon: '🚆', color: '#2563eb', dash: null, curve: 0.12 },
  bus: { label: 'Bus', icon: '🚌', color: '#f97316', dash: '10 8', curve: 0.08 },
  flight: { label: 'Flight', icon: '✈️', color: '#8b5cf6', dash: '2 8', curve: 0.35 },
  toytrain: { label: 'Toy train', icon: '🚂', color: '#16a34a', dash: '4 4', curve: 0.2 },
  car: { label: 'Car', icon: '🚗', color: '#64748b', dash: '12 6', curve: 0.1 },
};
