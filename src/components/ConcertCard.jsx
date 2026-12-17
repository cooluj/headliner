import { format } from 'date-fns';

// Reusable concert card used in the feed, discover view, artist page,
// and saved/history lists. Visual identity comes from the artist's color
// (a stand-in for artist artwork until the Spotify API supplies images).
export default function ConcertCard({ concert, artist, isSaved, onToggleSave, onOpen }) {
  // Parse at midday so the displayed day never shifts with timezone.
  const safeDate = new Date(`${concert.date}T12:00:00`);
  const name = concert.artistName || artist.name;

  return (
    <article className="concert-card">
      <button
        className="card-art"
        style={
          concert.image
            ? {
                backgroundImage: `linear-gradient(rgba(10,10,16,0.25), rgba(10,10,16,0.55)), url(${concert.image})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : { background: `linear-gradient(135deg, ${concert.color || artist.color}, #14141c)` }
        }
        onClick={() => onOpen(concert.id)}
        aria-label={`Details for ${name}`}
      >
        <span className="card-art-initials">{initials(name)}</span>
        <span className="card-art-date">
          {format(safeDate, 'MMM d')}
        </span>
        {concert.tag && <span className="card-tag">{concert.tag}</span>}
      </button>

      <div className="card-body">
        <h3 className="card-artist">{name}</h3>
        <p className="card-meta">
          {format(safeDate, 'EEE, MMM d, yyyy')} · {concert.time}
        </p>
        <p className="card-meta">{concert.venue} · {concert.city}</p>
        {concert.matchedArtist && concert.matchedArtist !== name && (
          <p className="card-meta">With {concert.matchedArtist}</p>
        )}

        <div className="card-actions">
          <span className="card-price">{concert.price > 0 ? `from $${concert.price}` : 'Price on SeatGeek'}</span>
          <span className="card-buttons">
            <button className="btn btn-ghost" onClick={() => onOpen(concert.id)}>
              Details
            </button>
            <button
              className={isSaved ? 'btn btn-saved' : 'btn btn-primary'}
              onClick={() => onToggleSave(concert.id)}
            >
              {isSaved ? '★ Saved' : '☆ Save'}
            </button>
          </span>
        </div>
      </div>
    </article>
  );
}

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}
