// Receives anonymous gameplay events from the game and stores them in Cloudflare D1.
// Deploy: see docs/ANALYTICS.md. No ids are received; the IP address is never stored.

const NAMES = new Set(['app_open', 'level_start', 'level_end', 'level_fail', 'booster', 'ad_reward', 'build', 'help_pack']);
const MAX_BODY = 64 * 1024;
const MAX_EVENTS = 50;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };

const int = (v) => (Number.isFinite(v) ? Math.trunc(v) : null);
const str = (v, n = 16) => (typeof v === 'string' ? v.slice(0, n) : null);

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url);
    if (req.method !== 'POST' || url.pathname !== '/e') return new Response('not found', { status: 404, headers: CORS });
    const text = await req.text();
    if (text.length > MAX_BODY) return new Response('too large', { status: 413, headers: CORS });
    let events;
    try {
      events = JSON.parse(text).events;
    } catch {
      return new Response('bad json', { status: 400, headers: CORS });
    }
    if (!Array.isArray(events)) return new Response('bad body', { status: 400, headers: CORS });
    const now = Math.floor(Date.now() / 1000);
    const stmt = env.DB.prepare(
      'INSERT INTO events (name, ts, received, v, lang, os, inst, day, lv, tier, try, res, data) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
    );
    const rows = [];
    for (const e of events.slice(0, MAX_EVENTS)) {
      if (!e || !NAMES.has(e.e)) continue;
      const { e: name, ts, v, lang, os, inst, day, lv, tier, try: tr, res, ...rest } = e;
      const tsOk = int(ts) && Math.abs(int(ts) - now) < 60 * 86400 ? int(ts) : now;
      rows.push(stmt.bind(name, tsOk, now, str(v), str(lang, 8), str(os, 8), str(inst, 10), int(day), int(lv), str(tier, 8), int(tr), str(res, 8),
        JSON.stringify(rest).slice(0, 2000)));
    }
    if (rows.length) await env.DB.batch(rows);
    return new Response('ok', { headers: CORS });
  },
};
