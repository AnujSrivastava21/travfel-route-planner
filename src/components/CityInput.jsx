import { useMemo, useState, useEffect, useRef } from 'react';
import Icon from './icons.jsx';

/**
 * Text input with autocomplete from the city list.
 * - Typing an exact city name selects it immediately (the map reacts while you type).
 * - If nothing in the list matches, offers "Look up … in India" to find any real place.
 * - openUp: the list opens above the box, so it does not cover what is below it (the Search button).
 * - Keyboard: ↑ / ↓ move, Enter picks (or looks up / searches), Escape closes.
 */
export default function CityInput({ label, placeholder, cities, value, onChange, onSelect, onSubmit, onLookup, color, openUp = false }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);

  // Ranked search: names starting with the text come first, then words starting with it, then any match.
  // At most 2 suggestions are shown.
  const suggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return cities.slice(0, 2);
    return cities
      .map((c) => {
        const name = c.name.toLowerCase();
        const rank = name.startsWith(q) ? 0 : name.split(/\s+/).some((w) => w.startsWith(q)) ? 1 : name.includes(q) ? 2 : -1;
        return { c, rank };
      })
      .filter((x) => x.rank >= 0)
      .sort((a, b) => a.rank - b.rank || a.c.name.localeCompare(b.c.name))
      .slice(0, 2)
      .map((x) => x.c);
  }, [value, cities]);

  // Offer a lookup whenever the typed text is not already a known place.
  const typed = value.trim().toLowerCase();
  const canLookup = Boolean(onLookup) && typed.length >= 2 && !cities.some((c) => c.name.toLowerCase() === typed);

  // Reset the keyboard highlight whenever the list changes.
  useEffect(() => setActive(0), [value]);

  // Close the dropdown when clicking outside.
  useEffect(() => {
    const onDown = (e) => wrapRef.current && !wrapRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  function handleType(text) {
    onChange(text);
    setOpen(true);
    const exact = cities.find((c) => c.name.toLowerCase() === text.trim().toLowerCase());
    if (exact) onSelect(exact);
  }

  function pick(city) {
    onChange(city.name);
    onSelect(city);
    setOpen(false);
  }

  function lookup() {
    setOpen(false);
    onLookup(value.trim());
  }

  function handleKey(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(suggestions.length - 1 + (canLookup ? 1 : 0), 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && suggestions[active]) pick(suggestions[active]);
      else if (open && canLookup) lookup();
      else onSubmit?.();
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="field" ref={wrapRef}>
      <label className="field-label">
        <span className="dot" style={{ background: color }} />
        {label}
      </label>
      <div className="field-box">
        <input
          className="field-input"
          placeholder={label}
          aria-label={label}
          title={placeholder}
          value={value}
          onChange={(e) => handleType(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={handleKey}
          aria-autocomplete="list"
        />
        {open && (suggestions.length > 0 || canLookup) && (
          <ul className={`suggestions${openUp ? ' up' : ''}`} role="listbox">
            {suggestions.map((c, i) => (
              <li
                key={c.name}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'active' : ''}
                onMouseDown={() => pick(c)}
                onMouseEnter={() => setActive(i)}
              >
                {c.name}
              </li>
            ))}
            {canLookup && (
              <li
                role="option"
                aria-selected={active === suggestions.length}
                className={active === suggestions.length ? 'active' : ''}
                onMouseDown={lookup}
                onMouseEnter={() => setActive(suggestions.length)}
                title="Searches Google for any place in India"
              >
                <Icon name="globe" size={14} /> Look up “{value.trim()}” in India
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
