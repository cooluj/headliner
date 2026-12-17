// Seattle-area concert listings from SeatGeek. My Ticketmaster access
// never turned on, so I switched. Demo listings are the fallback.

import { concerts, artists as mockArtists } from '../data/mockData.js';
import { getArtists } from './spotify.js';

const CLIENT_ID = import.meta.env.VITE_SEATGEEK_CLIENT_ID;
const API_BASE = 'https://api.seatgeek.com/2/events';

// Seattle, with a 50 mile range so Tacoma, Everett, Auburn, Kent and
// Redmond shows count as "in town" too. City-only search missed those.
const METRO = { lat: '47.6062', lon: '-122.3321', range: '50mi' };

const ALL_CONCERTS = concerts;

// Real listings seen this session, by id. Detail, saved and history
// views look concerts up by id, so results are saved here first.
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
  return res.json();
}

// Every upcoming concert in the Seattle area, all pages. One page is
// only the next few weeks, which is why shows a month or two out (and
// the artists playing them) never showed up in the feed. Seattle has
// about 600 listed concerts, so this is about 7 requests, loaded once.
let metroPromise = null;
function fetchMetroEvents() {
  if (!metroPromise) {
    metroPromise = (async () => {
      const first = await fetchEvents({ ...METRO, per_page: '100', page: '1' });
      const total = (first.meta && first.meta.total) || first.events.length;
      const pages = Math.min(Math.ceil(total / 100), 10);
      const rest = await Promise.all(
        Array.from({ length: pages - 1 }, (_, i) =>
          fetchEvents({ ...METRO, per_page: '100', page: String(i + 2) })
            .then((d) => d.events || [])
            .catch(() => [])
        )
      );
      return [...(first.events || []), ...rest.flat()];
    })().catch((err) => {
      metroPromise = null; // let a later call retry
      throw err;
    });
  }
  return metroPromise;
}

