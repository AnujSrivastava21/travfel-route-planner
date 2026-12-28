/** Vercel function: GET /api/along?kind=petrol|food|hotels|ev&line=<encoded polyline> */
import { handleAlong } from '../lib/handlers.mjs';
import { sendResult } from '../lib/send.mjs';
import { rateLimit, clientIp, rateLimitedResult } from '../lib/rateLimit.mjs';

export default async function handler(req, res) {
  const limit = rateLimit(clientIp(req));
  if (!limit.ok) return sendResult(res, rateLimitedResult(limit.retryAfter));
  sendResult(res, await handleAlong(new URL(req.url, 'http://localhost').searchParams));
}
