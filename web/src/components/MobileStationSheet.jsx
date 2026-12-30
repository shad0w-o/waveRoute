import { FiPlay, FiX } from 'react-icons/fi';
import { formatLocation, formatSpec } from '../lib/genres.js';
import { StationArt } from './StationArt.jsx';

export function MobileStationSheet({ station, onPlay, onClose }) {
  if (!station) return null;
  const spec = formatSpec(station);

  return (
    <section className="wr-sheet wr-glass-strong" aria-label={`Preview ${station.name}`}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
          <StationArt key={station.id} station={station} />
          <div style={{ minWidth: 0 }}>
            <div className="wr-station-name" style={{ fontSize: 16 }}>
              {station.name}
            </div>
            <div className="wr-station-loc" style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {formatLocation(station)}
            </div>
          </div>
        </div>
        <button type="button" className="wr-ctrl-btn" style={{ width: 30, height: 30 }} onClick={onClose} aria-label="Dismiss preview">
          <FiX size={16} />
        </button>
      </div>

      {(station.tags.length > 0 || spec) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 12 }}>
          <div className="wr-tag-list">
            {station.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="wr-tag">
                {tag}
              </span>
            ))}
          </div>
          {spec && <span className="wr-tooltip-spec">{spec}</span>}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', marginTop: 14 }}>
        <button type="button" className="wr-primary-cta" style={{ width: '100%', justifyContent: 'center' }} onClick={() => onPlay(station)}>
          <FiPlay size={14} style={{ transform: 'translateX(1px)' }} />
          <span>Listen Live</span>
        </button>
      </div>
    </section>
  );
}
