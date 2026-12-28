/**
 * Live translation with Google Cloud Translation (API v2). Used when the user picks a language such as Chinese,
 * so the whole screen can be shown in that language.
 *  - Set TRANSLATE_API_KEY in .env, or the server reuses GOOGLE_MAPS_API_KEY. Cloud Translation must be enabled for that key.
 *  - Each text is translated once and remembered for a week, so repeat screens cost nothing.
 */
import { KEYS } from '../../config/env.js';

const TRANSLATE_URL = 'https://translation.googleapis.com/language/translate/v2';
const MEMO_LIMIT = 5000;
const memo = new Map(); // "target|text" → translated text, oldest first

/** Sends one batch of texts to Google and returns the translations in the same order. */
async function callGoogle(texts, target) {
  const r = await fetch(`${TRANSLATE_URL}?key=${encodeURIComponent(KEYS.translate)}`, {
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
