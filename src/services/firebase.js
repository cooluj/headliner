// Saved shows, logged shows, and follows. Stored in Firestore under
// users/demo-user, with localStorage as a backup if Firestore is down.

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig.js';

const userDocRef = doc(db, 'users', 'demo-user');

// --- localStorage fallback (the pre-Firestore behavior) ---------------------

const KEYS = {
  saved: 'headliner:savedShows',
  logged: 'headliner:loggedShows',
  followed: 'headliner:followedArtists',
};

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full/blocked, non-fatal
  }
}

function mirrorToLocal(state) {
  writeLocal(KEYS.saved, state.savedIds);
  writeLocal(KEYS.logged, state.logged);
  if (state.followedIds) writeLocal(KEYS.followed, state.followedIds);
}

// --- Firestore-backed state --------------------------------------------------

// In-memory copy of users/demo-user, loaded once per session.
let state = null;
let loadPromise = null;
// Set if the initial Firestore read fails, the whole session then runs on
// the localStorage fallback.
let firestoreDown = false;

// Old demo seed entries (Japanese Breakfast p1, Bon Iver p2) were
// written into Firestore/localStorage before. Drop them on load so
// History only shows shows actually logged in the app.
const SEED_CONCERT_IDS = new Set(['p1', 'p2']);
function cleanLogged(logged) {
  return (logged ?? []).filter((l) => !SEED_CONCERT_IDS.has(l.concertId));
}

function defaultState(fallbackFollowedIds) {
  return {
    savedIds: [],
    logged: [],
    followedIds: fallbackFollowedIds ?? null,
  };
}

async function persist() {
  mirrorToLocal(state);
  if (firestoreDown) return;
  try {
    const data = { savedIds: state.savedIds, logged: state.logged };
    if (state.followedIds) data.followedIds = state.followedIds;
    await setDoc(userDocRef, data, { merge: true });
  } catch (err) {
    // Write failed (offline, rules, ...), localStorage mirror already has
    // the data, so the session keeps working.
    console.warn('Headliner: Firestore write failed, using local copy.', err);
  }
}

function loadState(fallbackFollowedIds) {
  if (!loadPromise) {
    loadPromise = (async () => {
      try {
        const snap = await getDoc(userDocRef);
        if (snap.exists()) {
          const data = snap.data();
          state = {
            savedIds: data.savedIds ?? [],
            logged: cleanLogged(data.logged),
            followedIds: data.followedIds ?? null,
          };
          // Write the seed cleanup back so Firestore stops holding them.
          if (state.logged.length !== (data.logged ?? []).length) {
            await persist();
          }
        } else {
          // First run ever: create users/demo-user with the default state.
          state = defaultState(fallbackFollowedIds);
          await persist();
        }
      } catch (err) {
        console.warn('Headliner: Firestore unreachable, using localStorage.', err);
        firestoreDown = true;
        state = {
          savedIds: readLocal(KEYS.saved, []),
          logged: cleanLogged(readLocal(KEYS.logged, [])),
          followedIds: readLocal(KEYS.followed, fallbackFollowedIds ?? null),
        };
      }
      return state;
    })();
  }
  return loadPromise;
}

// --- Saved shows -----------------------------------------------------------

export async function getSavedShowIds() {
  const s = await loadState();
  return s.savedIds;
}

export async function saveShow(concertId) {
  const s = await loadState();
  if (!s.savedIds.includes(concertId)) {
    s.savedIds = [...s.savedIds, concertId];
    await persist();
  }
  return s.savedIds;
}

export async function unsaveShow(concertId) {
  const s = await loadState();
  s.savedIds = s.savedIds.filter((id) => id !== concertId);
  await persist();
  return s.savedIds;
}

// --- Logged / attended shows (concert history) ------------------------------

export async function getLoggedShows() {
  const s = await loadState();
  return s.logged;
}

export async function logShow(entry) {
  const s = await loadState();
  const existing = s.logged.findIndex((l) => l.concertId === entry.concertId);
  if (existing >= 0) {
    s.logged = s.logged.map((l, i) => (i === existing ? entry : l));
  } else {
    s.logged = [...s.logged, entry];
  }
  await persist();
  return s.logged;
}

// --- Followed artists (mirrors the Spotify import, editable in-app) ---------

export async function getFollowedArtistIds(fallbackIds) {
  const s = await loadState(fallbackIds);
  if (!s.followedIds) {
    // The document predates any follow state (or was created by a getter
    // that didn't know the Spotify follows), adopt the fallback and save it.
    s.followedIds = fallbackIds;
    await persist();
  }
  return s.followedIds;
}

export async function setFollowedArtistIds(ids) {
  const s = await loadState();
  s.followedIds = ids;
  await persist();
  return s.followedIds;
}
