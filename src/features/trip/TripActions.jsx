import { useRef, useState } from 'react';
import CompareRoutes from '@/features/compare/CompareRoutes.jsx';
import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { elementToPng } from '@/shared/lib/elementImage.js';
import Itinerary from './Itinerary.jsx';
import ItineraryWindow from './ItineraryWindow.jsx';
import { downloadFile, sharePicture, shareTripLink } from './shareTripFiles.js';
import './TripActions.css';

/** The buttons Plan, Share and Compare at the bottom of the trip card, and the windows they open. */
export default function TripActions({ from, to, rows, leave, road, getLink, showToast }) {
  const { t } = useI18n();
  const [planOpen, setPlanOpen] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [linkText, setLinkText] = useState(null); // the link to copy by hand, when the browser blocks copying
  const [error, setError] = useState(null);
  const pictureRef = useRef(null); // a hidden copy of the plan, drawn as the picture

  const pictureName = `route-${from.name}-to-${to.name}.png`.replace(/[^A-Za-z0-9.-]+/g, '-');
  const makePicture = () => elementToPng(pictureRef.current);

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
        <button type="button" className="stops-share near-compare" onClick={() => setComparing(true)} title={t('compareOpen')}>
          <span className="act"><Icon name="compare" size={20} /></span> {t('actCompare')}
        </button>
      </div>
      {linkText && (
        <input className="stops-link" readOnly value={linkText} aria-label={t('linkManual')} title={t('linkManual')} onFocus={(e) => e.target.select()} autoFocus />
      )}
      {error && <div className="stops-error">{error}</div>}

      {comparing && <CompareRoutes from={from} to={to} onClose={() => setComparing(false)} />}
      {planOpen && <ItineraryWindow rows={rows} leave={leave} road={road} onShare={sharePlan} onDownload={downloadPlan} onClose={() => setPlanOpen(false)} />}
      <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0, width: 420, pointerEvents: 'none' }}>
        <Itinerary ref={pictureRef} rows={rows} leave={leave} road={road} />
      </div>
    </>
  );
}
