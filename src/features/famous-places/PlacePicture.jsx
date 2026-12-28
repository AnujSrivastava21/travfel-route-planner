import { placeFocus, placePhoto } from '@/data/photos.js';
import { SHAPES } from './shapes.js';

/** The picture of a place: its photo, or a drawing of its kind. */
export default function PlacePicture({ city, item }) {
  const photo = placePhoto(city, item.name);
  return photo ? (
    <img src={photo} alt="" draggable="false" loading="lazy" style={{ '--at': placeFocus(city, item.name) }} />
  ) : (
    <svg viewBox="0 0 32 32" fill="currentColor" fillRule="evenodd" aria-hidden="true">
      <path d={SHAPES[item.kind] || SHAPES.place} />
    </svg>
  );
}
