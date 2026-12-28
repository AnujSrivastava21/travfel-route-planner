import { town } from '../data/towns.js';
import agra from '../assets/chips/agra.webp';
import goa from '../assets/chips/goa.webp';
import jaipur from '../assets/chips/jaipur.webp';
import srinagar from '../assets/chips/srinagar.webp';
import udaipur from '../assets/chips/udaipur.webp';
import varanasi from '../assets/chips/varanasi.webp';
import { cityKey } from '../data/famousPlaces.js';
import { useI18n } from '../i18n/I18n.jsx';

const CITIES = { Agra: agra, Jaipur: jaipur, Goa: goa, Udaipur: udaipur, Varanasi: varanasi, Srinagar: srinagar };

/** Popular cities under the search bar of the front page. One click fills in the To box. */
export default function CityChips({ city, onPick }) {
  const { t } = useI18n();
  return (
    <div className="city-chips" role="group" aria-label={t('cityChips')}>
      {Object.entries(CITIES).map(([name, photo]) => (
        <button key={name} type="button" aria-pressed={cityKey(city || '') === cityKey(name)} onClick={() => onPick(town(name))}>
          <img src={photo} alt="" />
          {name}
        </button>
      ))}
    </div>
  );
}
