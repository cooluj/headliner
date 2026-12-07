import ArtistRow from './ArtistRow.jsx';
import ConcertCard from './ConcertCard.jsx';

// Home feed: the personalized view — followed artists, their upcoming
// concerts near Seattle, and new releases. When Spotify is connected the
// artists and releases are the user's real Spotify data; the concert
// listings are demo data until the Ticketmaster integration lands.
export default function Feed({
  artists,
  followedIds,
  feedConcerts,
  releases,
  savedIds,
  artistById,
  spotifyConnected,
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
        spotifyConnected={spotifyConnected}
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
          <span className="section-sub">
            {spotifyConnected ? 'Fresh music, straight from Spotify' : 'Fresh music from artists you follow'}
          </span>
        </div>
        {releases.length === 0 ? (
          <p className="empty">No new releases right now — check back soon.</p>
        ) : (
          <div className="release-list">
            {releases.map((release) => (
              <ReleaseRow
                key={release.id}
                release={release}
                artist={artistById(release.artistId)}
                knownArtist={artists.some((a) => a.id === release.artistId)}
                onOpenArtist={onOpenArtist}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

// One new-release row. Real Spotify releases carry cover art and an artist
// name directly; mock releases resolve their artist through artistById.
// Rows only link to an artist page when that artist is in the app's list.
function ReleaseRow({ release, artist, knownArtist, onOpenArtist }) {
  const artistName = release.artistName || artist.name;
  const content = (
    <>
      <span
        className="release-art"
        style={
          release.image
            ? undefined
            : { background: `linear-gradient(135deg, ${artist.color}, #14141c)` }
        }
      >
        {release.image ? (
          <img src={release.image} alt="" />
        ) : (
          artistName.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('')
        )}
      </span>
      <span className="release-text">
        <span className="release-title">{release.title}</span>
        <span className="release-meta">
          {artistName} · {release.type} · {release.note}
        </span>
      </span>
      <span className="release-date">{release.date}</span>
    </>
  );

  if (!knownArtist) {
    return <div className="release-row release-row-static">{content}</div>;
  }
  return (
    <button className="release-row" onClick={() => onOpenArtist(artist.id)}>
      {content}
    </button>
  );
}
