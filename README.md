# How Can I Go? Trip planner for India

Choose From and To, see the road on the map, add stops, and find petrol, food, hotels and EV charging on the way. Works on computers and phones, in 12 languages, in a light and a dark theme.

## Start it on your computer

You need Node.js 22.9 or newer.

```bash
npm install
cp .env.example .env      # then put your keys into .env
npm run server            # terminal 1: the API, http://localhost:8787
npm run dev               # terminal 2: the app, http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | The app. Changes in `src/` show at once |
| `npm run server` | The API. **Restart it after a change in `server/`** |
| `npm test` | Checks the most important rules (about a second, never calls Google) |
| `npm run build` | Makes the finished app in `dist/` |

## Where do I change what?

The style of a card is always beside the card and has the same name: `TripTotals.jsx` → `TripTotals.css`.

| I want to change… | File |
|---|---|
| **A colour, in the light theme** | `src/styles/themes/light.css` |
| **A colour, in the dark theme** | `src/styles/themes/dark.css` |
| Fonts | `src/styles/base.css` (and the font link in `index.html`) |
| Words, in any language | `src/i18n/locales/en.js`, `hi.js`, … |
| **Logo** (size: `--logo-height`) | `src/shared/components/Logo` |
| Logo pictures, tab icon, phone icon | `public/logo.svg`, `logo-dark.svg`, `favicon.svg`, `apple-touch-icon.png`, `icon-*.png` |
| Name in the browser tab | `<title>` in `index.html` |
| Search card (size, Search button) | `src/features/search/SearchCard` |
| Photos on it | `src/features/search/CityHeader` (how fast they change: `useSlideshow.js`) |
| Headline that changes | `src/features/search/CityTitle` (how fast: `EVERY_MS`), words: `cardTitle` to `cardTitle4` in `src/i18n/locales` |
| From and To boxes, list of cities | `src/features/search/CityInput` (how soon Google is asked: `useCitySearch.js`) |
| Big km and time | `src/features/trip/TripTotals` |
| List of cities of the trip | `src/features/trip/TripRows` |
| Times: when you leave, reach and how long you stay | `src/features/clock` (the rules are in `tripClock.js`) |
| Nearest station, airport, bus stand | `src/data/reach/cities.js` for one city, `stations.js` and `airports.js` for all. How it looks: `src/features/how-to-reach` |
| What is ticked on the first visit | `FIRST_VISIT` in `src/features/how-to-reach/reachModes.js` |
| The card at the bottom | The road: `src/features/trip-line/TripLine.jsx`. Stations, airports, bus stands: `ModeLines.jsx` |
| The flight: speed, height of the jump | `src/features/map/flyPlane.js` (`FLIGHT_MS`, `JUMP`), the curve: `HEIGHT` in `src/shared/lib/arc.js` |
| The switch "Time" | `src/features/clock/TimeSwitch.jsx`, `ShowTime.jsx` |
| Permits: which states, rules, links | `src/data/permits.js`. How it looks: `src/features/permits` |
| Places under a city | `src/features/trip/RowPlaces` |
| "Add a stop" and its results | `src/features/trip/AddStop`, `StopResult` |
| Plan, Share, Compare buttons | `src/features/trip/TripActions` |
| Logo and address at the bottom of the downloaded plan | `src/features/itinerary/PlanSignature` |
| The plan: window, picture and its map | `src/features/itinerary` (`Itinerary`, `ItineraryWindow`, `drawPlanMap.js`) |
| Position and size of the trip card, order of its parts on phones | `src/features/trip/TripSheet.css` |
| Card at the bottom of the map | `src/features/trip-line/TripLine` |
| Petrol, Food, Hotels, EV buttons | `src/features/nearby/NearbyButtons` |
| List of petrol pumps, food… | `src/features/nearby/NearbyList` |
| Map, zoom buttons | `src/features/map/RouteMap`, and `src/config/map.js` for the start position |
| Pins and labels on the map | `src/features/map/mapIcons.js` and `pins.css` |
| Recent plans | `src/features/recent-plans/RecentPlans` (rules like "at most 5" are in `recentPlans.js`) |
| Language, theme and ? buttons | `src/features/top-bar/TopBar` |
| Compare window, welcome tour, photo credits | `src/features/compare`, `tour`, `photo-credits` |
| Famous places and their photos | `src/data/famousPlaces.js`, `photos.js`, pictures in `src/assets/places` |
| Which cards are on the screen | `src/app/App.jsx` |
| What the app asks the API | `src/services/` |
| What the API asks Google | `server/services/google/` |
| Request limit, bus fare, port | `.env` (all names are in `server/config/env.js`) |

## Folders

```
src/                     THE APP
  main.jsx               Starts the app
  app/                   The screen: puts the cards together, and holds the trip
    App.jsx
    hooks/               useTrip (from, to, stops), useRoad (the road), useChosenPlace, useKnownPlaces
  features/              One folder per part of the screen, with its cards, styles and logic
    search/  trip/  clock/  how-to-reach/  permits/  itinerary/  trip-line/  nearby/  map/  recent-plans/
    famous-places/  compare/  tour/  top-bar/  photo-credits/
  shared/                Used by several features
    components/          Icon, Toast, OfflineNote, ErrorBoundary
    hooks/               useTheme, useOnline, useToast
    lib/                 Distances, formats, share link, storage
  services/              Every call to the API, one file per subject
  config/                Map settings, screen sizes, names in the browser's storage
  i18n/                  Languages, one file each in locales/
  styles/                Themes (light.css, dark.css), fonts, shared movements
  data/                  Famous places, towns, photos and their credits
  assets/                Pictures

