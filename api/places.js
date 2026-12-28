/** Vercel function: GET /api/places?q=… */
import { placesController } from '../server/controllers/places.controller.js';
import { toVercel } from '../server/http/vercel.js';

export default toVercel(placesController);
