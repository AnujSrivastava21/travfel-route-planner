/** Vercel function: GET /api/cities?q=… */
import { citiesController } from '../server/controllers/cities.controller.js';
import { toVercel } from '../server/http/vercel.js';

export default toVercel(citiesController);