// Names have to match across Spotify and SeatGeek, and they often do
// not: "Jhené Aiko" vs "Jhene Aiko", "Tyler, The Creator" vs "Tyler the
// Creator", "FISHER" vs "Fisher", "A$AP Rocky", "Fred again..".
// Strip accents and punctuation and compare what is left.
export function normalizeName(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
function slugify(name) {
  return normalizeName(name).replace(/\s+/g, '-');
}

// Artist name <-> id, from the demo catalog plus my Spotify artists.
// Also keeps each artist's Spotify photo by name and id: SeatGeek
// sends no performer image at all (checked, 0 of 300 events), so the
// Spotify photo is the only real artist image a card can show.
let mapsPromise = null;
function loadArtistMaps() {
  if (!mapsPromise) {
    mapsPromise = (async () => {
      const byName = new Map();
      const byId = new Map();
      const imageByName = new Map();
      const imageById = new Map();
      const add = (a) => {
        if (a && a.name && a.id) {
          byName.set(normalizeName(a.name), a.id);
          byId.set(a.id, a.name);
          if (a.image) {
            imageByName.set(normalizeName(a.name), a.image);
            imageById.set(a.id, a.image);
          }
        }
      };
      mockArtists.forEach(add);
      try {
        (await getArtists()).forEach(add);
      } catch {
        // Spotify list unavailable, demo catalog still works.
      }
      return { byName, byId, imageByName, imageById };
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

// SeatGeek event -> the app's concert shape. Null for junk listings:
// no date, date still to be announced, outside Washington, or a
// placeholder date years out (SeatGeek has some dated 2035).
function mapEvent(event, maps) {
  const { byName, imageByName } = maps;
  const when = splitDateTime(event.datetime_local);
  if (!when || event.datetime_tbd || event.date_tbd) return null;
  const venue = event.venue || {};
  if (venue.state && venue.state !== 'WA') return null;
  // Seattle date, not UTC: in the evening UTC is already tomorrow,
  // which dropped tonight's shows.
  const today = new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Los_Angeles',
  });
  const horizon = new Date(Date.now() + 18 * 30 * 24 * 3600 * 1000)
    .toISOString()
    .slice(0, 10);
  if (when.date < today || when.date > horizon) return null;

  const performers = event.performers || [];
  const primary = performers.find((p) => p.primary) || performers[0] || {};
  const artistName = primary.name || event.short_title || event.title || '';
  if (!artistName) return null;
  const stats = event.stats || {};
  return {
    id: `sg-${event.id}`,
    artistId: byName.get(normalizeName(artistName)) || `sg-${slugify(artistName)}`,
    artistName,
    // Every performer on the bill, so a followed artist opening for
    // someone else still matches the feed.
    performerNames: performers.map((p) => p.name).filter(Boolean),
    date: when.date,
    time: event.time_tbd ? 'TBA' : when.time,
    venue: venue.name || 'Venue TBA',
    city: venue.city || 'Seattle',
    price: stats.lowest_price != null ? Math.round(stats.lowest_price) : 0,
    priceMax: stats.highest_price != null ? Math.round(stats.highest_price) : null,
    tag: null,
    ticketUrl:
      event.url && event.url.startsWith('https://seatgeek.com/') ? event.url : null,
    // Card photo: SeatGeek performer image if it ever sends one,
    // else the Spotify photo of any performer on the bill I have
    // (headliner first). Null means the card uses gradient+initials.
    image:
      primary.image ||
      (primary.images &&
        (primary.images.huge || primary.images.large || primary.images.medium)) ||
      performers.map((p) => imageByName.get(normalizeName(p.name))).find(Boolean) ||
      null,
    // SeatGeek sends no artist photo, but it does send a color.
    color: primary.ada_dominant_image_color || null,
  };
}

async function mapEvents(events) {
  const maps = await loadArtistMaps();
  const byId = new Map();
  for (const event of events) {
    const concert = mapEvent(event, maps);
    if (concert && !byId.has(concert.id)) byId.set(concert.id, concert);
  }
  return [...byId.values()].sort((a, b) => a.date.localeCompare(b.date));
}

// The full Seattle-area calendar, mapped once per session.
let metroConcertsPromise = null;
function loadMetroConcerts() {
  if (!metroConcertsPromise) {
    metroConcertsPromise = fetchMetroEvents()
      .then(mapEvents)
      .then(cacheConcerts)
      .catch((err) => {
        metroConcertsPromise = null;
        throw err;
      });
  }
  return metroConcertsPromise;
}

// Demo fallbacks.
const mockAll = (city) => concerts.filter((c) => c.city === city).sort((a, b) => a.date.localeCompare(b.date));
const mockByArtists = (ids) => concerts.filter((c) => ids.includes(c.artistId)).sort((a, b) => a.date.localeCompare(b.date));
const mockByArtist = (id) => concerts.filter((c) => c.artistId === id).sort((a, b) => a.date.localeCompare(b.date));

// Every upcoming Seattle-area concert (Discover view).
export async function getAllConcerts(city = 'Seattle') {
  if (!CLIENT_ID) return mockAll(city);
  try {
    const mapped = await loadMetroConcerts();
    if (mapped.length > 0) return mapped;
  } catch (err) {
    console.warn('Headliner: SeatGeek load failed, using demo data.', err);
  }
  return mockAll(city);
}

// Upcoming Seattle-area shows by artists I follow or listen to most
// (the feed). Matches every performer on the bill against the full
// area calendar, so no artist gets cut off by a search limit.
export async function getConcertsByArtists(artistIds) {
  if (!CLIENT_ID) return mockByArtists(artistIds);
  try {
    const { byId, imageById } = await loadArtistMaps();
    // normalized name -> my artist id
    const wanted = new Map();
    for (const id of artistIds) {
      const name = byId.get(id);
      if (name) wanted.set(normalizeName(name), { id, name });
    }
    if (wanted.size === 0) return mockByArtists(artistIds);

    const metro = await loadMetroConcerts();
    const matched = [];
    for (const concert of metro) {
      const names = concert.performerNames?.length
        ? concert.performerNames
        : [concert.artistName];
      const hit = names.map((n) => wanted.get(normalizeName(n))).find(Boolean);
      if (hit) {
        matched.push({
          ...concert,
          artistId: hit.id,
          matchedArtist: hit.name,
          image: concert.image || imageById.get(hit.id) || null,
        });
      }
    }
    return cacheConcerts(matched);
  } catch (err) {
    console.warn('Headliner: SeatGeek artist load failed, using demo data.', err);
    return mockByArtists(artistIds);
  }
}

// Upcoming Seattle-area shows for one artist (artist page). Works for
// artists from Discover too, not just ones I follow: nameHint is the
// name shown on the card they clicked.
export async function getConcertsByArtist(artistId, nameHint) {
  if (!CLIENT_ID) return mockByArtist(artistId);
  try {
    const { byId } = await loadArtistMaps();
    const name = byId.get(artistId) || nameHint;
    if (!name) return mockByArtist(artistId);
    const target = normalizeName(name);
    const metro = await loadMetroConcerts();
    let found = metro.filter((c) =>
      (c.performerNames?.length ? c.performerNames : [c.artistName]).some(
        (n) => normalizeName(n) === target
      )
    );
    if (found.length === 0) {
      // Not in the 50 mile calendar. One direct search across WA.
      const data = await fetchEvents({
        q: name,
        'venue.state': 'WA',
        per_page: '50',
      });
      found = (await mapEvents(data.events || [])).filter((c) =>
        (c.performerNames?.length ? c.performerNames : [c.artistName]).some(
          (n) => normalizeName(n) === target
        )
      );
    }
    return cacheConcerts(found);
  } catch (err) {
    console.warn('Headliner: SeatGeek artist page failed, using demo data.', err);
    return mockByArtist(artistId);
  }
}

// One concert by id. Saved and logged live shows have to survive a
// reload, when the session cache is empty, so sg- ids are fetched
// back from SeatGeek by their event id.
export async function getConcertById(id) {
  const known = findConcertById(id);
  if (known) return known;
  if (!CLIENT_ID || !String(id).startsWith('sg-')) return null;
  try {
    const res = await fetch(
      `${API_BASE}/${String(id).slice(3)}?client_id=${encodeURIComponent(CLIENT_ID)}`
    );
    if (!res.ok) return null;
    const event = await res.json();
    const [concert] = await mapEvents([event]);
    if (concert) cacheConcerts([concert]);
    return concert || null;
  } catch {
    return null;
  }
}

export async function getConcertsByIds(ids) {
  const unique = [...new Set(ids || [])];
  const found = await Promise.all(unique.map((id) => getConcertById(id)));
  return found.filter(Boolean);
}

export function findConcertById(id) {
  return liveCache.get(id) || ALL_CONCERTS.find((c) => c.id === id) || null;
}
