export default function NavBar({ view, onNavigate, savedCount }) {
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

      <div className="nav-saved" title="Shows you've saved">
        ★ {savedCount} saved
      </div>
    </header>
  );
}
