import '../components/ui-extras.css';

/** Short message with an optional Undo button. App hides it after a few seconds. */
export default function Toast({ message, onUndo }) {
  return (
    <div className="toast" role="status">
      <span>{message}</span>
      {onUndo && <button onClick={onUndo}>Undo</button>}
    </div>
  );
}
