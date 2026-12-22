/** Vercel function: GET /api/translate?to=zh-CN&q=…&q=… */
import { handleTranslate } from '../lib/translate.mjs';
import { sendResult } from '../lib/send.mjs';
import { rateLimit, clientIp, rateLimitedResult } from '../lib/rateLimit.mjs';

export default async function handler(req, res) {
  const limit = rateLimit(clientIp(req));
  if (!limit.ok) return sendResult(res, rateLimitedResult(limit.retryAfter));
  sendResult(res, await handleTranslate(new URL(req.url, 'http://localhost').searchParams));
}
