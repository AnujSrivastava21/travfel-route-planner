import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { fmtKm } from '@/shared/lib/format.js';
import './StopResult.css';

/**
 * One place that was found for "Add a stop".
 *   away   : how far it is from the route in km when it is too far, otherwise null
 *   asking : it was clicked and is far away, so the user is asked first
 */
export default function StopResult({ place, added, away, asking, onPick, onAddAnyway, onChooseOther }) {
  const { t } = useI18n();
  const noPosition = place.lat == null;
  return (
    <li>
      <div className="stops-row">
        <button
          type="button"
          className={`stops-pick${added ? ' on' : ''}`}
          onClick={onPick}
          disabled={noPosition}
          title={noPosition ? 'No coordinates for this place' : 'Add to the route, or remove it'}
        >
          {added ? '✓ ' : '+ '}{place.name}
        </button>
        {!noPosition && (
          <a
            className="stops-maps"
            href={`https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`}
            target="_blank"
            rel="noreferrer"
            title="Open in Google Maps"
          >
            <Icon name="external" size={12} />
          </a>
        )}
      </div>
      {place.address && <span className="stops-addr">{place.address}</span>}
      {away != null && !asking && (
        <span className="stops-far-tag"><Icon name="warning" size={13} /> {t('farTag', { km: fmtKm(away) })}</span>
      )}
      {away != null && asking && (
        <div className="stops-far" role="alert">
          <p><Icon name="warning" size={13} /> {t('farText', { place: place.name, km: fmtKm(away) })}</p>
          <div className="stops-far-actions">
            <button type="button" onClick={onChooseOther}>{t('farOther')}</button>
            <button type="button" className="ghost" onClick={onAddAnyway}>{t('farAdd')}</button>
          </div>
        </div>
      )}
    </li>
  );
}
