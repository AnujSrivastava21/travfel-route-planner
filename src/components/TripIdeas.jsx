import { town } from '../data/towns.js';
import agra from '../assets/trips/agra.webp';
import goa from '../assets/trips/goa.webp';
import udaipur from '../assets/trips/udaipur.webp';
import varanasi from '../assets/trips/varanasi.webp';
import { useI18n } from '../i18n/I18n.jsx';
import Marked from './Marked.jsx';
import './ideas.css';

// [from, to, about how far by road in km, state of the destination, its photo]
const IDEAS = [
  ['Delhi', 'Agra', 230, 'Uttar Pradesh', agra],
  ['Mumbai', 'Goa', 550, 'Goa', goa],
  ['Jaipur', 'Udaipur', 395, 'Rajasthan', udaipur],
  ['Prayagraj', 'Varanasi', 125, 'Uttar Pradesh', varanasi],
];

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24', 'aria-hidden': true };
export const CameraIcon = () => <svg {...line} width="19" height="19"><path d="M3 8.5A1.5 1.5 0 0 1 4.5 7H8l1.5-2.5h5L16 7h3.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" /><circle cx="12" cy="12.8" r="3.3" /></svg>;
const PinIcon = () => <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d="M12 2a7.5 7.5 0 0 1 7.5 7.5C19.5 15 12 22 12 22S4.5 15 4.5 9.5A7.5 7.5 0 0 1 12 2zm0 4.7a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z" /></svg>;
const RoadIcon = () => <svg {...line} width="19" height="19" strokeWidth="1.7"><path d="M9 5H6.5L2.5 19H9M15 5h2.5l4 14H15M12 5v2.5M12 11v2.5M12 17v2" /></svg>;
const ArrowIcon = () => <svg {...line} className="go" width="22" height="22"><path d="M4 12h16M13.5 5.5L20 12l-6.5 6.5" /></svg>;

/** Popular trips, on the front page. One click fills in From and To. */
export default function TripIdeas({ onPick, onCredits }) {
  const { t } = useI18n();
  return (
    <section className="ideas" aria-labelledby="ideas-title">
      <header>
        <div>
          <p className="ideas-tag">
            <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#27509c" /><path d="M18 6L5.5 11.2l5 2.3 2.3 5z" fill="#fff" /></svg>
            {t('ideasTag')}
          </p>
          <h2 id="ideas-title"><Marked text={t('ideasTitle')} line="two" /></h2>
          <p className="ideas-text">{t('ideasText')}</p>
        </div>
        {/* The way of a paper plane, past a pin */}
        <svg className="ideas-way" viewBox="0 0 640 190" fill="none" aria-hidden="true">
          <defs><linearGradient id="way-fade" gradientUnits="userSpaceOnUse" x1="0" x2="180" y1="0" y2="0"><stop stopColor="#a9b0c0" stopOpacity="0" /><stop offset="1" stopColor="#a9b0c0" /></linearGradient></defs>
          <path d="M4 186C60 100 120 72 190 76c70 5 110 40 170 34 20-2 38-14 46-28 16 20 60 22 100 6 34-14 60-26 88-46" stroke="url(#way-fade)" strokeWidth="2" strokeDasharray="6 7" />
          <path d="M406 28a17 17 0 0 1 17 17c0 12-17 29-17 29s-17-17-17-29a17 17 0 0 1 17-17zm0 9.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15z" fill="#e09a0c" fillRule="evenodd" />
          <path d="M634 8l-42 14 17 9 6 18zM634 8l-25 23" stroke="#5570a8" strokeWidth="3" strokeLinejoin="round" />
        </svg>
        <button type="button" className="credit-link" onClick={onCredits}><CameraIcon /> <span>{t('photoCredits')}</span></button>
      </header>
      <ul>
        {IDEAS.map(([from, to, km, state, photo]) => (
          <li key={to}>
            <button type="button" onClick={() => onPick(town(from), town(to))}>
              <img src={photo} alt="" />
              <span className="ideas-state"><PinIcon /> {state}</span>
              <span className="ideas-words">
                <strong>{t('fromTo', { from, to })}</strong>
                <small><RoadIcon /> {t('aboutKm', { km })}</small>
              </span>
              <ArrowIcon />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
