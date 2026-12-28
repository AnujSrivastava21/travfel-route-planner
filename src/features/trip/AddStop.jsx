import { useRef, useState } from 'react';
import { useI18n } from '@/i18n/I18n.jsx';
import { placeId } from '@/shared/lib/place.js';
import { addedPlaces, isCity } from './addedPlaces.js';
import StopResult from './StopResult.jsx';
import { MAX_QUERIES, useStopSearch } from './useStopSearch.js';
import './AddStop.css';

const MAX_RESULTS = 4;

/** "Add a stop": places are looked up while the user types. A click on one adds it, or removes it when it was added. */
export default function AddStop({ rows, farKm, onAdd, onRemove, onAddLocal, onRemoveLocal }) {
  const { t } = useI18n();
  const [text, setText] = useState('');
  const [askFar, setAskFar] = useState(null); // id of the far place the user is being asked about
  const inputRef = useRef(null);
  const { groups, loading, clear } = useStopSearch(text);
  const { ownerOf, isAdded } = addedPlaces(rows);
  const hasStops = rows.length > 2;

  function clearSearch() {
    setText('');
    clear();
    setAskFar(null);
  }

  function add(place) {
    clearSearch(); // hide the results once a place is picked
    if (isCity(place) || !hasStops) onAdd(place); // a city becomes a stop on the route
    else onAddLocal(place); // a local place: attach it to the nearest row by coordinates
  }

  // Removes an added place, asks first about a far one, adds any other.
  function pick(place, away) {
    const owner = ownerOf(place);
    if (isAdded(place)) {
      clearSearch();
      if (owner) onRemoveLocal(owner, placeId(place));
      else onRemove(placeId(place));
    } else if (away != null) setAskFar(placeId(place));
    else add(place);
  }

  return (
    <>
      <form onSubmit={(e) => e.preventDefault()} className="stops-form">
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setAskFar(null);
          }}
          placeholder={t('addStop')}
          title={t('stopsPlaceholder')}
          aria-label={t('stopsPlaceholder')}
        />
      </form>
      <p className={`stops-hint${loading ? ' busy' : ''}`}>{loading ? t('searching') : t('stopsHint', { n: MAX_QUERIES })}</p>

      {groups.map((g, i) => (
        <div key={`${g.query}-${i}`} className="stops-group">
          <div className="stops-query">{g.query}</div>
          {g.error && <div className="stops-error">{g.error}</div>}
          {!g.error && g.places.length === 0 && <div className="stops-empty">{t('noPlaces')}</div>}
          {g.places.length > 0 && (
            <ul>
              {g.places.slice(0, MAX_RESULTS).map((place, n) => {
                const added = isAdded(place);
                const away = added ? null : farKm(place);
                return (
                  <StopResult
                    key={`${place.name}-${n}`}
                    place={place}
                    added={added}
                    away={away}
                    asking={askFar === placeId(place)}
                    onPick={() => pick(place, away)}
                    onAddAnyway={() => add(place)}
                    onChooseOther={() => {
                      clearSearch();
                      inputRef.current?.focus();
                    }}
                  />
                );
              })}
            </ul>
          )}
        </div>
      ))}
    </>
  );
}
