/**
 * Every address of the API and the controller that answers it, for the local server.
 * To add one: write a controller in controllers/, add it here, and add a file with the same name in api/ for Vercel.
 */
import { alongController } from './controllers/along.controller.js';
import { citiesController } from './controllers/cities.controller.js';
import { placesController } from './controllers/places.controller.js';
import { roadController } from './controllers/road.controller.js';
import { sightsController } from './controllers/sights.controller.js';
import { stationsController } from './controllers/stations.controller.js';
import { statsController } from './controllers/stats.controller.js';
import { transitController } from './controllers/transit.controller.js';
import { translateController } from './controllers/translate.controller.js';

export const ROUTES = {
  '/api/along': alongController,
  '/api/cities': citiesController,
  '/api/places': placesController,
  '/api/road': roadController,
  '/api/routes': transitController,
  '/api/sights': sightsController,
  '/api/stations': stationsController,
  '/api/stats': statsController,
  '/api/translate': translateController,
};
