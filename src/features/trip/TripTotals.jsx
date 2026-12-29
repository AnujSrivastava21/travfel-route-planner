import { useShowTime } from '@/features/clock/ShowTime.jsx';
import { farKm, NO_TIME } from '@/features/how-to-reach/journeySteps.js';
import { useI18n } from '@/i18n/I18n.jsx';
import { fmtDur } from '@/shared/lib/format.js';
import CountKm from './CountKm.jsx';
import './TripTotals.css';

/**
 * The top of the trip card: "243 km 4h 7m". By train or flight (main) it is the drive from the station: "356 km 8h 5m, by road from Chandigarh Junction".
 * The panel is pulled up and down by it on phones (TripSheet.jsx).
 */
export default function TripTotals({ road, main = null, loading, error }) {
  const { t } = useI18n();
  const { showTime } = useShowTime();
  return (
    <div className="stops-head">
      <h3 className="sr-only">{t('yourRoute')}</h3>
      {/* While a stop is added or removed the old figures stay, a little faded, until the new ones come */}
      {main ? (
        <MainTotals main={main} showTime={showTime} />
      ) : road ? (
        <p className={`stops-route${loading ? ' old' : ''}`} aria-busy={loading}>
          <strong><CountKm km={road.distance} /></strong>{showTime && <> <span>{fmtDur(road.duration)}</span></>}
        </p>
      ) : loading ? (
        <p className="stops-wait"><span className="sr-only">{t('routeLoading')}</span><i /><i /></p>
      ) : (
        <p className="stops-route plain">Straight line: {error || 'no road route found'}</p>
      )}
    </div>
  );
}

function MainTotals({ main: { mode, to, leg }, showTime }) {
  const { t } = useI18n();
  if (!leg) {
    return (
      <p className="stops-route">
        <strong>{t(mode === 'train' ? 'reachTrain' : 'reachFlight')}</strong> {showTime && <span>{t(NO_TIME[mode])}</span>}
      </p>
    );
  }
  return (
    <>
      <p className="stops-route">
        <strong>{leg.road ? <CountKm km={leg.road.distance} /> : farKm(to)}</strong>
        {showTime && leg.road && <> <span>{fmtDur(leg.road.duration)}</span></>}
      </p>
      <p className="stops-by" data-no-translate>{t('byRoadFrom', { place: to.name })}</p>
    </>
  );
}
