import '../components/features.css';

const CHOICES = [
  ['now', '🕐 Leave now', 'Start the timeline from the current time'],
  ['evening', '🌇 This evening', 'Start the timeline at 18:00'],
  ['custom', '⏰ Set time', 'Pick your own departure time'],
];

/**
 * Departure picker. The route timeline recalculates from the chosen time.
 * mode: 'now' | 'evening' | 'custom'
 */
export default function DepartureTime({ mode, custom, departAt, onMode, onCustom }) {
  return (
    <div className="depart">
      <div className="depart-label">Departure</div>
      <div className="depart-choices">
        {CHOICES.map(([key, label, tip]) => (
          <button key={key} className={mode === key ? 'on' : ''} onClick={() => onMode(key)} title={tip}>
            {label}
          </button>
        ))}
      </div>
      {mode === 'custom' && (
        <input
          type="time"
          className="depart-time"
          value={custom}
          onChange={(e) => onCustom(e.target.value)}
          aria-label="Departure time"
        />
      )}
      <div className="depart-now">Departs at <b>{departAt}</b></div>
    </div>
  );
}
