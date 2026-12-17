import { useEffect, useMemo, useState } from 'react';
import NavBar from './components/NavBar.jsx';
import Feed from './components/Feed.jsx';
import Discover from './components/Discover.jsx';
import History from './components/History.jsx';
import ConcertCard from './components/ConcertCard.jsx';
import ConcertDetail from './components/ConcertDetail.jsx';
import ArtistPage from './components/ArtistPage.jsx';
import * as spotify from './services/spotify.js';
import * as spotifyAuth from './services/spotifyAuth.js';
import * as seatgeek from './services/seatgeek.js';
import * as firebase from './services/firebase.js';

// Headliner app. Spotify for artists, SeatGeek for Seattle-area shows,
// Firestore for saved and logged shows.
export default function App() {
  const [artists, setArtists] = useState([]);
  const [followedIds, setFollowedIds] = useState([]);
  const [allConcerts, setAllConcerts] = useState([]);
  const [feedConcerts, setFeedConcerts] = useState([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [releases, setReleases] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [loggedShows, setLoggedShows] = useState([]);
  // Saved/logged shows fetched back by id after a reload.
  const [extraConcerts, setExtraConcerts] = useState([]);
  // Shows for the artist page currently open.
  const [artistConcerts, setArtistConcerts] = useState([]);
  const [artistLoading, setArtistLoading] = useState(false);
  const [view, setView] = useState({ name: 'feed' });
  const [loading, setLoading] = useState(true);
  const [spotifyConnected, setSpotifyConnected] = useState(false);

  const knownConcerts = useMemo(() => {
    const map = new Map();
    for (const c of [...allConcerts, ...feedConcerts, ...extraConcerts, ...artistConcerts]) {
      if (!map.has(c.id)) map.set(c.id, c);
    }
    return map;
  }, [allConcerts, feedConcerts, extraConcerts, artistConcerts]);

  // Artist lookup. Artists from Discover are not in my Spotify list,
  // so fall back to the name on the concert card instead of rendering
  // an "Unknown artist" page that goes nowhere.
  const artistById = useMemo(() => {
    const map = new Map();
    for (const a of spotify.getMockArtistCatalog()) map.set(a.id, a);
    for (const a of artists) map.set(a.id, a);
    return (id, fallbackName) => {
      const known = map.get(id);
      if (known) return { ...known, known: true };
      return {
        id,
        name: fallbackName || 'Artist',
        genre: '',
        color: '#444',
        monthlyListeners: '',
        known: false,
      };
    };
  }, [artists]);

  // Initial load: finish any Spotify sign-in redirect first, then
  // artists + follows from Spotify, user data from Firebase, the full
  // Seattle-area calendar from SeatGeek.
  useEffect(() => {
    (async () => {
      await spotifyAuth.handleSpotifyCallback();
      const connected = spotifyAuth.isConnected();
      setSpotifyConnected(connected);

      const [artistList, spotifyFollows, saved, logged, concerts] = await Promise.all([
        spotify.getArtists(),
        spotify.getFollowedArtistIds(),
        firebase.getSavedShowIds(),
        firebase.getLoggedShows(),
        seatgeek.getAllConcerts('Seattle'),
      ]);
      // While connected, Spotify's list is the source of truth and the
      // Firestore follow list is left untouched. Otherwise the follows
      // live in Firestore.
      const follows = connected
        ? spotifyFollows
        : await firebase.getFollowedArtistIds(spotifyFollows);
      setArtists(artistList);
      setFollowedIds(follows);
      setSavedIds(saved);
      setLoggedShows(logged);
      setAllConcerts(concerts);
      setLoading(false);

      // Saved/logged live shows: fetch any that are not in the
      // calendar load, so History and Saved work after a reload.
      const wantedIds = [...saved, ...logged.map((l) => l.concertId)];
      const missing = wantedIds.filter(
        (id) => !concerts.some((c) => c.id === id) && !seatgeek.findConcertById(id)
      );
      if (missing.length > 0) {
        const fetched = await seatgeek.getConcertsByIds(missing);
        if (fetched.length > 0) setExtraConcerts(fetched);
      }
    })();
  }, []);

  // The feed (concerts + releases) is derived from who I follow and
  // listen to most.
  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    setFeedLoading(true);
    (async () => {
      const [concerts, rels] = await Promise.all([
        seatgeek.getConcertsByArtists(followedIds),
        spotify.getNewReleases(followedIds),
      ]);
      if (cancelled) return;
      setFeedConcerts(concerts);
      setReleases(rels);
      setFeedLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [followedIds, loading]);

  // Artist page shows. Fetched per artist so pages opened from
  // Discover, or for a support act, list real shows too.
  useEffect(() => {
    if (view.name !== 'artist') return;
    let cancelled = false;
    setArtistLoading(true);
    setArtistConcerts([]);
    (async () => {
      const concerts = await seatgeek.getConcertsByArtist(view.id, view.artistName);
      if (cancelled) return;
      setArtistConcerts(concerts);
      setArtistLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [view]);

  // Concert opened from a saved/logged id that is not loaded yet.
  useEffect(() => {
    if (view.name !== 'concert' || knownConcerts.has(view.id)) return;
    let cancelled = false;
    (async () => {
      const concert = await seatgeek.getConcertById(view.id);
      if (!cancelled && concert) {
        setExtraConcerts((prev) =>
          prev.some((c) => c.id === concert.id) ? prev : [...prev, concert]
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [view, knownConcerts]);

  const toggleFollow = async (artistId) => {
    const next = followedIds.includes(artistId)
      ? followedIds.filter((id) => id !== artistId)
      : [...followedIds, artistId];
    setFollowedIds(next);
    // While connected, Spotify's own list is the source of truth, so
    // in-app toggles only adjust this session's feed.
    if (!spotifyConnected) {
      await firebase.setFollowedArtistIds(next);
    }
  };

  const connectSpotify = () => {
    spotifyAuth.loginWithSpotify();
  };

  const disconnectSpotify = () => {
    spotifyAuth.logoutSpotify();
    window.location.reload();
  };

  const toggleSave = async (concertId) => {
    const next = savedIds.includes(concertId)
      ? await firebase.unsaveShow(concertId)
      : await firebase.saveShow(concertId);
    setSavedIds(next);
  };

  const logShow = async (entry) => {
    const next = await firebase.logShow(entry);
    setLoggedShows(next);
  };

  // Keep where I came from, so Back returns there instead of always
  // dumping me on the feed.
  const openConcert = (id) => setView((v) => ({ name: 'concert', id, from: v }));
  const openArtist = (id, artistName) =>
    setView((v) => ({ name: 'artist', id, artistName, from: v }));
  const navigate = (v) => setView(v);
  const goBack = () => setView((v) => v.from || { name: 'feed' });

  if (loading) {
    return (
      <div className="app">
        <p className="loading">Loading your feed…</p>
      </div>
    );
  }

  const selectedConcert =
    view.name === 'concert'
      ? knownConcerts.get(view.id) || seatgeek.findConcertById(view.id)
      : null;
  const selectedArtist =
    view.name === 'artist' ? artistById(view.id, view.artistName) : null;
  const savedConcerts = savedIds
    .map((id) => knownConcerts.get(id) || seatgeek.findConcertById(id))
    .filter(Boolean)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="app">
      <NavBar
        view={view.name}
        onNavigate={navigate}
        savedCount={savedIds.length}
        spotifyConnected={spotifyConnected}
        onConnectSpotify={connectSpotify}
        onDisconnectSpotify={disconnectSpotify}
      />

      {view.name === 'feed' && (
        <Feed
          artists={artists}
          followedIds={followedIds}
          feedConcerts={feedConcerts}
          feedLoading={feedLoading}
          releases={releases}
          savedIds={savedIds}
          artistById={artistById}
          spotifyConnected={spotifyConnected}
          onToggleFollow={toggleFollow}
          onToggleSave={toggleSave}
          onOpenConcert={openConcert}
          onOpenArtist={openArtist}
        />
      )}

      {view.name === 'discover' && (
        <Discover
          concerts={allConcerts}
          savedIds={savedIds}
          artistById={artistById}
          onToggleSave={toggleSave}
          onOpenConcert={openConcert}
        />
      )}

      {view.name === 'saved' && (
        <main className="page">
          <section className="hero hero-small">
            <h1>Saved shows</h1>
            <p>{savedConcerts.length} show{savedConcerts.length === 1 ? '' : 's'} saved.</p>
          </section>
          {savedConcerts.length === 0 ? (
            <p className="empty">
              Nothing saved yet. Tap Save on any show in Feed or Discover.
            </p>
          ) : (
            <div className="card-grid">
              {savedConcerts.map((concert) => (
                <ConcertCard
                  key={concert.id}
                  concert={concert}
                  artist={artistById(concert.artistId, concert.matchedArtist || concert.artistName)}
                  isSaved
                  onToggleSave={toggleSave}
                  onOpen={openConcert}
                />
              ))}
            </div>
          )}
        </main>
      )}

      {view.name === 'history' && (
        <History
          loggedShows={loggedShows}
          concertsById={knownConcerts}
          artistById={artistById}
          onOpenConcert={openConcert}
        />
      )}

      {view.name === 'concert' && !selectedConcert && (
        <main className="page">
          <button className="btn btn-ghost back-btn" onClick={goBack}>← Back</button>
          <p className="empty">Loading that show…</p>
        </main>
      )}

      {view.name === 'concert' && selectedConcert && (
        <ConcertDetail
          concert={selectedConcert}
          artist={artistById(
            selectedConcert.artistId,
            selectedConcert.matchedArtist || selectedConcert.artistName
          )}
          isSaved={savedIds.includes(selectedConcert.id)}
          existingLog={loggedShows.find((l) => l.concertId === selectedConcert.id) || null}
          onToggleSave={toggleSave}
          onLogShow={logShow}
          onOpenArtist={openArtist}
          onBack={goBack}
        />
      )}

      {view.name === 'artist' && selectedArtist && (
        <ArtistPage
          artist={selectedArtist}
          concerts={artistConcerts}
          loading={artistLoading}
          isFollowing={followedIds.includes(selectedArtist.id)}
          savedIds={savedIds}
          artistById={artistById}
          onToggleFollow={toggleFollow}
          onToggleSave={toggleSave}
          onOpenConcert={openConcert}
          onBack={goBack}
        />
      )}

      <footer className="footer">
        Headliner, HCDE 438 final project. Concert listings from SeatGeek.
        {spotifyConnected ? ' Artists from your Spotify.' : ' Connect Spotify to see your artists.'}
      </footer>
    </div>
  );
}
