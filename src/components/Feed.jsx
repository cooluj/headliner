import ArtistRow from './ArtistRow.jsx';
import ConcertCard from './ConcertCard.jsx';

// Home feed. Followed artists, their Seattle shows, and new releases.
export default function Feed({
  artists,
  followedIds,
  feedConcerts,
  feedLoading,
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
          Shows in Seattle from artists you follow on Spotify.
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
          <span className="section-sub">
            {feedLoading ? 'Checking SeatGeek…' : `${feedConcerts.length} shows near Seattle`}
          </span>
        </div>
        {feedLoading ? (
          <p className="empty">Checking every Seattle-area listing against your artists…</p>
        ) : feedConcerts.length === 0 ? (
          <p className="empty">
            None of your {followedIds.length} artists have a Seattle-area show listed
            right now. Check Discover for everything coming up.
          </p>
        ) : (
          <div className="card-grid">
            {feedConcerts.map((concert) => (
              <ConcertCard
                key={concert.id}
                concert={concert}
                artist={artistById(concert.artistId, concert.matchedArtist || concert.artistName)}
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
          <p className="empty">No new releases right now.</p>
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
    // Not one of my artists: link to the release on Spotify instead
    // of a dead row.
    if (release.spotifyUrl) {
      return (
        <a className="release-row" href={release.spotifyUrl} target="_blank" rel="noreferrer">
          {content}
        </a>
      );
    }
    return <div className="release-row release-row-static">{content}</div>;
  }
  return (
    <button className="release-row" onClick={() => onOpenArtist(artist.id)}>
      {content}
    </button>
  );
}
