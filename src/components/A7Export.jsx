import { useEffect, useState } from 'react';
import * as spotifyAuth from '../services/spotifyAuth.js';

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function A7Export() {
  const [text, setText] = useState('Loading top artists...');

  useEffect(() => {
    (async () => {
      const token = await spotifyAuth.getAccessToken();
      if (!token) {
        setText('Not connected to Spotify.');
        return;
      }
      const rows = [['term', 'rank', 'artist', 'popularity', 'followers', 'genres']];
      for (const term of ['short_term', 'medium_term', 'long_term']) {
        const res = await fetch(
          `https://api.spotify.com/v1/me/top/artists?limit=50&time_range=${term}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) {
          rows.push([term, '', `ERROR ${res.status}`, '', '', '']);
          continue;
        }
        const data = await res.json();
        (data.items || []).forEach((artist, i) => {
          rows.push([
            term,
            i + 1,
            artist.name,
            artist.popularity,
            artist.followers?.total ?? '',
            (artist.genres || []).join('; '),
          ]);
        });
      }
      setText(rows.map((row) => row.map(csvCell).join(',')).join('\n'));
    })();
  }, []);

  return (
    <main style={{ padding: 24, fontFamily: 'monospace' }}>
      <h1>A7 Spotify top artists export</h1>
      <pre id="a7-export" style={{ whiteSpace: 'pre-wrap' }}>{text}</pre>
    </main>
  );
}
