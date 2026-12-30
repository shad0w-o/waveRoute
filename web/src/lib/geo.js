const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Generates an interpolated great-circle arc between two [lng, lat] points.
 */
export function buildGreatCircleArc(fromCoords, toCoords, steps = 48) {
  if (!fromCoords || !toCoords) return null;

  const lon1 = fromCoords[0] * DEG2RAD;
  const lat1 = fromCoords[1] * DEG2RAD;
  const lon2 = toCoords[0] * DEG2RAD;
  const lat2 = toCoords[1] * DEG2RAD;

  const dLat = lat2 - lat1;
  const dLon = lon2 - lon1;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const delta = 2 * Math.asin(Math.min(1, Math.sqrt(a)));

  if (delta < 0.001) return null;

  const coords = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * delta) / Math.sin(delta);
    const B = Math.sin(f * delta) / Math.sin(delta);

    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);

    const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) * RAD2DEG;
    const lon = Math.atan2(y, x) * RAD2DEG;
    coords.push([lon, lat]);
  }

  // Split segments if the line crosses the antimeridian (±180°) to prevent horizontal slash lines.
  const segments = [[]];
  for (let i = 0; i < coords.length; i++) {
    const current = coords[i];
    if (i > 0) {
      const prev = coords[i - 1];
      if (Math.abs(current[0] - prev[0]) > 180) {
        segments.push([]);
      }
    }
    segments[segments.length - 1].push(current);
  }

  return {
    type: 'Feature',
    properties: {},
    geometry:
      segments.length === 1
        ? { type: 'LineString', coordinates: segments[0] }
        : { type: 'MultiLineString', coordinates: segments }
  };
}

export function haversineKm(a, b) {
  const dLat = (b[1] - a[1]) * DEG2RAD;
  const dLon = (b[0] - a[0]) * DEG2RAD;
  const lat1 = a[1] * DEG2RAD;
  const lat2 = b[1] * DEG2RAD;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function findNearestStation(targetStation, stations, excludeIds = new Set()) {
  if (!targetStation || !stations?.length) return null;
  let best = null;
  let bestDist = Infinity;

  for (let i = 0; i < stations.length; i++) {
    const candidate = stations[i];
    if (candidate.id === targetStation.id || excludeIds.has(candidate.id)) continue;
    const d = haversineKm(targetStation.coordinates, candidate.coordinates);
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }
  return best;
}

/**
 * Generates a lightweight GeoJSON polygon approximating Earth's current night side
 * (solar terminator) for a subtle atmospheric overlay on the Night Radar theme.
 */
export function buildNightTerminator(date = new Date()) {
  const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 0));
  const dayOfYear = Math.floor((date - startOfYear) / 86400000);
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60;

  // Approximate solar declination and subsolar longitude
  const declination = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
  const subsolarLon = (12 - utcHours) * 15;
  const tanDec = Math.tan(declination * DEG2RAD);

  const ring = [];
  for (let lon = -180; lon <= 180; lon += 4) {
    const hourAngle = (lon - subsolarLon) * DEG2RAD;
    const lat =
      Math.abs(tanDec) < 0.0001
        ? 0
        : Math.atan(-Math.cos(hourAngle) / tanDec) * RAD2DEG;
    ring.push([lon, Math.max(-85, Math.min(85, lat))]);
  }

  // Close the polygon across the winter pole (night hemisphere)
  const poleLat = declination >= 0 ? -85 : 85;
  ring.push([180, poleLat]);
  ring.push([-180, poleLat]);
  ring.push(ring[0]);

  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [ring]
    }
  };
}
