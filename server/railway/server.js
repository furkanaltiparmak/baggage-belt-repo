// Anonymous gameplay statistics for Baggage Belt, on Railway with PostgreSQL.
//
//   POST /e      events from the game: {"events": [...]} (see src/services/analytics.ts)
//   GET  /dash   dashboard, protected by HTTP Basic auth (user "admin", password DASH_PASSWORD)
//   GET  /health liveness check for Railway
//
// Environment: DATABASE_URL (from Railway's PostgreSQL), DASH_PASSWORD, PORT (set by Railway).
// Privacy: no ids are received and the client IP address is never read, logged or stored.
// Events older than 24 months are deleted, as the privacy policy says.

import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import pg from 'pg';

const NAMES = new Set(['app_open', 'level_start', 'level_end', 'level_fail', 'booster', 'ad_reward', 'build', 'help_pack']);
const MAX_BODY = 64 * 1024;
const MAX_EVENTS = 50;
const KEEP_SECONDS = 730 * 86400;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };

const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.PG_POOL_MAX ?? 5),
  // Railway's internal network has no TLS; its public proxy does.
  ssl: /railway\.internal|localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? '') ? false : { rejectUnauthorized: false },
});

const int = (v) => (Number.isFinite(v) ? Math.trunc(v) : null);
const str = (v, n = 16) => (typeof v === 'string' ? v.slice(0, n) : null);

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...CORS, ...headers });
  res.end(body);
}

/** Reads the body, or answers 413 and closes the connection once it passes MAX_BODY (resolves null). */
function readBody(req, res) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    const onData = (c) => {
      size += c.length;
      if (size <= MAX_BODY) return void chunks.push(c);
      req.off('data', onData);
      send(res, 413, 'too large', { Connection: 'close' });
      res.on('finish', () => req.destroy());
      resolve(null);
    };
    req.on('data', onData);
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function ingest(req, res) {
  const body = await readBody(req, res);
  if (body === null) return;
  let events;
  try {
    events = JSON.parse(body).events;
  } catch {
    return send(res, 400, 'bad json');
  }
  if (!Array.isArray(events)) return send(res, 400, 'bad body');
  const now = Math.floor(Date.now() / 1000);
  const cols = [];
  const vals = [];
  for (const e of events.slice(0, MAX_EVENTS)) {
    if (!e || !NAMES.has(e.e)) continue;
    const { e: name, ts, v, lang, os, inst, day, lv, tier, try: tr, res: result, ...rest } = e;
    const tsOk = int(ts) && Math.abs(int(ts) - now) < 60 * 86400 ? int(ts) : now;
    const row = [name, tsOk, now, str(v), str(lang, 8), str(os, 8), str(inst, 10), int(day), int(lv), str(tier, 8), int(tr), str(result, 8), JSON.stringify(rest).slice(0, 2000)];
    const base = vals.length;
    cols.push(`(${row.map((_, i) => `$${base + i + 1}`).join(',')})`);
    vals.push(...row);
  }
  if (cols.length) {
    await db.query(`INSERT INTO events (name, ts, received, v, lang, os, inst, day, lv, tier, try, res, data) VALUES ${cols.join(',')}`, vals);
  }
  send(res, 200, 'ok');
}

// ---------------------------------------------------------------- dashboard

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function authorized(req) {
  const pass = process.env.DASH_PASSWORD;
  if (!pass) return false;
  const [kind, value] = (req.headers.authorization ?? '').split(' ');
  if (kind !== 'Basic' || !value) return false;
  const [user, ...rest] = Buffer.from(value, 'base64').toString('utf8').split(':');
  return user === 'admin' && rest.join(':') === pass;
}

