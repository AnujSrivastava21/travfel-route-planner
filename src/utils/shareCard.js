import { decodePolyline } from './polyline.js';

/**
 * Draws the route as a premium PNG card you can share:
 *  - a header with the trip and its total distance and time,
 *  - a map snapshot (OpenStreetMap tiles, softened) with the road route and numbered stops,
 *  - the list of From, the stops in order and To, with the distance and time of each leg.
 * Returns a Promise<Blob>. If the map tiles cannot load, the card is still made with a plain panel.
 *
 * points     : [{ name, lat, lng }] in route order (From, stops, To)
 * legs       : [{ km, min }] one per pair of points (min is null for straight-line legs)
 * summary    : one line about the whole trip, e.g. "🛣️ 92 km · 3h 10m"
 * encodedPath: Google's encoded road polyline, or null to draw straight lines between points
 */

// Palette: deep navy, warm gold, soft white.
const C = {
  bgTop: '#070d19',
  bgBottom: '#14213a',
  gold: '#d9b777',
  goldDeep: '#a8844a',
  ink: '#f8fafc',
  muted: '#8b9bb4',
  card: 'rgba(255, 255, 255, 0.045)',
  cardEdge: 'rgba(217, 183, 119, 0.18)',
  from: '#34d399',
  to: '#fb7185',
  night: '#0b1220',
};
const SANS = 'Inter, "Segoe UI", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Iowan Old Style", "Times New Roman", serif';

