import ConcertCard from './ConcertCard.jsx';

// Artist page: artist header with follow/unfollow, and all of their
// upcoming Seattle shows.
export default function ArtistPage({
  artist,
  concerts,
  isFollowing,
  savedIds,
  artistById,
  onToggleFollow,
  onToggleSave,
  onOpenConcert,
  onBack,
}) {
  return (
    <main className="page">
      <button className="btn btn-ghost back-btn" onClick={onBack}>← Back</button>

      <section className="detail-hero" style={{ background: `linear-gradient(135deg, ${artist.color}, #101018)` }}>
        <span className="detail-initials">
          {artist.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('')}
        </span>
        <div>
          <h1>{artist.name}</h1>
          <p className="detail-sub">{artist.genre} · {artist.monthlyListeners} monthly listeners on Spotify</p>
        </div>
        <button
          className={isFollowing ? 'btn btn-following detail-follow' : 'btn btn-follow detail-follow'}
          onClick={() => onToggleFollow(artist.id)}
        >
          {isFollowing ? 'Following' : 'Follow'}
        </button>
      </section>

      <section>
        <div className="section-head">
          <h2>Upcoming in Seattle</h2>
          <span className="section-sub">{concerts.length} show{concerts.length === 1 ? '' : 's'}</span>
        </div>
        {concerts.length === 0 ? (
          <p className="empty">No Seattle dates announced yet — we'll surface them here the moment they are.</p>
        ) : (
          <div className="card-grid">
            {concerts.map((concert) => (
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
      </section>
    </main>
  );
}
