import { useI18n } from '@/i18n/I18n.jsx';
import { fmtDur } from '@/shared/lib/format.js';
import CountKm from './CountKm.jsx';
import './TripTotals.css';

/** The top of the trip card: "243 km 4h 7m". The panel is pulled up and down by it on phones (TripSheet.jsx). */
export default function TripTotals({ road, loading, error }) {
  const { t } = useI18n();
  return (
    <div className="stops-head">
      <h3 className="sr-only">{t('yourRoute')}</h3>
      {/* While a stop is added or removed the old figures stay, a little faded, until the new ones come */}
      {road ? (
        <p className={`stops-route${loading ? ' old' : ''}`} aria-busy={loading}>
          <strong><CountKm km={road.distance} /></strong> <span>{fmtDur(road.duration)}</span>
        </p>
      ) : loading ? (
        <p className="stops-wait"><span className="sr-only">{t('routeLoading')}</span><i /><i /></p>
      ) : (
        <p className="stops-route plain">Straight line: {error || 'no road route found'}</p>
      )}
    </div>
  );
}
