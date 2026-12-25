// Every file in public/ is served by Cloudflare without any of this running (see run_worker_first in wrangler.jsonc). The one thing it does is take the game's error reports
// at /oops and hand them to Sentry, because ad blockers stop anything that goes to Sentry directly. Only the report itself goes on: no IP address, no cookies, no headers.
const HOST = 'o4512660824915968.ingest.us.sentry.io', PROJECT = '4512660830617600', KEY = 'd42ade5f453e6ffe4c7f3e7cc6384b4f', BIG = 200_000;
const no = status => new Response(null, { status });

export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== '/oops') return env.ASSETS.fetch(req);
    if (req.method !== 'POST') return no(405);
    if (+(req.headers.get('content-length') || 0) > BIG) return no(413);
    const body = await req.arrayBuffer(); if (body.byteLength > BIG) return no(413);
    // the first line of a report says which project it is for. Ours, or nothing: this is not a way to reach anybody else's
    const top = new Uint8Array(body, 0, Math.min(body.byteLength, 4096)), end = top.indexOf(10); let dsn;
    try { dsn = new URL(JSON.parse(new TextDecoder().decode(end < 0 ? top : top.subarray(0, end))).dsn); } catch { return no(400); }
    if (dsn.host !== HOST || dsn.pathname !== '/' + PROJECT || dsn.username !== KEY) return no(403);
    const r = await fetch(`https://${HOST}/api/${PROJECT}/envelope/`, { method: 'POST', body, headers: { 'content-type': 'application/x-sentry-envelope' } }).catch(() => null); if (!r) return no(502);
    const back = new Headers(); for (const h of ['x-sentry-rate-limits', 'retry-after']) if (r.headers.has(h)) back.set(h, r.headers.get(h)); // so the game knows when to stop
    return new Response(null, { status: r.status, headers: back });
  },
};
