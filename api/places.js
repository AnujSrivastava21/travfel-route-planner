/** Vercel function: GET /api/places?q=… */
import { handlePlaces } from '../lib/handlers.mjs';
import { sendResult } from '../lib/send.mjs';

export default async function handler(req, res) {
  sendResult(res, await handlePlaces(new URL(req.url, 'http://localhost').searchParams));
}
