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
- **SeatGeek API** — real Seattle concert listings, matched to the
  artists you follow → `src/services/seatgeek.js`. Ticketmaster was the
  first plan, but developer access never turned on, so I switched to
  SeatGeek. If the API fails, the app shows demo listings instead
- **Firebase / Cloud Firestore** — followed artists, saved shows, and
  logged/attended shows, stored in one document (`users/demo-user`) in the
  `headliner-ujjawal` project → `src/services/firebase.js`
  (config in `src/firebaseConfig.js`)
- **date-fns** — date formatting

Components only ever talk to the service layer, never to data sources
directly — so the mock data can be swapped for live APIs service by service.

## Current state — final build (FP3)

**Working:**
- Home feed: artists you follow, their upcoming Seattle shows, and new
  releases
- **Spotify sign-in (real):** "Connect Spotify" signs you in to your own
  Spotify account. The app then shows your real followed artists (or top
  artists), with real photos and genres. If you are not connected, it
  shows demo data instead
- **Concert listings (real):** upcoming Seattle shows come from the
  SeatGeek API. The feed keeps only shows by artists you follow. Discover
  shows every upcoming Seattle concert, with search and sort by date or
  price. If SeatGeek fails, the app falls back to demo listings
- Concert detail page: date, venue, ticket link, save button, and a
  "log attended" form with a 1–5 star rating and a short note
- Artist pages with follow/unfollow and upcoming shows
- History view: shows you logged, with your ratings and notes
- Saved shows, logged shows, and follow edits are stored in **Cloud
  Firestore**, so they show up on any device. If Firestore is down, the
  app falls back to localStorage

**Limits, stated plainly:**
- One shared demo user. There is no per-person login yet, so everyone
  who opens the app sees the same saved and logged shows
- SeatGeek does not list a price for every show. Those cards say
  "Price on SeatGeek" instead of guessing
- Seattle only. The city is fixed in the code

**Setup for concert listings:** set `VITE_SEATGEEK_CLIENT_ID` in `.env`
(local) and in the Vercel project settings (production), then redeploy.
Without it, the app runs on demo listings.
