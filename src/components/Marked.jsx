/** Drawn-by-hand gold lines, for under a word. */
const LINES = {
  one: 'M0 22C92 7 205 2 292 4 206 7 96 13 0 22zM168 9c62-5 122-3 172 4-52-3-108-4-172-4z',
  two: 'M0 9C96-1 236-1 340 5c-104-2-240 0-339 8zM88 11c56-1 112 3 166 11-56-4-110-7-166-8z',
};

/** A heading in which the part between * and * stands out, with a gold line under it. */
export default function Marked({ text, line = 'one' }) {
  const [before, marked, after] = text.split('*');
  return (
    <>
      {before}
      {marked && (
        <em className="marked">
          {marked}
          <svg viewBox="0 0 340 24" fill="currentColor" preserveAspectRatio="none" aria-hidden="true"><path d={LINES[line]} /></svg>
        </em>
      )}
      {after}
    </>
  );
}
