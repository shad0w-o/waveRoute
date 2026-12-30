import { FiX, FiExternalLink } from 'react-icons/fi';

const SHORTCUTS = [
  ['Play / Pause', 'Space'],
  ['Search', '/ or ⌘K'],
  ['Surprise station', 'R'],
  ['Prev / Next', '← →'],
  ['Mute', 'M']
];

export function AboutPopover({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <aside className="wr-popover wr-glass-strong" aria-label="About waveRoute and keyboard shortcuts">
      <div className="wr-popover-head">
        <span className="wr-popover-title">Shortcuts & Info</span>
        <button type="button" className="wr-ctrl-btn" style={{ width: 26, height: 26 }} onClick={onClose} aria-label="Close">
          <FiX size={15} />
        </button>
      </div>

      <div>
        {SHORTCUTS.map(([label, keys]) => (
          <div key={label} className="wr-shortcut-row">
            <span>{label}</span>
            <kbd className="wr-kbd">{keys}</kbd>
          </div>
        ))}
      </div>

      <div style={{ fontSize: 12, color: 'var(--text-tertiary)', lineHeight: 1.5, marginTop: 10 }}>
        Data powered by Radio Browser · MapLibre GL
      </div>

      <div className="wr-about-links">
        <a
          className="wr-about-link"
          href="https://ankababu.me"
          target="_blank"
          rel="noreferrer"
        >
          <span>ankababu.me</span>
          <FiExternalLink size={13} />
        </a>
      </div>
    </aside>
  );
}
