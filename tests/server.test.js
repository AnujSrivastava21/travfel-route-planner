/** Tests of the server. They never call Google. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { RATE_LIMIT_PER_MIN } from '../server/config/env.js';
import { rateLimit } from '../server/middleware/rateLimit.js';
import { ROUTES } from '../server/routes.js';
import { createCache } from '../server/services/cache/createCache.js';
import { km, mins } from '../server/utils/units.js';

test('every address of the local server has a file in api/ for Vercel', () => {
  const files = readdirSync(new URL('../api', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `/api/${f.slice(0, -3)}`);
  assert.deepEqual(files.sort(), Object.keys(ROUTES).sort());
});

test('units of Google', () => {
  assert.equal(mins('3600s'), 60);
  assert.equal(km(12345), 12.3);
});

test('cache: one call for the same question, and errors are not kept', async () => {
  const cache = createCache();
  let calls = 0;
  const ask = () => cache.wrap('a', async () => ++calls);
  const both = await Promise.all([ask(), ask()]);
  assert.deepEqual(both.map((r) => r.status).sort(), ['MISS', 'SHARED']);
  assert.equal((await ask()).status, 'HIT');
  assert.equal(calls, 1);
  await assert.rejects(cache.wrap('b', async () => { throw new Error('down'); }));
  assert.equal((await cache.wrap('b', async () => 1)).status, 'MISS');
});

test('rate limit: blocks after the limit, and opens again after a minute', () => {
  for (let i = 0; i < RATE_LIMIT_PER_MIN; i++) assert.equal(rateLimit('1.2.3.4', 0).ok, true);
  assert.equal(rateLimit('1.2.3.4', 0).ok, false);
  assert.equal(rateLimit('5.6.7.8', 0).ok, true);
  assert.equal(rateLimit('1.2.3.4', 61_000).ok, true);
});
