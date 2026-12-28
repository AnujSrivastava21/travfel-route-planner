/** Turns a controller into a Vercel function. The files in api/ use it. */
import { clientIp, rateLimit, rateLimitedResult } from '../middleware/rateLimit.js';

function send(res, result) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  for (const [name, value] of Object.entries(result.headers || {})) res.setHeader(name, value);
  res.status(result.status).json(result.body);
}

export function toVercel(controller, { limited = true } = {}) {
  return async function handler(req, res) {
    if (limited) {
      const limit = rateLimit(clientIp(req));
      if (!limit.ok) return send(res, rateLimitedResult(limit.retryAfter));
    }
    return send(res, await controller(new URL(req.url, 'http://localhost').searchParams));
  };
}
