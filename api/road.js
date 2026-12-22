/** Vercel function: GET /api/road?points=lat,lng;lat,lng;… */
import { handleRoad } from '../lib/handlers.mjs';
import { sendResult } from '../lib/send.mjs';
import { rateLimit, clientIp, rateLimitedResult } from '../lib/rateLimit.mjs';

export default async function handler(req, res) {
  const limit = rateLimit(clientIp(req));
  if (!limit.ok) return sendResult(res, rateLimitedResult(limit.retryAfter));
  sendResult(res, await handleRoad(new URL(req.url, 'http://localhost').searchParams));
}