export async function routeCardBlob({ points, legs, summary, encodedPath = null, places = [] }) {
  // places: one entry per point (same order), each { locals: [{ name, km }] } = the local places attached to it.
  const W = 900;
  const DPR = 2;
  const headH = 200;
  const mapX = 32;
  const mapY = headH;
  const mapW = W - 2 * mapX;
  const mapH = 380;
  const listTop = mapY + mapH + 30;
  const rowH = 58; // a stop card: 50 tall plus a gap
  const subH = 34; // a local place under its city
  const legH = 32;
  const footH = 56;
  const localCount = points.reduce((n, _, i) => n + (places[i]?.locals?.length || 0), 0);
  const H = listTop + points.length * rowH + localCount * subH + (points.length - 1) * legH + footH;

  const canvas = document.createElement('canvas');
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  const ctx = canvas.getContext('2d');
  ctx.scale(DPR, DPR);

  // Background: deep navy gradient with a soft gold glow in the top corner.
  const bg = ctx.createLinearGradient(0, 0, W * 0.6, H);
  bg.addColorStop(0, C.bgTop);
  bg.addColorStop(1, C.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W, 0, 0, W, 0, 420);
  glow.addColorStop(0, 'rgba(217, 183, 119, 0.16)');
  glow.addColorStop(1, 'rgba(217, 183, 119, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Header
  spaced(ctx, 'ROUTE PLANNER · INDIA', 48, 62, { font: `600 14px ${SANS}`, color: C.gold, space: 3.5 });
  ctx.fillStyle = C.ink;
  ctx.font = `600 36px ${SERIF}`;
  ctx.fillText(truncate(ctx, `${points[0].name} → ${points[points.length - 1].name}`, W - 96), 48, 114);

  // Summary as a gold pill
  ctx.font = `600 18px ${SANS}`;
  const pillText = summary;
  const pillW = Math.min(ctx.measureText(pillText).width + 36, W - 96);
  rrect(ctx, 48, 136, pillW, 40, 20);
  ctx.fillStyle = 'rgba(217, 183, 119, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(217, 183, 119, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = C.gold;
  ctx.fillText(truncate(ctx, pillText, pillW - 36), 66, 162);

  // Map snapshot. Falls back to a plain panel if anything goes wrong.
  const path = encodedPath ? decodePolyline(encodedPath).map(([lat, lng]) => ({ lat, lng })) : points;
  try {
    await drawMap(ctx, { x: mapX, y: mapY, w: mapW, h: mapH, points, path });
  } catch {
    rrect(ctx, mapX, mapY, mapW, mapH, 22);
    ctx.fillStyle = '#1b2a44';
    ctx.fill();
  }

  // The route list: a card per point, and the distance and time between them.
  let y = listTop;
  points.forEach((p, i) => {
    const isFrom = i === 0;
    const isTo = i === points.length - 1;
    const color = isFrom ? C.from : isTo ? C.to : C.gold;
    const role = isFrom ? 'Start' : isTo ? 'Destination' : `Stop ${i}`;

    rrect(ctx, mapX, y, mapW, rowH - 10, 14);
    ctx.fillStyle = C.card;
    ctx.fill();
    ctx.strokeStyle = C.cardEdge;
    ctx.stroke();

    const cy = y + (rowH - 10) / 2;
    ctx.beginPath();
    ctx.arc(72, cy, 15, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = C.night;
    ctx.font = `700 15px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isFrom ? 'S' : isTo ? 'E' : String(i), 72, cy + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = C.ink;
    ctx.font = `600 21px ${SANS}`;
    ctx.fillText(truncate(ctx, p.name, mapW - 260), 104, cy + 7);

    ctx.textAlign = 'right';
    ctx.fillStyle = C.muted;
    ctx.font = `500 14px ${SANS}`;
    ctx.fillText(role.toUpperCase(), mapX + mapW - 20, cy + 5);
    ctx.textAlign = 'left';
    y += rowH;

    // Local places attached to this city, shown under it as in the itinerary.
    (places[i]?.locals || []).forEach((l) => {
      const sy = y + subH / 2;
      ctx.beginPath();
      ctx.arc(88, sy, 4, 0, Math.PI * 2);
      ctx.fillStyle = C.gold;
      ctx.fill();
      ctx.fillStyle = C.ink;
      ctx.font = `500 17px ${SANS}`;
      ctx.fillText(truncate(ctx, l.name, mapW - 230), 104, sy + 6);
      ctx.textAlign = 'right';
      ctx.fillStyle = C.muted;
      ctx.font = `500 14px ${SANS}`;
      ctx.fillText(`${Math.round(l.km).toLocaleString('en-IN')} km away`, mapX + mapW - 20, sy + 5);
      ctx.textAlign = 'left';
      y += subH;
    });

    if (!isTo) {
      const leg = legs[i];
      ctx.strokeStyle = 'rgba(217, 183, 119, 0.45)';
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(72, y - 10);
      ctx.lineTo(72, y + legH - 4);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = C.gold;
      ctx.font = `500 16px ${SANS}`;
      const time = leg.min != null ? ` · ${fmtMin(leg.min)}` : ' · straight line';
      ctx.fillText(`${Math.round(leg.km).toLocaleString('en-IN')} km${time}`, 104, y + legH / 2 + 5);
      y += legH;
    }
  });

  // Footer
  ctx.fillStyle = C.muted;
  ctx.font = `400 14px ${SANS}`;
  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  ctx.fillText(`Made with Route Planner · ${date}`, 48, H - 24);

  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not make the image'))), 'image/png');
    } catch (err) {
      reject(err);
    }
  });
}

/* ---------- map snapshot ---------- */

const TILE = 256;

/** Web Mercator pixel position of a lat/lng at zoom z (the same projection the map uses). */
function worldPx(lat, lng, z) {
  const size = TILE * 2 ** z;
  const sin = Math.min(0.9999, Math.max(-0.9999, Math.sin((lat * Math.PI) / 180)));
  return {
    x: ((lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

/** Largest zoom (up to 12) at which all points fit in w × h pixels. */
function fitZoom(pts, w, h) {
  for (let z = 12; z > 3; z--) {
    const b = bounds(pts, z);
    if (b.maxX - b.minX <= w && b.maxY - b.minY <= h) return z;
  }
  return 4;
}

function bounds(pts, z) {
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const p of pts) {
    const q = worldPx(p.lat, p.lng, z);
    if (q.x < b.minX) b.minX = q.x;
    if (q.x > b.maxX) b.maxX = q.x;
    if (q.y < b.minY) b.minY = q.y;
    if (q.y > b.maxY) b.maxY = q.y;
  }
  return b;
}

/** Loads one OpenStreetMap tile. Resolves to null if it fails or takes too long. */
function loadTile(z, x, y) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 8000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
  });
}

/** Draws the softened map tiles, the road route, the stops and the end pins, inside a rounded box. */
async function drawMap(ctx, { x: bx, y: by, w, h, points, path }) {
  const z = fitZoom([...points, ...path], w - 90, h - 90);
  const b = bounds([...points, ...path], z);

  // Put the middle of the route in the middle of the box.
  const left = (b.minX + b.maxX) / 2 - w / 2;
  const top = (b.minY + b.maxY) / 2 - h / 2;
  const toBox = (p) => {
    const q = worldPx(p.lat, p.lng, z);
    return [bx + q.x - left, by + q.y - top];
  };

  ctx.save();
  rrect(ctx, bx, by, w, h, 22);
  ctx.clip();
  ctx.fillStyle = '#1b2a44';
  ctx.fillRect(bx, by, w, h);

  // Tiles, muted so the route stands out (where the browser supports canvas filters).
  const n = 2 ** z;
  const jobs = [];
  for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + h) / TILE); ty++) {
    if (ty < 0 || ty >= n) continue;
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + w) / TILE); tx++) {
      const wrappedX = ((tx % n) + n) % n;
      const dx = bx + tx * TILE - left;
      const dy = by + ty * TILE - top;
      jobs.push(
        loadTile(z, wrappedX, ty).then((img) => {
          if (!img) return;
          if ('filter' in ctx) ctx.filter = 'saturate(0.35) brightness(1.08) contrast(0.92)';
          ctx.drawImage(img, dx, dy, TILE, TILE);
          if ('filter' in ctx) ctx.filter = 'none';
        })
      );
    }
  }
  await Promise.all(jobs);

  // Navy wash over the map, so it sits well with the gold palette.
  const wash = ctx.createLinearGradient(0, by, 0, by + h);
  wash.addColorStop(0, 'rgba(7, 13, 25, 0.35)');
  wash.addColorStop(1, 'rgba(7, 13, 25, 0.45)');
  ctx.fillStyle = wash;
  ctx.fillRect(bx, by, w, h);

  // Road route: dark casing, then a gold line.
  const line = path.map((p) => toBox(p));
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = C.night;
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  // Stops in order, then From and To on top.
  points.forEach((p, i) => {
    if (i === 0 || i === points.length - 1) return;
    drawPin(ctx, toBox(p), String(i), { fill: C.night, ring: C.gold, text: C.gold, r: 14 });
  });
  drawPin(ctx, toBox(points[0]), 'S', { fill: C.from, ring: '#ffffff', text: C.night, r: 15 });
  drawPin(ctx, toBox(points[points.length - 1]), 'E', { fill: C.to, ring: '#ffffff', text: C.night, r: 15 });

  // OpenStreetMap attribution (required when showing its tiles)
  const credit = '© OpenStreetMap contributors';
  ctx.font = `400 12px ${SANS}`;
  const tw = ctx.measureText(credit).width;
  rrect(ctx, bx + w - tw - 30, by + h - 30, tw + 20, 20, 10);
  ctx.fillStyle = 'rgba(7, 13, 25, 0.75)';
  ctx.fill();
  ctx.fillStyle = C.ink;
  ctx.fillText(credit, bx + w - tw - 20, by + h - 16);

  ctx.restore();
  rrect(ctx, bx, by, w, h, 22);
  ctx.strokeStyle = 'rgba(217, 183, 119, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** A round map marker with a ring and a short label. */
function drawPin(ctx, [x, y], label, { fill, ring, text, r }) {
  ctx.beginPath();
  ctx.arc(x, y, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(7, 13, 25, 0.35)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = ring;
  ctx.stroke();
  ctx.fillStyle = text;
  ctx.font = `700 14px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

/* ---------- drawing helpers ---------- */

/** A rounded-rectangle path (not filled or stroked). */
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Text with letter spacing (falls back to normal spacing where the browser has no letterSpacing). */
function spaced(ctx, text, x, y, { font, color, space }) {
  ctx.font = font;
  ctx.fillStyle = color;
  if ('letterSpacing' in ctx) {
    ctx.letterSpacing = `${space}px`;
    ctx.fillText(text, x, y);
    ctx.letterSpacing = '0px';
  } else {
    ctx.fillText(text, x, y);
  }
}

/** Shortens text with "…" so it fits in maxWidth pixels. */
function truncate(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

/** Minutes as "3h 10m" or "45m". */
function fmtMin(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}
