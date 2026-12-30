const axios = require('axios');
const iso1A2Code = require('@rapideditor/country-coder').iso1A2Code;

const RADIO_BROWSER_SERVERS = [
    "https://de1.api.radio-browser.info",
    "https://fr1.api.radio-browser.info",
    "https://nl1.api.radio-browser.info"
];

const fetchStations = async () => {
    const headers = {
        'User-Agent': 'waveRoute/1.0',
        'Content-Type': 'application/json'
    };

    for (const server_url of RADIO_BROWSER_SERVERS) {
        try {
            const stationsData = await axios.get(
                `${server_url}/json/stations/search?limit=6000&hidebroken=true&has_geo_info=true&order=clickcount&reverse=true`,
                { headers, timeout: 20000 }
            );
            if (Array.isArray(stationsData.data) && stationsData.data.length > 0) {
                return convertGeoJSON(stationsData.data);
            }
        } catch (error) {
            console.error(`Fetch error from ${server_url}:`, error.message);
        }
    }

    return null;
}

const convertGeoJSON = (allStations) => {
    const features = [];

    for (const station of allStations) {
        if (validateStation(station)) {
            features.push({
                type: 'Feature',
                geometry: {
                    type: 'Point',
                    coordinates: [parseFloat(station.geo_long), parseFloat(station.geo_lat)]
                },
                properties: {
                    id: station.stationuuid,
                    name: typeof station.name === 'string'
                        ? station.name.replace(/\s+/g, ' ').trim()
                        : 'Untitled Station',
                    country: station.country || '',
                    countryCode: station.countrycode || '',
                    state: station.state || '',
                    streamUrl: station.url_resolved || station.url,
                    favicon: typeof station.favicon === 'string' && /^https?:\/\//i.test(station.favicon)
                        ? station.favicon
                        : '',
                    bitrate: Number.isFinite(Number(station.bitrate)) ? Number(station.bitrate) : 0,
                    codec: typeof station.codec === 'string' ? station.codec.trim().toUpperCase() : '',
                    clickcount: Number.isFinite(Number(station.clickcount)) ? Number(station.clickcount) : 0,
                    language: typeof station.language === 'string' ? station.language.trim() : '',
                    tags: station.tags && typeof station.tags === 'string'
                        ? station.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean)
                        : []
                }
            })
        }
    }

    const GeoJSON = {
        type: 'geojson',
        data: {
            type: 'FeatureCollection',
            features: features
        }
    }

    return GeoJSON;
}

const validateStation = (station) => {
    let longitude = parseFloat(station.geo_long);
    let latitude = parseFloat(station.geo_lat);

    if (isNaN(longitude) || isNaN(latitude)) return false;
    if (longitude === 0 && latitude === 0) return false;

    try {
        let detectedCountry = iso1A2Code([longitude, latitude]);
        if (!detectedCountry) return false;
        if (detectedCountry !== station.countrycode && station.countrycode) return false;
    } catch (error) {
        return false;
    }

    return true;
}

module.exports = fetchStations;