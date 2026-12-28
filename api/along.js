/** Vercel function: GET /api/along?kind=petrol|food|hotels|ev&line=<encoded polyline> */
import { alongController } from '../server/controllers/along.controller.js';
import { toVercel } from '../server/http/vercel.js';

export default toVercel(alongController);
