import { useState } from 'react';
import { load, save } from '../utils/storage.js';
import { parseSong, embedUrl } from '../utils/songs.js';

const KEY_SONGS = 'trp.songs'; // your trip soundtrack: links only, no audio is stored

/** Trip soundtrack: paste a YouTube or Spotify track link and play it while you plan. */
export default function SongPanel({ open, onClose }) {
  const [songs, setSongs] = useState(() => load(KEY_SONGS, []));
  const [link, setLink] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [currentKey, setCurrentKey] = useState(null);

  if (!open) return null;

  const current = songs.find((s) => s.key === currentKey) || null;

  function update(next) {
    setSongs(next);
    save(KEY_SONGS, next);
  }

  function add(e) {
    e.preventDefault();
    const parsed = parseSong(link);
    if (!parsed) {
      setError('Paste a YouTube or Spotify track link.');
      return;
    }
    const key = `${parsed.provider}-${parsed.id}`;
    if (songs.some((s) => s.key === key)) {
      setError('That song is already in your list.');
      return;
    }
    const song = { key, provider: parsed.provider, id: parsed.id, name: name.trim() || `${parsed.provider} track` };
    update([song, ...songs]);
    setCurrentKey(key);
    setLink('');
    setName('');
    setError('');
  }

  function remove(key) {
    update(songs.filter((s) => s.key !== key));
    if (currentKey === key) setCurrentKey(null);
  }

  return (
    <aside className="song-panel" aria-label="Trip soundtrack">
      <h2>
        <span>🎵 Trip soundtrack</span>
        <button type="button" className="sp-close" onClick={onClose} aria-label="Close soundtrack">×</button>
      </h2>

      <form onSubmit={add} className="sp-form">
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="Paste a YouTube or Spotify link"
          aria-label="Song link"
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name (optional)"
          aria-label="Song name"
        />
        <button type="submit" className="sp-add">Add song</button>
      </form>
      {error && <div className="sp-error">{error}</div>}

      {songs.length === 0 ? (
        <p className="sp-note">No songs yet. Add a track to play it here.</p>
      ) : (
        <ul className="sp-list">
          {songs.map((s) => (
            <li key={s.key} className={`sp-row${s.key === currentKey ? ' is-on' : ''}`}>
              <button type="button" className="sp-play" onClick={() => setCurrentKey(s.key)}>
                {s.key === currentKey ? '▶ ' : ''}{s.name}
                <span className="sp-provider">{s.provider}</span>
              </button>
              <button type="button" className="sp-x" onClick={() => remove(s.key)} aria-label={`Remove ${s.name}`}>×</button>
            </li>
          ))}
        </ul>
      )}

      {current && (
        <iframe
          key={current.key}
          title={current.name}
          src={embedUrl(current)}
          allow="autoplay; encrypted-media; picture-in-picture"
          loading="lazy"
          height={current.provider === 'Spotify' ? 152 : 170}
        />
      )}
      <p className="sp-note">Songs play from YouTube or Spotify. This app stores only the link.</p>
    </aside>
  );
}
