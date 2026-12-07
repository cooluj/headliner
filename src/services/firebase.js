// ---------------------------------------------------------------------------
// Firebase service — per-user data in the finished app (Auth + Firestore).
//
// REAL FLOW (Week 3 of the FP1 plan — Firestore storage):
//   The user signs in with Firebase Auth (backed by their Spotify identity).
//   SENT UP:   writes to Firestore under the user's uid —
//                users/{uid}/savedShows/{concertId}
//                users/{uid}/loggedShows/{concertId}  { rating, note, loggedAt }
//                users/{uid}                            { followedArtistIds }
//   COMES DOWN: on sign-in, the user's saved shows, logged shows (their
//              concert history), and followed artists, so every device shows
//              the same feed and history.
//
// CURRENT STATE (Week 1): no Auth/Firestore yet — the same reads and writes
// are backed by localStorage so the app is fully usable and demoable today.
// NOTE: Firestore replaces this localStorage layer next (Week 3); only this
// file changes — components call these functions either way.
// ---------------------------------------------------------------------------

import { seedLoggedShows } from '../data/mockData.js';

const KEYS = {
  saved: 'headliner:savedShows',
  logged: 'headliner:loggedShows',
  followed: 'headliner:followedArtists',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// --- Saved shows -----------------------------------------------------------

export async function getSavedShowIds() {
  return read(KEYS.saved, []);
}

export async function saveShow(concertId) {
  const saved = read(KEYS.saved, []);
  if (!saved.includes(concertId)) {
    saved.push(concertId);
    write(KEYS.saved, saved);
  }
  return saved;
}

export async function unsaveShow(concertId) {
  const saved = read(KEYS.saved, []).filter((id) => id !== concertId);
  write(KEYS.saved, saved);
  return saved;
}

// --- Logged / attended shows (concert history) ------------------------------

export async function getLoggedShows() {
  // First run: seed with the demo history so the History view isn't empty.
  return read(KEYS.logged, seedLoggedShows);
}

export async function logShow(entry) {
  const logged = read(KEYS.logged, seedLoggedShows);
  const existing = logged.findIndex((l) => l.concertId === entry.concertId);
  if (existing >= 0) {
    logged[existing] = entry;
  } else {
    logged.push(entry);
  }
  write(KEYS.logged, logged);
  return logged;
}

// --- Followed artists (mirrors the Spotify import, editable in-app) ---------

export async function getFollowedArtistIds(fallbackIds) {
  return read(KEYS.followed, fallbackIds);
}

export async function setFollowedArtistIds(ids) {
  write(KEYS.followed, ids);
  return ids;
}
