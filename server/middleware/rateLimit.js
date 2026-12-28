/**
 * Rate limiter: stops one client from making too many API calls, which would run up the Google bill.
 *  - Fixed window of one minute per client IP.
 *  - The limit is RATE_LIMIT_PER_MIN in .env (default 60 requests a minute).
 *  - Over the limit the API answers 429 Too Many Requests with a Retry-After header.
 *
 * On Vercel each function instance keeps its own count, so the limit is per instance. It still stops a
 * single client from hammering the API, which is the main risk here.
 */
import { RATE_LIMIT_PER_MIN } from '../config/env.js';

const WINDOW_MS = 60_000;
const counts = new Map(); // ip → { count, resetAt }

/** The client's address: the first address in X-Forwarded-For (set by Vercel and proxies), else the socket's. */
export function clientIp(req) {
  const forwarded = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.socket?.remoteAddress || 'unknown';
}

/** Counts one request for this IP. Returns { ok: true } or { ok: false, retryAfter } in seconds. */
export function rateLimit(ip, now = Date.now()) {
  // Forget expired windows now and then so the map cannot grow without limit.
  if (counts.size > 10_000) {
    for (const [key, entry] of counts) if (entry.resetAt <= now) counts.delete(key);
  }
  const entry = counts.get(ip);
  if (!entry || entry.resetAt <= now) {
    counts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true };
  }
  entry.count += 1;
  if (entry.count > RATE_LIMIT_PER_MIN) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { ok: true };
}

/** The response sent when a client is over the limit, in the same shape the handlers return. */
export function rateLimitedResult(retryAfter) {
  return {
    status: 429,
    body: { error: 'Too many requests. Please wait a minute and try again.' },
    headers: { 'Retry-After': String(retryAfter) },
  };
}
