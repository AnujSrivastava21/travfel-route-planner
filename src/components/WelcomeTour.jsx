import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18n.jsx';
import planImg from '../assets/tour/plan.webp';
import stopsImg from '../assets/tour/stops.webp';
import placesImg from '../assets/tour/places.webp';
import shareImg from '../assets/tour/share.webp';
import savedImg from '../assets/tour/saved.webp';
import settingsImg from '../assets/tour/settings.webp';
import './welcome.css';

// One screenshot per step. The title and the one-line caption are in strings.js: tour1Title, tour1Text, and so on.
// When a screen of the app changes, take its picture again (4:3) and replace the file in src/assets/tour/.
const IMAGES = [planImg, stopsImg, placesImg, shareImg, savedImg, settingsImg];
const LAST = IMAGES.length - 1;
const SWIPE_PX = 40;

const Arrow = ({ d }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

/**
 * Welcome tour: screenshots that show a new user what the app can do, one step at a time.
 * Move with the arrows on the screen, the arrow keys, or a swipe. App opens it on the first visit,
 * and again from the ? button in the top bar. It is a native modal dialog, so the keyboard stays inside it
 * and Escape closes it.
 */
export default function WelcomeTour({ onClose }) {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const dialogRef = useRef(null);
  const nextRef = useRef(null);
  const doneRef = useRef(null);
  const touchX = useRef(null);

  const move = (by) => setStep((s) => Math.min(LAST, Math.max(0, s + by)));
  // In a right-to-left language such as Urdu, "next" is on the left.
  const rightward = () => (getComputedStyle(dialogRef.current).direction === 'rtl' ? -1 : 1);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close(); // gives the keyboard focus back to where it was
  }, []);

  // Some buttons are missing on the first and last steps. If the focused one went away, the focus moves to one
  // that is still there, so the arrow keys keep working.
  useEffect(() => {
    if (step === LAST) doneRef.current.focus();
    else if (step === 0 || !dialogRef.current.contains(document.activeElement)) nextRef.current.focus();
  }, [step]);

  function onKeyDown(e) {
    if (e.key === 'ArrowRight') move(rightward());
    if (e.key === 'ArrowLeft') move(-rightward());
  }

  function onTouchEnd(e) {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > SWIPE_PX) move(dx < 0 ? rightward() : -rightward());
  }

  return (
    <dialog
      ref={dialogRef}
      className="tour"
      aria-labelledby="tour-title"
      onCancel={onClose}
      onKeyDown={onKeyDown}
      onClick={(e) => e.target === dialogRef.current && onClose()}
    >
      <div className="tour-card">
        <div className="tour-top">
          <span>{t('tourStep', { n: step + 1, total: IMAGES.length })}</span>
          <button type="button" className="tour-skip" onClick={onClose}>
            {t(step === LAST ? 'close' : 'tourSkip')}
          </button>
        </div>

        <div className="tour-stage" onTouchStart={(e) => (touchX.current = e.touches[0].clientX)} onTouchEnd={onTouchEnd}>
          {/* All pictures are loaded at once, so the next one appears without a wait */}
          {IMAGES.map((src, i) => (
            <img key={src} src={src} alt={t(`tour${i + 1}Text`)} width="800" height="600" hidden={i !== step} draggable="false" />
          ))}
          <button type="button" className="tour-arrow prev" onClick={() => move(-1)} hidden={step === 0} aria-label={t('tourBack')} title={t('tourBack')}>
            <Arrow d="M15 5l-7 7 7 7" />
          </button>
          <button ref={nextRef} type="button" className="tour-arrow next" onClick={() => move(1)} hidden={step === LAST} aria-label={t('tourNext')} title={t('tourNext')}>
            <Arrow d="M9 5l7 7-7 7" />
          </button>
        </div>

        <div className="tour-caption" aria-live="polite">
          <h2 id="tour-title">{t(`tour${step + 1}Title`)}</h2>
          <p>{t(`tour${step + 1}Text`)}</p>
        </div>

        <div className="tour-foot">
          {step === LAST ? (
            <button ref={doneRef} type="button" className="tour-done" onClick={onClose}>
              {t('tourDone')}
            </button>
          ) : (
            <div className="tour-dots" aria-hidden="true">
              {IMAGES.map((src, i) => (
                <span key={src} className={i === step ? 'on' : ''} />
              ))}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
