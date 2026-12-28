import { KEYS } from '../config/env.js';
import { json } from '../http/result.js';
import { translateTexts } from '../services/google/translation.js';

const MAX_TEXTS = 100;
const MAX_CHARS = 300;

/** GET /api/translate?to=zh-CN&q=Your%20route&q=View%20image  →  { translations: [...] } in the same order. */
export async function translateController(p) {
  if (!KEYS.translate) return json(503, { error: 'No translation key on the server. Set TRANSLATE_API_KEY in .env.' });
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
