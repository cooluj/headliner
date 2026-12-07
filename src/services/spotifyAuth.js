// ---------------------------------------------------------------------------
// Spotify auth — Authorization Code flow with PKCE, entirely client-side.
//
// There is no backend and no client secret: PKCE is what makes the
// authorization-code flow safe for a browser-only app like this one.
//
//   1. loginWithSpotify() generates a random code verifier, stores it in
//      sessionStorage, derives its SHA-256 code challenge, and redirects
//      the browser to Spotify's authorize page.
//   2. Spotify redirects back to redirect_uri (the app root) with ?code=…
//   3. handleSpotifyCallback() exchanges the code + stored verifier for
//      tokens at /api/token and saves them in localStorage.
//   4. getAccessToken() hands out the stored token, silently refreshing it
//      with the refresh token when it has expired.
//
// The Client ID comes from the VITE_SPOTIFY_CLIENT_ID env var (see
// .env.example) — it is a public identifier, not a secret, and is never
// hardcoded here. The redirect URI (window.location.origin + "/") must be
// registered in the Spotify Developer Dashboard for every origin the app
// runs on (localhost for dev, the Vercel domain in production).
// ---------------------------------------------------------------------------

const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
const SCOPES = 'user-follow-read user-top-read';
const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';

const TOKEN_KEY = 'headliner:spotifyTokens';
const VERIFIER_KEY = 'headliner:spotifyCodeVerifier';
// Treat a token as expired slightly early so a request never leaves with a
// token that dies in flight.
const EXPIRY_SKEW_MS = 30_000;

function redirectUri() {
  return `${window.location.origin}/`;
}

// --- PKCE helpers ------------------------------------------------------------

function base64UrlEncode(bytes) {
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function generateCodeVerifier() {
  const bytes = new Uint8Array(64);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

async function generateCodeChallenge(verifier) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verifier)
  );
  return base64UrlEncode(new Uint8Array(digest));
}

// --- Token storage -------------------------------------------------------------

function readTokens() {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function storeTokens(tokenResponse, fallbackRefreshToken) {
  const tokens = {
    accessToken: tokenResponse.access_token,
    // Refresh responses don't always include a new refresh token — keep
    // the previous one when they don't.
    refreshToken: tokenResponse.refresh_token || fallbackRefreshToken || null,
    expiresAt: Date.now() + (tokenResponse.expires_in || 3600) * 1000,
  };
  try {
    localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
  } catch {
    // storage blocked — the session just won't stay connected
  }
  return tokens;
}

function clearTokens() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // non-fatal
  }
}

// --- Public API ----------------------------------------------------------------

/** True when Spotify tokens are stored (i.e. the user has connected). */
export function isConnected() {
  const tokens = readTokens();
  return Boolean(tokens && tokens.accessToken);
}

/**
 * Start the login flow: build the PKCE authorize URL and redirect the
 * browser to Spotify. The app reloads from the redirect URI afterwards.
 */
export async function loginWithSpotify() {
  if (!CLIENT_ID) {
    console.warn(
      'Headliner: VITE_SPOTIFY_CLIENT_ID is not set — see .env.example. ' +
        'The authorize URL will not work until it is configured.'
    );
  }
  const verifier = generateCodeVerifier();
  try {
    sessionStorage.setItem(VERIFIER_KEY, verifier);
  } catch {
    // sessionStorage blocked — the callback exchange will fail and the app
    // simply stays in the not-connected (mock data) state.
  }
  const challenge = await generateCodeChallenge(verifier);
  const params = new URLSearchParams({
    client_id: CLIENT_ID || '',
    response_type: 'code',
    redirect_uri: redirectUri(),
    scope: SCOPES,
    code_challenge_method: 'S256',
    code_challenge: challenge,
  });
  window.location.href = `${AUTHORIZE_URL}?${params.toString()}`;
}

/**
 * Call once on app load. If the URL carries a ?code=… from Spotify's
 * redirect, exchange it for tokens, store them, and scrub the code from
 * the address bar. Returns true when tokens were stored.
 */
export async function handleSpotifyCallback() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const error = params.get('error');
  if (!code && !error) return false;

  // The code is single-use — remove it from the URL whatever happens next,
  // so a refresh doesn't try to exchange it again.
  window.history.replaceState({}, document.title, window.location.pathname);
  if (error || !code) return false;

  let verifier = null;
  try {
    verifier = sessionStorage.getItem(VERIFIER_KEY);
  } catch {
    verifier = null;
  }
  if (!verifier) return false;

  try {
    const res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: CLIENT_ID || '',
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri(),
        code_verifier: verifier,
      }),
    });
    if (!res.ok) return false;
    storeTokens(await res.json());
    try {
      sessionStorage.removeItem(VERIFIER_KEY);
    } catch {
      // non-fatal
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Exchange the stored refresh token for a fresh access token. On an HTTP
 * rejection (revoked/expired refresh token) the stored tokens are cleared
 * and null is returned; on a network error the tokens are kept (the outage
 * may be temporary) but null is still returned for this call.
 */
export async function refreshAccessToken() {
  const tokens = readTokens();
  if (!tokens || !tokens.refreshToken) {
    if (tokens) clearTokens();
    return null;
  }
  let res;
  try {
    res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: CLIENT_ID || '',
        grant_type: 'refresh_token',
        refresh_token: tokens.refreshToken,
      }),
    });
  } catch {
    return null;
  }
  if (!res.ok) {
    clearTokens();
    return null;
  }
  const updated = storeTokens(await res.json(), tokens.refreshToken);
  return updated.accessToken;
}

/**
 * A valid access token, or null. Returns the stored token while it is
 * unexpired; when it has expired, refreshes it first (clearing the stored
 * tokens and returning null if the refresh fails).
 */
export async function getAccessToken() {
  const tokens = readTokens();
  if (!tokens || !tokens.accessToken) return null;
  if (tokens.expiresAt && Date.now() < tokens.expiresAt - EXPIRY_SKEW_MS) {
    return tokens.accessToken;
  }
  return refreshAccessToken();
}

/** Disconnect Spotify: forget the stored tokens and any pending verifier. */
export function logoutSpotify() {
  clearTokens();
  try {
    sessionStorage.removeItem(VERIFIER_KEY);
  } catch {
    // non-fatal
  }
}
