import '../components/ui-extras.css';

/** Small compass so people who don't read maps know which way is north. */
export default function Compass() {
  return (
    <div className="compass" title="North is up on this map">
      <svg viewBox="0 0 40 40" aria-label="Compass: north is up">
        <circle cx="20" cy="20" r="18" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" />
        <polygon points="20,5 25,20 20,18 15,20" fill="rgb(239,68,68)" />
        <polygon points="20,35 25,20 20,22 15,20" fill="rgb(148,163,184)" />
        <text x="20" y="13" textAnchor="middle" fontSize="6" fontWeight="700" fill="#111827" dy="-1">N</text>
      </svg>
    </div>
  );
}
