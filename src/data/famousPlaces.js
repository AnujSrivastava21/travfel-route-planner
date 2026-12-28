/**
 * FAMOUS PLACES: seven for each big tourist city. Google's own search misses some of the best known ones
 * (its first ten for Delhi have no Red Fort and no Jama Masjid), so these are written by hand.
 * Each place is 'kind:Name'. The kind gives the icon and the label, see FamousPlaces.jsx.
 * Coordinates are not kept here: they are looked up when a place is added.
 */
const CITIES = {
  // North
  delhi: ['fort:Red Fort (Lal Qila)', 'monument:India Gate', 'mosque:Jama Masjid', 'lotus:Lotus Temple', 'tower:Qutub Minar', 'tomb:Humayun’s Tomb', 'temple:Akshardham Temple'],
  agra: ['tomb:Taj Mahal', 'fort:Agra Fort', 'tomb:Itmad-ud-Daulah', 'garden:Mehtab Bagh', 'tomb:Akbar’s Tomb', 'monument:Fatehpur Sikri', 'tomb:Chini Ka Rauza'],
  lucknow: ['monument:Bara Imambara', 'monument:Rumi Darwaza', 'monument:Chota Imambara', 'monument:The Residency', 'garden:Ambedkar Park', 'garden:Janeshwar Mishra Park', 'market:Hazratganj Market'],
  varanasi: ['temple:Kashi Vishwanath Temple', 'ghat:Dashashwamedh Ghat', 'ghat:Assi Ghat', 'stupa:Sarnath', 'fort:Ramnagar Fort', 'ghat:Manikarnika Ghat', 'temple:New Vishwanath Temple'],
  prayagraj: ['ghat:Triveni Sangam', 'fort:Allahabad Fort', 'museum:Anand Bhavan', 'garden:Khusro Bagh', 'temple:Bade Hanuman Ji Temple', 'church:All Saints Cathedral', 'garden:Chandrashekhar Azad Park'],
  ayodhya: ['temple:Ram Mandir', 'temple:Hanuman Garhi', 'temple:Kanak Bhawan', 'ghat:Ram Ki Paidi', 'ghat:Guptar Ghat', 'temple:Nageshwarnath Temple', 'ghat:Naya Ghat'],
  mathura: ['temple:Shri Krishna Janmasthan', 'temple:Dwarkadhish Temple', 'ghat:Vishram Ghat', 'museum:Government Museum', 'lake:Kusum Sarovar', 'hill:Govardhan Hill', 'fort:Kans Qila'],
  vrindavan: ['temple:Banke Bihari Temple', 'temple:Prem Mandir', 'temple:ISKCON Temple', 'garden:Nidhivan', 'temple:Radha Raman Temple', 'temple:Govind Dev Temple', 'ghat:Kesi Ghat'],
  jhansi: ['fort:Jhansi Fort', 'palace:Rani Mahal', 'museum:Jhansi Government Museum', 'church:St. Jude’s Shrine', 'fort:Orchha Fort', 'lake:Barua Sagar', 'tomb:Maharaja Gangadhar Rao Ki Chhatri'],
  amritsar: ['gurdwara:Golden Temple', 'garden:Jallianwala Bagh', 'fort:Gobindgarh Fort', 'museum:Partition Museum', 'monument:Attari-Wagah Border', 'temple:Durgiana Temple', 'gurdwara:Akal Takht'],
  chandigarh: ['garden:Rock Garden', 'lake:Sukhna Lake', 'garden:Rose Garden', 'monument:Capitol Complex', 'museum:Government Museum and Art Gallery', 'market:Sector 17 Plaza', 'garden:Japanese Garden'],
  shimla: ['hill:The Ridge', 'market:Mall Road', 'temple:Jakhu Temple', 'church:Christ Church', 'hill:Kufri', 'museum:Viceregal Lodge', 'hill:Summer Hill'],
  manali: ['temple:Hadimba Devi Temple', 'hill:Solang Valley', 'hill:Rohtang Pass', 'temple:Vashisht Temple', 'market:Mall Road', 'temple:Manu Temple', 'falls:Jogini Waterfall'],
  dharamshala: ['stupa:Dalai Lama Temple', 'falls:Bhagsu Waterfall', 'hill:Triund', 'fort:Kangra Fort', 'museum:Norbulingka Institute', 'temple:Bhagsunath Temple', 'lake:Dal Lake'],
  srinagar: ['lake:Dal Lake', 'garden:Shalimar Bagh', 'garden:Nishat Bagh', 'temple:Shankaracharya Temple', 'dargah:Hazratbal Dargah', 'garden:Tulip Garden', 'mosque:Jamia Masjid'],
  jammu: ['temple:Raghunath Temple', 'fort:Bahu Fort', 'palace:Mubarak Mandi Palace', 'museum:Amar Mahal Museum', 'garden:Bagh-e-Bahu', 'cave:Peer Kho Cave Temple', 'lake:Mansar Lake'],
  leh: ['palace:Leh Palace', 'stupa:Shanti Stupa', 'stupa:Thiksey Monastery', 'museum:Hall of Fame', 'hill:Magnetic Hill', 'stupa:Hemis Monastery', 'lake:Pangong Lake'],
  rishikesh: ['bridge:Ram Jhula', 'ghat:Triveni Ghat', 'monument:Beatles Ashram', 'temple:Parmarth Niketan', 'temple:Neelkanth Mahadev Temple', 'falls:Neer Garh Waterfall', 'cave:Vashishta Gufa'],
  haridwar: ['ghat:Har Ki Pauri', 'temple:Mansa Devi Temple', 'temple:Chandi Devi Temple', 'temple:Daksheswar Mahadev Temple', 'temple:Bharat Mata Mandir', 'temple:Maya Devi Temple', 'garden:Rajaji National Park'],
  dehradun: ['cave:Robber’s Cave', 'falls:Sahastradhara', 'museum:Forest Research Institute', 'temple:Tapkeshwar Temple', 'stupa:Mindrolling Monastery', 'garden:Dehradun Zoo', 'monument:Khalanga War Memorial'],
  mussoorie: ['falls:Kempty Falls', 'hill:Gun Hill', 'market:Mall Road', 'hill:Camel’s Back Road', 'hill:Lal Tibba', 'lake:Mussoorie Lake', 'garden:Company Garden'],
  nainital: ['lake:Naini Lake', 'temple:Naina Devi Temple', 'hill:Snow View Point', 'market:Mall Road', 'cave:Eco Cave Gardens', 'garden:Nainital Zoo', 'hill:Tiffin Top'],
  // West
  jaipur: ['palace:Hawa Mahal', 'fort:Amber Fort', 'palace:City Palace', 'monument:Jantar Mantar', 'fort:Nahargarh Fort', 'palace:Jal Mahal', 'museum:Albert Hall Museum'],
  udaipur: ['palace:City Palace', 'lake:Lake Pichola', 'palace:Jag Mandir', 'garden:Saheliyon Ki Bari', 'palace:Sajjangarh Monsoon Palace', 'temple:Jagdish Temple', 'lake:Fateh Sagar Lake'],
  jodhpur: ['fort:Mehrangarh Fort', 'palace:Umaid Bhawan Palace', 'tomb:Jaswant Thada', 'tower:Ghanta Ghar', 'garden:Mandore Garden', 'lake:Kaylana Lake', 'garden:Rao Jodha Desert Rock Park'],
  jaisalmer: ['fort:Jaisalmer Fort', 'palace:Patwon Ki Haveli', 'lake:Gadisar Lake', 'hill:Sam Sand Dunes', 'tomb:Bada Bagh', 'monument:Kuldhara Village', 'palace:Salim Singh Ki Haveli'],
  mumbai: ['monument:Gateway of India', 'beach:Marine Drive', 'temple:Siddhivinayak Temple', 'cave:Elephanta Caves', 'dargah:Haji Ali Dargah', 'monument:Chhatrapati Shivaji Maharaj Terminus', 'cave:Kanheri Caves'],
  pune: ['fort:Shaniwar Wada', 'palace:Aga Khan Palace', 'temple:Dagdusheth Halwai Ganpati Temple', 'fort:Sinhagad Fort', 'museum:Raja Dinkar Kelkar Museum', 'cave:Pataleshwar Cave Temple', 'hill:Parvati Hill'],
  aurangabad: ['cave:Ellora Caves', 'tomb:Bibi Ka Maqbara', 'fort:Daulatabad Fort', 'temple:Grishneshwar Temple', 'monument:Panchakki', 'cave:Ajanta Caves', 'cave:Aurangabad Caves'],
  goa: ['church:Basilica of Bom Jesus', 'beach:Baga Beach', 'fort:Fort Aguada', 'beach:Calangute Beach', 'falls:Dudhsagar Falls', 'fort:Chapora Fort', 'beach:Palolem Beach'],
  ahmedabad: ['museum:Sabarmati Ashram', 'lake:Kankaria Lake', 'monument:Adalaj Stepwell', 'mosque:Sidi Saiyyed Mosque', 'mosque:Jama Masjid', 'temple:Hutheesing Jain Temple', 'bridge:Atal Bridge'],
  // Centre
  bhopal: ['lake:Upper Lake', 'mosque:Taj-ul-Masajid', 'garden:Van Vihar National Park', 'museum:Tribal Museum', 'temple:Bhojpur Temple', 'cave:Bhimbetka Rock Shelters', 'stupa:Sanchi Stupa'],
  indore: ['palace:Rajwada Palace', 'market:Sarafa Bazaar', 'palace:Lal Bagh Palace', 'temple:Khajrana Ganesh Temple', 'temple:Kanch Mandir', 'falls:Patalpani Waterfall', 'garden:Ralamandal Wildlife Sanctuary'],
  gwalior: ['fort:Gwalior Fort', 'palace:Jai Vilas Palace', 'temple:Sas Bahu Temple', 'temple:Teli Ka Mandir', 'tomb:Tansen’s Tomb', 'palace:Gujari Mahal', 'temple:Sun Temple'],
  khajuraho: ['temple:Kandariya Mahadev Temple', 'temple:Lakshmana Temple', 'temple:Parsvanatha Temple', 'temple:Chitragupta Temple', 'falls:Raneh Falls', 'temple:Vishvanatha Temple', 'garden:Panna National Park'],
  ujjain: ['temple:Mahakaleshwar Temple', 'ghat:Ram Ghat', 'temple:Kal Bhairav Temple', 'temple:Harsiddhi Temple', 'monument:Jantar Mantar', 'temple:Mangalnath Temple', 'temple:Chintaman Ganesh Temple'],
  // South
  hyderabad: ['monument:Charminar', 'fort:Golconda Fort', 'lake:Hussain Sagar', 'palace:Chowmahalla Palace', 'museum:Salar Jung Museum', 'tomb:Qutb Shahi Tombs', 'temple:Birla Mandir'],
  bengaluru: ['palace:Bangalore Palace', 'garden:Lalbagh Botanical Garden', 'garden:Cubbon Park', 'palace:Tipu Sultan’s Summer Palace', 'temple:ISKCON Temple', 'monument:Vidhana Soudha', 'garden:Bannerghatta National Park'],
  mysuru: ['palace:Mysore Palace', 'temple:Chamundeshwari Temple', 'garden:Brindavan Gardens', 'church:St. Philomena’s Cathedral', 'garden:Mysore Zoo', 'museum:Rail Museum', 'palace:Jaganmohan Palace'],
  chennai: ['beach:Marina Beach', 'temple:Kapaleeshwarar Temple', 'fort:Fort St. George', 'church:San Thome Basilica', 'museum:Government Museum', 'temple:Mahabalipuram Shore Temple', 'beach:Elliot’s Beach'],
  madurai: ['temple:Meenakshi Amman Temple', 'palace:Thirumalai Nayakkar Palace', 'museum:Gandhi Memorial Museum', 'temple:Alagar Koyil', 'lake:Vandiyur Mariamman Teppakulam', 'temple:Thiruparankundram Murugan Temple', 'temple:Koodal Azhagar Temple'],
  kochi: ['monument:Chinese Fishing Nets', 'beach:Fort Kochi Beach', 'palace:Mattancherry Palace', 'monument:Paradesi Synagogue', 'church:St. Francis Church', 'museum:Kerala Folklore Museum', 'museum:Hill Palace Museum'],
  munnar: ['garden:Eravikulam National Park', 'lake:Mattupetty Dam', 'museum:Tea Museum', 'hill:Top Station', 'hill:Echo Point', 'falls:Attukad Waterfalls', 'lake:Kundala Lake'],
  thiruvananthapuram: ['temple:Padmanabhaswamy Temple', 'beach:Kovalam Beach', 'museum:Napier Museum', 'palace:Kuthiramalika Palace', 'garden:Thiruvananthapuram Zoo', 'beach:Shankumugham Beach', 'temple:Attukal Bhagavathy Temple'],
  // East
  kolkata: ['monument:Victoria Memorial', 'bridge:Howrah Bridge', 'temple:Dakshineswar Kali Temple', 'museum:Indian Museum', 'temple:Belur Math', 'temple:Kalighat Kali Temple', 'church:St. Paul’s Cathedral'],
  darjeeling: ['hill:Tiger Hill', 'garden:Batasia Loop', 'museum:Himalayan Mountaineering Institute', 'stupa:Peace Pagoda', 'garden:Happy Valley Tea Estate', 'garden:Padmaja Naidu Himalayan Zoological Park', 'stupa:Ghoom Monastery'],
  gangtok: ['market:MG Marg', 'stupa:Rumtek Monastery', 'lake:Tsomgo Lake', 'stupa:Enchey Monastery', 'hill:Ganesh Tok', 'stupa:Do Drul Chorten', 'hill:Tashi View Point'],
  guwahati: ['temple:Kamakhya Temple', 'temple:Umananda Temple', 'garden:Assam State Zoo', 'museum:Srimanta Sankardev Kalakshetra', 'temple:Basistha Temple', 'temple:Navagraha Temple', 'museum:Assam State Museum'],
  puri: ['temple:Jagannath Temple', 'beach:Puri Beach', 'temple:Konark Sun Temple', 'temple:Gundicha Temple', 'market:Raghurajpur Crafts Village', 'lake:Chilika Lake', 'museum:Sudarshan Crafts Museum'],
  bhubaneswar: ['temple:Lingaraj Temple', 'cave:Udayagiri and Khandagiri Caves', 'temple:Mukteshwar Temple', 'garden:Nandankanan Zoo', 'stupa:Dhauli Shanti Stupa', 'temple:Rajarani Temple', 'museum:Odisha State Museum'],
  patna: ['monument:Golghar', 'gurdwara:Takht Sri Patna Sahib', 'museum:Bihar Museum', 'temple:Mahavir Mandir', 'stupa:Buddha Smriti Park', 'museum:Patna Museum', 'garden:Sanjay Gandhi Biological Park'],
  gaya: ['stupa:Mahabodhi Temple', 'temple:Vishnupad Temple', 'monument:Great Buddha Statue', 'stupa:Thai Monastery', 'cave:Dungeshwari Cave Temples', 'temple:Mangla Gauri Temple', 'stupa:Royal Bhutan Monastery'],
};

