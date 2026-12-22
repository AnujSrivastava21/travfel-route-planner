/**
 * Live translation with Google Cloud Translation (API v2). Used when the user picks a language such as Chinese,
 * so the whole screen can be shown in that language.
 *  - Set TRANSLATE_API_KEY in .env, or the server reuses GOOGLE_MAPS_API_KEY. Cloud Translation must be enabled for that key.
 *  - Each text is translated once and remembered for a week, so repeat screens cost nothing.
 *  - Up to 100 texts per request, each up to 300 characters.
 */
import { KEYS } from './google.mjs';

const TRANSLATE_URL = 'https://translation.googleapis.com/language/translate/v2';
const KEY = process.env.TRANSLATE_API_KEY || KEYS.geocode;
const MAX_TEXTS = 100;
const MAX_CHARS = 300;
const MEMO_LIMIT = 5000;
const memo = new Map(); // "target|text" → translated text, oldest first

const json = (status, body, headers = {}) => ({ status, body, headers });

/** Sends one batch of texts to Google and returns the translations in the same order. */
async function callGoogle(texts, target) {
  const r = await fetch(`${TRANSLATE_URL}?key=${encodeURIComponent(KEY)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: texts, source: 'en', target, format: 'text' }),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error?.message || `Translation API returned ${r.status}`);
  return body.data.translations.map((t) => t.translatedText);
}

/** Translates a list of English texts into the target language (a Google code such as "zh-CN"). */
export async function translateTexts(texts, target) {
  const out = new Array(texts.length);
  const missing = [];
  texts.forEach((text, i) => {
    const hit = memo.get(`${target}|${text}`);
    if (hit !== undefined) out[i] = hit;
    else missing.push(i);
  });
  if (missing.length) {
    const fresh = await callGoogle(missing.map((i) => texts[i]), target);
    missing.forEach((i, n) => {
      out[i] = fresh[n];
      if (memo.size >= MEMO_LIMIT) memo.delete(memo.keys().next().value);
      memo.set(`${target}|${texts[i]}`, fresh[n]);
    });
  }
  return out;
}

/** GET /api/translate?to=zh-CN&q=Your%20route&q=View%20image  →  { translations: [...] } in the same order. */
export async function handleTranslate(p) {
  if (!KEY) return json(503, { error: 'No translation key on the server. Set TRANSLATE_API_KEY in .env.' });
  const to = (p.get('to') || '').trim();
  if (!/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(to)) return json(400, { error: 'Send a language code in to, e.g. zh-CN' });
  const texts = p.getAll('q').map((q) => q.trim()).filter(Boolean).slice(0, MAX_TEXTS).map((q) => q.slice(0, MAX_CHARS));
  if (!texts.length) return json(200, { translations: [] });
  try {
    return json(200, { translations: await translateTexts(texts, to) });
  } catch (err) {
    return json(502, { error: err.message });
  }
}
