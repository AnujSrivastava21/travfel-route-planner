import { useState } from 'react';
import '../components/features.css';
import './v2-extras.css';

/** Quick notes you can add to a trip with one click. */
const QUICK_NOTES = ['Carry ticket', 'Book train early', 'Carry ID'];

/** Notes for one saved trip: type a note, or add a quick one. */
function TripNote({ trip, onNote }) {
  const [draft, setDraft] = useState('');

  function add(text) {
    const clean = text.trim();
    if (!clean) return;
    onNote(trip.id, trip.notes ? `${trip.notes}\n${clean}` : clean);
    setDraft('');
  }

  return (
    <div className="trip-note">
      {trip.notes && <div className="trip-note-text">📝 {trip.notes}</div>}
      <input
        className="trip-note-input"
        value={draft}
        placeholder="Add a note, e.g. carry ticket"
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && add(draft)}
        title="Type a note and press Enter"
      />
      <div className="trip-note-chips">
        {QUICK_NOTES.map((q) => (
          <button key={q} onClick={() => add(q)} title={`Add the note "${q}"`}>{q}</button>
        ))}
        {trip.notes && <button onClick={() => onNote(trip.id, '')} title="Remove all notes from this trip">Clear</button>}
      </div>
    </div>
  );
}

/** Saved trips, with their results stored so they open without a connection. */
export default function SavedTrips({ trips, onOpen, onDelete, onNote }) {
  if (!trips.length) {
    return (
      <div className="saved-panel panel">
        <div className="saved-title">💾 Saved trips</div>
        <div className="saved-empty">No saved trips yet. Search a route, then press Save.</div>
      </div>
    );
  }
  return (
    <div className="saved-panel panel">
      <div className="saved-title">💾 Saved trips ({trips.length})</div>
      {trips.map((t) => (
        <div key={t.id} className="saved-item">
          <button
            className="trip-x"
            onClick={() => onDelete(t.id)}
            title="Remove this trip"
            aria-label={`Remove ${t.fromName} to ${t.toName}`}
          >
            ×
          </button>
          <div className="saved-route">
            {t.fromName} → {t.toName}
          </div>
          <div className="saved-meta">
            Departs {t.departAt} · saved {new Date(t.savedAt).toLocaleDateString('en-IN')}
          </div>
          <TripNote trip={t} onNote={onNote} />
          <div className="saved-actions">
            <button onClick={() => onOpen(t)} title="Open this trip (works offline)">Open</button>
          </div>
        </div>
      ))}
    </div>
  );
}