function table(rows, cols) {
  if (!rows.length) return '<p class="muted">No data yet.</p>';
  return `<table><thead><tr>${cols.map(([, label]) => `<th>${esc(label)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${cols.map(([k]) => `<td>${esc(r[k] ?? '–')}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
}

async function dashboard(req, res) {
  if (!authorized(req)) {
    res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Baggage Belt stats"', 'Content-Type': 'text/plain' });
    return res.end(process.env.DASH_PASSWORD ? 'login required' : 'set DASH_PASSWORD to enable the dashboard');
  }
  const since = Math.floor(Date.now() / 1000) - 86400;
  const [totals, levels, cohorts, ads] = await Promise.all([
    db.query(`SELECT
        COUNT(*) FILTER (WHERE received > $1) AS events_24h,
        COUNT(*) FILTER (WHERE name = 'app_open' AND received > $1) AS opens_24h,
        COUNT(*) FILTER (WHERE name = 'level_end' AND res = 'win' AND received > $1) AS wins_24h,
        COUNT(*) FILTER (WHERE name = 'level_fail' AND received > $1) AS fails_24h,
        COUNT(*) AS events_total
      FROM events`, [since]),
    db.query(readFileSync(new URL('./report.sql', import.meta.url), 'utf8')),
    db.query(`SELECT inst,
        COUNT(*) FILTER (WHERE day = 0) AS d0, COUNT(*) FILTER (WHERE day = 1) AS d1,
        COUNT(*) FILTER (WHERE day BETWEEN 2 AND 6) AS d2_6, COUNT(*) FILTER (WHERE day >= 7) AS d7_plus,
        MAX(lv) AS max_level
      FROM events WHERE name = 'app_open' AND inst IS NOT NULL GROUP BY inst ORDER BY inst DESC LIMIT 30`),
    db.query(`SELECT data->>'place' AS place, COUNT(*) AS shown, COUNT(*) FILTER (WHERE (data->>'ok')::boolean) AS watched
      FROM events WHERE name = 'ad_reward' GROUP BY 1 ORDER BY 2 DESC`),
  ]);
  const t = totals.rows[0];
  const card = (label, v) => `<div class="card"><b>${esc(v)}</b><span>${esc(label)}</span></div>`;
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Baggage Belt · stats</title><style>
body{margin:0;font-family:-apple-system,system-ui,sans-serif;background:#0f1236;color:#e9ecff}
main{max-width:1100px;margin:0 auto;padding:24px}h1{margin:.2em 0}h2{margin-top:1.8em}
.cards{display:flex;gap:12px;flex-wrap:wrap}.card{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:12px 16px;min-width:140px}
.card b{display:block;font-size:1.6em}.card span{color:rgba(226,231,255,.7);font-size:.85em}
table{border-collapse:collapse;width:100%;font-size:.9em;font-variant-numeric:tabular-nums}
th,td{padding:6px 8px;border-bottom:1px solid rgba(255,255,255,.1);text-align:right}th{color:#ffcd3c;position:sticky;top:0;background:#0f1236}
td:first-child,th:first-child{text-align:left}.muted{color:rgba(226,231,255,.6)}
</style></head><body><main>
<h1>Baggage Belt · stats</h1><p class="muted">Anonymous events. Bot targets for win_first: easy 75–92, normal 55–75, hard 30–45, super hard 12–22.</p>
<div class="cards">${card('events, last 24 h', t.events_24h)}${card('app opens, last 24 h', t.opens_24h)}${card('wins, last 24 h', t.wins_24h)}${card('fails, last 24 h', t.fails_24h)}${card('events, total', t.events_total)}</div>
<h2>Levels</h2>${table(levels.rows, [['lv', 'Level'], ['tier', 'Tier'], ['reached', 'Reached'], ['win_first', 'Win 1st try %'], ['avg_tries_to_win', 'Tries to win'], ['quit_pct', 'Quit %'], ['win_sec', 'Win time s'], ['fails', 'Fails'], ['ad_continues', 'Ad continues']])}
<h2>Install day cohorts (app opens)</h2>${table(cohorts.rows, [['inst', 'Install day'], ['d0', 'Day 0'], ['d1', 'Day 1'], ['d2_6', 'Days 2–6'], ['d7_plus', 'Day 7+'], ['max_level', 'Max level']])}
<h2>Rewarded ads</h2>${table(ads.rows, [['place', 'Place'], ['shown', 'Offered'], ['watched', 'Watched']])}
</main></body></html>`;
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(html);
}

// ---------------------------------------------------------------- server

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url ?? '/', 'http://x').pathname;
    if (req.method === 'OPTIONS') return send(res, 204, '');
    if (req.method === 'POST' && path === '/e') return await ingest(req, res);
    if (req.method === 'GET' && path === '/health') return send(res, 200, 'ok');
    if (req.method === 'GET' && path === '/dash') return await dashboard(req, res);
    send(res, 404, 'not found');
  } catch (e) {
    // Log the error only: never the request (it would include the address).
    console.error('request failed:', e?.message ?? e);
    if (!res.headersSent) send(res, 500, 'error');
  }
});

async function prune() {
  try {
    await db.query('DELETE FROM events WHERE received < $1', [Math.floor(Date.now() / 1000) - KEEP_SECONDS]);
  } catch (e) {
    console.error('prune failed:', e?.message ?? e);
  }
}

await db.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
await prune();
setInterval(prune, 24 * 3600 * 1000).unref();
const port = Number(process.env.PORT ?? 8080);
server.listen(port, () => console.log(`listening on ${port}`));
