// ---------------------------------------------------------------------------
// Headliner — mock data (Week 1 static build)
//
// In the finished app this data comes from live APIs:
//   - artists + releases  -> Spotify Web API        (see services/spotify.js)
//   - concerts            -> Ticketmaster Discovery (see services/ticketmaster.js)
//   - saved / logged shows-> Firebase Firestore     (see services/firebase.js)
//
// Components never import this file directly — they go through the service
// layer, so swapping mock data for real API responses later only touches
// the services, not the UI.
// ---------------------------------------------------------------------------

export const artists = [
  { id: 'tame-impala',        name: 'Tame Impala',        genre: 'Psychedelic Rock', color: '#7c3aed', monthlyListeners: '38M' },
  { id: 'billie-eilish',      name: 'Billie Eilish',      genre: 'Alt Pop',          color: '#65a30d', monthlyListeners: '82M' },
  { id: 'khruangbin',         name: 'Khruangbin',         genre: 'Psych Funk',       color: '#d97706', monthlyListeners: '9M'  },
  { id: 'fred-again',         name: 'Fred again..',       genre: 'Electronic',       color: '#0891b2', monthlyListeners: '21M' },
  { id: 'japanese-breakfast', name: 'Japanese Breakfast', genre: 'Indie Rock',       color: '#db2777', monthlyListeners: '6M'  },
  { id: 'tyler-the-creator',  name: 'Tyler, The Creator', genre: 'Hip-Hop',          color: '#ea580c', monthlyListeners: '45M' },
  { id: 'bon-iver',           name: 'Bon Iver',           genre: 'Indie Folk',       color: '#0d9488', monthlyListeners: '14M' },
  { id: 'disclosure',         name: 'Disclosure',         genre: 'House',            color: '#4f46e5', monthlyListeners: '17M' },
  { id: 'glass-animals',      name: 'Glass Animals',      genre: 'Indie Pop',        color: '#be185d', monthlyListeners: '31M' },
  { id: 'mitski',             name: 'Mitski',             genre: 'Indie Rock',       color: '#9333ea', monthlyListeners: '19M' },
];

// Artists the demo user already follows on Spotify (imported on sign-in).
export const defaultFollowedArtistIds = [
  'tame-impala',
  'billie-eilish',
  'khruangbin',
  'fred-again',
  'japanese-breakfast',
  'tyler-the-creator',
  'bon-iver',
  'disclosure',
];

