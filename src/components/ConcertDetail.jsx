import { useState } from 'react';
import { format } from 'date-fns';

// Concert detail view: full show info, ticket link, save toggle, and the
// "log attended" flow, star rating + a short note, saved to the user's
// concert history (History view).
export default function ConcertDetail({
  concert,
  artist,
  isSaved,
  existingLog,
  onToggleSave,
  onLogShow,
  onOpenArtist,
  onBack,
}) {
  const [rating, setRating] = useState(existingLog ? existingLog.rating : 0);
  const [hover, setHover] = useState(0);
  const [note, setNote] = useState(existingLog ? existingLog.note : '');
  const [justLogged, setJustLogged] = useState(false);

  const date = new Date(`${concert.date}T12:00:00`);
  const name = concert.artistName || artist.name;

  const handleLog = () => {
    if (rating === 0) return;
    onLogShow({
      concertId: concert.id,
      rating,
      note: note.trim(),
      loggedAt: new Date().toISOString().slice(0, 10),
    });
    setJustLogged(true);
  };

  return (
    <main className="page">
      <button className="btn btn-ghost back-btn" onClick={onBack}>← Back</button>

      <section className="detail-hero" style={{ background: `linear-gradient(135deg, ${artist.color}, #101018)` }}>
        <span className="detail-initials">
          {name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('')}
        </span>
        <div>
          <h1>{name}</h1>
          {artist.genre && (
            <p className="detail-sub">
              {artist.genre}
              {artist.monthlyListeners
                ? ` · ${artist.monthlyListeners} ${artist.listenersLabel || 'monthly listeners'} on Spotify`
                : ''}
            </p>
          )}
          {concert.tag && <span className="card-tag detail-tag">{concert.tag}</span>}
        </div>
      </section>

      <section className="detail-grid">
        <div className="detail-info card-panel">
          <h2>Show details</h2>
          <dl>
            <dt>Date</dt>
            <dd>{format(date, 'EEEE, MMMM d, yyyy')}</dd>
            <dt>Time</dt>
            <dd>{concert.time}</dd>
            <dt>Venue</dt>
            <dd>{concert.venue}, {concert.city}, WA</dd>
            <dt>Tickets</dt>
            <dd>{concert.price > 0 ? `From $${concert.price}` : 'See SeatGeek for prices'}</dd>
          </dl>
          <div className="detail-actions">
            <a
              className="btn btn-ticket"
              href={
                concert.ticketUrl ||
                `https://seatgeek.com/search?q=${encodeURIComponent(`${name} ${concert.city}`)}`
              }
              target="_blank"
              rel="noreferrer"
            >
              {concert.ticketUrl ? 'Get tickets ↗' : 'Find tickets on SeatGeek ↗'}
            </a>
            <button
              className={isSaved ? 'btn btn-saved' : 'btn btn-primary'}
              onClick={() => onToggleSave(concert.id)}
            >
              {isSaved ? '★ Saved' : '☆ Save this show'}
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => onOpenArtist(artist.id, name)}
            >
              More from {name}
            </button>
          </div>
        </div>

        <div className="detail-log card-panel">
          <h2>{existingLog ? 'Your log' : 'Been to this show?'}</h2>
          <p className="section-sub">
            Log it with a rating and a note, it lands in your concert history.
          </p>

          <div className="stars" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                className={n <= (hover || rating) ? 'star star-on' : 'star'}
                onMouseEnter={() => setHover(n)}
                onMouseLeave={() => setHover(0)}
                onClick={() => setRating(n)}
                aria-label={`${n} star${n > 1 ? 's' : ''}`}
              >
                ★
              </button>
            ))}
            <span className="star-label">{rating > 0 ? `${rating}/5` : 'Tap to rate'}</span>
          </div>

          <textarea
            className="note-input"
            placeholder="Short note, how was it? Who did you go with? Best song?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
          />

          <button className="btn btn-primary" onClick={handleLog} disabled={rating === 0}>
            {existingLog ? 'Update log' : 'Log attended'}
          </button>
          {justLogged && <p className="logged-msg">✓ Saved to your history</p>}
        </div>
      </section>
    </main>
  );
}
