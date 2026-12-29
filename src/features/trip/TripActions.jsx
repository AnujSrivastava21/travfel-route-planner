import { useRef, useState } from 'react';
import CompareRoutes from '@/features/compare/CompareRoutes.jsx';
import Itinerary from '@/features/itinerary/Itinerary.jsx';
import ItineraryWindow from '@/features/itinerary/ItineraryWindow.jsx';
import { mapsReady } from '@/features/itinerary/PlanMap.jsx';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { elementToPng } from '@/shared/lib/elementImage.js';
import { downloadFile, sharePicture, shareTripLink } from './shareTripFiles.js';
import './TripActions.css';

/** The buttons Plan, Share and Compare at the bottom of the trip card, and the windows they open. */
export default function TripActions({ from, to, rows, leave, road, permits, journey, getLink, showToast }) {
  const { t } = useI18n();
  const [planOpen, setPlanOpen] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [linkText, setLinkText] = useState(null); // the link to copy by hand, when the browser blocks copying
  const [error, setError] = useState(null);
  const pictureRef = useRef(null); // a hidden copy of the plan, drawn as the picture

  const pictureName = `route-${from.name}-to-${to.name}.png`.replace(/[^A-Za-z0-9.-]+/g, '-');
  const plan = { rows, leave, road, permits, journey };
  // By train or flight only the drive from the station is compared. A station in the city leaves nothing to compare.
  const { main } = journey;
  const canCompare = !main || Boolean(main.leg);
  async function makePicture() {
    await mapsReady(pictureRef.current);
    return elementToPng(pictureRef.current.querySelector('.stops-itinerary'));
  }

  function openPlan() {
    setError(null);
    setPlanOpen(true);
  }

  async function shareLink() {
    const url = getLink();
    setLinkText(null);
    const result = await shareTripLink(url, `${from.name} → ${to.name}`);
    if (result === 'copied') showToast(t('linkCopied'));
    if (result === 'blocked') setLinkText(url);
  }

  async function sharePlan() {
    setError(null);
    try {
      await sharePicture(await makePicture(), pictureName, `${from.name} to ${to.name}`);
    } catch (err) {
      if (err.name !== 'AbortError') setError(`Could not share the image: ${err.message}`);
    }
  }

  async function downloadPlan() {
    setError(null);
    try {
      downloadFile(await makePicture(), pictureName);
    } catch (err) {
      setError(`Could not make the image: ${err.message}`);
    }
  }

  return (
    <>
      <div className="stops-actions">
        <button type="button" className="stops-share" onClick={openPlan} title={t('planTitle')}>
          <span className="act"><Icon name="plan" size={20} /></span> {t('actPlan')}
        </button>
        <button type="button" className="stops-share" onClick={shareLink} title={t('shareLink')}>
          <span className="act"><Icon name="share" size={20} /></span> {t('actShare')}
        </button>
        {canCompare && (
          <button type="button" className="stops-share near-compare" onClick={() => setComparing(true)} title={t('compareOpen')}>
            <span className="act"><Icon name="compare" size={20} /></span> {t('actCompare')}
          </button>
        )}
      </div>
      {linkText && (
        <input className="stops-link" readOnly value={linkText} aria-label={t('linkManual')} title={t('linkManual')} onFocus={(e) => e.target.select()} autoFocus />
      )}
      {error && <div className="stops-error">{error}</div>}

      {comparing && <CompareRoutes from={main ? main.to : from} to={to} tolls={!journey.groups.length} onClose={() => setComparing(false)} />}
      {planOpen && <ItineraryWindow trip={plan} onShare={sharePlan} onDownload={downloadPlan} onClose={() => setPlanOpen(false)} />}
      {planOpen && (
        <div className="itinerary-picture" aria-hidden="true" ref={pictureRef}>
          <Itinerary {...plan} signed />
        </div>
      )}
    </>
  );
}
