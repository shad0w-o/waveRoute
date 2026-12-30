import { formatLocation, formatSpec } from '../lib/genres.js';

export function StationTooltip({ hoverInfo }) {
  if (!hoverInfo?.station) return null;
  const { station, x, y } = hoverInfo;
  const spec = formatSpec(station);

  // Clamp near viewport edges so the tooltip never clips off-screen
  const clampedX = Math.max(115, Math.min(window.innerWidth - 115, x));
  const clampedY = Math.max(105, y);

  return (
    <div
      className="wr-tooltip wr-glass-strong"
      style={{ left: clampedX, top: clampedY }}
      role="tooltip"
    >
      <div className="wr-tooltip-head">
        <span className="wr-tooltip-name">{station.name}</span>
        {station.countryCode && <span className="wr-cc-badge">{station.countryCode}</span>}
      </div>
      <div className="wr-tooltip-loc">{formatLocation(station)}</div>
      <div className="wr-tooltip-foot">
        <div className="wr-tag-list">
          {station.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="wr-tag">
              {tag}
            </span>
          ))}
        </div>
        <span className="wr-tooltip-spec">{spec || 'Click to tune'}</span>
      </div>
    </div>
  );
}
