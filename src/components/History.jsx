import { format } from 'date-fns';
import { findConcertById } from '../services/ticketmaster.js';

// History: the piece Bandsintown and Songkick leave out — every show the
// user has attended and logged, with their rating and note.
export default function History({ loggedShows, artistById, onOpenConcert }) {
  const entries = loggedShows
    .map((log) => ({ log, concert: findConcertById(log.concertId) }))
    .filter((e) => e.concert)
    .sort((a, b) => b.concert.date.localeCompare(a.concert.date));

  const avg =
    entries.length > 0
      ? (entries.reduce((sum, e) => sum + e.log.rating, 0) / entries.length).toFixed(1)
      : null;

  return (
    <main className="page">
      <section className="hero hero-small">
        <h1>Your concert history</h1>
        <p>
          {entries.length} show{entries.length === 1 ? '' : 's'} logged
          {avg ? ` · average rating ${avg}/5` : ''} — the shows behind you, next to the ones ahead.
        </p>
      </section>

      {entries.length === 0 ? (
        <p className="empty">
          Nothing logged yet. Open any show and use "Log attended" to start your history.
        </p>
      ) : (
        <div className="history-list">
          {entries.map(({ log, concert }) => {
            const artist = artistById(concert.artistId);
            const date = new Date(`${concert.date}T12:00:00`);
            return (
              <article key={log.concertId} className="history-row">
                <button
                  className="history-art"
                  style={{ background: `linear-gradient(135deg, ${artist.color}, #14141c)` }}
                  onClick={() => onOpenConcert(concert.id)}
                >
                  {artist.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('')}
                </button>
                <div className="history-text">
                  <h3>{artist.name}</h3>
                  <p className="card-meta">
                    {format(date, 'EEE, MMM d, yyyy')} · {concert.venue}, {concert.city}
                  </p>
                  <p className="history-stars">
                    {'★'.repeat(log.rating)}
                    <span className="history-stars-off">{'★'.repeat(5 - log.rating)}</span>
                    <span className="star-label">{log.rating}/5</span>
                  </p>
                  {log.note && <p className="history-note">“{log.note}”</p>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
