/**
 * PHOTOS of cities and their famous places, all free to use, from Wikimedia Commons.
 *   src/assets/cities/{city}.webp      : the same photo beside the map, behind the city name (800 × 560)
 *   src/assets/places/{city}-{n}.webp  : the round picture of place number n (0 to 4) of the city in famousPlaces.js
 * To add a city: put its files there, and its credits in the lists below. The licences ask for the photographer's name,
 * so a photo without a credit is not shown. The pictures were cropped.
 * src/assets/road-small.webp and trips/agra-card.webp come from the owner's own design pictures. The Taj Mahal there is an
 * edited photo, so its photographer is still thanked.
 */
import { cityKey, famousIn } from './famousPlaces.js';

const load = (files) => Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop().replace('.webp', ''), url]));
const CITY_FILES = load(import.meta.glob('../assets/cities/*.webp', { eager: true, import: 'default', query: '?url' }));
const PLACE_FILES = load(import.meta.glob('../assets/places/*.webp', { eager: true, import: 'default', query: '?url' }));

// city: [what it shows, photographer, licence, file on Wikimedia Commons]
const CITY_CREDITS = {
  agra: ['Taj Mahal', 'Philip Nalangan', 'CC BY 4.0', 'Taj_Mahal_Agra_India_2025_28.jpg'],
  amritsar: ['Golden Temple', 'Bernard Gagnon', 'CC BY-SA 4.0', 'Golden_Temple,_Amritsar_03.jpg'],
  delhi: ['Humayun’s Tomb', 'Bibek Raj Pandeya', 'CC BY-SA 4.0', 'Humayun_Tomb_Front_Delhi.jpg'],
  goa: ['Palolem Beach', 'Vachary', 'CC BY-SA 4.0', 'Rocks_on_Palolem_Beach_South_Goa.jpg'],
  jaipur: ['Hawa Mahal', 'Jakub Hałun', 'CC BY-SA 4.0', '20191218,_Hawa_Mahal_(The_Palace_of_Winds)_in_Jaipur,_1128_9119.jpg'],
  mumbai: ['Taj Mahal Palace and Gateway of India', 'iMahesh', 'CC BY-SA 4.0', 'Panoramic_view_of_Taj_Palace_Hotel_and_Taj_Tower_with_the_iconic_Gateway_of_India_in_the_background.jpg'],
  prayagraj: ['Tomb of Nisar Begum, Khusro Bagh', 'सत्यम् मिश्र', 'CC BY-SA 4.0', 'Tomb_of_Nisar_Begum_at_Khusro_Bagh_Allahabad.jpg'],
  srinagar: ['Dal Lake', 'Suhail Skindar Sofi', 'CC BY-SA 4.0', 'Dal_Lake_Hazratbal_Srinagar.jpg'],
  udaipur: ['City Palace', 'Jakub Hałun', 'CC BY-SA 4.0', '20191207_City_Palace,_Udaipur_1701_7325.jpg'],
  varanasi: ['Munshi Ghat', 'Marcin Białek', 'CC BY-SA 3.0', 'Varanasi_Munshi_Ghat3.jpg'],
};

