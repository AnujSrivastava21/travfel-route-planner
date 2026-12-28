/** Vercel function: GET /api/routes?from&to&fromLat&fromLng&toLat&toLng&departAt */
import { transitController } from '../server/controllers/transit.controller.js';
import { toVercel } from '../server/http/vercel.js';

export default toVercel(transitController);
