export function EqualizerBars({ active }) {
  return (
    <div className={`wr-eq ${active ? 'is-active' : ''}`} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}
