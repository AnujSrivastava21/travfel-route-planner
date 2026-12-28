import { useState } from 'react';
import { daysAgo, KEEP_DAYS } from '../utils/recentPlans.js';
import { useI18n } from '../i18n/I18n.jsx';
import Icon from './icons.jsx';
import './stops.css'; // the same card style as "Your route"
import './recent.css';

/** The recent trips, newest first. Tap a trip to open it again. Star a trip to keep it, rename it with ✎. */
export default function RecentPlans({ plans, onOpen, onRemove, onStar, onRename, warning = null, folded = false }) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState('');
  const [peek, setPeek] = useState(false); // folded, but opened by a click on the title
  const { t } = useI18n();
  if (!plans.length) return null;

  function startEdit(p) {
    setEditingId(p.id);
    setDraft(p.name || '');
  }

  function finishEdit(id) {
    if (editingId !== id) return;
    setEditingId(null);
    onRename(id, draft);
  }

  function row(p) {
    const n = p.stops.length;
    const route = `${p.from.name} → ${p.to.name}`;

    if (editingId === p.id) {
      return (
        <li key={p.id}>
          <input
            className="recent-rename"
            value={draft}
            autoFocus
            maxLength={40}
            placeholder={route}
            aria-label={`Name for ${route}`}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => finishEdit(p.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') finishEdit(p.id);
              if (e.key === 'Escape') setEditingId(null);
            }}
          />
        </li>
      );
    }

    return (
      <li key={p.id}>
        <button type="button" className="recent-open" onClick={() => onOpen(p)}>
          <span className="recent-route">{p.name || route}</span>
          <span className="recent-meta">
            {p.name ? `${route} · ` : ''}
            {n === 0 ? t('direct') : t('stopCount', { n })} · saved {daysAgo(p.savedAt)}
          </span>
        </button>
        <button
          type="button"
          className="recent-edit"
          onClick={() => startEdit(p)}
          aria-label={`Rename ${route}`}
          title={t('renameTrip')}
        >
          <Icon name="pencil" size={13} />
        </button>
        <button
          type="button"
          className={`recent-star${p.starred ? ' on' : ''}`}
          onClick={() => onStar(p.id)}
          aria-label={p.starred ? `Unstar ${route}` : `Star ${route}`}
          title={p.starred ? 'Important (click to unstar)' : 'Mark as important'}
        >
          <Icon name={p.starred ? 'star' : 'starEmpty'} size={16} />
        </button>
        <button type="button" className="stops-x" onClick={() => onRemove(p.id)} aria-label={`Remove ${route}`}>
          <Icon name="close" size={11} />
        </button>
      </li>
    );
  }

  return (
    <section aria-label="Recent plans" className={`stops-panel recent-panel${folded ? ' folded' : ''}${folded && peek ? ' peek' : ''}`}>
      <div className="stops-head">
        <h3>
          {folded ? (
            <button type="button" className="recent-fold" aria-expanded={peek} onClick={() => setPeek(!peek)}>
              {t('recentTitle')}
            </button>
          ) : (
            t('recentTitle')
          )}
        </h3>
        <span className="stops-route">{t('keptDays', { n: KEEP_DAYS })}</span>
      </div>

      {warning && <p className="recent-warning" role="status">{warning}</p>}

      {(!folded || peek) && <ul className="stops-order recent-list">{plans.map(row)}</ul>}
    </section>
  );
}
