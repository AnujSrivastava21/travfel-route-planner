/** Vercel function: GET /api/road?points=lat,lng;lat,lng;… */
import { roadController } from '../server/controllers/road.controller.js';
import { toVercel } from '../server/http/vercel.js';

export default toVercel(roadController);
