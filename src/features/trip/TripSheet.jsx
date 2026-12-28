import { useEffect, useRef, useState } from 'react';
import { isPhone } from '@/config/screen.js';
import { useI18n } from '@/i18n/I18n.jsx';
import './TripSheet.css';

const SIZES = ['small', 'half', 'full'];
const TAP_PX = 6;

/** The three heights of the panel on phones, in px. */
function heights() {
  const h = window.innerHeight;
  const small = Math.min(250, h * 0.45);
  return { small, half: Math.max(small + 80, Math.min(h * 0.56, 480)), full: h - 96 };
}

/**
 * The panel with the trip. On phones it is pulled up and down by its top part, or by a tap on the handle.
 * On wide screens it is a plain column and the height is not used (TripSheet.css).
 */
export default function TripSheet({ loading, size, setSize, children }) {
  const { t } = useI18n();
  const ref = useRef(null);
  const dragged = useRef(false); // the finger moved, so the click that follows is not a tap
  const stop = useRef(() => {}); // takes the listeners of a drag away
  const [px, setPx] = useState(null); // the height while a finger moves it
  const [, redraw] = useState(0);

  useEffect(() => {
    const onResize = () => redraw((n) => n + 1);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      stop.current();
    };
  }, []);

  useEffect(() => {
    if (size === 'small') ref.current.scrollTop = 0;
  }, [size]);

  function onPointerDown(e) {
    if (!isPhone() || e.button || !e.target.closest('.sheet-grab, .stops-head')) return;
    const start = { id: e.pointerId, y: e.clientY, at: e.timeStamp, height: ref.current.offsetHeight };
    dragged.current = false;

    // Listened to on the window, because a fast finger leaves the panel before the panel has moved.
    function onMove(m) {
      if (m.pointerId !== start.id) return;
      const up = start.y - m.clientY;
      if (!dragged.current && Math.abs(up) < TAP_PX) return;
      dragged.current = true;
      const { small, full } = heights();
      setPx(Math.min(full, Math.max(small * 0.8, start.height + up)));
    }
    function onEnd(m) {
      if (m.pointerId !== start.id) return;
      stop.current();
      setPx(null);
      if (!dragged.current || m.type === 'pointercancel') return;
      const h = heights();
      const up = start.y - m.clientY;
      const speed = up / Math.max(1, m.timeStamp - start.at); // px per ms
      const reached = Math.min(h.full, Math.max(h.small, start.height + up + speed * 180)); // a quick flick goes further
      setSize(SIZES.reduce((a, b) => (Math.abs(h[b] - reached) < Math.abs(h[a] - reached) ? b : a)));
    }
    stop.current();
    stop.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  }

  // A tap on the handle goes to the next height. The click that ends a drag is not a tap.
  function onTap() {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    setSize(size === 'small' ? 'half' : size === 'half' ? 'full' : 'small');
  }

  return (
    <div
      ref={ref}
      className={`results-wrap sheet-${size}${loading ? ' loading' : ''}${px === null ? '' : ' dragging'}`}
      style={{ '--sheet': `${px ?? heights()[size]}px` }}
      onPointerDown={onPointerDown}
    >
      <button
        type="button"
        className="sheet-grab"
        aria-expanded={size !== 'small'}
        aria-label={t(size === 'full' ? 'sheetLess' : 'sheetMore')}
        onClick={onTap}
      />
      {children}
    </div>
  );
}
