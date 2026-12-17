import { useState } from 'react';
import ConcertCard from './ConcertCard.jsx';

// Discover page. All Seattle shows, with search and sort.
export default function Discover({ concerts, savedIds, artistById, onToggleSave, onOpenConcert }) {
  const [sort, setSort] = useState('date');
  const [query, setQuery] = useState('');

  const filtered = concerts.filter((c) => {
    const artist = artistById(c.artistId);
    const hay = `${c.artistName || artist.name} ${c.venue}`.toLowerCase();
    return hay.includes(query.toLowerCase());
  });

  const [shown, setShown] = useState(60);
  const sorted = [...filtered].sort((a, b) =>
    sort === 'date'
      ? a.date.localeCompare(b.date)
      : (a.price || Infinity) - (b.price || Infinity)
  );

  return (
    <main className="page">
      <section className="hero hero-small">
        <h1>Every show coming to Seattle</h1>
        <p>{concerts.length} upcoming shows in the Seattle area.</p>
      </section>

      <div className="discover-controls">
        <input
          className="search-input"
          type="search"
          placeholder="Search artist or venue…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(60);
          }}
        />
        <div className="sort-toggle" role="group" aria-label="Sort concerts">
          <button className={sort === 'date' ? 'sort-btn active' : 'sort-btn'} onClick={() => setSort('date')}>
            By date
          </button>
          <button className={sort === 'price' ? 'sort-btn active' : 'sort-btn'} onClick={() => setSort('price')}>
            By price
          </button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="empty">No shows match that search.</p>
      ) : (
        <div className="card-grid">
          {sorted.slice(0, shown).map((concert) => (
            <ConcertCard
              key={concert.id}
              concert={concert}
              artist={artistById(concert.artistId, concert.artistName)}
              isSaved={savedIds.includes(concert.id)}
              onToggleSave={onToggleSave}
              onOpen={onOpenConcert}
            />
          ))}
        </div>
      )}
      {sorted.length > shown && (
        <p className="show-more-row">
          <button className="btn btn-ghost" onClick={() => setShown(shown + 60)}>
            Show more ({sorted.length - shown} left)
          </button>
        </p>
      )}
    </main>
  );
}
