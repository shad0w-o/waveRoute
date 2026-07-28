const express = require('express');
const app = express();
const cors = require('cors');
const compression = require('compression');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const NodeCache = require('node-cache');
const myCache = new NodeCache({ stdTTL: 0 });

const fetchStations = require('./stations');

/* Heroku sits behind a reverse proxy. without this, express-rate-limit sees the proxy's IP for every request and lumps all users into one shared bucket. */
app.set('trust proxy', 1);

app.use(helmet());
app.use(compression());
app.use(cors({ origin: process.env.FRONTEND_URL }));

const stationsLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    limit: 30,           // 30 requests per IP per minute
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again shortly.' }
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
});

const CACHE_KEY = "stationsData";
const REFRESH_INTERVAL = 24 * 60 * 60 * 1000;
let lastRefresh = 0;
let refreshing = false;
let stationFetchPromise = null;

app.get('/getStations', stationsLimiter, async (req, res) => {
    try {
        const cachedData = myCache.get(CACHE_KEY);
        if (cachedData) {
            if (Date.now() - lastRefresh > REFRESH_INTERVAL && !refreshing) {
                refreshStations();
            }
            return res.json(cachedData);
        }

        const stationsData = await fetchStationsOnce();
        if (stationsData != null) {
            return res.json(stationsData);
        } else {
            throw new Error("radio-browser api server error");
        }

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch stations' });
    }
});

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

async function fetchStationsOnce() {
    // Also covers the case where a background refresh is already running —
    // reuse that same in-flight promise instead of firing a second request.
    if (stationFetchPromise) {
        return stationFetchPromise;
    }

    refreshing = true;
    stationFetchPromise = fetchStations()
        .then((stationsData) => {
            if (stationsData) {
                myCache.set(CACHE_KEY, stationsData);
                lastRefresh = Date.now();
            }
            return stationsData;
        })
        .finally(() => {
            stationFetchPromise = null;
            refreshing = false;
        });

    return stationFetchPromise;
}

async function refreshStations() {
    if (refreshing) return;
    try {
        await fetchStationsOnce();
        console.log("CACHE REFRESHED SUCCESSFULLY");
    } catch (err) {
        console.error("Background refresh failed:", err.message);
    }
}

(async () => {
    if (!myCache.get(CACHE_KEY)) {
        await refreshStations();
    }

    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
})();