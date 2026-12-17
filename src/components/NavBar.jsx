export default function NavBar({
  view,
  onNavigate,
  savedCount,
  spotifyConnected,
  onConnectSpotify,
  onDisconnectSpotify,
}) {
  return (
    <header className="navbar">
      <button className="logo" onClick={() => onNavigate({ name: 'feed' })}>
        <span className="logo-mark">H</span>
        <span className="logo-text">
          Headliner
          <span className="logo-tag">Seattle</span>
        </span>
      </button>

      <nav className="nav-links">
        <button
          className={view === 'feed' ? 'nav-link active' : 'nav-link'}
          onClick={() => onNavigate({ name: 'feed' })}
        >
          Feed
        </button>
        <button
          className={view === 'discover' ? 'nav-link active' : 'nav-link'}
          onClick={() => onNavigate({ name: 'discover' })}
        >
          Discover
        </button>
        <button
          className={view === 'history' ? 'nav-link active' : 'nav-link'}
          onClick={() => onNavigate({ name: 'history' })}
        >
          History
        </button>
      </nav>

      <div className="nav-actions">
        {spotifyConnected ? (
          <span className="spotify-status">
            <span className="spotify-dot" aria-hidden="true" />
            <span className="spotify-status-label">Connected to Spotify</span>
            <button className="btn btn-mini btn-ghost" onClick={onDisconnectSpotify}>
              Disconnect
            </button>
          </span>
        ) : (
          <button className="btn btn-spotify" onClick={onConnectSpotify}>
            Connect Spotify
          </button>
        )}

        <button
          className="nav-saved"
          title="Shows you've saved"
          onClick={() => onNavigate({ name: 'saved' })}
        >
          ★ {savedCount} saved
        </button>
      </div>
    </header>
  );
}