/** Other names of the same city. */
const SAME_AS = {
  'new delhi': 'delhi', allahabad: 'prayagraj', banaras: 'varanasi', benares: 'varanasi', kashi: 'varanasi', bangalore: 'bengaluru',
  mysore: 'mysuru', bombay: 'mumbai', madras: 'chennai', calcutta: 'kolkata', cochin: 'kochi', ernakulam: 'kochi', trivandrum: 'thiruvananthapuram',
  panaji: 'goa', panjim: 'goa', 'bodh gaya': 'gaya', dharamsala: 'dharamshala', mcleodganj: 'dharamshala', 'mcleod ganj': 'dharamshala',
  'chhatrapati sambhajinagar': 'aurangabad', 'chhatrapati sambhaji nagar': 'aurangabad', gauhati: 'guwahati', poona: 'pune',
};

/** One spelling for a city, so "New Delhi" and "delhi" are the same. */
export function cityKey(name = '') {
  const key = name.trim().toLowerCase();
  return SAME_AS[key] || key;
}

/** The seven famous places of a city: [{ name, kind }], or null when the city is not in the list. */
export function famousIn(name) {
  const key = cityKey(name);
  if (!Object.hasOwn(CITIES, key)) return null;
  return CITIES[key].map((entry) => {
    const at = entry.indexOf(':');
    return { kind: entry.slice(0, at), name: entry.slice(at + 1) };
  });
}

/** "agra" → "Agra": a city name is often typed in small letters. */
export const cityTitle = (name) => (name === name.toLowerCase() ? name.replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : name);

/** Something to know before you go: a text of i18n/strings.js. Opening days change, so check them now and then (checked December 2026). */
const NOTES = { 'Taj Mahal': 'closedFriday', 'Lotus Temple': 'closedMonday', 'Elephanta Caves': 'closedMonday', 'Fatehpur Sikri': 'outsideCity' };
export const placeNote = (name) => (Object.hasOwn(NOTES, name) ? NOTES[name] : null);
