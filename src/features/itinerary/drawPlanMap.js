/**
 * Draws the map of the plan as a picture: the same map, road, pins and labels as the big map (RouteMap.jsx).
 * The big map itself cannot be copied into a picture, so its pieces are drawn on a canvas here.
 */
import { MAP, MAP_COLORS } from '@/config/map.js';
import { iconPath } from '@/shared/components/Icon.jsx';
import { arcPoints } from '@/shared/lib/arc.js';
import { decodePolyline } from '@/shared/lib/polyline.js';

const TILE = 256;
const MAX_ZOOM = 13; // closer than this, a short trip shows only streets
const SHARP = 2; // pixels of the picture for each pixel on the screen
const EDGE = { x: 58, top: 46, bottom: 46 }; // room for the pins and names

/** [lat, lng] → the position on a world map that is 1 wide */
function onWorld([lat, lng]) {
  const s = Math.sin((lat * Math.PI) / 180);
  return [lng / 360 + 0.5, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
}

/** One square of the map. The address is the one Leaflet uses, so most squares are already in the browser. */
async function loadTile(z, x, y) {
  const url = MAP.tiles.replace('{s}', 'abc'[Math.abs(x + y) % 3]).replace('{z}', z).replace('{x}', x).replace('{y}', y);
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`map square ${answer.status}`);
  return createImageBitmap(await answer.blob());
}

/** The grey look of the big map (--map-filter in the themes). */
function makeGrey(ctx, width, height, dark) {
  const image = ctx.getImageData(0, 0, width, height);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    let v = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    if (dark) v = ((255 - v) * 0.92 + v * 0.08) * 0.92 * 0.92 + 10;
    else v = ((v - 127.5) * 1.05 + 127.5) * 1.04;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
  }
  ctx.putImageData(image, 0, 0);
}

/**
 * main: the train or flight of the trip, or null. It is a dashed line, curved for a flight, and the road is only the last part.
 * box: the element that will show the map. It gives the size and, through the theme, the colours.
 * Returns the picture as a data address.
 */
export async function drawPlanMap({ box, rows: allRows, road: wholeRoad, main = null }) {
  const width = box.clientWidth;
  const height = box.clientHeight;
  const css = getComputedStyle(box);
  const color = (name) => css.getPropertyValue(name).trim();
  const dark = color('--map-filter').includes('invert');

  const road = main ? main.leg?.road : wholeRoad;
  const rows = main ? allRows.filter((row) => !row.stop || main.leg?.stops.some((stop) => stop.id === row.stop.id)) : allRows;
  const stations = main ? [main.from, main.to] : [];

  // The part of the world that holds the whole trip
  const places = rows.map((row) => [row.point.lat, row.point.lng]);
  const [start, end] = stations.map((s) => [s.lat, s.lng]);
  const ride = main ? [places[0], ...(main.mode === 'flight' ? arcPoints(start, end) : [start, end])].map(onWorld) : [];
  const path = (road?.encodedPath ? decodePolyline(road.encodedPath) : main ? (main.leg ? [[main.to.lat, main.to.lng], places[places.length - 1]] : []) : places).map(onWorld);
  const all = [...path, ...ride, ...places.map(onWorld)];
  const [west, east] = all.reduce(([a, b], [x]) => [Math.min(a, x), Math.max(b, x)], [1, 0]);
  const [north, south] = all.reduce(([a, b], [, y]) => [Math.min(a, y), Math.max(b, y)], [1, 0]);
  const room = [width - 2 * EDGE.x, height - EDGE.top - EDGE.bottom];
  const world = Math.min(room[0] / Math.max(east - west, 1e-9), room[1] / Math.max(south - north, 1e-9), TILE * 2 ** MAX_ZOOM); // px
  const left = ((west + east) / 2) * world - width / 2;
  const top = ((north + south) / 2) * world - (EDGE.top + room[1] / 2);
  const at = ([x, y]) => [x * world - left, y * world - top];

  const canvas = document.createElement('canvas');
  canvas.width = width * SHARP;
  canvas.height = height * SHARP;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.scale(SHARP, SHARP);
  ctx.fillStyle = dark ? '#ffffff' : color('--map');
  ctx.fillRect(0, 0, width, height);

  // The map squares, from the zoom step that is nearest to the size we need
  const z = Math.max(0, Math.round(Math.log2(world / TILE)));
  const size = world / 2 ** z;
  const jobs = [];
  for (let x = Math.floor(left / size); x * size < left + width; x++) {
    for (let y = Math.max(0, Math.floor(top / size)); y * size < top + height && y < 2 ** z; y++) {
      jobs.push(loadTile(z, x, y).then((tile) => ctx.drawImage(tile, x * size - left, y * size - top, size + 0.5, size + 0.5)));
    }
  }
  const done = await Promise.allSettled(jobs); // offline: the road is drawn on a plain ground
  if (done.some((job) => job.status === 'fulfilled')) makeGrey(ctx, canvas.width, canvas.height, dark);
  else {
    ctx.fillStyle = color('--mist');
    ctx.fillRect(0, 0, width, height);
  }
  await document.fonts?.ready;

  // The train or flight, and the road
  ctx.lineJoin = 'round';
  const stroke = (points, paint, wide, cap) => {
    if (points.length < 2) return;
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(...at(p)) : ctx.moveTo(...at(p))));
    Object.assign(ctx, { strokeStyle: paint, lineWidth: wide, lineCap: cap });
    ctx.stroke();
  };
  ctx.setLineDash([7, 6]);
  stroke(ride, dark ? '#d5dde6' : '#0b1f3a', 2.4, 'butt');
  ctx.setLineDash([]);
  stroke(path, MAP_COLORS.routeEdge, 8, 'round');
  stroke(path, MAP_COLORS.route, 4.5, 'round');

  drawPlaces(ctx, { rows, spots: places.map((p) => at(onWorld(p))), stations: stations.map((s) => ({ name: `${s.name} (${s.code})`, spot: at(onWorld([s.lat, s.lng])) })), width, height, color });

  // The licence of the map asks for this line
  ctx.font = '500 8.5px Inter, sans-serif';
  const credit = '© OpenStreetMap contributors';
  const wide = ctx.measureText(credit).width + 10;
  ctx.fillStyle = color('--map-credit');
  ctx.fillRect(width - wide, height - 14, wide, 14);
  ctx.fillStyle = color('--map-credit-text');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(credit, width - wide + 5, height - 6.5);
  return canvas.toDataURL('image/png');
}

