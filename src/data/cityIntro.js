import { cityKey } from './famousPlaces.js';

/**
 * What the front page says about a city once it is chosen: a line, and a tip that helps on the trip.
 *   en, hi : [line, tip]. Other languages show English.
 *   x, y   : which part of the photo to show, in percent: x on phones, y on wide screens
 *   tint   : the colour of the shade behind the words, as r, g, b. Navy when it is not given.
 * Opening days change: check them on an official site before you write one here. (These: December 2026.)
 */
const INTRO = {
  delhi: {
    en: ['A thousand years on every street', 'The Lotus Temple is closed on Mondays.'],
    hi: ['हर गली में हज़ार साल का इतिहास', 'लोटस टेंपल सोमवार को बंद रहता है।'],
    x: 50, y: 12,
  },
  agra: {
    en: ['A love story carved in white marble', 'Go at sunrise, when the marble glows. The Taj Mahal is closed on Fridays.'],
    hi: ['सफ़ेद संगमरमर में लिखी एक प्रेम कहानी', 'सूर्योदय के समय जाएँ, जब संगमरमर चमकता है। ताजमहल शुक्रवार को बंद रहता है।'],
    x: 68, y: 74, tint: '44, 32, 8',
  },
  jaipur: {
    en: ['A whole city painted pink', 'See Hawa Mahal in the morning, when the sun lights its front.'],
    hi: ['गुलाबी रंग में रंगा पूरा शहर', 'हवा महल सुबह देखें, जब धूप उसके सामने पड़ती है।'],
    x: 30, y: 30, tint: '60, 26, 20',
  },
  udaipur: {
    en: ['Palaces that rest on quiet water', 'Take a boat on Lake Pichola before sunset.'],
    hi: ['शांत पानी के किनारे बसे महल', 'सूर्यास्त से पहले पिछोला झील में नाव की सैर करें।'],
    x: 66, y: 40,
  },
  varanasi: {
    en: ['Every morning begins on the river', 'Take a boat at sunrise, and stay for the evening aarti at Dashashwamedh Ghat.'],
    hi: ['यहाँ हर सुबह गंगा से शुरू होती है', 'सूर्योदय पर नाव की सैर करें, और शाम को दशाश्वमेध घाट की आरती देखें।'],
    x: 52, y: 20,
  },
  mumbai: {
    en: ['The city that faces the sea', 'Boats to the Elephanta Caves leave from the Gateway of India. The caves are closed on Mondays.'],
    hi: ['समंदर की ओर देखता शहर', 'एलिफेंटा गुफाओं की नाव गेटवे ऑफ इंडिया से जाती है। गुफाएँ सोमवार को बंद रहती हैं।'],
    x: 88, y: 58,
  },
  goa: {
    en: ['Golden sand and slow afternoons', 'November to February is dry and cool, the best time for the beaches.'],
    hi: ['सुनहरी रेत और सुकून भरी दोपहर', 'नवंबर से फ़रवरी तक मौसम सूखा और ठंडा रहता है, समुद्र तट के लिए सबसे अच्छा।'],
    x: 84, y: 58,
  },
  amritsar: {
    en: ['Gold that shines on still water', 'Cover your head and take off your shoes before you enter the Golden Temple.'],
    hi: ['शांत जल पर चमकता सोना', 'स्वर्ण मंदिर में जाने से पहले सिर ढकें और जूते उतारें।'],
    x: 50, y: 36, tint: '30, 24, 30',
  },
  srinagar: {
    en: ['Still water below snowy mountains', 'Take a shikara ride on Dal Lake early in the morning.'],
    hi: ['बर्फ़ीले पहाड़ों के नीचे शांत झील', 'सुबह-सुबह डल झील में शिकारा की सैर करें।'],
    x: 78, y: 34,
  },
  prayagraj: {
    en: ['Where the great rivers meet', 'Take a boat to the Sangam, where the Ganga and the Yamuna join.'],
    hi: ['जहाँ महान नदियाँ मिलती हैं', 'नाव से संगम जाएँ, जहाँ गंगा और यमुना मिलती हैं।'],
    x: 56, y: 16,
  },
};

/** { line, tip, x, y, tint } of a city in the given language, or null when nothing is written about it. */
export function cityIntro(name, lang) {
  const key = cityKey(name || '');
  if (!Object.hasOwn(INTRO, key)) return null;
  const { x, y, tint = '9, 32, 70', ...texts } = INTRO[key];
  const [line, tip] = texts[lang] || texts.en;
  return { line, tip, x, y, tint };
}
