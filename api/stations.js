/** Vercel function: GET /api/stations?city=…&kind=train|bus */
import { handleStations } from '../lib/handlers.mjs';
import { sendResult } from '../lib/send.mjs';

export default async function handler(req, res) {
  sendResult(res, await handleStations(new URL(req.url, 'http://localhost').searchParams));
}
