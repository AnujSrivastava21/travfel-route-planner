/** Vercel function: GET /api/routes. Same logic as the local server. */
import { handleRoutes } from '../lib/handlers.mjs';
import { sendResult } from '../lib/send.mjs';

export default async function handler(req, res) {
  sendResult(res, await handleRoutes(new URL(req.url, 'http://localhost').searchParams));
}
