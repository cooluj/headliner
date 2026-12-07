# Headliner

**Never find out about a show too late.**

Headliner is a concert-discovery web app for Spotify listeners. It imports the
artists you follow on Spotify, matches them against concert listings in your
city (Seattle), and puts three things in one feed: upcoming shows from your
artists, newly announced tour dates and new releases, and — the part
Bandsintown and Songkick leave out — your own concert history: every show
you've attended, logged with a rating and a note.

Built as the final project for **HCDE 438** (FP1 proposal → FP2 midpoint →
FP3 final).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build:

```bash
npm run build
npm run preview
```

### Spotify setup

The Spotify integration is real but needs a Client ID from your own
Spotify Developer app (https://developer.spotify.com/dashboard):

1. Copy `.env.example` to `.env` and set `VITE_SPOTIFY_CLIENT_ID`.
2. In the Spotify app's settings, register the redirect URI
   `http://localhost:5173/` (the app sends `redirect_uri = <origin>/`, so
   register the production origin the same way — see `.env.example`).
3. In production, set `VITE_SPOTIFY_CLIENT_ID` in the Vercel project env
   vars (Project → Settings → Environment Variables) and redeploy.

Without a Client ID the app still runs — it just stays in the
not-connected state and uses the built-in demo data.

## Tech stack

- **React + Vite** — front end, broken into components
  (`NavBar`, `Feed`, `ConcertCard`, `ArtistRow`, `ConcertDetail`,
  `ArtistPage`, `Discover`, `History`)
- **Spotify Web API** — sign-in via the Authorization Code + PKCE flow
  (client-only, no secret; `src/services/spotifyAuth.js`), followed/top
  artists and new releases → `src/services/spotify.js`. Falls back to demo
  data whenever the user isn't connected or the API fails
- **Ticketmaster Discovery API** — concert search by artist + city
  → `src/services/ticketmaster.js`
- **Firebase / Cloud Firestore** — followed artists, saved shows, and
  logged/attended shows, stored in one document (`users/demo-user`) in the
  `headliner-ujjawal` project → `src/services/firebase.js`
  (config in `src/firebaseConfig.js`)
- **date-fns** — date formatting

Components only ever talk to the service layer, never to data sources
directly — so the mock data can be swapped for live APIs service by service.

## Current state — Week 1 build (FP2 midpoint)

**Working:**
- Home feed: followed-artist row (follow/unfollow), upcoming concerts from
  followed artists, and a new-releases section
- **Spotify sign-in (real):** "Connect Spotify" in the nav bar runs the
  Authorization Code + PKCE flow against the user's own Spotify account
  (scopes `user-follow-read`, `user-top-read`; tokens stored locally,
  refreshed automatically). When connected, the artist row and artist
  pages show the user's **real** followed artists (or their top artists
  if they follow nobody) with real photos, genres, and follower counts,
  the new-releases section shows Spotify's current releases, and the
  followed list comes from the API itself. When not connected — or if the
  API fails — everything falls back to the demo data below, unchanged
- Discover view: every upcoming Seattle concert, searchable, sortable by
  date or price
- Concert detail view: full show info, ticket link, save button, and a
  "log attended" flow with a 1–5 star rating and a short note
- Artist pages with follow/unfollow and their upcoming shows
- History view: logged/attended shows with ratings and notes
- Saved shows, logged shows, and (while not connected to Spotify) follow
  edits persist in **Cloud Firestore** (project `headliner-ujjawal`,
  Firestore (default) database in test mode) — everything lives in a
  single document, `users/demo-user`, with `savedIds`, `logged`, and
  `followedIds` fields, so the same data shows up on any device. No user
  auth yet (Auth is a later assignment); if Firestore is unreachable, the
  service falls back to localStorage so the app never breaks

**Stubbed (data flow documented in each service file):**
- `ticketmaster.js` returns mock Seattle listings — real Discovery API
  queries land in Week 2. Concert listings stay demo data even when
  Spotify is connected (real artists won't match the demo listings)

**Next:** Ticketmaster integration (Week 2) → Firebase Auth (Week 3) →
feed assembly, polish, deployment (Week 4).
