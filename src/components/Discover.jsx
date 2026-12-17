import { useState } from 'react';
import ConcertCard from './ConcertCard.jsx';

// Discover: every concert coming to Seattle — not just followed artists —
// sortable by date or price. This is the "learn your city's venues" view.
export default function Discover({ concerts, savedIds, artistById, onToggleSave, onOpenConcert }) {
  const [sort, setSort] = useState('date');
  const [query, setQuery] = useState('');

  const filtered = concerts.filter((c) => {
    const artist = artistById(c.artistId);
    const hay = `${c.artistName || artist.name} ${c.venue}`.toLowerCase();
    return hay.includes(query.toLowerCase());
  });

  const sorted = [...filtered].sort((a, b) =>
    sort === 'date' ? a.date.localeCompare(b.date) : a.price - b.price
  );

  return (
    <main className="page">
      <section className="hero hero-small">
        <h1>Every show coming to Seattle</h1>
        <p>Followed or not — the whole city's calendar, in one list.</p>
      </section>

      <div className="discover-controls">
        <input
          className="search-input"
          type="search"
          placeholder="Search artist or venue…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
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
          {sorted.map((concert) => (
            <ConcertCard
              key={concert.id}
              concert={concert}
              artist={artistById(concert.artistId)}
              isSaved={savedIds.includes(concert.id)}
              onToggleSave={onToggleSave}
              onOpen={onOpenConcert}
            />
          ))}
        </div>
      )}
    </main>
  );
}
