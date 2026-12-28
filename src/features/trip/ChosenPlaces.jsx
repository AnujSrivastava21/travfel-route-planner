import { placePhoto } from '@/data/photos.js';
import { useI18n } from '@/i18n/I18n.jsx';
import './ChosenPlaces.css';

/** "2 places added", with their round photos. places: [{ name, city }]. */
export default function ChosenPlaces({ places }) {
  const { t } = useI18n();
  if (!places.length) return null;
  const photos = places.map((p) => placePhoto(p.city, p.name)).filter(Boolean);
  return (
    <div className="stops-chosen">
      {photos.length > 0 && (
        <span className="stops-photos" aria-hidden="true">
          {photos.slice(0, 3).map((src) => <img key={src} src={src} alt="" />)}
        </span>
      )}
      <p>
        <strong>{places.length === 1 ? t('placeAddedOne') : t('placesAdded', { n: places.length })}</strong>
        <span>{places.map((p) => p.name.replace(/\s*\(.*\)$/, '')).join(', ')}</span>
      </p>
    </div>
  );
}
