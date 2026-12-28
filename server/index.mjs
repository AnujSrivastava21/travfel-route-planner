/**
 * Local development server for the live route API. It runs the same handlers as the Vercel functions in api/.
 *
 * Run:  npm run server   (put your keys in .env first; see .env.example)
 * The Vite dev server forwards /api requests here, so keep both running: npm run server, then npm run dev.
 * Uses only Node built-ins (Node 18+).
 */
import http from 'node:http';
import { handleRoutes, handlePlaces, handleStations, handleSights, handleAlong, handleRoad, handleStats } from '../lib/handlers.mjs';
import { KEYS } from '../lib/google.mjs';
import { rateLimit, clientIp, rateLimitedResult } from '../lib/rateLimit.mjs';
import { handleTranslate } from '../lib/translate.mjs';

const PORT = Number(process.env.PORT) || 8787;
const ROUTES = {
  '/api/routes': handleRoutes,
  '/api/places': handlePlaces,
  '/api/stations': handleStations,
  '/api/sights': handleSights,
  '/api/along': handleAlong,
  '/api/road': handleRoad,
  '/api/stats': handleStats,
  '/api/translate': handleTranslate,
};

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const limit = rateLimit(clientIp(req));
  if (!limit.ok) {
    const r = rateLimitedResult(limit.retryAfter);
    res.writeHead(r.status, { 'Content-Type': 'application/json', ...r.headers });
    return res.end(JSON.stringify(r.body));
  }
  const handler = ROUTES[url.pathname];
  if (!handler) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: 'Not found' }));
  }
  try {
    const result = await handler(url.searchParams);
    res.writeHead(result.status, { 'Content-Type': 'application/json', ...result.headers });
    res.end(JSON.stringify(result.body));
  } catch (err) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err.message }));
  }
});

server.listen(PORT, () => {
  console.log(`Live route server on http://localhost:${PORT}`);
  if (!KEYS.routes) console.log('Warning: no Google key set. Add GOOGLE_MAPS_API_KEY to .env, then restart.');
});
