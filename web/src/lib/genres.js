import {
  FiHeadphones,
  FiRadio,
  FiZap,
  FiWind,
  FiFeather,
  FiDisc,
  FiActivity,
  FiSun,
  FiMoon,
  FiGlobe
} from 'react-icons/fi';

export const GENRES = [
  { id: 'All', label: 'All', icon: FiHeadphones, terms: [] },
  {
    id: 'Pop',
    label: 'Pop',
    icon: FiRadio,
    terms: ['pop', 'top 40', 'top40', 'chart', 'mainstream']
  },
  {
    id: 'Rock',
    label: 'Rock',
    icon: FiZap,
    terms: ['rock', 'alternative', 'punk', 'grunge', 'classic rock']
  },
  {
    id: 'Electronic',
    label: 'Electronic',
    icon: FiActivity,
    terms: ['electronic', 'electronica', 'techno', 'house', 'trance', 'edm', 'synthwave', 'dubstep', 'dnb', 'drum and bass', 'club', 'dance']
  },
  {
    id: 'Jazz',
    label: 'Jazz',
    icon: FiWind,
    terms: ['jazz', 'bossa', 'swing', 'bebop', 'smooth jazz', 'blues', 'soul']
  },
  {
    id: 'Hip-Hop',
    label: 'Hip-Hop',
    icon: FiDisc,
    terms: ['hip hop', 'hip-hop', 'hiphop', 'rap', 'r&b', 'rnb', 'urban', 'trap']
  },
  {
    id: 'Indie',
    label: 'Indie',
    icon: FiZap,
    terms: ['indie', 'indie rock', 'indie pop', 'college']
  },
  {
    id: 'Ambient',
    label: 'Ambient',
    icon: FiMoon,
    terms: ['ambient', 'chill', 'lofi', 'lo-fi', 'downtempo', 'sleep', 'meditation', 'relax']
  },
  {
    id: 'Classical',
    label: 'Classical',
    icon: FiFeather,
    terms: ['classical', 'opera', 'symphony', 'baroque', 'piano', 'orchestra']
  },
  {
    id: 'Metal',
    label: 'Metal',
    icon: FiZap,
    terms: ['metal', 'heavy metal', 'hard rock', 'thrash', 'death metal']
  },
  {
    id: 'Latin',
    label: 'Latin',
    icon: FiSun,
    terms: ['latin', 'salsa', 'reggaeton', 'bachata', 'cumbia', 'latino', 'tropical']
  },
  {
    id: 'Country',
    label: 'Country',
    icon: FiRadio,
    terms: ['country', 'americana', 'bluegrass', 'folk']
  },
  {
    id: 'Reggae',
    label: 'Reggae',
    icon: FiSun,
    terms: ['reggae', 'dub', 'ska', 'dancehall']
  },
  {
    id: 'News',
    label: 'News',
    icon: FiGlobe,
    terms: ['news', 'information', 'current affairs', 'business', 'weather']
  },
  {
    id: 'Talk',
    label: 'Talk',
    icon: FiDisc,
    terms: ['talk', 'podcast', 'debate', 'culture', 'public radio', 'speech', 'comedy', 'sports']
  },
  {
    id: 'Hits',
    label: 'Hits',
    icon: FiSun,
    terms: ['hits', '80s', '90s', '00s', 'oldies', 'retro', 'classic hits']
  }
];

export function stationMatchesGenre(feature, genreId) {
  if (!genreId || genreId === 'All') return true;
  const genre = GENRES.find((g) => g.id === genreId);
  if (!genre) return true;

  const rawTags = feature?.properties?.tags;
  const tagString = Array.isArray(rawTags)
    ? rawTags.join(' ').toLowerCase()
    : typeof rawTags === 'string'
      ? rawTags.toLowerCase()
      : '';

  if (!tagString) return false;
  return genre.terms.some((term) => tagString.includes(term));
}

/**
 * Normalizes raw GeoJSON features into a consistent shape so the UI works
 * seamlessly whether the API sends the enriched payload or legacy payload.
 */
export function normalizeFeature(feature) {
  const props = feature?.properties || {};
  let tags = [];
  if (Array.isArray(props.tags)) {
    tags = props.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean);
  } else if (typeof props.tags === 'string') {
    try {
      const parsed = JSON.parse(props.tags);
      if (Array.isArray(parsed)) {
        tags = parsed.map((t) => String(t).trim().toLowerCase()).filter(Boolean);
      }
    } catch {
      tags = props.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
    }
  }

  const coords = feature?.geometry?.coordinates || [0, 0];
  const country = props.country || '';
  const countryCode = (props.countryCode || props.countrycode || country.slice(0, 2) || 'FM').toUpperCase();

  return {
    id: props.id,
    name: props.name || 'Untitled Station',
    country,
    countryCode,
    state: props.state || '',
    streamUrl: props.streamUrl || '',
    favicon: props.favicon || '',
    bitrate: Number(props.bitrate) || 0,
    codec: (props.codec || '').toUpperCase(),
    clickcount: Number(props.clickcount) || 0,
    language: props.language || '',
    tags,
    coordinates: [Number(coords[0]), Number(coords[1])]
  };
}

export function formatLocation(station) {
  if (!station) return '';
  if (station.state && station.country) return `${station.state}, ${station.country}`;
  return station.country || station.state || 'Unknown location';
}

export function formatSpec(station) {
  if (!station) return '';
  const parts = [];
  if (station.bitrate > 0) parts.push(`${station.bitrate}k`);
  if (station.codec) parts.push(station.codec);
  return parts.join(' ');
}

export function getGenreCounts(features) {
  const counts = { All: features.length };
  for (const genre of GENRES) {
    if (genre.id === 'All') continue;
    let count = 0;
    for (let i = 0; i < features.length; i++) {
      if (stationMatchesGenre(features[i], genre.id)) count++;
    }
    counts[genre.id] = count;
  }
  return counts;
}
