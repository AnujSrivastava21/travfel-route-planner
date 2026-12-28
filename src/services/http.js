/** The one place where the app calls its own server. The files next to it have one function per address of the API. */

/**
 * GET /api/<path>?<params>. Returns the answer, or throws an Error with a message that can be shown.
 *   missing : what to say when the server does not know this address (404)
 */
export async function getJson(path, params, { missing = null } = {}) {
  const res = await fetch(`/api/${path}?${new URLSearchParams(params)}`);
  const body = await res.json().catch(() => ({}));
  if (res.status === 404 && missing) throw new Error(missing);
  if (!res.ok) throw new Error(body.error || `server returned ${res.status}`);
  return body;
}

/** For an address that was added later than the server that is running. */
export const restartHint = (what) => `${what} is not on the server yet. Stop the server (Ctrl+C) and run npm run server again.`;
