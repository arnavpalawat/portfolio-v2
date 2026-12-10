// palawat.us Worker. Static files come from ./site (the ASSETS binding); this script only
// answers /api/contributions, which reads GitHub's own contribution calendar so the
// commit graph is current to the minute instead of a third-party cache hours old.

const USER = 'arnavpalawat'; // fixed: this endpoint is not a proxy for other accounts
const EDGE_TTL = 120;        // seconds the edge keeps a copy; GitHub sees ~1 request per 2 min per colo
const CACHE_CONTROL = `public, max-age=60, s-maxage=${EDGE_TTL}`;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/contributions') {
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
      return contributions(request, ctx);
    }
    return env.ASSETS.fetch(request);
  },
};

async function contributions(request, ctx) {
  const cache = caches.default;
  const key = new Request(new URL('/api/contributions', request.url).toString(), { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) { // the cache rewrites Cache-Control to the zone's browser TTL (hours): put ours back
    const res = new Response(hit.body, hit);
    res.headers.set('Cache-Control', CACHE_CONTROL);
    return res;
  }

  const ua = { 'User-Agent': 'palawat.us commit graph' };
  const [cal, srch] = await Promise.allSettled([
    fetch(`https://github.com/users/${USER}/contributions`, { headers: ua }).then(r => r.ok ? r.text() : Promise.reject(r.status)),
    fetch(`https://api.github.com/search/commits?q=${encodeURIComponent(`author:${USER} committer-date:>=${isoDay(Date.now() - 365 * 864e5)}`)}&per_page=1`,
      { headers: { ...ua, Accept: 'application/vnd.github+json' } }).then(r => r.ok ? r.json() : Promise.reject(r.status)),
  ]);

  const parsed = cal.status === 'fulfilled' ? parseCalendar(cal.value) : null;
  if (!parsed) return json({ error: 'github unavailable' }, 502, 0);

  const commits = srch.status === 'fulfilled' && Number.isFinite(srch.value.total_count) ? srch.value.total_count : null;
  const res = json({ ...parsed, commits, at: Date.now() }, 200, true);
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

// GitHub's calendar: <td data-date="YYYY-MM-DD" id="contribution-day-component-…"> cells, with the
// count in a <tool-tip for="that id">N contributions on …</tool-tip>, and the year total in an h2.
function parseCalendar(html) {
  const idToDate = new Map();
  for (const m of html.matchAll(/<td\b[^>]*>/g)) {
    const date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(m[0]), id = /\bid="([^"]+)"/.exec(m[0]);
    if (date && id) idToDate.set(id[1], date[1]);
  }
  const byDate = new Map();
  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const date = idToDate.get(m[1]);
    if (!date) continue;
    const n = /^\s*(\d[\d,]*) contribution/.exec(m[2]);
    byDate.set(date, n ? Number(n[1].replace(/,/g, '')) : 0); // "No contributions on …" → 0
  }
  if (byDate.size < 300) return null; // layout changed or partial page: let the client keep what it has
  const dates = [...byDate.keys()].sort();
  const counts = dates.map(d => byDate.get(d));
  const t = /([\d,]+)\s+contributions?\s+in the last year/.exec(html);
  const total = t ? Number(t[1].replace(/,/g, '')) : counts.reduce((a, b) => a + b, 0);
  return { start: dates[0], counts, total };
}

function isoDay(ms) { return new Date(ms).toISOString().slice(0, 10); }

function json(body, status, ttl) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': ttl ? CACHE_CONTROL : 'no-store',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
