import { locateFamous } from '@/features/famous-places/loadFamous.js';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { fmtKm } from '@/shared/lib/format.js';
import { haversineKm } from '@/shared/lib/geo.js';
import { placeId } from '@/shared/lib/place.js';
import { addedPlaces, isCity } from './addedPlaces.js';
import './RowPlaces.css';

const MAX_CHOICES = 7;

/** The famous places that can still be added: no cities, and nothing that is in the trip already. */
function choices(row, rows, knownPlaces, places) {
  const { isAdded } = addedPlaces(rows);
  const here = new Set(row.locals.map((l) => l.name));
  const cityNames = new Set([...rows.map((r) => r.point.name), ...knownPlaces.map((p) => p.name)].filter(Boolean));
  const seen = new Set();
  return places
    .filter((p) => {
      const id = placeId(p);
      if (here.has(p.name) || isAdded(p) || isCity(p) || cityNames.has(p.name) || seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .slice(0, MAX_CHOICES);
}

/** Under an open row: the places that were added to this city, then the ones to choose from. */
export default function RowPlaces({ row, rows, knownPlaces, sights, onAddLocal, onRemoveLocal, onFail }) {
  const { t } = useI18n();
  const options = choices(row, rows, knownPlaces, sights?.places || []);

  async function add(place) {
    try {
      const { lat, lng, address } = await locateFamous(place, row.point);
      onAddLocal({ name: place.name, address, lat, lng }, row.key);
    } catch {
      onFail(place.name);
    }
  }

  return (
    <li className="stops-dropdown">
      {row.locals.map((l) => (
        <div key={`local-${l.id}`} className="stops-local">
          <span>↳ {l.name}</span>
          <span className="stops-local-km">{fmtKm(haversineKm(row.point, l))} away</span>
          <button type="button" className="stops-x" onClick={() => onRemoveLocal(row.key, l.id)} aria-label={`Remove ${l.name}`}>
            <Icon name="close" size={11} />
          </button>
        </div>
      ))}
      {sights?.loading && <div className="stops-empty">{t('searching')}</div>}
      {sights?.error && <div className="stops-error">{sights.error}</div>}
      {sights && !sights.loading && !sights.error && !options.length && !row.locals.length && <div className="stops-empty">{t('noPlaces')}</div>}
      {options.map((o) => (
        <button key={`sight-${placeId(o)}`} type="button" className="stops-pick" onClick={() => add(o)} title={o.address || o.name}>
          + {o.name}
        </button>
      ))}
    </li>
  );
}