// 'city-n': [photographer, licence, file on Wikimedia Commons]
const PLACE_CREDITS = {
  'agra-0': ['Yann', 'CC BY-SA 4.0', 'Taj_Mahal,_Agra,_UP,_India.jpg'],
  'agra-1': ['A.Savin', 'Free Art License', 'Agra_03-2016_10_Agra_Fort.jpg'],
  'agra-2': ['Rangan Datta Wiki', 'CC BY-SA 4.0', 'Itmad_ud_Daulah_4.jpg'],
  'agra-3': ['Prabhat xlr8', 'CC BY-SA 4.0', 'Mehtab_Bagh_on_the_river_bank,_facing_Taj-Agra-Uttar_Pradesh-DSC_0001.jpg'],
  'agra-4': ['*_*', 'CC BY-SA 2.0', 'Main_Gate_to_the_Akbar%27s_Tomb,_Sikandra.jpg'],
  'jaipur-0': ['Marcin Białek', 'CC BY-SA 4.0', 'Hawa_Mahal_2011.jpg'],
  'jaipur-1': ['A.Savin', 'Free Art License', 'Jaipur_03-2016_05_Amber_Fort.jpg'],
  'jaipur-2': ['Jakub Hałun', 'CC BY-SA 4.0', 'Chandra_Mahal,_City_Palace,_Jaipur,_20191218_1000_9060.jpg'],
  'jaipur-3': ['Jakub Hałun', 'CC BY-SA 4.0', 'Rashivilaya_Yantra,_Jantar_Mantar,_Jaipur,_20191218_0923_9016.jpg'],
  'jaipur-4': ['Jakub Hałun', 'CC BY-SA 4.0', 'Nahargarh_Fort,_Jaipur,_20191218_1520_9303.jpg'],
  'varanasi-0': ['Gannu03', 'CC BY-SA 4.0', 'Shri_Kashi_Vishwanath_Temple_3.jpg'],
  'varanasi-1': ['Sulagna Halder', 'CC BY-SA 4.0', 'DASHASHWAMEDH_GHAT,_VARANASI.jpg'],
  'varanasi-2': ['Radosław Botev', 'CC BY 3.0 PL', 'Assi_Ghat_Varanasi_(1).jpg'],
  'varanasi-3': ['Preeti Prajapati', 'CC BY-SA 4.0', '14._Dhamek_Stupa,_Sarnath.jpg'],
  'varanasi-4': ['Paramanu Sarkar', 'CC BY-SA 4.0', 'Ramnagar_Fort,_Ramnagar,_Varanasi,_Uttar_Pradesh_05.jpg'],
  'mumbai-0': ['A.Savin', 'Free Art License', 'Mumbai_03-2016_30_Gateway_of_India.jpg'],
  'mumbai-1': ['A.Savin', 'Free Art License', 'Mumbai_03-2016_46_evening_at_Marine_Drive.jpg'],
  'mumbai-2': ['L1CENSET0K1LL', 'Public domain', 'Shree_Siddhivinayak_Mandir.jpg'],
  'mumbai-3': ['Rangan Datta Wiki', 'CC BY-SA 4.0', 'Elephanta_Cave_1_2.jpg'],
  'mumbai-4': ['A.Savin', 'Free Art License', 'Mumbai_03-2016_11_Haji_Ali_Dargah.jpg'],
  'goa-0': ['iMahesh', 'CC BY-SA 4.0', 'Front_Elevation_of_Basilica_of_Bom_Jesus.jpg'],
  'goa-1': ['McKay Savage', 'CC BY 2.0', 'India_-_Goa_-_010_-_Touristy_Baga_Beach.jpg'],
  'goa-2': ['Sanjay gorivale', 'CC BY-SA 4.0', 'Aguada_Fort,_India_Goa.jpg'],
  'goa-3': ['Sri Chinnu', 'CC BY-SA 4.0', 'Calangute_beach_bear_Panaji,_Goa_(December_2018).jpg'],
  'goa-4': ['Naren2910', 'CC BY-SA 3.0', 'Dudhsagar_Falls,Goa.jpg'],
  'udaipur-0': ['Honzasoukup', 'Public domain', 'Lake_view_of_City_Palace_(Udaipur),_Rajasthan,_India_-2.jpg'],
  'udaipur-1': ['Navneet Sharma', 'CC BY-SA 4.0', 'Taj_Lake_Palace_Udaipur_from_City_Palace.jpg'],
  'udaipur-2': ['Jakub Hałun', 'CC BY-SA 4.0', 'Jag_Mandir,_Udaipur,_20191207_1428_7201.jpg'],
  'udaipur-3': ['Schwiki', 'CC BY-SA 3.0', 'Saheliyon-ki-Bari_(Courtyard_of_the_Maidens).jpg'],
  'udaipur-4': ['Roshan Kumar (Photomylife)', 'CC BY-SA 4.0', 'Monsoon_Palace_(cropped).jpg'],
  'amritsar-0': ['Bernard Gagnon', 'CC BY-SA 4.0', 'Golden_Temple,_Amritsar_03.jpg'],
  'amritsar-1': ['Bijay chaurasia', 'CC BY-SA 4.0', 'Panorama_of_Jallianwala_Bagh-IMG_6348.jpg'],
  'amritsar-2': ['Harvinder Chandigarh', 'CC BY-SA 4.0', 'Inner_entrance_of_Gobindgarh_fort,_Amritsar,_Punjab,_India.jpg'],
  'amritsar-3': ['shankar s.', 'CC BY 2.0', 'Imposing_entrance_arch_to_the_Town_Hall-_Partition_Museum_in_Amritsar_(24074291387).jpg'],
  'amritsar-4': ['Tamjeed Ahmed', 'CC BY-SA 4.0', 'Attari-Wagah_Border_Gate.jpg'],
  'srinagar-0': ['Fulvio Spada', 'CC BY-SA 2.0', 'Empty_shikara_on_Dal_Lake,_Srinagar,_India_2013-08-23_(flickr_9967093983).jpg'],
  'srinagar-1': ['Pradeepkjoshi', 'CC BY-SA 4.0', 'Shalimar_Bagh,_Srinagar.jpg'],
  'srinagar-2': ['Deepank Ranka', 'CC BY-SA 4.0', 'Nishat_Bagh_Srinagar_03.jpg'],
  'srinagar-3': ['Divya Gupta', 'CC BY-SA 3.0', 'The_Ancient_Shankaracharya_Temple_(Srinagar,_Jammu_and_Kashmir)_(cropped).jpg'],
  'srinagar-4': ['Hardikmodi', 'CC BY-SA 3.0', 'HAZRATBAL_SHRINE_01.JPG'],
  'prayagraj-0': ['Timothy A. Gonsalves', 'CC BY-SA 4.0', 'Boat_Pilgrims_Triveni_Sangam_Allahabad_Jan24_A7C_08513.jpg'],
  'prayagraj-1': ['Vyomtripathi', 'CC BY-SA 4.0', 'Akbar_Fort_Allahabad.jpg'],
  'prayagraj-2': ['Timothy A. Gonsalves', 'CC BY-SA 4.0', 'Front_Anand_Bhawan_Allahabad_Dec23_A7C_08485.jpg'],
  'prayagraj-3': ['Gaytrigupta29', 'CC BY-SA 4.0', 'Tomb_of_Khusro_Mirza_at_Khusro_Bagh.jpg'],
  'delhi-0': ['Biswarup Ganguly', 'CC BY 3.0', 'Lahori_Gate_with_Ramparts_-_Red_Fort_-_Delhi_2014-05-13_3126.JPG'],
  'delhi-1': ['A.Savin', 'Free Art License', 'India_Gate_in_New_Delhi_03-2016.jpg'],
  'delhi-2': ['Jakub Hałun', 'CC BY-SA 4.0', '20191203_Wielki_Meczet_w_Delhi_0706_6463_DxO.jpg'],
  'delhi-3': ['A.Savin', 'Free Art License', 'Lotus_Temple_in_New_Delhi_03-2016.jpg'],
  'delhi-4': ['A.Savin', 'Free Art License', 'Qutub_Minar_in_Delhi_03-2016.jpg'],
  'agra-5': ['Rick chakravorty98', 'CC BY-SA 4.0', 'Buland_Darwaza_made_of_red_sand_stone_glittering_in_the_backdrop_of_sapphire_sky.jpg'],
  'agra-6': ['Rickard Törnblad', 'CC BY-SA 4.0', 'Chini_Ka_Rauza,_Agra,_India_-_October_2014.jpg'],
  'delhi-5': ['Bibek Raj Pandeya', 'CC BY-SA 4.0', 'Humayun_Tomb_Front_Delhi.jpg'],
  'delhi-6': ['Balurbala', 'CC BY-SA 3.0', 'Delhi_Akshardham_Temple.JPG'],
  'varanasi-5': ['Dudva', 'CC0', 'Manikarnika_Cremation_Ghat,_Varanasi_from_boat.jpg'],
  'varanasi-6': ['Jonas Verhoeven', 'CC BY-SA 2.0', 'New_Vishwanath_Temple_at_BHU_2007.jpg'],
  'prayagraj-5': ['Picea Abies', 'CC BY-SA 3.0', 'All_saints_cathedral_-_panoramio.jpg'],
  'prayagraj-6': ['Gauravup63', 'CC BY-SA 4.0', 'Victoria_imperial.jpg'],
  'amritsar-5': ['Guilhem Vellut', 'CC BY-SA 2.0', 'Durgiana_Temple,_Amritsar.jpg'],
  'amritsar-6': ['Jasleen Kaur', 'CC BY-SA 2.0', 'Akal_Takht_and_Harmandir_Sahib,_Amritsar,_Punjab,_India.jpg'],
  'srinagar-5': ['Aman Sachan', 'CC BY-SA 4.0', 'Tulip_Garden_india_(cropped).jpg'],
  'srinagar-6': ['Mike Prince', 'CC BY 2.0', 'Jama_Masjid,_Srinagar_(14363005587).jpg'],
  'jaipur-5': ['Jakub Hałun', 'CC BY-SA 4.0', '20191218_Jal_Mahal_Palace_in_Jaipur_1429_9234.jpg'],
  'jaipur-6': ['Slyronit', 'CC BY-SA 4.0', 'Outside_Albert_Hall_Museum,_Jaipur.jpg'],
  'udaipur-5': ['Ingo Mehling', 'CC BY-SA 3.0', 'Jagdish_Temple_Udaipur.jpg'],
  'udaipur-6': ['LIPIKA1704', 'CC BY 3.0', 'Fateh_Sagar_Lake,_Udaipur,_Rajasthan.jpg'],
  'mumbai-5': ['Joe Ravi', 'CC BY-SA 3.0', 'Close-up_of_Chhatrapati_Shivaji_Terminus.jpg'],
  'mumbai-6': ['A.Savin', 'Free Art License', 'Mumbai_03-2016_91_Kanheri_Caves.jpg'],
  'goa-5': ['Vyacheslav Argenberg', 'CC BY 4.0', 'Vagator_Fort,_Goa,_India,_Portuguese_military_outpost_fort.jpg'],
  'goa-6': ['Vachary', 'CC BY-SA 4.0', 'Rocks_on_Palolem_Beach_South_Goa.jpg'],
};

