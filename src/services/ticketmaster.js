// ---------------------------------------------------------------------------
// Ticketmaster service — talks to the Ticketmaster Discovery API in the
// finished app.
//
// REAL FLOW (Week 2 of the FP1 plan — concert search by artist and city):
//   SENT UP:   an API key plus a query — the followed artist names (from the
//              Spotify service) and the user's city, e.g.
//                GET https://app.ticketmaster.com/discovery/v2/events.json
//                      ?apikey=KEY&keyword=Tame+Impala&city=Seattle
//                      &classificationName=music&sort=date,asc
//   COMES DOWN: concert listings for those artists near the city — date,
//              venue, on-sale / ticket links, price ranges — normalized into
//              the concert shape in data/mockData.js.
//
// CURRENT STATE (Week 1): returns mock listings in that same shape.
// ---------------------------------------------------------------------------

import { concerts, pastConcerts } from '../data/mockData.js';

const ALL_CONCERTS = [...concerts, ...pastConcerts];

// Every upcoming concert in the user's city (the Discover view).
export async function getAllConcerts(city = 'Seattle') {
  return concerts
    .filter((c) => c.city === city)
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Upcoming concerts for a set of artists (the personalized feed).
export async function getConcertsByArtists(artistIds) {
  return concerts
    .filter((c) => artistIds.includes(c.artistId))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Upcoming concerts for one artist (the artist page).
export async function getConcertsByArtist(artistId) {
  return concerts
    .filter((c) => c.artistId === artistId)
    .sort((a, b) => a.date.localeCompare(b.date));
}

// One concert by id — includes past shows so logged history can resolve them.
export async function getConcertById(id) {
  return ALL_CONCERTS.find((c) => c.id === id) || null;
}

// Synchronous lookup used when rendering lists that are already loaded.
export function findConcertById(id) {
  return ALL_CONCERTS.find((c) => c.id === id) || null;
}
