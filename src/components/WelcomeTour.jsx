import { useState } from 'react';
import { load, save } from '../utils/storage.js';
import './welcome.css';

const KEY_SEEN = 'trp.welcomeSeen';

const FEATURES = [
  { title: 'Pick From and To', text: 'Type or choose two places. Press Search to see the route on the map.' },
  { title: 'Add stops', text: 'Use "Add a stop" in Your route to pass through other places on the way.' },
  { title: 'Recent plans', text: 'Every search is saved. Star a trip, rename it, or remove it with ×.' },
  { title: 'View or share', text: 'Open a picture of your route, then share it or save it.' },
  { title: 'Swap and language', text: 'Tap ⇄ to swap From and To. Change the language at the top right.' },
  { title: 'Light and dark', text: 'Use the theme button at the top to switch the look.' },
];

/** A one-time welcome pop-up that lists what the app can do. It shows on the first visit, and can be opened again from the ? button. */
export default function WelcomeTour() {
  const [open, setOpen] = useState(() => !load(KEY_SEEN, false));

  function close() {
    save(KEY_SEEN, true);
    setOpen(false);
  }

  if (!open) {
    return (
      <button type="button" className="welcome-help" onClick={() => setOpen(true)} aria-label="What can this app do?" title="What can this app do?">
        ?
      </button>
    );
  }

  return (
    <div className="stops-modal" role="dialog" aria-modal="true" aria-label="What you can do" onClick={close}>
      <div className="stops-modal-card welcome-card" onClick={(e) => e.stopPropagation()}>
        <div className="welcome-head">
          <h2>What you can do here</h2>
          <p>Plan a trip across India in a few taps.</p>
        </div>
        <ul className="welcome-list">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <strong>{f.title}</strong>
              <span>{f.text}</span>
            </li>
          ))}
        </ul>
        <div className="stops-modal-actions">
          <button type="button" onClick={close}>Got it</button>
        </div>
      </div>
    </div>
  );
}
