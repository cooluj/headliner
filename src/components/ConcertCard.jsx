import { useState } from 'react';
import { format } from 'date-fns';

// Reusable concert card used in the feed, discover view, artist page,
// and saved/history lists. The header is the artist photo when there
// is one (SeatGeek performer image, else the matched Spotify artist
// photo). No photo, or a photo that fails to load, falls back to the
// artist color gradient with initials.
export default function ConcertCard({ concert, artist, isSaved, onToggleSave, onOpen }) {
  // Parse at midday so the displayed day never shifts with timezone.
  const safeDate = new Date(`${concert.date}T12:00:00`);
  const name = concert.artistName || artist.name;
  const image = concert.image || artist.image || null;
  // Remember which src broke so a new card image still gets a chance.
  const [brokenSrc, setBrokenSrc] = useState(null);
  const showImage = image && image !== brokenSrc;

  return (
    <article className="concert-card">
      <button
        className="card-art"
        style={
          showImage
            ? undefined
            : { background: `linear-gradient(135deg, ${concert.color || artist.color}, #14141c)` }
        }
        onClick={() => onOpen(concert.id)}
        aria-label={`Details for ${name}`}
      >
        {showImage && (
          <img
            className="card-art-img"
            src={image}
            alt=""
            loading="lazy"
            onError={() => setBrokenSrc(image)}
          />
        )}
        {!showImage && <span className="card-art-initials">{initials(name)}</span>}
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
