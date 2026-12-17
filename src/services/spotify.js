// Gets followed artists, top artists, and new releases from Spotify.
// If Spotify is not connected, it uses the demo data instead.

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
// is no usable token. Throws on other HTTP/network failures, callers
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
        // Every followed artist, not just the first page. Spotify
        // returns 50 at a time with a cursor. Stopping at page one
        // meant artists followed earlier (Fisher, for one) never
        // reached the feed at all.
        const followedItems = [];
        let after = null;
        for (let page = 0; page < 6; page += 1) {
          const url =
            `${API_BASE}/me/following?type=artist&limit=50` +
            (after ? `&after=${encodeURIComponent(after)}` : '');
          const data = await spotifyFetch(url);
          if (!data) return null;
          const items = (data.artists && data.artists.items) || [];
          followedItems.push(...items);
          after = data.artists?.cursors?.after || null;
          if (!after || items.length === 0) break;
        }
        // Top artists too. Listening to someone a lot without
        // following them should still put their shows in the feed.
        let topItems = [];
        try {
          const topData = await spotifyFetch(
            `${API_BASE}/me/top/artists?limit=50&time_range=medium_term`
          );
          topItems = (topData && topData.items) || [];
        } catch {
          // Top list is a bonus, followed list still works without it.
        }
        const byId = new Map();
        for (const a of [...followedItems, ...topItems]) {
          if (a && a.id && !byId.has(a.id)) byId.set(a.id, a);
        }
        const artists = [...byId.values()].map(mapArtist);
        if (artists.length === 0) return null;
        return {
          artists,
          // Feed list: followed plus top. The follow buttons in the
          // app edit this list for the session.
          followedIds: artists.map((a) => a.id),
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

// The feed list: followed artists plus top artists while connected,
// otherwise the demo follows.
export async function getFollowedArtistIds() {
  const loaded = await loadSpotifyArtists();
  return loaded ? loaded.followedIds : defaultFollowedArtistIds;
}

// The mock artist catalog. App.jsx merges these into its id lookup (behind
// the display artists) so the demo listings still resolve to
// real names/colors while the user is connected to Spotify and the display
// list holds only their Spotify artists.
export function getMockArtistCatalog() {
  return mockArtists;
}

// --- New releases ------------------------------------------------------------------

// Connected: new releases from my artists first. Spotify's endpoint
// is a global list, so filter it down; if none of mine released
// anything, show the global list and each row links to Spotify.
// Not connected / API failure: mock releases from followed artists.
export async function getNewReleases(followedIds) {
  try {
    const data = await spotifyFetch(
      `${API_BASE}/browse/new-releases?limit=50&country=US`
    );
    const items = (data && data.albums && data.albums.items) || [];
    if (items.length > 0) {
      const releases = items.map(mapRelease);
      const mine = releases.filter((r) => followedIds.includes(r.artistId));
      return mine.length > 0 ? mine : releases.slice(0, 12);
    }
  } catch (err) {
    console.warn('Headliner: Spotify new releases failed, using mock data.', err);
  }
  return mockReleases.filter((r) => followedIds.includes(r.artistId));
}
