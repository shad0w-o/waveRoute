export const MAP_STYLES = {
  dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  light: 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'
};

export function getAccentHex(darkMode) {
  return darkMode ? '#FF5A36' : '#E04322';
}

export function applyStationLayers(map, { features, darkMode, activeId }) {
  if (!map || !features?.length) return;

  const accent = getAccentHex(darkMode);
  const idleDot = darkMode ? '#E2E8F0' : '#252B36';
  const strokeColor = darkMode ? '#0B0D10' : '#F2EFE9';

  const collection = {
    type: 'FeatureCollection',
    features
  };

  if (!map.getSource('stations')) {
    map.addSource('stations', {
      type: 'geojson',
      data: collection,
      promoteId: 'id'
    });
  } else {
    map.getSource('stations').setData(collection);
  }

  // Signal Route Arc source/layer
  if (!map.getSource('route-arc')) {
    map.addSource('route-arc', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] }
    });
  }

  if (!map.getLayer('route-arc-glow')) {
    map.addLayer({
      id: 'route-arc-glow',
      type: 'line',
      source: 'route-arc',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': accent,
        'line-width': 6,
        'line-opacity': 0.22,
        'line-blur': 4
      }
    });
  }

  if (!map.getLayer('route-arc-line')) {
    map.addLayer({
      id: 'route-arc-line',
      type: 'line',
      source: 'route-arc',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': accent,
        'line-width': 2,
        'line-opacity': 0.85,
        'line-dasharray': [2, 1.5]
      }
    });
  }

  if (!map.getLayer('station-aura')) {
    map.addLayer({
      id: 'station-aura',
      type: 'circle',
      source: 'stations',
      paint: {
        'circle-radius': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          16,
          ['boolean', ['feature-state', 'hovered'], false],
          11,
          0
        ],
        'circle-color': accent,
        'circle-opacity': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          0.26,
          ['boolean', ['feature-state', 'hovered'], false],
          0.2,
          0
        ],
        'circle-blur': 0.45
      }
    });
  }

  if (!map.getLayer('station-points')) {
    map.addLayer({
      id: 'station-points',
      type: 'circle',
      source: 'stations',
      paint: {
        'circle-radius': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          6.5,
          ['boolean', ['feature-state', 'hovered'], false],
          5.2,
          3.0
        ],
        'circle-color': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          accent,
          ['boolean', ['feature-state', 'hovered'], false],
          accent,
          idleDot
        ],
        'circle-opacity': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          1,
          ['boolean', ['feature-state', 'hovered'], false],
          1,
          0.82
        ],
        'circle-stroke-width': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          2,
          ['boolean', ['feature-state', 'hovered'], false],
          1.4,
          0.8
        ],
        'circle-stroke-color': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          '#ffffff',
          strokeColor
        ]
      }
    });
  }

  if (activeId) {
    map.setFeatureState({ source: 'stations', id: activeId }, { selected: true });
  }
}

export function applyGenreVisibility(map, genreId) {
  if (!map?.getLayer('station-points') || !map?.getLayer('station-aura')) return;
  const filter = !genreId || genreId === 'All' ? null : ['in', genreId, ['get', '_g']];
  map.setFilter('station-points', filter);
  map.setFilter('station-aura', filter);
}

export function setRouteArc(map, arcFeature) {
  const source = map?.getSource('route-arc');
  if (!source) return;
  source.setData(
    arcFeature
      ? { type: 'FeatureCollection', features: [arcFeature] }
      : { type: 'FeatureCollection', features: [] }
  );
}
