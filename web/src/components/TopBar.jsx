import { FiSearch, FiShuffle, FiSun, FiMoon, FiInfo } from 'react-icons/fi';

export function TopBar({
  stationCount,
  darkMode,
  activeDrawer,
  onOpenSearch,
  onRandom,
  onToggleTheme,
  onToggleAbout
}) {
  return (
    <header className="wr-topbar">
      <div className="wr-topbar-left">
        <div className="wr-brand-pill wr-glass" aria-label="waveRoute">
          <span className="wr-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 256 256" fill="none">
              <path d="M128 244C100 204 36 164 36 108a92 92 0 0 1 184 0c0 56-64 96-92 136Z" fill="#fff" />
              <path d="M84 88v40M128 60v96M172 88v40" stroke="currentColor" style={{ color: 'var(--accent-signal)' }} strokeWidth="28" strokeLinecap="round" />
            </svg>
          </span>
          <span className="wr-brand-name">waveRoute</span>
          {stationCount > 0 && (
            <>
              <span className="wr-brand-sep wr-desktop-only" aria-hidden="true" />
              <span className="wr-live-count wr-desktop-only tabular">
                <span className="wr-live-count-dot" aria-hidden="true" />
                {stationCount.toLocaleString()} live
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          className="wr-search-trigger wr-glass"
          onClick={onOpenSearch}
          aria-label="Search stations, cities, or tags"
          title="Search (/ or ⌘K)"
        >
          <FiSearch size={15} />
          <span className="wr-desktop-only">Search station, city, tag…</span>
          <kbd className="wr-kbd wr-desktop-only">/</kbd>
        </button>
      </div>

      <div className="wr-topbar-right">
        <button
          type="button"
          className="wr-text-pill wr-glass"
          onClick={onRandom}
          aria-label="Tune to a random station"
          title="Surprise me (R)"
        >
          <FiShuffle size={15} />
          <span className="wr-desktop-only">Surprise</span>
        </button>

        <button
          type="button"
          className="wr-icon-pill wr-glass"
          onClick={onToggleTheme}
          aria-label={darkMode ? 'Switch to light Paper Atlas theme' : 'Switch to dark Night Radar theme'}
          title={darkMode ? 'Paper Atlas (Light)' : 'Night Radar (Dark)'}
        >
          {darkMode ? <FiSun size={16} /> : <FiMoon size={16} />}
        </button>

        <button
          type="button"
          className={`wr-icon-pill wr-glass ${activeDrawer === 'about' ? 'is-active' : ''}`}
          onClick={onToggleAbout}
          aria-label="About and keyboard shortcuts"
          aria-expanded={activeDrawer === 'about'}
          title="About & Shortcuts"
        >
          <FiInfo size={16} />
        </button>
      </div>
    </header>
  );
}
