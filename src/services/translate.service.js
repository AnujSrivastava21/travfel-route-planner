/**
 * Asks the server to translate a list of English texts into a language (a Google code such as "zh-CN").
 * Sends at most 100 texts per request, in order, and returns the translations in the same order.
 */
export async function translateTexts(texts, to) {
  const out = [];
  for (let i = 0; i < texts.length; i += 100) {
    const chunk = texts.slice(i, i + 100);
    const params = new URLSearchParams({ to });
    chunk.forEach((t) => params.append('q', t));
    const res = await fetch(`/api/translate?${params}`);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `translation returned ${res.status}`);
    out.push(...body.translations);
  }
  return out;
}
