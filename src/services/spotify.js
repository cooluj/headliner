// ---------------------------------------------------------------------------
// Spotify service — talks to the Spotify Web API in the finished app.
//
// REAL FLOW (Week 3 of the FP1 plan — Spotify sign-in and artist import):
//   SENT UP:   the user signs in with Spotify (OAuth 2.0 authorization-code
//              flow with PKCE). The app sends the resulting access token with
//              each request, plus scopes: user-follow-read, user-top-read,
//              user-library-read.
//                GET https://api.spotify.com/v1/me/following?type=artist
//                GET https://api.spotify.com/v1/me/top/artists
//                GET https://api.spotify.com/v1/browse/new-releases
//   COMES DOWN: the artists the user follows and listens to most, and new
//              releases from those artists. Headliner normalizes them into
//              the artist/release shapes in data/mockData.js.
//
// CURRENT STATE (Week 1): no OAuth yet — these functions return mock data
// shaped exactly like the normalized API responses, so the UI doesn't change
// when the real calls land.
// ---------------------------------------------------------------------------

import { artists, defaultFollowedArtistIds, releases } from '../data/mockData.js';

// Simulates GET /v1/me/following + /v1/me/top/artists, normalized.
export async function getArtists() {
  return artists;
}

// Which of those artists the signed-in user follows (drives the feed).
export async function getFollowedArtistIds() {
  return defaultFollowedArtistIds;
}

// Simulates GET /v1/browse/new-releases, filtered to followed artists.
export async function getNewReleases(followedIds) {
  return releases.filter((r) => followedIds.includes(r.artistId));
}
