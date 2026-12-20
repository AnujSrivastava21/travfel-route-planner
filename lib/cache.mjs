/**
 * Small in-memory cache used by the API.
 *  - Time-to-live: each entry expires after ttlMs, so results never get too old.
 *  - LRU: when full, the least recently used entry is removed first.
 *  - Single-flight: identical requests that arrive together share one call to Google.
 *  - Errors are never cached, so a failed call is retried next time.
 *
 * On Vercel each function instance keeps its own cache, which is still useful for repeat searches.
 */
export function createCache({ max = 500, ttlMs = 60_000 } = {}) {
  const store = new Map(); // key → { value, expires }; Map keeps insertion order, which gives LRU order
  const inflight = new Map(); // key → Promise of the value being fetched right now
  let hits = 0;
  let misses = 0;
  let shared = 0;

  function get(key) {
    const entry = store.get(key);
    if (!entry) return undefined;
    if (entry.expires < Date.now()) {
      store.delete(key);
      return undefined;
    }
    store.delete(key); // move to the newest position
    store.set(key, entry);
    return entry.value;
  }

  function set(key, value) {
    store.delete(key);
    store.set(key, { value, expires: Date.now() + ttlMs });
    if (store.size > max) store.delete(store.keys().next().value); // drop the least recently used
  }

  /**
   * Returns { value, status } where status is 'HIT' (from cache), 'SHARED' (joined a call already running)
   * or 'MISS' (this call fetched it).
   */
  async function wrap(key, fetchFn) {
    const cached = get(key);
    if (cached !== undefined) {
      hits += 1;
      return { value: cached, status: 'HIT' };
    }
    if (inflight.has(key)) {
      shared += 1;
      return { value: await inflight.get(key), status: 'SHARED' };
    }
    misses += 1;
    const pending = (async () => {
      const value = await fetchFn();
      set(key, value);
      return value;
    })();
    inflight.set(key, pending);
    try {
      return { value: await pending, status: 'MISS' };
    } finally {
      inflight.delete(key);
    }
  }

  function stats() {
    return { entries: store.size, hits, misses, shared, ttlSeconds: ttlMs / 1000 };
  }

  return { wrap, stats };
}