export const concerts = [
  { id: 'c1',  artistId: 'fred-again',         date: '2026-12-12', time: '8:00 PM',  venue: 'Climate Pledge Arena', city: 'Seattle', price: 89,  tag: 'Selling fast',   ticketUrl: 'https://www.ticketmaster.com/fred-again-tickets/artist/2737' },
  { id: 'c2',  artistId: 'japanese-breakfast', date: '2026-12-18', time: '8:00 PM',  venue: 'Neptune Theatre',      city: 'Seattle', price: 45,  tag: 'Just announced', ticketUrl: 'https://www.ticketmaster.com/japanese-breakfast-tickets/artist/2152' },
  { id: 'c3',  artistId: 'japanese-breakfast', date: '2026-12-19', time: '8:00 PM',  venue: 'The Showbox',          city: 'Seattle', price: 48,  tag: null,             ticketUrl: 'https://www.ticketmaster.com/japanese-breakfast-tickets/artist/2152' },
  { id: 'c4',  artistId: 'khruangbin',         date: '2027-01-09', time: '8:00 PM',  venue: 'WaMu Theater',         city: 'Seattle', price: 65,  tag: null,             ticketUrl: 'https://www.ticketmaster.com/khruangbin-tickets/artist/1908' },
  { id: 'c5',  artistId: 'billie-eilish',      date: '2027-01-16', time: '7:30 PM',  venue: 'Climate Pledge Arena', city: 'Seattle', price: 129, tag: 'Selling fast',   ticketUrl: 'https://www.ticketmaster.com/billie-eilish-tickets/artist/2466' },
  { id: 'c6',  artistId: 'billie-eilish',      date: '2027-01-17', time: '7:30 PM',  venue: 'Climate Pledge Arena', city: 'Seattle', price: 119, tag: 'Second night',   ticketUrl: 'https://www.ticketmaster.com/billie-eilish-tickets/artist/2466' },
  { id: 'c7',  artistId: 'tame-impala',        date: '2027-01-23', time: '8:00 PM',  venue: 'Climate Pledge Arena', city: 'Seattle', price: 99,  tag: 'Just announced', ticketUrl: 'https://www.ticketmaster.com/tame-impala-tickets/artist/1511' },
  { id: 'c8',  artistId: 'bon-iver',           date: '2027-01-29', time: '8:00 PM',  venue: 'Paramount Theatre',    city: 'Seattle', price: 75,  tag: null,             ticketUrl: 'https://www.ticketmaster.com/bon-iver-tickets/artist/1148' },
  { id: 'c9',  artistId: 'disclosure',         date: '2027-02-06', time: '9:00 PM',  venue: 'WaMu Theater',         city: 'Seattle', price: 69,  tag: null,             ticketUrl: 'https://www.ticketmaster.com/disclosure-tickets/artist/1778' },
  { id: 'c10', artistId: 'tyler-the-creator',  date: '2027-02-13', time: '8:00 PM',  venue: 'Climate Pledge Arena', city: 'Seattle', price: 109, tag: 'Just announced', ticketUrl: 'https://www.ticketmaster.com/tyler-the-creator-tickets/artist/1600' },
  { id: 'c11', artistId: 'glass-animals',      date: '2027-02-20', time: '8:00 PM',  venue: 'WaMu Theater',         city: 'Seattle', price: 59,  tag: null,             ticketUrl: 'https://www.ticketmaster.com/glass-animals-tickets/artist/1846' },
  { id: 'c12', artistId: 'mitski',             date: '2027-02-27', time: '8:00 PM',  venue: 'Paramount Theatre',    city: 'Seattle', price: 55,  tag: null,             ticketUrl: 'https://www.ticketmaster.com/mitski-tickets/artist/2149' },
];

// Past shows, used to seed the demo user's concert history (History view).
export const pastConcerts = [
  { id: 'p1', artistId: 'japanese-breakfast', date: '2026-10-03', time: '8:00 PM', venue: 'The Showbox',       city: 'Seattle', price: 42, tag: null, ticketUrl: 'https://www.ticketmaster.com/japanese-breakfast-tickets/artist/2152' },
  { id: 'p2', artistId: 'bon-iver',           date: '2026-11-14', time: '8:00 PM', venue: 'Paramount Theatre', city: 'Seattle', price: 70, tag: null, ticketUrl: 'https://www.ticketmaster.com/bon-iver-tickets/artist/1148' },
];

export const seedLoggedShows = [
  { concertId: 'p1', rating: 5, note: 'Front row at the Showbox. The new songs sound huge live — best show I saw all fall.', loggedAt: '2026-10-04' },
  { concertId: 'p2', rating: 4, note: 'Quiet, beautiful set. Paramount was the perfect room for it. Sound mix was a little muddy in the balcony.', loggedAt: '2026-11-15' },
];

export const releases = [
  { id: 'r1', artistId: 'tame-impala',        type: 'Album',  title: 'Currents B-Sides & Remixes Vol. 2', date: '2026-11-20', note: 'New music from an artist you follow' },
  { id: 'r2', artistId: 'fred-again',         type: 'EP',     title: 'USB: Seattle Sessions',              date: '2026-12-01', note: 'Recorded on the last tour stop' },
  { id: 'r3', artistId: 'japanese-breakfast', type: 'Single', title: 'Picture Window',                     date: '2026-12-04', note: 'Lead single from the upcoming album' },
  { id: 'r4', artistId: 'bon-iver',           type: 'Single', title: 'Everything Is Peaceful Love (Acoustic)', date: '2026-11-28', note: 'Stripped-back version, just released' },
];
