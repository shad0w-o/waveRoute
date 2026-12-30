import { useState } from 'react';

export function StationArt({ station, className = 'wr-art' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = station?.favicon;
  const fallbackLabel = (station?.countryCode || station?.name?.slice(0, 2) || 'FM').slice(0, 2).toUpperCase();

  return (
    <div className={className} aria-hidden="true">
      {src && !imgFailed ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span>{fallbackLabel}</span>
      )}
    </div>
  );
}
