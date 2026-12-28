/** Vercel function: GET /api/stations?city=…&kind=train|bus */
import { stationsController } from '../server/controllers/stations.controller.js';
import { toVercel } from '../server/http/vercel.js';

export default toVercel(stationsController);