const own = (list, key) => (Object.hasOwn(list, key) ? list[key] : null);

/** The wide picture of a city, or null. */
export function cityPhoto(name) {
  const key = cityKey(name || '');
  return own(CITY_CREDITS, key) ? CITY_FILES[key] || null : null;
}

/** All pictures of a city for the slideshow of the search card: the wide one, then its famous places. Empty when there are none. */
export function cityPhotos(name) {
  const first = cityPhoto(name);
  if (!first) return [];
  const key = cityKey(name);
  const places = famousIn(name).map((_, n) => `${key}-${n}`);
  return [first, ...places.filter((k) => own(PLACE_CREDITS, k) && PLACE_FILES[k]).map((k) => PLACE_FILES[k])];
}

/** One wide picture of every city that has one, in a new order each time. */
export function allCityPhotos() {
  return Object.keys(CITY_CREDITS)
    .map((city) => ({ photo: cityPhoto(city), order: Math.random() }))
    .filter((x) => x.photo)
    .sort((a, b) => a.order - b.order)
    .map((x) => x.photo);
}

// Where the subject of a photo is, from left to right in percent, for narrow cards. In the middle when it is not here.
const FOCUS = {
  'agra-1': 24, 'jaipur-1': 100, 'jaipur-3': 53, 'jaipur-4': 20, 'varanasi-1': 0, 'varanasi-2': 100, 'varanasi-4': 74, 'mumbai-1': 4,
  'mumbai-4': 96, 'goa-1': 87, 'goa-2': 82, 'goa-3': 96, 'goa-4': 71, 'udaipur-0': 90, 'udaipur-1': 80, 'udaipur-2': 29,
  'udaipur-4': 87, 'srinagar-0': 97, 'srinagar-4': 52, 'prayagraj-0': 56, 'prayagraj-1': 16, 'prayagraj-2': 32, 'prayagraj-3': 38, 'delhi-2': 62,
  'delhi-4': 73, 'varanasi-5': 32, 'prayagraj-5': 56, 'amritsar-5': 44, 'amritsar-6': 1, 'srinagar-6': 38, 'udaipur-6': 38, 'goa-5': 50,
  'mumbai-6': 87, 'goa-6': 93, 'agra-6': 35, 'mumbai-2': 53, 'amritsar-4': 59,
};

