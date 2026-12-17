// SeatGeek service — real Seattle concert listings.
//
// Ticketmaster developer access never turned on, so concert listings come
// from the SeatGeek API instead. It asks for concert events in Seattle,
// sorted by date. For the feed, it keeps only shows by artists the user
// follows on Spotify. Each result is turned into the same concert shape
// the app already uses, so no component had to change.
//
// If there is no client id, or the API call fails, every function falls
// back to the demo listings in data/mockData.js. The app never breaks.

import { concerts, pastConcerts, artists as mockArtists } from '../data/mockData.js';
import { getArtists } from './spotify.js';

const CLIENT_ID = import.meta.env.VITE_SEATGEEK_CLIENT_ID;
const API_BASE = 'https://api.seatgeek.com/2/events';
const ALL_CONCERTS = [...concerts, ...pastConcerts];

// Real listings seen this session, by id. The detail view looks a concert
// up by id, so async results are saved here first.
const liveCache = new Map();
function cacheConcerts(list) {
  for (const c of list) liveCache.set(c.id, c);
  return list;
}

async function fetchEvents(params) {
  const query = new URLSearchParams({
    client_id: CLIENT_ID,
    'taxonomies.name': 'concert',
    sort: 'datetime_local.asc',
    ...params,
  });
  const res = await fetch(`${API_BASE}?${query.toString()}`);
  if (!res.ok) throw new Error(`SeatGeek API ${res.status}`);
  const data = await res.json();
  return data.events || [];
}

// One shared Seattle load per session.
let cityPromise = null;
function fetchCityEvents(city) {
  if (!cityPromise) {
    cityPromise = fetchEvents({ 'venue.city': city, per_page: '100' }).catch((err) => {
      cityPromise = null; // let a later call retry
      throw err;
    });
  }
  return cityPromise;
}

