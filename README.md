# waveRoute

Interactive 2D world map plotting 5,000+ live radio stations as points. Click any dot to listen, search by station, country, or genre, or jump somewhere random.

## What's Inside

- **Live World Map:** Browse 5,000+ radio stations plotted across the globe with dark and light map themes.
- **Instant Streaming:** Click any station marker (or preview on mobile) to start streaming with live/tuning/offline status and volume controls.
- **Search (`/` or `⌘K`):** Find stations by name or city, zoom the map straight to a country, or filter by genre.
- **Genre Filters & Surprise Mode:** Narrow stations across 16 genres or hit **Surprise** (`R`) to fly to a random station with a signal arc.
- **Keyboard Shortcuts:** `Space` play/pause, `/` search, `R` random station, `←`/`→` prev/next, `M` mute.

## Tech Stack

**Frontend (`web/`)**
- React, Vite
- MapLibre GL JS

**Backend (`api/`)**
- Node.js, Express

## Project Structure

```
waveRoute/
├── api/     Backend server — fetches, caches, and serves station GeoJSON
└── web/     Frontend — MapLibre map, search palette, genre bar, and audio tuner
```

## Running Locally

The `api/` and `web/` folders are independent — run them in separate terminals.

**Backend**
```bash
git clone https://github.com/shad0w-o/waveRoute.git
cd waveRoute/api
npm install
node app.js
# runs on http://localhost:3000 by default
```

**Frontend**
```bash
cd waveRoute/web
npm install
npm run dev
```

By default in dev, the frontend connects to `http://localhost:3000`. Set `VITE_API_URL` in `web/` to point it elsewhere.

## Credits

- [MapLibre](https://maplibre.org/) — map rendering engine
- [Radio Browser](https://www.radio-browser.info/) — station directory and stream URLs
