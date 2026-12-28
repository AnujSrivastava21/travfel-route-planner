/** Vercel function: GET /api/stats (cache hit counts) */
import { statsController } from '../server/controllers/stats.controller.js';
import { toVercel } from '../server/http/vercel.js';

export default toVercel(statsController, { limited: false });
