# Travel Route Planner (India)

A map-based planner for train and bus travel in India. It shows live transit routes, estimated or real fares, stations and bus stands, and a road estimate, with a timeline for each option.

## Features

- Live transit routes from Google Routes API, with fares where Google gives them
- Bus fares estimated from distance (clearly marked as estimates)
- Filter by All, Train or Bus, sort by fastest, cheapest or fewest changes (API)
- Animated journey on the map, with play, pause and speed controls
- Stop-by-stop reveal of each timeline
- Hover a route to see its stations and stops; focus mode shows only that route
- Saved trips with notes, price history per route, and offline use of saved results
- Light and dark themes, reduce-motion setting, optional sound and vibration

## Quick start

Requirements: Node.js 18 or newer.

```bash
npm install
cp .env.example .env      # then paste your keys into .env
npm run server            # API on http://localhost:8787 (keep it running)
npm run dev               # app on http://localhost:5173 (in a second terminal)
```

Keys are read from `.env` (see `.env.example`). Never commit `.env`.

## Deploy to Vercel

1. Push this project to GitHub (`.env` is ignored, so keys stay out of the repository).
2. In Vercel, choose **Add New → Project** and import the repository. The framework is detected as Vite.
3. In **Project Settings → Environment Variables**, add:
   - `GOOGLE_MAPS_API_KEY`: Routes API and Geocoding API must be enabled for it
   - `PLACES_API_KEY`: Places API (New) must be enabled for it
   - `BUS_FARE_PER_KM` (optional, default 1.2)
4. Deploy. The app is served from Vercel, and the API runs as functions in `api/`.

## Project structure

```
api/                 Vercel functions: /api/routes, /api/places, /api/stations, /api/stats
lib/
  google.mjs         Google Routes, Geocoding and Places calls, filters, departure buckets
  handlers.mjs       Request handlers shared by the local server and Vercel
  cache.mjs          In-memory cache: expiry, least-recently-used removal, shared requests
  send.mjs           Writes a result to a Vercel response
server/index.mjs     Local development server (same handlers as api/)
src/
  App.jsx            Main app state and layout
  components/        Map, search, route list, saved trips, theme and styles
  services/          Browser client for the API
  utils/             Time, distance, polyline and feedback helpers
  data/              Famous places, towns on the way, photos and their credits
  redesign.css       The look beside the map; landing.css is the front page, mobile.css is for phones
```

## API

| Endpoint | Purpose |
|---|---|
| `GET /api/routes?from&to&fromLat&fromLng&toLat&toLng&departAt` | Transit options and road estimate. Optional: `modes=train,bus`, `maxChanges=1`, `sort=fastest\|cheapest\|fewest` |
| `GET /api/places?q=Delhi` | Find any place in India |
| `GET /api/stations?city=Gaya&kind=train\|bus` | First railway station or bus stand in a city |
| `GET /api/along?kind=petrol\|food\|hotels\|ev&line=…` | Places near one part of a route (an encoded polyline) |
| `GET /api/stats` | Cache hit counts |

Responses include an `X-Cache` header: `HIT`, `MISS` or `SHARED`.

## Photos

City and place photos are free photos from Wikimedia Commons. The names of the photographers and the licences are in `src/data/photos.js`, and the app shows them under **Photo credits**. Keep a credit for every photo: the licences ask for it.

## Notes

- Bus fares are estimates. Google does not give fares for most Indian bus routes.
- Each Vercel function instance keeps its own cache. Results are still cached for repeat searches on that instance.
- Google charges per request. Set budget alerts and daily quotas on your keys in Google Cloud Console.
- IRCTC and RedBus have no open public APIs, so their live data is not included.
