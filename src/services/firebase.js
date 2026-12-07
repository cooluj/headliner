// ---------------------------------------------------------------------------
// Firebase service — per-user data, backed by Cloud Firestore.
//
// CONNECTED: Firestore is real (project "headliner-ujjawal", (default)
// database in test mode). There is no user auth yet (Auth is a later
// assignment), so all of the demo user's data lives in one document:
//
//   users/demo-user
//     savedIds:    [concertId, ...]                    — saved shows
//     logged:      [{ concertId, rating, note }, ...]  — attended shows
//     followedIds: [artistId, ...]                     — followed artists
//
// SENT UP:   every change (save/unsave a show, log an attended show,
//            follow/unfollow an artist) is written to that document with
//            setDoc(..., { merge: true }).
// COMES DOWN: on app load, one getDoc reads the whole document, so saved
//            shows, concert history, and follows are the same on any
//            device or browser.
//
// FALLBACK: if Firestore is unreachable, the service falls back to the
// previous localStorage-backed behavior (same keys as before), so the app
// never breaks. Every Firestore write is also mirrored to localStorage.
// ---------------------------------------------------------------------------

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig.js';
import { seedLoggedShows } from '../data/mockData.js';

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
    // storage full/blocked — non-fatal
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
// Set if the initial Firestore read fails — the whole session then runs on
// the localStorage fallback.
let firestoreDown = false;

function defaultState(fallbackFollowedIds) {
  return {
    savedIds: [],
    logged: seedLoggedShows,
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
    // Write failed (offline, rules, ...) — localStorage mirror already has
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
            logged: data.logged ?? seedLoggedShows,
            followedIds: data.followedIds ?? null,
          };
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
          logged: readLocal(KEYS.logged, seedLoggedShows),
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
    // that didn't know the Spotify follows) — adopt the fallback and save it.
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
