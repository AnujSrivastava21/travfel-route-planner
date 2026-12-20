/** Writes a handler result to a Vercel function response. */
export function sendResult(res, result) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  for (const [name, value] of Object.entries(result.headers || {})) res.setHeader(name, value);
  res.status(result.status).json(result.body);
}
