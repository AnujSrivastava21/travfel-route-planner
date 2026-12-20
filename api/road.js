/** Vercel function: GET /api/road?points=lat,lng;lat,lng;… */
import { handleRoad } from '../lib/handlers.mjs';
import { sendResult } from '../lib/send.mjs';

export default async function handler(req, res) {
  sendResult(res, await handleRoad(new URL(req.url, 'http://localhost').searchParams));
}
