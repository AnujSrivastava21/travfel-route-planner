/** What a controller returns: { status, body, headers }. The local server and Vercel both know how to send it. */
export const json = (status, body, headers = {}) => ({ status, body, headers });
