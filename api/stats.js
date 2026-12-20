/** Vercel function: GET /api/stats (cache hit counts). */
import { handleStats } from '../lib/handlers.mjs';
import { sendResult } from '../lib/send.mjs';

export default function handler(req, res) {
  sendResult(res, handleStats());
}
