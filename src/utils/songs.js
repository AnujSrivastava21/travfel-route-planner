/**
 * Reads a YouTube or Spotify track link and returns the player details, or null if the link is not supported.
 * Only the track ID is kept: the audio streams from the provider, not from this app.
 */
export function parseSong(input) {
  const text = input.trim();
  if (!text) return null;
  let url;
  try {
    url = new URL(text.startsWith('http') ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, '');

  if (host === 'youtu.be' || host === 'youtube.com' || host === 'm.youtube.com') {
    let id = null;
    if (host === 'youtu.be') id = url.pathname.slice(1, 12);
    else if (url.pathname === '/watch') id = url.searchParams.get('v');
    else {
      const m = url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/);
      id = m ? m[1] : null;
    }
    if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
      return { provider: 'YouTube', id };
    }
    return null;
  }

  if (host === 'open.spotify.com') {
    const m = url.pathname.match(/\/track\/([A-Za-z0-9]+)/);
    if (m) return { provider: 'Spotify', id: m[1] };
  }
  return null;
}

/** The embeddable player address for a saved song. */
export function embedUrl(song) {
  if (song.provider === 'YouTube') {
    return `https://www.youtube-nocookie.com/embed/${song.id}?autoplay=1&rel=0`;
  }
  return `https://open.spotify.com/embed/track/${song.id}`;
}