/** The pins of From and To, the stops, and their names. A name moves aside when it would cover another one. */
function drawPlaces(ctx, { rows, spots, stations, width, height, color }) {
  const taken = [[width - 62, 0, 62, 62]]; // [x, y, wide, high] of what is drawn already, and the corner of the cross
  const free = ([x, y, w, h]) => x >= 4 && y >= 4 && x + w <= width - 4 && y + h <= height - 16 && taken.every(([a, b, c, d]) => x + w <= a || x >= a + c || y + h <= b || y >= b + d);
  const shadow = (on) => Object.assign(ctx, { shadowColor: on ? 'rgba(11, 31, 58, 0.35)' : 'transparent', shadowBlur: on ? 10 : 0, shadowOffsetY: on ? 3 : 0 });
  const disc = (x, y, r, paint, edge) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = paint;
    ctx.fill();
    if (edge) Object.assign(ctx, { strokeStyle: '#ffffff', lineWidth: edge }), ctx.stroke();
  };
  const pill = ([x, y, w, h], paint) => {
    shadow(true);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fillStyle = paint;
    ctx.fill();
    shadow(false);
  };
  ctx.textBaseline = 'middle';

  const ends = [0, rows.length - 1];
  for (const i of ends) taken.push([spots[i][0] - 11, spots[i][1] - 27, 22, 27]);
  rows.forEach((row, i) => row.stop && taken.push([spots[i][0] - 9, spots[i][1] - 9, 18, 18]));

  // From and To: a drop, and the name below, above or beside it
  for (const i of ends) {
    const [x, y] = spots[i];
    ctx.save();
    ctx.translate(x, y - 15);
    shadow(true);
    ctx.beginPath();
    ctx.arc(0, 0, 10, Math.PI * 0.85, Math.PI * 0.15);
    ctx.lineTo(0, 15);
    ctx.closePath();
    Object.assign(ctx, { fillStyle: i ? MAP_COLORS.to : MAP_COLORS.from, strokeStyle: '#ffffff', lineWidth: 2.5, lineJoin: 'round' });
    ctx.fill();
    shadow(false);
    ctx.stroke();
    disc(0, -0.5, 3.4, '#ffffff');
    ctx.restore();

    ctx.font = '600 12px Inter, sans-serif';
    const w = ctx.measureText(rows[i].point.name).width + 20;
    const spotsFor = [[x - w / 2, y + 6, w, 23], [x - w / 2, y - 54, w, 23], [x + 16, y - 27, w, 23], [x - 16 - w, y - 27, w, 23]];
    const inside = (b) => [Math.min(Math.max(b[0], 5), width - w - 5), b[1], b[2], b[3]];
    const place = spotsFor.find(free) || spotsFor.slice(0, 2).map(inside).find(free) || inside(spotsFor[0]);
    taken.push(place);
    pill(place, color('--paper'));
    ctx.fillStyle = color('--ink');
    ctx.textAlign = 'center';
    ctx.fillText(rows[i].point.name, place[0] + w / 2, place[1] + 12.5);
  }

  // The stations, where they are not at the pin of the city
  stations.forEach(({ name, spot: [x, y] }, i) => {
    const [cx, cy] = spots[i ? spots.length - 1 : 0];
    if (Math.hypot(x - cx, y - cy) < 24) return;
    disc(x, y, 5, '#0b1f3a', 2);
    ctx.font = '600 11px Inter, sans-serif';
    const w = ctx.measureText(name).width + 18;
    const place = [[x - w / 2, y + 9, w, 21], [x + 10, y - 10, w, 21], [x - 10 - w, y - 10, w, 21], [x - w / 2, y - 30, w, 21]]
      .flatMap((b) => [b, [Math.min(Math.max(b[0], 5), width - w - 5), ...b.slice(1)]]) // or a little aside, at the edge of the map
      .find(free);
    if (!place) return;
    taken.push(place);
    pill(place, '#0b1f3a');
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(name, place[0] + w / 2, place[1] + 11.5);
  });

  // The stops: "● 1. Rajgir" with the dot on the road, or a round pin for petrol, food, hotels and charging
  rows.forEach((row, i) => {
    if (!row.stop) return;
    const [x, y] = spots[i];
    const { poi, kind, name } = row.stop;
    if (poi) {
      shadow(true);
      disc(x, y, 11, color(`--${kind || 'petrol'}`), 2);
      shadow(false);
      ctx.save();
      ctx.translate(x - 6, y - 6);
      ctx.scale(12 / 32, 12 / 32);
      ctx.fillStyle = '#ffffff';
      ctx.fill(new Path2D(iconPath(kind || 'check')), 'evenodd');
      ctx.restore();
      return;
    }
    ctx.font = '600 11.5px Inter, sans-serif';
    const text = `${row.number}. ${name}`;
    const w = ctx.measureText(text).width + 30;
    const mine = taken.findIndex((b) => b[0] === x - 9 && b[1] === y - 9);
    const [own] = taken.splice(mine, 1);
    const right = [x - 11, y - 11, w, 22];
    const leftOf = [x + 11 - w, y - 11, w, 22];
    const place = [right, leftOf].find(free);
    taken.push(place || own);
    if (!place) {
      // No room beside it: the number on the road, and the name a little further away, with a thin line to it
      const wide = ctx.measureText(text).width + 20;
      const aside = [-26, 26, -50, 50, -74, 74].flatMap((dy) => [[x + 22, y + dy - 11, wide, 22], [x - 22 - wide, y + dy - 11, wide, 22]]).find(free);
      if (aside) {
        taken.push(aside);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(aside[0] > x ? aside[0] + 4 : aside[0] + wide - 4, aside[1] + 11);
        Object.assign(ctx, { strokeStyle: color('--ink'), lineWidth: 1.2 });
        ctx.stroke();
        pill(aside, '#0b1f3a');
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(text, aside[0] + wide / 2, aside[1] + 11.5);
      }
      ctx.font = '700 11px Inter, sans-serif';
      disc(x, y, 9, MAP_COLORS.route, 2);
      ctx.fillStyle = color('--navy');
      ctx.textAlign = 'center';
      ctx.fillText(String(row.number), x, y + 0.5);
      return;
    }
    pill(place, '#0b1f3a');
    disc(x, y, 4, MAP_COLORS.route);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = place === right ? 'left' : 'right';
    ctx.fillText(text, place === right ? x + 9 : x - 9, y + 0.5);
  });
}
