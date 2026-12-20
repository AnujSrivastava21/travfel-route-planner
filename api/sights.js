/** Vercel function: GET /api/sights?q=…&max=… */
import { handleSights } from '../lib/handlers.mjs';
import { sendResult } from '../lib/send.mjs';

export default async function handler(req, res) {
  sendResult(res, await handleSights(new URL(req.url, 'http://localhost').searchParams));
}
