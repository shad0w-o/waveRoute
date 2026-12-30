import { useRef } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { GENRES } from '../lib/genres.js';

export function GenreRibbon({ selectedGenre, onSelectGenre, genreCounts }) {
  const scrollRef = useRef(null);

  const scrollBy = (delta) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <nav className="wr-genre-wrap" aria-label="Filter stations by genre">
      <button
        type="button"
        className="wr-genre-scroll wr-glass wr-desktop-only"
        onClick={() => scrollBy(-240)}
        aria-label="Scroll genres left"
      >
        <FiChevronLeft size={15} />
      </button>

      <div ref={scrollRef} className="wr-genre-ribbon">
        {GENRES.map((genre) => {
          const isActive = selectedGenre === genre.id;
          const count = genreCounts?.[genre.id];

          return (
            <button
              key={genre.id}
              type="button"
              onClick={() => onSelectGenre(genre.id)}
              className={`wr-genre-pill wr-glass ${isActive ? 'is-active' : ''}`}
              aria-pressed={isActive}
            >
              <span>{genre.label}</span>
              {typeof count === 'number' && count > 0 && (
                <span className="wr-genre-count tabular">{count.toLocaleString()}</span>
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="wr-genre-scroll wr-glass wr-desktop-only"
        onClick={() => scrollBy(240)}
        aria-label="Scroll genres right"
      >
        <FiChevronRight size={15} />
      </button>
    </nav>
  );
}
