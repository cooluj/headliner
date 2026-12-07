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

## Tech stack

- **React + Vite** — front end, broken into components
  (`NavBar`, `Feed`, `ConcertCard`, `ArtistRow`, `ConcertDetail`,
  `ArtistPage`, `Discover`, `History`)
- **Spotify Web API** — sign-in (OAuth), followed/top artists, new releases
  → `src/services/spotify.js`
- **Ticketmaster Discovery API** — concert search by artist + city
  → `src/services/ticketmaster.js`
- **Firebase (Auth + Firestore)** — followed artists, saved shows, and
  logged/attended shows per user → `src/services/firebase.js`
- **date-fns** — date formatting

Components only ever talk to the service layer, never to data sources
directly — so the mock data can be swapped for live APIs service by service.

## Current state — Week 1 build (FP2 midpoint)

**Working:**
- Home feed: followed-artist row (follow/unfollow), upcoming concerts from
  followed artists, and a new-releases section
- Discover view: every upcoming Seattle concert, searchable, sortable by
  date or price
- Concert detail view: full show info, ticket link, save button, and a
  "log attended" flow with a 1–5 star rating and a short note
- Artist pages with follow/unfollow and their upcoming shows
- History view: logged/attended shows with ratings and notes
- Saved shows, logged shows, and follow edits persist across reloads
  (localStorage)

**Stubbed (data flow documented in each service file):**
- `spotify.js` returns mock artist/release data — real OAuth sign-in and
  artist import land in Week 3
- `ticketmaster.js` returns mock Seattle listings — real Discovery API
  queries land in Week 2
- `firebase.js` is backed by localStorage — Firestore (per-user, synced)
  replaces it in Week 3

**Next:** Ticketmaster integration (Week 2) → Spotify sign-in + Firestore
(Week 3) → feed assembly, polish, deployment (Week 4).
