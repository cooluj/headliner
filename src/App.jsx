import { useEffect, useMemo, useState } from 'react';
import NavBar from './components/NavBar.jsx';
import Feed from './components/Feed.jsx';
import Discover from './components/Discover.jsx';
import History from './components/History.jsx';
import ConcertDetail from './components/ConcertDetail.jsx';
import ArtistPage from './components/ArtistPage.jsx';
import A7Export from './components/A7Export.jsx';
import * as spotify from './services/spotify.js';
import * as spotifyAuth from './services/spotifyAuth.js';
import * as ticketmaster from './services/ticketmaster.js';
import * as firebase from './services/firebase.js';

// Headliner — midpoint build.
// All data flows through the service layer:
//   spotifyAuth.js -> Spotify sign-in (Authorization Code + PKCE)
//   spotify.js     -> artists, follows, new releases (real Spotify API when
//                     connected, mock data otherwise)
//   ticketmaster.js-> concert listings (mock data — real API is a later step)
//   firebase.js    -> saved shows, logged shows, follow edits (Firestore,
//                     users/demo-user; localStorage fallback)
export default function App() {
  if (new URLSearchParams(window.location.search).has('a7export')) {
    return <A7Export />;
  }
  const [artists, setArtists] = useState([]);
  const [followedIds, setFollowedIds] = useState([]);
  const [allConcerts, setAllConcerts] = useState([]);
  const [feedConcerts, setFeedConcerts] = useState([]);
  const [releases, setReleases] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [loggedShows, setLoggedShows] = useState([]);
  const [view, setView] = useState({ name: 'feed' });
  const [loading, setLoading] = useState(true);
  const [spotifyConnected, setSpotifyConnected] = useState(false);

  // Id lookup covers the display artists first, then the mock catalog, so
  // mock concert listings still resolve to artist names/colors while the
  // user is connected to Spotify (when the display list is Spotify-only).
  const artistById = useMemo(() => {
    const map = new Map();
    for (const a of spotify.getMockArtistCatalog()) map.set(a.id, a);
    for (const a of artists) map.set(a.id, a);
    return (id) => map.get(id) || { name: 'Unknown artist', genre: '', color: '#444', monthlyListeners: '' };
  }, [artists]);

  // Initial load: finish any Spotify sign-in redirect first, then artists +
  // follows from Spotify, user data from Firebase, the full Seattle
  // calendar from Ticketmaster.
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
        ticketmaster.getAllConcerts('Seattle'),
      ]);
      // While connected, Spotify's followed list is the source of truth and
      // the Firestore follow list is left untouched. Otherwise the follows
      // live in Firestore (seeded from the Spotify/mock import).
      const follows = connected
        ? spotifyFollows
        : await firebase.getFollowedArtistIds(spotifyFollows);
      setArtists(artistList);
      setFollowedIds(follows);
      setSavedIds(saved);
      setLoggedShows(logged);
      setAllConcerts(concerts);
      setLoading(false);
    })();
  }, []);

  // The feed (concerts + releases) is derived from who the user follows.
  useEffect(() => {
    if (loading) return;
    (async () => {
      const [concerts, rels] = await Promise.all([
        ticketmaster.getConcertsByArtists(followedIds),
        spotify.getNewReleases(followedIds),
      ]);
      setFeedConcerts(concerts);
      setReleases(rels);
    })();
  }, [followedIds, loading]);

  const toggleFollow = async (artistId) => {
    const next = followedIds.includes(artistId)
      ? followedIds.filter((id) => id !== artistId)
      : [...followedIds, artistId];
    setFollowedIds(next);
    // While connected, Spotify's own followed list is the source of truth,
    // so in-app toggles only adjust this session's feed and are not written
    // to Firestore (the Firestore list belongs to the not-connected state).
    if (!spotifyConnected) {
      await firebase.setFollowedArtistIds(next);
    }
  };

  const connectSpotify = () => {
    spotifyAuth.loginWithSpotify();
  };

  const disconnectSpotify = () => {
    spotifyAuth.logoutSpotify();
    // Reload so every view re-loads in the not-connected (mock data) state.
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

  const openConcert = (id) => setView({ name: 'concert', id });
  const openArtist = (id) => setView({ name: 'artist', id });
  const navigate = (v) => setView(v);

  if (loading) {
    return (
      <div className="app">
        <p className="loading">Loading your feed…</p>
      </div>
    );
  }

  const selectedConcert =
    view.name === 'concert' ? ticketmaster.findConcertById(view.id) : null;
  const selectedArtist = view.name === 'artist' ? artistById(view.id) : null;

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

      {view.name === 'history' && (
        <History loggedShows={loggedShows} artistById={artistById} onOpenConcert={openConcert} />
      )}

      {view.name === 'concert' && selectedConcert && (
        <ConcertDetail
          concert={selectedConcert}
          artist={artistById(selectedConcert.artistId)}
          isSaved={savedIds.includes(selectedConcert.id)}
          existingLog={loggedShows.find((l) => l.concertId === selectedConcert.id) || null}
          onToggleSave={toggleSave}
          onLogShow={logShow}
          onOpenArtist={openArtist}
          onBack={() => setView({ name: 'feed' })}
        />
      )}

      {view.name === 'artist' && selectedArtist && (
        <ArtistPage
          artist={selectedArtist}
          concerts={allConcerts.filter((c) => c.artistId === selectedArtist.id)}
          isFollowing={followedIds.includes(selectedArtist.id)}
          savedIds={savedIds}
          artistById={artistById}
          onToggleFollow={toggleFollow}
          onToggleSave={toggleSave}
          onOpenConcert={openConcert}
          onBack={() => setView({ name: 'feed' })}
        />
      )}

      <footer className="footer">
        Headliner · HCDE 438 Final Project · Midpoint build —{' '}
        {spotifyConnected
          ? 'artists, follows, and new releases live from your Spotify; concert listings are demo data; saved shows and history stored in Cloud Firestore.'
          : 'demo artist and release data (connect Spotify for your real library); concert listings are demo data; saved shows, history, and follows stored in Cloud Firestore.'}
      </footer>
    </div>
  );
}