function normalizeName(name) {
  return String(name || '').toLowerCase().replace(/[.'’]/g, '').replace(/\s+/g, ' ').trim();
}
function slugify(name) {
  return normalizeName(name).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// Artist name <-> id, from the demo catalog plus Spotify artists.
let mapsPromise = null;
function loadArtistMaps() {
  if (!mapsPromise) {
    mapsPromise = (async () => {
      const byName = new Map();
      const byId = new Map();
      const add = (a) => {
        if (a && a.name && a.id) {
          byName.set(normalizeName(a.name), a.id);
          byId.set(a.id, a.name);
        }
      };
      mockArtists.forEach(add);
      try {
        (await getArtists()).forEach(add);
      } catch {
        // Spotify list unavailable — demo catalog still works.
      }
      return { byName, byId };
    })();
  }
  return mapsPromise;
}

// '2026-12-16T19:00:00' -> { date: '2026-12-16', time: '7:00 PM' }
function splitDateTime(local) {
  if (!local) return null;
  const [date, timePart] = local.split('T');
  if (!date) return null;
  let time = 'TBA';
  if (timePart) {
    const [h, m] = timePart.split(':').map(Number);
    if (!Number.isNaN(h)) {
      const suffix = h >= 12 ? 'PM' : 'AM';
      const hour12 = h % 12 === 0 ? 12 : h % 12;
      time = `${hour12}:${String(m || 0).padStart(2, '0')} ${suffix}`;
    }
  }
  return { date, time };
}

// SeatGeek event -> the app's concert shape. Null if no date.
function mapEvent(event, byName) {
  const when = splitDateTime(event.datetime_local);
  if (!when || event.datetime_tbd) return null;
  const performer = (event.performers && event.performers[0]) || {};
  const artistName = performer.name || event.short_title || event.title || '';
  const venue = event.venue || {};
  const stats = event.stats || {};
  return {
    id: `sg-${event.id}`,
    artistId: byName.get(normalizeName(artistName)) || `sg-${slugify(artistName)}`,
    artistName,
    date: when.date,
    time: when.time,
    venue: venue.name || 'Venue TBA',
    city: venue.city || 'Seattle',
    price: stats.lowest_price != null ? Math.round(stats.lowest_price) : 0,
    priceMax: stats.highest_price != null ? Math.round(stats.highest_price) : null,
    tag: null,
    ticketUrl: event.url || null,
    image: performer.image || null,
  };
}

async function mapEvents(events) {
  const { byName } = await loadArtistMaps();
  const byId = new Map();
  for (const event of events) {
    const concert = mapEvent(event, byName);
    if (concert && !byId.has(concert.id)) byId.set(concert.id, concert);
  }
  return [...byId.values()].sort((a, b) => a.date.localeCompare(b.date));
}

// Demo fallbacks.
const mockAll = (city) => concerts.filter((c) => c.city === city).sort((a, b) => a.date.localeCompare(b.date));
const mockByArtists = (ids) => concerts.filter((c) => ids.includes(c.artistId)).sort((a, b) => a.date.localeCompare(b.date));
const mockByArtist = (id) => concerts.filter((c) => c.artistId === id).sort((a, b) => a.date.localeCompare(b.date));

// Every upcoming Seattle concert (Discover view).
export async function getAllConcerts(city = 'Seattle') {
  if (!CLIENT_ID) return mockAll(city);
  try {
    const mapped = await mapEvents(await fetchCityEvents(city));
    if (mapped.length > 0) return cacheConcerts(mapped);
  } catch (err) {
    console.warn('Headliner: SeatGeek load failed, using demo data.', err);
  }
  return mockAll(city);
}

// Upcoming Seattle shows by followed artists (the feed). Filters the
// Seattle calendar by artist name, then searches SeatGeek directly for
// followed artists who did not show up there (capped at 10 searches).
export async function getConcertsByArtists(artistIds) {
  if (!CLIENT_ID) return mockByArtists(artistIds);
  try {
    const { byId } = await loadArtistMaps();
    const names = artistIds.map((id) => byId.get(id)).filter(Boolean);
    if (names.length === 0) return mockByArtists(artistIds);
    const wanted = new Set(names.map(normalizeName));

    const cityMapped = await mapEvents(await fetchCityEvents('Seattle'));
    const matched = cityMapped.filter((c) => wanted.has(normalizeName(c.artistName)));
    const matchedNames = new Set(matched.map((c) => normalizeName(c.artistName)));

    const extra = [];
    const unmatched = names.filter((n) => !matchedNames.has(normalizeName(n)));
    for (const name of unmatched.slice(0, 10)) {
      try {
        const events = await fetchEvents({ q: name, 'venue.city': 'Seattle', per_page: '20' });
        const mapped = await mapEvents(events);
        extra.push(...mapped.filter((c) => normalizeName(c.artistName) === normalizeName(name)));
      } catch {
        // One artist failing should not break the whole feed.
      }
    }
    const merged = new Map([...matched, ...extra].map((c) => [c.id, c]));
    return cacheConcerts([...merged.values()].sort((a, b) => a.date.localeCompare(b.date)));
  } catch (err) {
    console.warn('Headliner: SeatGeek artist load failed, using demo data.', err);
    return mockByArtists(artistIds);
  }
}

// Upcoming Seattle shows for one artist (artist page).
export async function getConcertsByArtist(artistId) {
  if (!CLIENT_ID) return mockByArtist(artistId);
  try {
    const { byId } = await loadArtistMaps();
    const name = byId.get(artistId);
    if (!name) return mockByArtist(artistId);
    const events = await fetchEvents({ q: name, 'venue.city': 'Seattle', per_page: '20' });
    const mapped = (await mapEvents(events)).filter(
      (c) => normalizeName(c.artistName) === normalizeName(name)
    );
    return cacheConcerts(mapped);
  } catch (err) {
    console.warn('Headliner: SeatGeek artist page failed, using demo data.', err);
    return mockByArtist(artistId);
  }
}

export async function getConcertById(id) {
  return liveCache.get(id) || ALL_CONCERTS.find((c) => c.id === id) || null;
}

export function findConcertById(id) {
  return liveCache.get(id) || ALL_CONCERTS.find((c) => c.id === id) || null;
}
