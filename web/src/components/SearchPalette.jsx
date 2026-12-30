import { useEffect, useMemo, useRef, useState } from 'react';
import { FiSearch, FiRadio, FiMapPin, FiDisc } from 'react-icons/fi';
import { GENRES, formatLocation, formatSpec } from '../lib/genres.js';
import { StationArt } from './StationArt.jsx';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'stations', label: 'Stations' },
  { id: 'countries', label: 'Countries' },
  { id: 'genres', label: 'Genres' }
];

export function SearchPalette({
  stations,
  genreCounts,
  onClose,
  onSelectStation,
  onSelectCountry,
  onSelectGenre
}) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('all'); // all | stations | countries | genres
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  // Pre-index countries once from loaded stations
  const countries = useMemo(() => {
    const map = new Map();
    for (let i = 0; i < stations.length; i++) {
      const s = stations[i];
      if (!s.country) continue;
      let entry = map.get(s.country);
      if (!entry) {
        entry = { name: s.country, code: s.countryCode, stations: [] };
        map.set(s.country, entry);
      }
      entry.stations.push(s);
    }
    return Array.from(map.values()).sort((a, b) => b.stations.length - a.stations.length);
  }, [stations]);

  const { matchedCountries, matchedGenres, matchedStations, totalStationHits } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];

    // 1. Countries
    const cHits =
      scope === 'stations' || scope === 'genres'
        ? []
        : countries
            .filter((c) => {
              if (!q) return true;
              const text = `${c.name.toLowerCase()} ${c.code.toLowerCase()}`;
              return terms.every((t) => text.includes(t));
            })
            .slice(0, scope === 'countries' ? 60 : q ? 4 : 0);

    // 2. Genres
    const gHits =
      scope === 'stations' || scope === 'countries'
        ? []
        : GENRES.filter((g) => g.id !== 'All').filter((g) => {
            if (!q) return scope === 'genres';
            const text = `${g.label.toLowerCase()} ${g.terms.join(' ')}`;
            return terms.every((t) => text.includes(t));
          }).slice(0, scope === 'genres' ? 20 : 4);

    // 3. Stations
    let sHits = [];
    let sTotal = 0;
    if (scope === 'all' || scope === 'stations') {
      if (!q) {
        const sorted = [...stations].sort((a, b) => (b.clickcount || 0) - (a.clickcount || 0));
        sTotal = stations.length;
        sHits = sorted.slice(0, scope === 'stations' ? 60 : 25);
      } else {
        const scored = [];
        for (let i = 0; i < stations.length; i++) {
          const s = stations[i];
          const nameL = s.name.toLowerCase();
          const cityL = s.state.toLowerCase();
          const countryL = s.country.toLowerCase();
          const tagsL = s.tags.join(' ');
          const haystack = `${nameL} ${cityL} ${countryL} ${s.countryCode.toLowerCase()} ${tagsL}`;

          if (!terms.every((t) => haystack.includes(t))) continue;

          let score = 0;
          if (nameL.startsWith(q)) score += 120;
          else if (nameL.includes(q)) score += 60;
          if (cityL.includes(q)) score += 35;
          if (countryL.startsWith(q)) score += 25;
          score += Math.min(20, (s.clickcount || 0) / 500);
          scored.push({ station: s, score });
        }
        scored.sort((a, b) => b.score - a.score);
        sTotal = scored.length;
        sHits = scored.slice(0, 60).map((entry) => entry.station);
      }
    }

    return {
      matchedCountries: cHits,
      matchedGenres: gHits,
      matchedStations: sHits,
      totalStationHits: sTotal
    };
  }, [countries, query, scope, stations]);

  // Flat list of selectable items for keyboard navigation
  const flatItems = useMemo(() => {
    const items = [];
    for (const c of matchedCountries) items.push({ kind: 'country', data: c });
    for (const g of matchedGenres) items.push({ kind: 'genre', data: g });
    for (const s of matchedStations) items.push({ kind: 'station', data: s });
    return items;
  }, [matchedCountries, matchedGenres, matchedStations]);

  const safeIndex = Math.min(selectedIndex, Math.max(0, flatItems.length - 1));

  const activateItem = (item) => {
    if (!item) return;
    if (item.kind === 'country') {
      onSelectCountry(item.data.stations);
    } else if (item.kind === 'genre') {
      onSelectGenre(item.data.id);
    } else if (item.kind === 'station') {
      onSelectStation(item.data);
    }
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (flatItems.length ? (prev + 1) % flatItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (flatItems.length ? (prev - 1 + flatItems.length) % flatItems.length : 0));
    } else if (e.key === 'Enter' && flatItems[safeIndex]) {
      e.preventDefault();
      activateItem(flatItems[safeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  let runningIndex = 0;

  return (
    <div
      className="wr-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Search stations, countries, and genres"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wr-palette wr-glass-strong">
        <div className="wr-palette-input-row">
          <FiSearch size={17} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            className="wr-palette-input"
            placeholder="Search station name, country, city, or genre…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
          <button type="button" className="wr-kbd" onClick={onClose} aria-label="Close search">
            Esc
          </button>
        </div>

        <div className="wr-palette-tabs" role="tablist" aria-label="Search category">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={scope === t.id}
              className={`wr-palette-tab ${scope === t.id ? 'is-active' : ''}`}
              onClick={() => {
                setScope(t.id);
                setSelectedIndex(0);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="wr-palette-results" role="listbox">
          {flatItems.length === 0 ? (
            <div className="wr-palette-empty">
              <FiRadio size={20} style={{ opacity: 0.45, marginBottom: 8 }} />
              <div>No results for “{query}”</div>
            </div>
          ) : (
            <>
              {matchedCountries.length > 0 && (
                <>
                  <div className="wr-palette-section-label">Countries (zoom map)</div>
                  {matchedCountries.map((country) => {
                    const idx = runningIndex++;
                    return (
                      <button
                        key={`c-${country.name}`}
                        type="button"
                        role="option"
                        aria-selected={idx === safeIndex}
                        className={`wr-palette-item ${idx === safeIndex ? 'is-selected' : ''}`}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => activateItem({ kind: 'country', data: country })}
                      >
                        <div className="wr-palette-item-left">
                          <span className="wr-palette-badge">
                            <FiMapPin size={15} />
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="wr-palette-title">{country.name}</div>
                            <div className="wr-palette-sub">Zoom to {country.stations.length.toLocaleString()} stations</div>
                          </div>
                        </div>
                        <span className="wr-cc-badge">COUNTRY</span>
                      </button>
                    );
                  })}
                </>
              )}

              {matchedGenres.length > 0 && (
                <>
                  <div className="wr-palette-section-label">Genres (filter map)</div>
                  {matchedGenres.map((genre) => {
                    const idx = runningIndex++;
                    const count = genreCounts?.[genre.id] || 0;
                    return (
                      <button
                        key={`g-${genre.id}`}
                        type="button"
                        role="option"
                        aria-selected={idx === safeIndex}
                        className={`wr-palette-item ${idx === safeIndex ? 'is-selected' : ''}`}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => activateItem({ kind: 'genre', data: genre })}
                      >
                        <div className="wr-palette-item-left">
                          <span className="wr-palette-badge">
                            <FiDisc size={15} />
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="wr-palette-title">{genre.label}</div>
                            <div className="wr-palette-sub">{count.toLocaleString()} matching stations</div>
                          </div>
                        </div>
                        <span className="wr-cc-badge">GENRE</span>
                      </button>
                    );
                  })}
                </>
              )}

              {matchedStations.length > 0 && (
                <>
                  <div className="wr-palette-section-label">
                    {query.trim()
                      ? `Stations (${totalStationHits > matchedStations.length ? `top ${matchedStations.length} of ${totalStationHits.toLocaleString()}` : totalStationHits})`
                      : 'Popular stations'}
                  </div>
                  {matchedStations.map((station) => {
                    const idx = runningIndex++;
                    const spec = formatSpec(station);
                    return (
                      <button
                        key={station.id}
                        type="button"
                        role="option"
                        aria-selected={idx === safeIndex}
                        className={`wr-palette-item ${idx === safeIndex ? 'is-selected' : ''}`}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => activateItem({ kind: 'station', data: station })}
                      >
                        <div className="wr-palette-item-left">
                          <StationArt station={station} className="wr-palette-badge" />
                          <div style={{ minWidth: 0 }}>
                            <div className="wr-palette-title">{station.name}</div>
                            <div className="wr-palette-sub">
                              {formatLocation(station)}
                              {station.tags.length > 0 ? ` · ${station.tags.slice(0, 2).join(', ')}` : ''}
                            </div>
                          </div>
                        </div>
                        {spec && <span className="wr-tooltip-spec">{spec}</span>}
                      </button>
                    );
                  })}
                </>
              )}
            </>
          )}
        </div>

        <div className="wr-palette-foot">
          <span>↑↓ navigate · Enter select</span>
          <span className="mono">{stations.length.toLocaleString()} stations</span>
        </div>
      </div>
    </div>
  );
}
