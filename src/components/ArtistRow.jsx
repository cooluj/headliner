// Horizontal row of the artists the user follows (imported from Spotify).
// Follow/unfollow here edits the in-app follow list that drives the feed.
export default function ArtistRow({ artists, followedIds, onToggleFollow, onOpenArtist }) {
  return (
    <section className="artist-row-section">
      <div className="section-head">
        <h2>Your artists</h2>
        <span className="section-sub">Imported from Spotify · tap a name to open their page</span>
      </div>

      <div className="artist-row">
        {artists.map((artist) => {
          const following = followedIds.includes(artist.id);
          return (
            <div key={artist.id} className="artist-chip">
              <button
                className="artist-avatar"
                style={{ background: `linear-gradient(135deg, ${artist.color}, #14141c)` }}
                onClick={() => onOpenArtist(artist.id)}
                aria-label={`Open ${artist.name}`}
              >
                {initials(artist.name)}
              </button>
              <button className="artist-name" onClick={() => onOpenArtist(artist.id)}>
                {artist.name}
              </button>
              <span className="artist-genre">{artist.genre}</span>
              <button
                className={following ? 'btn btn-mini btn-following' : 'btn btn-mini btn-follow'}
                onClick={() => onToggleFollow(artist.id)}
              >
                {following ? 'Following' : 'Follow'}
              </button>
            </div>
          );
        })}
      </div>
    </section>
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
