/** Vercel function: GET /api/sights?q=…&max=… */
import { handleSights } from '../lib/handlers.mjs';
import { sendResult } from '../lib/send.mjs';
import { rateLimit, clientIp, rateLimitedResult } from '../lib/rateLimit.mjs';

export default async function handler(req, res) {
  const limit = rateLimit(clientIp(req));
  if (!limit.ok) return sendResult(res, rateLimitedResult(limit.retryAfter));
  sendResult(res, await handleSights(new URL(req.url, 'http://localhost').searchParams));
}