function placeKey(city, place) {
  const n = famousIn(city || '')?.findIndex((p) => p.name === place) ?? -1;
  return `${cityKey(city || '')}-${n}`;
}

/** Which part of a place photo to show in a narrow card, for object-position. */
export const placeFocus = (city, place) => `${FOCUS[placeKey(city, place)] ?? 50}% 50%`;

/** The photo of one of a city's famous places (600 × 400), or null. */
export function placePhoto(city, place) {
  const key = placeKey(city, place);
  return own(PLACE_CREDITS, key) ? PLACE_FILES[key] || null : null;
}

/** Everyone to thank: [{ title, author, licence, url }], for the Photo credits list. */
export function photoCredits() {
  const page = (file) => `https://commons.wikimedia.org/wiki/File:${file}`;
  const nice = (city) => city[0].toUpperCase() + city.slice(1);
  const others = Object.entries(CITY_CREDITS).flatMap(([city, [title, author, licence, file]]) => [
    { title: `${nice(city)}: ${title}`, author, licence, url: page(file) },
    ...famousIn(city)
      .map((p, n) => [p, own(PLACE_CREDITS, `${city}-${n}`)])
      .filter(([, credit]) => credit && credit[2] !== file) // the same photo is thanked once
      .map(([p, credit]) => ({ title: `${nice(city)}: ${p.name}`, author: credit[0], licence: credit[1], url: page(credit[2]) })),
  ]);
  // The Taj Mahal behind the headline is another photo than the one in cities/.
  const card = { title: 'Agra: Taj Mahal (edited)', author: 'Jakub Hałun', licence: 'CC BY-SA 4.0', url: page('20191204_Taj_Mahal_Agra_0641_6555.jpg') };
  return [card, ...others];
}
