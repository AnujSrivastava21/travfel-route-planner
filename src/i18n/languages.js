/**
 * The languages of the app. To add one: copy locales/en.js to locales/<code>.js, translate it, and add it here twice.
 * Hindi and the other Indian languages were written as a starting point: have a native speaker check them.
 */
import en from './locales/en.js';
import hi from './locales/hi.js';
import bn from './locales/bn.js';
import te from './locales/te.js';
import mr from './locales/mr.js';
import ta from './locales/ta.js';
import gu from './locales/gu.js';
import kn from './locales/kn.js';
import ml from './locales/ml.js';
import pa from './locales/pa.js';
import ur from './locales/ur.js';
import or from './locales/or.js';

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'mr', label: 'मराठी' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'മലയാളം' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ' },
  { code: 'ur', label: 'اردو' },
  { code: 'or', label: 'ଓଡ଼ିଆ' },
  // Live translation (Google Cloud Translation): the whole screen is translated, see AutoTranslate.jsx
  { code: 'zh', label: '中文', google: 'zh-CN' },
];

export const RIGHT_TO_LEFT = new Set(['ur']);

export const STRINGS = { en, hi, bn, te, mr, ta, gu, kn, ml, pa, ur, or };
