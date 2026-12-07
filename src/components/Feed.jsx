import ArtistRow from './ArtistRow.jsx';
import ConcertCard from './ConcertCard.jsx';

// Home feed: the personalized view — followed artists, their upcoming
// concerts near Seattle, and new releases from those same artists.
export default function Feed({
  artists,
  followedIds,
  feedConcerts,
  releases,
  savedIds,
  artistById,
  onToggleFollow,
  onToggleSave,
  onOpenConcert,
  onOpenArtist,
}) {
  return (
    <main className="page">
      <section className="hero">
        <h1>Never find out about a show too late.</h1>
        <p>
          Your feed is built from the artists you follow on Spotify, matched against
          concerts coming to Seattle — plus every show you've been to, in one place.
        </p>
      </section>

      <ArtistRow
        artists={artists}
        followedIds={followedIds}
        onToggleFollow={onToggleFollow}
        onOpenArtist={onOpenArtist}
      />

      <section>
        <div className="section-head">
          <h2>Coming up from your artists</h2>
          <span className="section-sub">{feedConcerts.length} shows near Seattle</span>
        </div>
        {feedConcerts.length === 0 ? (
          <p className="empty">No upcoming shows from the artists you follow right now. Follow more artists above, or check Discover.</p>
        ) : (
          <div className="card-grid">
            {feedConcerts.map((concert) => (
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

      <section>
        <div className="section-head">
          <h2>New releases</h2>
          <span className="section-sub">Fresh music from artists you follow</span>
        </div>
        <div className="release-list">
          {releases.map((release) => {
            const artist = artistById(release.artistId);
            return (
              <button
                key={release.id}
                className="release-row"
                onClick={() => onOpenArtist(artist.id)}
              >
                <span
                  className="release-art"
                  style={{ background: `linear-gradient(135deg, ${artist.color}, #14141c)` }}
                >
                  {artist.name.split(' ').slice(0, 2).map((w) => w[0]).join('')}
                </span>
                <span className="release-text">
                  <span className="release-title">{release.title}</span>
                  <span className="release-meta">
                    {artist.name} · {release.type} · {release.note}
                  </span>
                </span>
                <span className="release-date">{release.date}</span>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
