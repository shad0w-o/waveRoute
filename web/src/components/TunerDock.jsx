import {
  FiPlay,
  FiPause,
  FiSkipBack,
  FiSkipForward,
  FiVolume2,
  FiVolumeX,
  FiShuffle,
  FiLoader
} from 'react-icons/fi';
import { EqualizerBars } from './EqualizerBars.jsx';
import { StationArt } from './StationArt.jsx';
import { formatLocation, formatSpec } from '../lib/genres.js';

export function TunerDock({
  station,
  status,
  errorReason,
  volume,
  isMuted,
  onTogglePlay,
  onPrev,
  onNext,
  onRandom,
  onVolumeChange,
  onToggleMute,
  onRetry,
  onTryNearby
}) {
  if (!station) {
    return (
      <section className="wr-dock wr-glass" aria-label="Radio tuner">
        <div className="wr-dock-idle">
          <div className="wr-dock-idle-title">Click a dot or tune somewhere random</div>
          <button type="button" className="wr-primary-cta" onClick={onRandom}>
            <FiShuffle size={14} />
            <span>Tune Random</span>
          </button>
        </div>
      </section>
    );
  }

  const location = formatLocation(station);
  const spec = formatSpec(station);
  const effectiveVolume = isMuted ? 0 : volume;
  const volPct = Math.round(effectiveVolume * 100);

  const statusLabel =
    status === 'tuning'
      ? 'TUNING'
      : status === 'error'
        ? 'OFFLINE'
        : status === 'paused'
          ? 'PAUSED'
          : 'LIVE';

  const statusClass =
    status === 'tuning'
      ? 'is-tuning'
      : status === 'error'
        ? 'is-error'
        : status === 'paused'
          ? 'is-paused'
          : 'is-live';

  return (
    <section className="wr-dock wr-glass" aria-label="Radio player">
      <div className="wr-dock-row">
        <div className="wr-dock-identity">
          <StationArt key={station.id} station={station} />
          <div className="wr-station-meta">
            <div className="wr-station-title-line">
              <div className="wr-station-name" title={station.name}>
                {station.name}
              </div>
              <EqualizerBars active={status === 'live'} />
            </div>
            <div className="wr-station-subline">
              <span className={`wr-status-chip ${statusClass}`}>
                <span className="wr-status-dot" aria-hidden="true" />
                {statusLabel}
              </span>
              <span className="wr-station-loc" title={location}>
                {location}
              </span>
              {spec && <span className="wr-station-spec wr-desktop-only">{spec}</span>}
            </div>
          </div>
        </div>

        <div className="wr-transport">
          <button
            type="button"
            className="wr-ctrl-btn wr-desktop-only"
            onClick={onPrev}
            aria-label="Previous station"
            title="Previous (←)"
          >
            <FiSkipBack size={15} />
          </button>

          <button
            type="button"
            className="wr-play-btn"
            onClick={onTogglePlay}
            aria-label={status === 'live' || status === 'tuning' ? 'Pause stream' : 'Play stream'}
            title="Play / Pause (Space)"
          >
            {status === 'tuning' ? (
              <FiLoader size={17} className="wr-spin" />
            ) : status === 'live' ? (
              <FiPause size={17} />
            ) : (
              <FiPlay size={17} style={{ transform: 'translateX(1px)' }} />
            )}
          </button>

          <button
            type="button"
            className="wr-ctrl-btn wr-desktop-only"
            onClick={onNext}
            aria-label="Next station"
            title="Next (→)"
          >
            <FiSkipForward size={15} />
          </button>
        </div>

        <div className="wr-volume wr-desktop-only">
          <button
            type="button"
            className="wr-ctrl-btn"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            title="Mute (M)"
          >
            {isMuted || volume === 0 ? <FiVolumeX size={15} /> : <FiVolume2 size={15} />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={effectiveVolume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            aria-label="Volume"
            className="wr-slider"
            style={{
              background: `linear-gradient(to right, var(--accent-signal) ${volPct}%, var(--slider-track) ${volPct}%)`
            }}
          />
        </div>
      </div>

      {status === 'error' && (
        <div className="wr-dock-error-bar" role="alert">
          <span>{errorReason || 'Stream unavailable'}</span>
          <div className="wr-dock-error-actions">
            <button type="button" className="wr-secondary-btn" onClick={onRetry}>
              Retry
            </button>
            <button type="button" className="wr-accent-btn" onClick={onTryNearby}>
              Try nearby
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
