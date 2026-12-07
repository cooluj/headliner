// ---------------------------------------------------------------------------
// Spotify service — the user's artists and new releases.
//
// CONNECTED (the user has signed in with Spotify — see spotifyAuth.js):
//   SENT UP:   the OAuth access token (Authorization Code + PKCE flow,
//              scopes user-follow-read + user-top-read) with each request:
//                GET https://api.spotify.com/v1/me/following?type=artist&limit=50
//                GET https://api.spotify.com/v1/me/top/artists?limit=20
//                GET https://api.spotify.com/v1/browse/new-releases?limit=20&country=US
//   COMES DOWN: the artists the user actually follows on Spotify (or, when
//              they follow nobody, their top artists) and Spotify's current
//              new-releases list. Responses are normalized into the artist /
//              release shapes the UI uses (see data/mockData.js).
//   FOLLOWS:   while connected, the followed list from the API is the
//              source of truth — App.jsx does not merge or persist the
//              Firestore follow list in that state.
//
// NOT CONNECTED (or any API failure — 401 after a refresh attempt, network
// error, empty response): every function falls back to the mock data, so
// the app behaves exactly like the Week 1 build and never breaks.
// ---------------------------------------------------------------------------

import {
  artists as mockArtists,
  defaultFollowedArtistIds,
  releases as mockReleases,
} from '../data/mockData.js';
import { getAccessToken, refreshAccessToken } from './spotifyAuth.js';

const API_BASE = 'https://api.spotify.com/v1';

// --- Fetch helper --------------------------------------------------------------

// GET a Spotify API URL with the stored access token. On a 401, tries one
// token refresh and retries once. Returns parsed JSON, or null when there
// is no usable token. Throws on other HTTP/network failures — callers
// catch and fall back to mock data.
async function spotifyFetch(url) {
  let token = await getAccessToken();
  if (!token) return null;

  let res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    token = await refreshAccessToken();
    if (!token) return null;
    res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
  }
  if (!res.ok) throw new Error(`Spotify API ${res.status} for ${url}`);
  return res.json();
}

// --- Normalization ---------------------------------------------------------------

// Gradient colors for artist artwork stand-ins, assigned deterministically
// from the Spotify id so an artist keeps the same color across loads (the
// mock artists carry their own colors in mockData.js).
const COLOR_PALETTE = [
  '#7c3aed', '#65a30d', '#d97706', '#0891b2', '#db2777',
  '#ea580c', '#0d9488', '#4f46e5', '#be185d', '#9333ea',
];

function colorFor(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return COLOR_PALETTE[hash % COLOR_PALETTE.length];
}

function formatCount(n) {
  if (n == null) return '';
  if (n >= 1_000_000) return `${trimZero(n / 1_000_000)}M`;
  if (n >= 1_000) return `${trimZero(n / 1_000)}K`;
  return `${n}`;
}

function trimZero(x) {
  const s = x.toFixed(1);
  return s.endsWith('.0') ? s.slice(0, -2) : s;
}

function titleCase(genre) {
  return genre
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

// Spotify artist object -> the app's artist shape. Spotify has no "monthly
// listeners" in the API, so the follower count fills that display slot and
// listenersLabel says which number it is.
function mapArtist(a) {
  const genres = a.genres || [];
  return {
    id: a.id,
    name: a.name,
    genres,
    genre: genres.length ? titleCase(genres[0]) : 'Spotify Artist',
    image: (a.images && a.images[0] && a.images[0].url) || null,
    color: colorFor(a.id || a.name),
    monthlyListeners: formatCount(a.followers && a.followers.total),
    listenersLabel: 'followers',
    spotifyUrl: (a.external_urls && a.external_urls.spotify) || null,
  };
}

// Spotify album object (from /browse/new-releases) -> the app's release
// shape. artistId/artistName come from the album's first artist; when that
// artist isn't in the app's artist list the feed renders the row from
// artistName + image alone.
function mapRelease(album) {
  const lead = (album.artists && album.artists[0]) || {};
  const typeByAlbumType = {
    album: 'Album',
    single: 'Single',
    compilation: 'Compilation',
  };
  return {
    id: album.id,
    title: album.name,
    artist: lead.name || '',
    artistId: lead.id || null,
    artistName: lead.name || '',
    date: album.release_date,
    image: (album.images && album.images[0] && album.images[0].url) || null,
    type: typeByAlbumType[album.album_type] || 'Album',
    note: 'New on Spotify',
    spotifyUrl: (album.external_urls && album.external_urls.spotify) || null,
  };
}

// --- Artists + follows -----------------------------------------------------------

// One shared load per session: getArtists() and getFollowedArtistIds() are
// called together by App.jsx, and both come from the same API responses.
// Resolves to { artists, followedIds } from the real API, or null when the
// user isn't connected or the API failed (callers then use mock data).
let artistsLoadPromise = null;

function loadSpotifyArtists() {
  if (!artistsLoadPromise) {
    artistsLoadPromise = (async () => {
      try {
        const followedData = await spotifyFetch(
          `${API_BASE}/me/following?type=artist&limit=50`
        );
        if (!followedData) return null;
        const followedItems =
          (followedData.artists && followedData.artists.items) || [];
        if (followedItems.length > 0) {
          return {
            artists: followedItems.map(mapArtist),
            followedIds: followedItems.map((a) => a.id),
          };
        }
        // Follows nobody — fall back to their top artists so the app still
        // personalizes. None of them count as "followed".
        const topData = await spotifyFetch(
          `${API_BASE}/me/top/artists?limit=20&time_range=medium_term`
        );
        if (!topData) return null;
        return {
          artists: (topData.items || []).map(mapArtist),
          followedIds: [],
        };
      } catch (err) {
        console.warn('Headliner: Spotify artist load failed, using mock data.', err);
        return null;
      }
    })();
  }
  return artistsLoadPromise;
}

// The artists shown in the app: the user's real Spotify artists when
// connected, the mock catalog otherwise.
export async function getArtists() {
  const loaded = await loadSpotifyArtists();
  return loaded ? loaded.artists : mockArtists;
}

// Which of those artists the user follows. While connected this is the
// real followed list from the API (empty when the top-artists fallback
// supplied the artists); otherwise the demo follows.
export async function getFollowedArtistIds() {
  const loaded = await loadSpotifyArtists();
  return loaded ? loaded.followedIds : defaultFollowedArtistIds;
}

// The mock artist catalog. App.jsx merges these into its id lookup (behind
// the display artists) so the mock Ticketmaster listings still resolve to
// real names/colors while the user is connected to Spotify and the display
// list holds only their Spotify artists.
export function getMockArtistCatalog() {
  return mockArtists;
}

// --- New releases ------------------------------------------------------------------

// Connected: Spotify's current new releases (global list, not filtered to
// followed artists — the endpoint is already a curated discovery list).
// Not connected / API failure: the mock releases from followed artists,
// exactly as the Week 1 build behaved.
export async function getNewReleases(followedIds) {
  try {
    const data = await spotifyFetch(
      `${API_BASE}/browse/new-releases?limit=20&country=US`
    );
    const items = (data && data.albums && data.albums.items) || [];
    if (items.length > 0) return items.map(mapRelease);
  } catch (err) {
    console.warn('Headliner: Spotify new releases failed, using mock data.', err);
  }
  return mockReleases.filter((r) => followedIds.includes(r.artistId));
}
