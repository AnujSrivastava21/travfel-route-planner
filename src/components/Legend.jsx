import { MODES } from '../data/modes.js';
import '../components/route-extras.css';
import '../components/ui-extras.css';

/** Which highlight group a mode belongs to. */
export function groupOf(mode) {
  return mode === 'bus' || mode === 'car' ? 'bus' : 'train';
}

/**
 * Map legend. Click a line type to highlight it on the map and dim the rest.
 * highlight: 'train' | 'bus' | null
 */
export default function Legend({ highlight, onToggle }) {
  return (
    <div className="legend panel">
      <div className="legend-title">🗺️ Map legend</div>
      {Object.entries(MODES).map(([key, m]) => {
        const group = groupOf(key);
        const dim = highlight && highlight !== group;
        return (
          <div
            key={key}
            className={`legend-row clickable ${dim ? 'dim' : ''}`}
            onClick={() => onToggle(group)}
            title={`Click to show only ${group === 'bus' ? 'bus and car' : 'train'} routes`}
          >
            <span className="legend-line" style={{ borderColor: m.color, borderTopStyle: m.dash ? 'dashed' : 'solid' }} />
            <span>{m.icon} {m.label}</span>
          </div>
        );
      })}
      <div className="legend-hint">{highlight ? 'Click again to show all' : 'Click a line type to highlight it'}</div>
    </div>
  );
}
