/** Vercel function: GET /api/translate?to=hi&q=…&q=… */
import { translateController } from '../server/controllers/translate.controller.js';
import { toVercel } from '../server/http/vercel.js';

export default toVercel(translateController);
