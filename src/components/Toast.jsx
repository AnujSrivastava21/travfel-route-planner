import Icon from './icons.jsx';
import '../components/ui-extras.css';

/** Short message with an optional Undo button, and a tick when something was saved. App hides it after a few seconds. */
export default function Toast({ message, saved = false, onUndo }) {
  return (
    <div className="toast" role="status">
      {saved && <span className="toast-tick" aria-hidden="true"><Icon name="check" size={12} /></span>}
      <span>{message}</span>
      {onUndo && <button onClick={onUndo}>Undo</button>}
    </div>
  );
}
