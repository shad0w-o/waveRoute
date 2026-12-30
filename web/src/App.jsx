import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

import {
  GENRES,
  getGenreCounts,
  normalizeFeature,
  stationMatchesGenre
} from './lib/genres.js';
import { buildGreatCircleArc, findNearestStation } from './lib/geo.js';
import {
  MAP_STYLES,
  applyGenreVisibility,
  applyStationLayers,
  setRouteArc
} from './lib/mapLayers.js';
import { useAudioPlayer } from './hooks/useAudioPlayer.js';
import { useKeyboardNav } from './hooks/useKeyboardNav.js';

import { TopBar } from './components/TopBar.jsx';
import { GenreRibbon } from './components/GenreRibbon.jsx';
import { TunerDock } from './components/TunerDock.jsx';
import { SearchPalette } from './components/SearchPalette.jsx';
import { AboutPopover } from './components/AboutPopover.jsx';
import { StationTooltip } from './components/StationTooltip.jsx';
import { MobileStationSheet } from './components/MobileStationSheet.jsx';

const API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3000' : '');

export default function App() {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const pulseMarkerRef = useRef(null);
  const pulseElRef = useRef(null);
  const selectedFeatureIdRef = useRef(null);
  const hoveredFeatureIdRef = useRef(null);
  const arcTimerRef = useRef(null);
  const failedIdsRef = useRef(new Set());
  const isFirstThemeRun = useRef(true);

  const [darkMode, setDarkMode] = useState(true);
  const [isThemeSwitching, setIsThemeSwitching] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState('All');

  const [rawFeatures, setRawFeatures] = useState([]);
  const [isLoadingStations, setIsLoadingStations] = useState(true);
  const [stationsError, setStationsError] = useState('');

  const [searchOpen, setSearchOpen] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState(null); // null | 'about'
  const [hoverInfo, setHoverInfo] = useState(null);
  const [mobilePreview, setMobilePreview] = useState(null);

  const {
    status,
    errorReason,
    volume,
    isMuted,
    currentStation,
    startStream,
    togglePlayPause,
    setAudioVolume,
    toggleMute
  } = useAudioPlayer();

  // Enrich GeoJSON features once with precomputed `_g` genre buckets for instant GPU filtering
  const { enrichedFeatures, stations, stationsById, genreCounts } = useMemo(() => {
    const featList = [];
    const normList = [];
    const byId = new Map();

    for (let i = 0; i < rawFeatures.length; i++) {
      const f = rawFeatures[i];
      const matchingGenres = [];
      for (let g = 1; g < GENRES.length; g++) {
        if (stationMatchesGenre(f, GENRES[g].id)) {
          matchingGenres.push(GENRES[g].id);
        }
      }

      featList.push({
        ...f,
        properties: {
          ...f.properties,
          _g: matchingGenres
        }
      });

      const norm = normalizeFeature(f);
      normList.push(norm);
      if (norm.id) byId.set(norm.id, norm);
    }

    return {
      enrichedFeatures: featList,
      stations: normList,
      stationsById: byId,
      genreCounts: getGenreCounts(rawFeatures)
    };
  }, [rawFeatures]);

  const filteredStations = useMemo(() => {
    if (selectedGenre === 'All') return stations;
    const matchIds = new Set();
    for (let i = 0; i < enrichedFeatures.length; i++) {
      const f = enrichedFeatures[i];
      if (f.properties._g.includes(selectedGenre)) matchIds.add(f.properties.id);
    }
    return stations.filter((s) => matchIds.has(s.id));
  }, [enrichedFeatures, selectedGenre, stations]);

  // Refs for stable MapLibre event listeners
  const latestRef = useRef({});
  useEffect(() => {
    latestRef.current = {
      enrichedFeatures,
      stationsById,
      darkMode,
      selectedGenre,
      currentStation,
      startStream
    };
  });

  // Track failed stations so "Try nearby" avoids dead loops
  useEffect(() => {
    if (status === 'error' && currentStation?.id) {
      failedIdsRef.current.add(currentStation.id);
    }
  }, [currentStation, status]);

  const fetchStations = useCallback(async () => {
    setIsLoadingStations(true);
    setStationsError('');
    try {
      const response = await fetch(`${API_BASE}/getStations`);
      if (!response.ok) {
        throw new Error(`Stations request failed (${response.status})`);
      }
      const payload = await response.json();
      setRawFeatures(payload?.data?.features || []);
    } catch (err) {
      console.error(err);
      const isNetworkErr = err instanceof TypeError;
      setStationsError(
        isNetworkErr
          ? `Cannot reach API (${API_BASE || window.location.origin}) — is api/app.js running?`
          : 'Could not load stations'
      );
    } finally {
      setIsLoadingStations(false);
    }
  }, []);

  useEffect(() => {
    fetchStations();
  }, [fetchStations]);

  const highlightStationOnMap = useCallback((stationId) => {
    const map = mapRef.current;
    if (!map || !map.getSource('stations')) return;

    if (selectedFeatureIdRef.current && selectedFeatureIdRef.current !== stationId) {
      try {
        map.setFeatureState({ source: 'stations', id: selectedFeatureIdRef.current }, { selected: false });
      } catch {
        // Ignore stale feature id after source rebuild
      }
    }

    if (stationId) {
      try {
        map.setFeatureState({ source: 'stations', id: stationId }, { selected: true });
      } catch {
        // Ignore if id not in source yet
      }
    }
    selectedFeatureIdRef.current = stationId || null;
  }, []);

  const tuneToStation = useCallback(
    (station, { fly = false, showArc = false } = {}) => {
      if (!station) return;
      const map = mapRef.current;
      const previous = latestRef.current.currentStation;

      setMobilePreview(null);
      highlightStationOnMap(station.id);
      startStream(station);

      if (map) {
        if (showArc && previous && previous.id !== station.id) {
          const arc = buildGreatCircleArc(previous.coordinates, station.coordinates);
          setRouteArc(map, arc);
          if (arcTimerRef.current) clearTimeout(arcTimerRef.current);
          arcTimerRef.current = setTimeout(() => {
            setRouteArc(mapRef.current, null);
          }, 3200);
        }

        if (fly) {
          map.flyTo({
            center: station.coordinates,
            zoom: Math.max(map.getZoom(), window.innerWidth < 768 ? 3.2 : 3.8),
            speed: 1.05,
            curve: 1.35,
            essential: true
          });
        }
      }
    },
    [highlightStationOnMap, startStream]
  );

  // Store latest tuneToStation in ref so MapLibre click handler never needs rebinding
  const tuneRef = useRef(tuneToStation);
  useEffect(() => {
    tuneRef.current = tuneToStation;
  }, [tuneToStation]);

  // Create MapLibre map once
  useEffect(() => {
    const isMobile = window.innerWidth < 768;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLES.dark,
      center: [12, 22],
      zoom: isMobile ? 1.15 : 1.55,
      minZoom: 0.7,
      maxZoom: 12,
      renderWorldCopies: false,
      attributionControl: false,
      pitchWithRotate: false,
      dragRotate: false
    });

    map.touchZoomRotate.disableRotation();
    map.dragRotate.disable();
    map.keyboard.disableRotation();

    const clearHover = () => {
      if (hoveredFeatureIdRef.current && map.getSource('stations')) {
        try {
          map.setFeatureState({ source: 'stations', id: hoveredFeatureIdRef.current }, { hovered: false });
        } catch {
          // Ignore stale id
        }
      }
      hoveredFeatureIdRef.current = null;
      map.getCanvas().style.cursor = '';
      setHoverInfo(null);
    };

    const handleMouseMove = (e) => {
      const feature = e.features?.[0];
      if (!feature) {
        clearHover();
        return;
      }
      const id = feature.properties?.id;
      const station = latestRef.current.stationsById.get(id);
      if (!station) return;

      map.getCanvas().style.cursor = 'pointer';

      if (hoveredFeatureIdRef.current !== id) {
        if (hoveredFeatureIdRef.current && map.getSource('stations')) {
          try {
            map.setFeatureState({ source: 'stations', id: hoveredFeatureIdRef.current }, { hovered: false });
          } catch {
            // Ignore stale id
          }
        }
        hoveredFeatureIdRef.current = id;
        try {
          map.setFeatureState({ source: 'stations', id }, { hovered: true });
        } catch {
          // Ignore stale id
        }
      }

      setHoverInfo({
        station,
        x: e.point.x,
        y: e.point.y
      });
    };

    const handleClick = (e) => {
      const feature = e.features?.[0];
      if (!feature) return;
      const id = feature.properties?.id;
      const station = latestRef.current.stationsById.get(id);
      if (!station) return;

      const isTouchPhone =
        window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 768;

      if (isTouchPhone) {
        setActiveDrawer(null);
        setMobilePreview(station);
        return;
      }

      tuneRef.current(station, { fly: false, showArc: true });
    };

    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (!isCoarsePointer) {
      map.on('mousemove', 'station-points', handleMouseMove);
      map.on('mouseleave', 'station-points', clearHover);
      map.on('movestart', clearHover);
    }
    map.on('click', 'station-points', handleClick);

    // Build reusable pulse ring marker DOM element
    const pulseEl = document.createElement('div');
    pulseEl.className = 'wr-pulse-marker';
    const r1 = document.createElement('span');
    r1.className = 'wr-pulse-ring';
    const r2 = document.createElement('span');
    r2.className = 'wr-pulse-ring delay';
    pulseEl.appendChild(r1);
    pulseEl.appendChild(r2);
    pulseElRef.current = pulseEl;

    mapRef.current = map;

    return () => {
      if (arcTimerRef.current) clearTimeout(arcTimerRef.current);
      if (pulseMarkerRef.current) {
        pulseMarkerRef.current.remove();
        pulseMarkerRef.current = null;
      }
      map.off('mousemove', 'station-points', handleMouseMove);
      map.off('mouseleave', 'station-points', clearHover);
      map.off('movestart', clearHover);
      map.off('click', 'station-points', handleClick);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Helper to sync layers onto current map style
  const syncLayers = useCallback(() => {
    const map = mapRef.current;
    const {
      enrichedFeatures: feat,
      darkMode: dm,
      selectedGenre: genre,
      currentStation: cur
    } = latestRef.current;

    if (!map || !feat?.length) return;

    applyStationLayers(map, {
      features: feat,
      darkMode: dm,
      activeId: cur?.id || selectedFeatureIdRef.current
    });
    applyGenreVisibility(map, genre);
  }, []);

  // Add stations once fetched and initial style is ready
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !enrichedFeatures.length) return;

    if (map.isStyleLoaded()) {
      syncLayers();
      return;
    }

    const onLoad = () => syncLayers();
    map.once('load', onLoad);
    return () => map.off('load', onLoad);
  }, [enrichedFeatures, syncLayers]);

  // Smooth theme switching with crossfade
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('dark', darkMode);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', darkMode ? '#0B0D10' : '#EDE9E0');

    if (isFirstThemeRun.current) {
      isFirstThemeRun.current = false;
      return;
    }

    const map = mapRef.current;
    if (!map) return;

    setIsThemeSwitching(true);
    setHoverInfo(null);

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      syncLayers();
      setIsThemeSwitching(false);
    };

    map.once('style.load', finish);
    const safetyTimer = setTimeout(finish, 4000);
    map.setStyle(darkMode ? MAP_STYLES.dark : MAP_STYLES.light, { diff: false });

    return () => {
      clearTimeout(safetyTimer);
      map.off('style.load', finish);
    };
  }, [darkMode, syncLayers]);

  // Apply genre filter instantly on GPU
  useEffect(() => {
    if (!mapRef.current) return;
    applyGenreVisibility(mapRef.current, selectedGenre);
  }, [selectedGenre]);

  // Sync active station radar pulse marker position & playback status
  useEffect(() => {
    const map = mapRef.current;
    const el = pulseElRef.current;
    if (!map || !el) return;

    const shouldShow =
      Boolean(currentStation) &&
      (status === 'live' || status === 'tuning' || status === 'error');

    if (!shouldShow) {
      if (pulseMarkerRef.current) {
        pulseMarkerRef.current.remove();
        pulseMarkerRef.current = null;
      }
      return;
    }

    el.classList.toggle('is-tuning', status === 'tuning');
    el.classList.toggle('is-error', status === 'error');

    if (!pulseMarkerRef.current) {
      pulseMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat(currentStation.coordinates)
        .addTo(map);
    } else {
      pulseMarkerRef.current.setLngLat(currentStation.coordinates);
    }
  }, [currentStation, status]);

  // Discovery controls
  const handleRandom = useCallback(() => {
    const pool = filteredStations.length > 0 ? filteredStations : stations;
    if (!pool.length) return;
    const candidates = pool.filter((s) => s.id !== currentStation?.id);
    const list = candidates.length > 0 ? candidates : pool;
    const pick = list[Math.floor(Math.random() * list.length)];
    tuneToStation(pick, { fly: true, showArc: true });
  }, [currentStation, filteredStations, stations, tuneToStation]);

  const handleStep = useCallback(
    (dir) => {
      const pool = filteredStations.length > 0 ? filteredStations : stations;
      if (!pool.length) return;
      const idx = pool.findIndex((s) => s.id === currentStation?.id);
      const nextIdx = idx === -1 ? 0 : (idx + dir + pool.length) % pool.length;
      tuneToStation(pool[nextIdx], { fly: true, showArc: true });
    },
    [currentStation, filteredStations, stations, tuneToStation]
  );

  const handleTryNearby = useCallback(() => {
    if (!currentStation) return;
    const pool = filteredStations.length > 5 ? filteredStations : stations;
    const nearby =
      findNearestStation(currentStation, pool, failedIdsRef.current) ||
      findNearestStation(currentStation, stations, failedIdsRef.current);
    if (nearby) {
      tuneToStation(nearby, { fly: true, showArc: true });
    }
  }, [currentStation, filteredStations, stations, tuneToStation]);

  const handleCloseOverlays = useCallback(() => {
    setSearchOpen(false);
    setActiveDrawer(null);
    setMobilePreview(null);
  }, []);

  useKeyboardNav({
    onTogglePlay: togglePlayPause,
    onOpenSearch: () => {
      setActiveDrawer(null);
      setSearchOpen(true);
    },
    onCloseOverlays: handleCloseOverlays,
    onRandom: handleRandom,
    onPrev: () => handleStep(-1),
    onNext: () => handleStep(1),
    onToggleMute: toggleMute
  });

  return (
    <>
      <div
        ref={containerRef}
        className={`wr-map ${isThemeSwitching ? 'is-switching' : ''}`}
        aria-label="Interactive world radio station map"
      />

      <StationTooltip hoverInfo={hoverInfo} />

      <div className="wr-overlay">
        <TopBar
          stationCount={stations.length}
          darkMode={darkMode}
          activeDrawer={activeDrawer}
          onOpenSearch={() => {
            setActiveDrawer(null);
            setSearchOpen(true);
          }}
          onRandom={handleRandom}
          onToggleTheme={() => setDarkMode((prev) => !prev)}
          onToggleAbout={() =>
            setActiveDrawer((prev) => (prev === 'about' ? null : 'about'))
          }
        />

        {!mobilePreview && (
          <div className="wr-bottom-cluster">
            <GenreRibbon
              selectedGenre={selectedGenre}
              onSelectGenre={setSelectedGenre}
              genreCounts={genreCounts}
            />

            <TunerDock
              station={currentStation}
              status={status}
              errorReason={errorReason}
              volume={volume}
              isMuted={isMuted}
              onTogglePlay={togglePlayPause}
              onPrev={() => handleStep(-1)}
              onNext={() => handleStep(1)}
              onRandom={handleRandom}
              onVolumeChange={setAudioVolume}
              onToggleMute={toggleMute}
              onRetry={() => tuneToStation(currentStation, { fly: false, showArc: false })}
              onTryNearby={handleTryNearby}
            />
          </div>
        )}
      </div>

      {(isLoadingStations || stationsError) && (
        <div className="wr-status-banner wr-glass" role="status">
          <span>{stationsError || 'Scanning live signals worldwide…'}</span>
          {stationsError && (
            <button type="button" onClick={fetchStations}>
              Retry
            </button>
          )}
        </div>
      )}

      <MobileStationSheet
        station={mobilePreview}
        onPlay={(station) => tuneToStation(station, { fly: false, showArc: true })}
        onClose={() => setMobilePreview(null)}
      />

      {searchOpen && (
        <SearchPalette
          stations={stations}
          genreCounts={genreCounts}
          onClose={() => setSearchOpen(false)}
          onSelectStation={(station) => tuneToStation(station, { fly: true, showArc: true })}
          onSelectGenre={(genreId) => setSelectedGenre(genreId)}
          onSelectCountry={(countryStations) => {
            const map = mapRef.current;
            if (!map || !countryStations.length) return;
            const bounds = new maplibregl.LngLatBounds();
            for (const s of countryStations) {
              bounds.extend(s.coordinates);
            }
            map.fitBounds(bounds, { padding: 80, maxZoom: 6, duration: 900 });
          }}
        />
      )}

      <AboutPopover
        isOpen={activeDrawer === 'about'}
        onClose={() => setActiveDrawer(null)}
      />
    </>
  );
}
