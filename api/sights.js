/** Vercel function: GET /api/sights?q=…&max=… */
import { sightsController } from '../server/controllers/sights.controller.js';
import { toVercel } from '../server/http/vercel.js';

export default toVercel(sightsController);
