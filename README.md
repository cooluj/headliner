# Headliner

My HCDE 438 final project. It shows Seattle concerts from artists I follow
on Spotify. I kept missing shows because I found out about them too late.

You can save shows you want to go to. After a show, you can log it with a
rating and a short note. History shows the shows you logged.

## Run it

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
```

## How it works

- React and Vite for the front end.
- Spotify for sign in, followed artists, top artists, and new releases.
  Sign in uses PKCE, so there is no client secret in the app.
- SeatGeek for Seattle concert listings. Ticketmaster was my first plan,
  but my developer access never turned on, so I switched.
- Firestore for saved shows, logged shows, and follows. The data is under
  one shared user, `users/demo-user`. There is no login per person yet.

If Spotify is not connected, the app uses demo artists. If SeatGeek fails
or has no client id, it uses demo listings.

## Setup

Copy `.env.example` to `.env` and set:

- `VITE_SPOTIFY_CLIENT_ID`
- `VITE_SEATGEEK_CLIENT_ID`

For Spotify, register `http://localhost:5173/` as a redirect URI in your
Spotify app. For the live site, register the site origin the same way and
set both values in Vercel, then redeploy.

## Known issues

- Seattle only. The city is set in the code.
- One shared user, so saved and logged shows are the same for everyone.
- SeatGeek does not give a price for every show. Those cards say
  "Price on SeatGeek".
