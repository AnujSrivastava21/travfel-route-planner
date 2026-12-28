import { useMemo, useState, useEffect, useRef } from 'react';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { useCitySearch } from './useCitySearch.js';
import './CityInput.css';

const MAX_KNOWN = 2;
const MAX_ROWS = 5;
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * From or To: a box with a list of cities, each with its state. While you type, the list shows
 *   1. places you used before (cities), and then
 *   2. cities from Google that begin with the typed letters (useCitySearch.js).
 * - Typing the exact name of a known place selects it immediately (the map reacts while you type).
 * - If no city is found, it offers "Look up … in India" to find any real place.
 * - openUp: the list opens above the box, so it does not cover what is below it (the Search button).
 * - skip: the city of the other box. It is not offered, because From and To may not be the same.
 * - onLocked: when it is given, the box cannot be used yet. It is called when someone clicks it or types in it.
 *   Tab still goes through the box, so people who use only the keyboard are not stopped.
 * - Keyboard: ↑ / ↓ move, Enter picks (or looks up / searches), Escape closes.
 *
 *   onSelect(place)       : a known place was picked
 *   onLookup(text, city)  : find this place. city is { id, name, state } when it was picked from the list
 */
export default function CityInput({ label, placeholder, cities, skip = '', onLocked = null, value, onChange, onSelect, onSubmit, onLookup, end = false, openUp = false }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [typing, setTyping] = useState(''); // what to search for: only while the user types, not when a box is just clicked
  const wrapRef = useRef(null);
  const typed = value.trim();
  const search = useCitySearch(same(typing, value) ? typing : '');

  // Known places. Names starting with the text come first, then words starting with it, then any match.
  const known = useMemo(() => {
    const q = value.trim().toLowerCase();
    const free = cities.filter((c) => !same(c.name, skip));
    if (!q) return free.slice(0, MAX_KNOWN);
    return free
      .map((c) => {
        const name = c.name.toLowerCase();
        const rank = name.startsWith(q) ? 0 : name.split(/\s+/).some((w) => w.startsWith(q)) ? 1 : name.includes(q) ? 2 : -1;
        return { c, rank };
      })
      .filter((x) => x.rank >= 0)
      .sort((a, b) => a.rank - b.rank || a.c.name.localeCompare(b.c.name))
      .slice(0, MAX_KNOWN)
      .map((x) => x.c);
  }, [value, cities, skip]);

  // The rows of the list. A place that is both known and found is one row, with the state from Google.
  const rows = [];
  const found = search.cities.filter((c) => !same(c.name, skip));
  for (const place of known) {
    const at = found.findIndex((c) => same(c.name, place.name) && (!place.address || place.address === c.state));
    const twin = at >= 0 ? found.splice(at, 1)[0] : null;
    rows.push({ key: `known ${place.name}`, name: place.name, state: place.address || twin?.state, pick: () => pick(place) });
  }
  for (const city of found) rows.push({ key: city.id, name: city.name, state: city.state, pick: () => pickFound(city) });
  rows.splice(MAX_ROWS);

  // "Look up", when Google has no such city or could not be asked, and the typed text is not already known.
  const isNew = Boolean(onLookup) && typed.length >= 2 && !same(typed, skip) && !cities.some((c) => same(c.name, typed));
  if (isNew && search.state !== 'loading' && !found.length) rows.push({ key: 'look up', lookup: true, pick: lookup });

  const note = search.state === 'loading' ? t('citySearching', { name: typed }) : search.state === 'done' && !search.cities.length ? t('cityNone', { name: typed }) : null;

  // Reset the keyboard highlight whenever the list changes.
  useEffect(() => setActive(0), [value]);

  // Close the dropdown when clicking outside.
  useEffect(() => {
    const onDown = (e) => wrapRef.current && !wrapRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  function handleType(text) {
    if (onLocked) return onLocked();
    onChange(text);
    setTyping(text);
    setOpen(true);
    const exact = cities.find((c) => c.name.toLowerCase() === text.trim().toLowerCase());
    if (exact) onSelect(exact);
  }

  function pick(city) {
    onChange(city.name);
    onSelect(city);
    setTyping('');
    setOpen(false);
  }

  function pickFound(city) {
    onChange(city.name);
    setTyping('');
    setOpen(false);
    onLookup(city.name, city);
  }

  function lookup() {
    setOpen(false);
    onLookup(typed);
  }

  function handleKey(e) {
    if (onLocked) {
      if (e.key === 'Enter' || e.key === 'ArrowDown') onLocked();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(rows.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && rows[active]) rows[active].pick();
      else if (open && isNew) lookup(); // Enter before the list has come
      else onSubmit?.();
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="field" ref={wrapRef}>
      <label className="field-label">
        <span className={end ? 'dot end' : 'dot'} />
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
          onMouseDown={(e) => {
            if (!onLocked) return;
            e.preventDefault(); // the cursor goes to the other box, not here
            onLocked();
          }}
          onFocus={() => setOpen(!onLocked)}
          onBlur={() => setOpen(false)}
          onKeyDown={handleKey}
          aria-autocomplete="list"
        />
        {open && (rows.length > 0 || note) && (
          <ul className={`suggestions${openUp ? ' up' : ''}`} role="listbox" data-no-translate>
            {rows.map((row, i) => (
              <li
                key={row.key}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'active' : ''}
                onMouseDown={row.pick}
                onMouseEnter={() => setActive(i)}
              >
                {row.lookup ? <><Icon name="globe" size={14} /> Look up “{typed}” in India</> : row.name}
                {row.state && <small>{row.state}</small>}
              </li>
            ))}
            {note && <li className="suggestions-note" role="status">{note}</li>}
          </ul>
        )}
      </div>
    </div>
  );
}
