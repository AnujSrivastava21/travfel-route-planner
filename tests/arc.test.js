/** The curve of a flight. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { arcPoints } from '../src/shared/lib/arc.js';

const close = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
const [PRAYAGRAJ, BAGDOGRA] = [[25.44, 81.73], [26.68, 88.33]];

test('it begins and ends at the airports, and is high in the middle, in both directions', () => {
  for (const [a, b] of [[PRAYAGRAJ, BAGDOGRA], [BAGDOGRA, PRAYAGRAJ]]) {
    const curve = arcPoints(a, b);
    assert.ok(close(curve[0], a) && close(curve.at(-1), b));
    const [middle] = curve[36];
    assert.ok(middle > 27, String(middle)); // north of the straight line, so up on the map
  }
});

test('without height it is the straight line', () => {
  const [lat, lng] = arcPoints(PRAYAGRAJ, BAGDOGRA, { height: 0 })[36];
  assert.ok(Math.abs(lng - 85.03) < 0.01 && Math.abs(lat - 26.06) < 0.02);
});