server/                  THE API
  index.js               The local server
  routes.js              Every address and the controller that answers it
  controllers/           Reads and checks a request, and answers it. One file per address
  services/google/       The calls to Google
  services/cache/        Remembers answers, so Google is asked (and paid) less often
  middleware/            The limit of requests per minute
  http/  utils/          Answers, units, times
  config/env.js          Reads .env

api/                     The same addresses for Vercel. Each file only points to its controller
tests/                   npm test
```

`@/` in an import means `src/`: `@/shared/components/Icon.jsx` is `src/shared/components/Icon.jsx`.

## How to…

**Change a colour.** Open `light.css`, change the value beside its name, and save. Do the same in `dark.css`. A card uses the name, for example `background: var(--paper)`.

**Add a card.** Make `MyCard.jsx` and `MyCard.css` in a folder of `src/features`, write `import './MyCard.css'` in the first, and put `<MyCard />` into `src/app/App.jsx`. Use the colour names of the themes, and it works in light and dark.

**Add an API address.** 1. A controller in `server/controllers/`. 2. A line in `server/routes.js`. 3. A file with the same name in `api/` (copy `api/road.js`). 4. A function in `src/services/` for the app. `npm test` tells you when step 2 or 3 is missing.

**Add a language.** Copy `src/i18n/locales/en.js`, translate it, and add it twice in `src/i18n/languages.js`.

Screen sizes: phones are up to 860px, and the trip line has its own card from 1000px. The numbers are in the `@media` lines of the style files and in `src/config/screen.js`.

## API

| Address | Answer |
|---|---|
| `GET /api/road?points=lat,lng;lat,lng` | The road through 2 to 27 points: km, time and line. `&alternatives=1` gives up to 3 routes, with tolls |
| `GET /api/cities?q=Agr` | Cities that begin with these letters, with their state: the list under From and To |
| `GET /api/places?q=Delhi` | One place in India, with its position. `&id=…` for a city from `/api/cities` |
| `GET /api/sights?q=Agra&max=5` | Places for a search text. `&famous=1` for sights |
| `GET /api/along?kind=petrol\|food\|hotels\|ev&line=…` | Places near a part of the road |
| `GET /api/translate?to=zh&q=…` | Translated texts |
| `GET /api/stats` | How often the cache helped |
| `GET /api/routes`, `GET /api/stations` | Trains and buses. They work, but the app does not use them now |

Answers have an `X-Cache` header: `HIT`, `MISS` or `SHARED`.

## Put it online with Vercel

1. Push the project to GitHub. `.env` is ignored, so your keys stay on your computer.
2. In Vercel: **Add New → Project**, and import it. Vite is found by itself.
3. **Project Settings → Environment Variables**: `GOOGLE_MAPS_API_KEY` (Routes API and Geocoding API) and `PLACES_API_KEY` (Places API New).
4. Deploy.

Google charges per request. Set a budget alert and daily limits for your keys in the Google Cloud Console.

## Photos

The photos are free photos from Wikimedia Commons. Names and licences are in `src/data/photos.js`, and the app shows them under **Photo credits**. Keep a credit for every photo: the licences ask for it.
