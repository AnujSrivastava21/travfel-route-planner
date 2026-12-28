/**
 * Decodes a Google "encoded polyline" string (used by the Routes API) into [lat, lng] points.
 * The format is Google's standard polyline algorithm.
 */
export function decodePolyline(encoded) {
  const points = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let byte;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    result = 0;
    shift = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

/** The reverse of decodePolyline: [lat, lng] points → Google's encoded polyline string. */
export function encodePolyline(points) {
  let out = '';
  let prev = [0, 0];
  for (const point of points) {
    const now = point.map((v) => Math.round(v * 1e5));
    for (let i = 0; i < 2; i++) {
      const diff = now[i] - prev[i];
      let v = diff < 0 ? ~(diff << 1) : diff << 1;
      while (v >= 0x20) {
        out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
        v >>= 5;
      }
      out += String.fromCharCode(v + 63);
    }
    prev = now;
  }
  return out;
}
