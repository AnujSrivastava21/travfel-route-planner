/**
 * FAMOUS PLACES: five for each big tourist city. Google's own search misses some of the best known ones
 * (its first ten for Delhi have no Red Fort and no Jama Masjid), so these are written by hand.
 * Each place is 'kind:Name'. The kind gives the icon and the label, see FamousPlaces.jsx.
 * Coordinates are not kept here: they are looked up when a place is added.
 */
const CITIES = {
  // North
  delhi: ['fort:Red Fort (Lal Qila)', 'monument:India Gate', 'mosque:Jama Masjid', 'lotus:Lotus Temple', 'tower:Qutub Minar'],
  agra: ['tomb:Taj Mahal', 'fort:Agra Fort', 'tomb:Itmad-ud-Daulah', 'garden:Mehtab Bagh', 'tomb:Akbar’s Tomb'],
  lucknow: ['monument:Bara Imambara', 'monument:Rumi Darwaza', 'monument:Chota Imambara', 'monument:The Residency', 'garden:Ambedkar Park'],
  varanasi: ['temple:Kashi Vishwanath Temple', 'ghat:Dashashwamedh Ghat', 'ghat:Assi Ghat', 'stupa:Sarnath', 'fort:Ramnagar Fort'],
  prayagraj: ['ghat:Triveni Sangam', 'fort:Allahabad Fort', 'museum:Anand Bhavan', 'garden:Khusro Bagh', 'temple:Bade Hanuman Ji Temple'],
  ayodhya: ['temple:Ram Mandir', 'temple:Hanuman Garhi', 'temple:Kanak Bhawan', 'ghat:Ram Ki Paidi', 'ghat:Guptar Ghat'],
  mathura: ['temple:Shri Krishna Janmasthan', 'temple:Dwarkadhish Temple', 'ghat:Vishram Ghat', 'museum:Government Museum', 'lake:Kusum Sarovar'],
  vrindavan: ['temple:Banke Bihari Temple', 'temple:Prem Mandir', 'temple:ISKCON Temple', 'garden:Nidhivan', 'temple:Radha Raman Temple'],
  jhansi: ['fort:Jhansi Fort', 'palace:Rani Mahal', 'museum:Jhansi Government Museum', 'church:St. Jude’s Shrine', 'fort:Orchha Fort'],
  amritsar: ['gurdwara:Golden Temple', 'garden:Jallianwala Bagh', 'fort:Gobindgarh Fort', 'museum:Partition Museum', 'monument:Attari-Wagah Border'],
  chandigarh: ['garden:Rock Garden', 'lake:Sukhna Lake', 'garden:Rose Garden', 'monument:Capitol Complex', 'museum:Government Museum and Art Gallery'],
  shimla: ['hill:The Ridge', 'market:Mall Road', 'temple:Jakhu Temple', 'church:Christ Church', 'hill:Kufri'],
  manali: ['temple:Hadimba Devi Temple', 'hill:Solang Valley', 'hill:Rohtang Pass', 'temple:Vashisht Temple', 'market:Mall Road'],
  dharamshala: ['stupa:Dalai Lama Temple', 'falls:Bhagsu Waterfall', 'hill:Triund', 'fort:Kangra Fort', 'museum:Norbulingka Institute'],
  srinagar: ['lake:Dal Lake', 'garden:Shalimar Bagh', 'garden:Nishat Bagh', 'temple:Shankaracharya Temple', 'dargah:Hazratbal Dargah'],
  jammu: ['temple:Raghunath Temple', 'fort:Bahu Fort', 'palace:Mubarak Mandi Palace', 'museum:Amar Mahal Museum', 'garden:Bagh-e-Bahu'],
  leh: ['palace:Leh Palace', 'stupa:Shanti Stupa', 'stupa:Thiksey Monastery', 'museum:Hall of Fame', 'hill:Magnetic Hill'],
  rishikesh: ['bridge:Ram Jhula', 'ghat:Triveni Ghat', 'monument:Beatles Ashram', 'temple:Parmarth Niketan', 'temple:Neelkanth Mahadev Temple'],
  haridwar: ['ghat:Har Ki Pauri', 'temple:Mansa Devi Temple', 'temple:Chandi Devi Temple', 'temple:Daksheswar Mahadev Temple', 'temple:Bharat Mata Mandir'],
  dehradun: ['cave:Robber’s Cave', 'falls:Sahastradhara', 'museum:Forest Research Institute', 'temple:Tapkeshwar Temple', 'stupa:Mindrolling Monastery'],
  mussoorie: ['falls:Kempty Falls', 'hill:Gun Hill', 'market:Mall Road', 'hill:Camel’s Back Road', 'hill:Lal Tibba'],
  nainital: ['lake:Naini Lake', 'temple:Naina Devi Temple', 'hill:Snow View Point', 'market:Mall Road', 'cave:Eco Cave Gardens'],
  // West
  jaipur: ['palace:Hawa Mahal', 'fort:Amber Fort', 'palace:City Palace', 'monument:Jantar Mantar', 'fort:Nahargarh Fort'],
  udaipur: ['palace:City Palace', 'lake:Lake Pichola', 'palace:Jag Mandir', 'garden:Saheliyon Ki Bari', 'palace:Sajjangarh Monsoon Palace'],
  jodhpur: ['fort:Mehrangarh Fort', 'palace:Umaid Bhawan Palace', 'tomb:Jaswant Thada', 'tower:Ghanta Ghar', 'garden:Mandore Garden'],
  jaisalmer: ['fort:Jaisalmer Fort', 'palace:Patwon Ki Haveli', 'lake:Gadisar Lake', 'hill:Sam Sand Dunes', 'tomb:Bada Bagh'],
  mumbai: ['monument:Gateway of India', 'beach:Marine Drive', 'temple:Siddhivinayak Temple', 'cave:Elephanta Caves', 'dargah:Haji Ali Dargah'],
  pune: ['fort:Shaniwar Wada', 'palace:Aga Khan Palace', 'temple:Dagdusheth Halwai Ganpati Temple', 'fort:Sinhagad Fort', 'museum:Raja Dinkar Kelkar Museum'],
  aurangabad: ['cave:Ellora Caves', 'tomb:Bibi Ka Maqbara', 'fort:Daulatabad Fort', 'temple:Grishneshwar Temple', 'monument:Panchakki'],
  goa: ['church:Basilica of Bom Jesus', 'beach:Baga Beach', 'fort:Fort Aguada', 'beach:Calangute Beach', 'falls:Dudhsagar Falls'],
  ahmedabad: ['museum:Sabarmati Ashram', 'lake:Kankaria Lake', 'monument:Adalaj Stepwell', 'mosque:Sidi Saiyyed Mosque', 'mosque:Jama Masjid'],
  // Centre
  bhopal: ['lake:Upper Lake', 'mosque:Taj-ul-Masajid', 'garden:Van Vihar National Park', 'museum:Tribal Museum', 'temple:Bhojpur Temple'],
  indore: ['palace:Rajwada Palace', 'market:Sarafa Bazaar', 'palace:Lal Bagh Palace', 'temple:Khajrana Ganesh Temple', 'temple:Kanch Mandir'],
  gwalior: ['fort:Gwalior Fort', 'palace:Jai Vilas Palace', 'temple:Sas Bahu Temple', 'temple:Teli Ka Mandir', 'tomb:Tansen’s Tomb'],
  khajuraho: ['temple:Kandariya Mahadev Temple', 'temple:Lakshmana Temple', 'temple:Parsvanatha Temple', 'temple:Chitragupta Temple', 'falls:Raneh Falls'],
  ujjain: ['temple:Mahakaleshwar Temple', 'ghat:Ram Ghat', 'temple:Kal Bhairav Temple', 'temple:Harsiddhi Temple', 'monument:Jantar Mantar'],
  // South
  hyderabad: ['monument:Charminar', 'fort:Golconda Fort', 'lake:Hussain Sagar', 'palace:Chowmahalla Palace', 'museum:Salar Jung Museum'],
  bengaluru: ['palace:Bangalore Palace', 'garden:Lalbagh Botanical Garden', 'garden:Cubbon Park', 'palace:Tipu Sultan’s Summer Palace', 'temple:ISKCON Temple'],
  mysuru: ['palace:Mysore Palace', 'temple:Chamundeshwari Temple', 'garden:Brindavan Gardens', 'church:St. Philomena’s Cathedral', 'garden:Mysore Zoo'],
  chennai: ['beach:Marina Beach', 'temple:Kapaleeshwarar Temple', 'fort:Fort St. George', 'church:San Thome Basilica', 'museum:Government Museum'],
  madurai: ['temple:Meenakshi Amman Temple', 'palace:Thirumalai Nayakkar Palace', 'museum:Gandhi Memorial Museum', 'temple:Alagar Koyil', 'lake:Vandiyur Mariamman Teppakulam'],
  kochi: ['monument:Chinese Fishing Nets', 'beach:Fort Kochi Beach', 'palace:Mattancherry Palace', 'monument:Paradesi Synagogue', 'church:St. Francis Church'],
  munnar: ['garden:Eravikulam National Park', 'lake:Mattupetty Dam', 'museum:Tea Museum', 'hill:Top Station', 'hill:Echo Point'],
  thiruvananthapuram: ['temple:Padmanabhaswamy Temple', 'beach:Kovalam Beach', 'museum:Napier Museum', 'palace:Kuthiramalika Palace', 'garden:Thiruvananthapuram Zoo'],
  // East
  kolkata: ['monument:Victoria Memorial', 'bridge:Howrah Bridge', 'temple:Dakshineswar Kali Temple', 'museum:Indian Museum', 'temple:Belur Math'],
  darjeeling: ['hill:Tiger Hill', 'garden:Batasia Loop', 'museum:Himalayan Mountaineering Institute', 'stupa:Peace Pagoda', 'garden:Happy Valley Tea Estate'],
  gangtok: ['market:MG Marg', 'stupa:Rumtek Monastery', 'lake:Tsomgo Lake', 'stupa:Enchey Monastery', 'hill:Ganesh Tok'],
  guwahati: ['temple:Kamakhya Temple', 'temple:Umananda Temple', 'garden:Assam State Zoo', 'museum:Srimanta Sankardev Kalakshetra', 'temple:Basistha Temple'],
  puri: ['temple:Jagannath Temple', 'beach:Puri Beach', 'temple:Konark Sun Temple', 'temple:Gundicha Temple', 'market:Raghurajpur Crafts Village'],
  bhubaneswar: ['temple:Lingaraj Temple', 'cave:Udayagiri and Khandagiri Caves', 'temple:Mukteshwar Temple', 'garden:Nandankanan Zoo', 'stupa:Dhauli Shanti Stupa'],
  patna: ['monument:Golghar', 'gurdwara:Takht Sri Patna Sahib', 'museum:Bihar Museum', 'temple:Mahavir Mandir', 'stupa:Buddha Smriti Park'],
  gaya: ['stupa:Mahabodhi Temple', 'temple:Vishnupad Temple', 'monument:Great Buddha Statue', 'stupa:Thai Monastery', 'cave:Dungeshwari Cave Temples'],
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

/** The five famous places of a city: [{ name, kind }], or null when the city is not in the list. */
export function famousIn(name) {
  const key = cityKey(name);
  if (!Object.hasOwn(CITIES, key)) return null;
  return CITIES[key].map((entry) => {
    const at = entry.indexOf(':');
    return { kind: entry.slice(0, at), name: entry.slice(at + 1) };
  });
}
