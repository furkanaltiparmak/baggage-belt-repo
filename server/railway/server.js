// Tug & Tag (formerly Baggage Belt) server, on Railway with PostgreSQL: anonymous gameplay statistics and the admin panel.
//
//   POST /e            events from the game: {"events": [...]} (see src/services/analytics.ts)
//   GET  /levels.json  levels published from the panel; the game downloads them at launch
//   GET  /             login, then the panel (sidebar: data pages, level editor, releases)
//   GET  /health       liveness check for Railway
//
// Environment: DATABASE_URL (from Railway's PostgreSQL), DASH_PASSWORD, PORT (set by Railway).
// Privacy: no ids are received and the client IP address is never read, logged or stored.
// Events and gifts older than 24 months are deleted, as the privacy policy says.

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, normalize } from 'node:path';
import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { action, editor, IMPORT_MAX, levelChunk, levelsJson, planJson, playLevel, postcards, privacy, releases, SCHEMA } from './editor.js';
import { economy, funnels, levels, OS_CHOICES, overview, sessions } from './pages.js';
import { players } from './players.js';
import { adsAction, adsPage, ADS_SCHEMA } from './adsettings.js';
import { botsPage, BOTS_SCHEMA } from './botspage.js';
import { versionAction, versionPage } from './versionpage.js';
import { noticesAction, noticesPage, NOTICES_SCHEMA } from './noticespage.js';
import { notifyAction, notifyPage } from './notifypage.js';
import { LOOK_IDS, shopAction, shopPage, SHOP_SCHEMA } from './shoppage.js';
import { challengeAction, challengePage, CHALLENGE_SCHEMA } from './challengepage.js';
import { claimGifts, giftAction, giftPage, giftsJson, GIFTS_SCHEMA } from './giftpage.js';
import { flagsAction, PLAYER_FLAGS_SCHEMA } from './playerflags.js';
import { cardSvg, isCard } from './postcards.js';
import { citiesAction, citiesPage, citiesProgress, CITY_SCHEMA, runQueue } from './citiespage.js';
import { alertsJson, autoOpen } from './alerts.js';
import { difficultyPage } from './difficultypage.js';
import { autoFillDaily, dailyAction, dailyPage, DAILY_SCHEMA, streakPage } from './dailypage.js';
import { flashKind, loginPage } from './ui.js';
import { cleanEvent, errorsPage, pruneSummaries, REVENUE_SCHEMA, revenuePage, summarize } from './revenue.js';
import pg from 'pg';

const NAMES = new Set(['app_open', 'level_start', 'level_end', 'level_fail', 'booster', 'ad_reward', 'build', 'help_pack', 'tutorial', 'screen', 'tip', 'shop', 'session', 'share', 'review_ask', 'notice', 'notify', 'cosm', 'chal', 'gift', 'streak', 'dp', 'record', 'attr', 'ad_rev', 'err', 'bag', 'starter_show']);
const MAX_BODY = 64 * 1024;
const MAX_EVENTS = 50;
const KEEP_SECONDS = 730 * 86400;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };

// Two connection pools, so the panel can never hold up the game. The panel's heavy pages
// (Genel bakış, Oyuncular) scan the whole events table and run several queries at once; with
// one shared pool, a player launching the game then waited seconds for /levels.json and gave up.
//   game:  the game's endpoints (/e, /levels.json, /levels/N.json, /plan.json, /gifts*): tiny
//          queries, a short time limit, and a short wait for a free connection.
//   panel: panel pages and actions, background jobs; queries stop after PANEL_QUERY_MS.
// Total connections (PG_GAME_MAX + PG_PANEL_MAX, 4 + 5 by default) stay far below the
// database's max_connections (100 on Railway's Postgres); the startup log shows both.
const poolBase = {
  connectionString: process.env.DATABASE_URL,
  // Railway's internal network has no TLS; its public proxy does.
  ssl: /railway\.internal|localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? '') ? false : { rejectUnauthorized: false },
};
const GAME_MAX = Number(process.env.PG_GAME_MAX ?? 4);
const PANEL_MAX = Number(process.env.PG_PANEL_MAX ?? process.env.PG_POOL_MAX ?? 5);
const PANEL_QUERY_MS = Number(process.env.PANEL_QUERY_MS ?? 30_000);
const gameDb = new pg.Pool({ ...poolBase, max: GAME_MAX, statement_timeout: 5_000, connectionTimeoutMillis: 4_000, application_name: 'bb-game' });
const db = new pg.Pool({ ...poolBase, max: PANEL_MAX, statement_timeout: PANEL_QUERY_MS, application_name: 'bb-panel' });
for (const p of [gameDb, db]) p.on('error', (e) => console.error('idle connection failed:', e?.message ?? e));

/** Runs SQL on the panel pool without its time limit: schema changes and the daily clean-up can be long. */
async function untimed(sql, params) {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    await c.query('SET LOCAL statement_timeout = 0');
    const r = await c.query(sql, params);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

const int = (v) => (Number.isFinite(v) ? Math.trunc(v) : null);
const str = (v, n = 16) => (typeof v === 'string' ? v.slice(0, n) : null);

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...CORS, ...headers });
  res.end(body);
}

/** Reads the body, or answers 413 and closes the connection once it passes MAX_BODY (resolves null). */
function readBody(req, res, max = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    const onData = (c) => {
      size += c.length;
      if (size <= max) return void chunks.push(c);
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
  const kept = [];
  for (const e of events.slice(0, MAX_EVENTS)) {
    if (!e || !NAMES.has(e.e)) continue;
    const { e: name, ts, v, lang, os, inst, day, lv, tier, try: tr, res: result, pid, ...raw } = e;
    // attr, ad_rev and err: only their known fields, within limits (revenue.js); a bad one is dropped.
    const rest = cleanEvent(name, raw);
    if (!rest) continue;
    const tsOk = int(ts) && Math.abs(int(ts) - now) < 60 * 86400 ? int(ts) : now;
    const pidOk = typeof pid === 'string' && /^[0-9a-f-]{36}$/i.test(pid) ? pid.toLowerCase() : null;
    const row = [name, tsOk, now, str(v), str(lang, 8), str(os, 8), str(inst, 10), int(day), int(lv), str(tier, 8), int(tr), str(result, 8), JSON.stringify(rest).slice(0, 2000), pidOk];
    kept.push({ name, ts: tsOk, v: row[3], os: row[5], inst: row[6], day: row[7], pid: pidOk, data: rest });
    const base = vals.length;
    cols.push(`(${row.map((_, i) => `$${base + i + 1}`).join(',')})`);
    vals.push(...row);
  }
  if (cols.length) {
    await gameDb.query(`INSERT INTO events (name, ts, received, v, lang, os, inst, day, lv, tier, try, res, data, pid) VALUES ${cols.join(',')}`, vals);
  }
  send(res, 200, 'ok');
  // Summary tables for the revenue and error pages, after the answer: the events are already stored.
  if (kept.length) summarize(gameDb, kept).catch((e) => console.error('summary failed:', e?.message ?? e));
}

// ---------------------------------------------------------------- panel login

// One password (DASH_PASSWORD). A signed cookie keeps the session for 12 hours; it survives
// restarts because the key comes from the password (changing the password signs everyone out).
const SESSION_SECONDS = 12 * 3600;
const key = () => createHash('sha256').update(`bb-panel:${process.env.DASH_PASSWORD ?? ''}`).digest();
const sign = (exp) => createHmac('sha256', key()).update(String(exp)).digest('base64url');

function cookies(req) {
  return Object.fromEntries((req.headers.cookie ?? '').split(';').map((c) => c.trim().split('=')).filter(([k]) => k).map(([k, ...v]) => [k, v.join('=')]));
}

function loggedIn(req) {
  if (!process.env.DASH_PASSWORD) return false;
  const [exp, sig] = (cookies(req).bb_s ?? '').split('.');
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const want = Buffer.from(sign(exp));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}

const secure = (req) => (req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '');

/** Slows down password guessing: 8 wrong tries a minute, then a short wait (no addresses kept). */
let fails = [];
function tooMany() {
  const t = Date.now();
  fails = fails.filter((f) => t - f < 60_000);
  return fails.length >= 8;
}

function html(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', ...headers });
  res.end(body);
}

const redirect = (res, to, headers = {}) => {
  res.writeHead(303, { Location: to, 'Cache-Control': 'no-store', ...headers });
  res.end();
};

async function login(req, res) {
  const body = await readBody(req, res);
  if (body === null) return;
  if (tooMany()) return html(res, 429, loginPage('Çok fazla deneme. Bir dakika sonra tekrar dene.'));
  const pass = new URLSearchParams(body).get('password') ?? '';
  const want = Buffer.from(createHash('sha256').update(process.env.DASH_PASSWORD ?? randomBytes(16)).digest('hex'));
  const got = Buffer.from(createHash('sha256').update(pass).digest('hex'));
  if (!process.env.DASH_PASSWORD || !timingSafeEqual(want, got)) {
    fails.push(Date.now());
    return html(res, 401, loginPage(process.env.DASH_PASSWORD ? 'Şifre yanlış.' : 'Sunucuda DASH_PASSWORD tanımlı değil.'));
  }
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  redirect(res, '/overview', { 'Set-Cookie': `bb_s=${exp}.${sign(exp)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_SECONDS}${secure(req)}` });
}

const OS_PAGES = new Set(['/overview', '/players', '/levels', '/funnels', '/sessions', '/economy']);
const PAGES = { '/overview': overview, '/players': players, '/levels': levels, '/funnels': funnels, '/sessions': sessions, '/economy': economy, '/cards': postcards, '/editor': editor, '/releases': releases, '/groups': citiesPage, '/difficulty': difficultyPage, '/privacy': privacy, '/ads': adsPage, '/bots': botsPage, '/version': versionPage, '/notices': noticesPage, '/notify': notifyPage, '/shop': shopPage, '/challenge': challengePage, '/gifts': giftPage, '/daily': dailyPage, '/streak': streakPage, '/revenue': revenuePage, '/errors': errorsPage };

// ---------------------------------------------------------------- server

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://x');
    const path = url.pathname;
    if (req.method === 'OPTIONS') return send(res, 204, '');
    if (req.method === 'POST' && path === '/e') return await ingest(req, res);
    if (req.method === 'GET' && path === '/health') return send(res, 200, 'ok');
    if (req.method === 'GET' && path === '/levels.json') return await levelsJson(gameDb, url, res, req);
    if (req.method === 'GET' && path === '/plan.json') return await planJson(gameDb, res);
    // Gifts for one player (by the random ID the game shows in Settings), and the game's "taken" report.
    if (req.method === 'GET' && path === '/gifts.json') return await giftsJson(gameDb, url, res);
    if (req.method === 'POST' && path === '/gifts/claim') {
      const body = await readBody(req, res);
      if (body === null) return;
      return await claimGifts(gameDb, body, res);
    }
    const lc = req.method === 'GET' && /^\/levels\/(\d{1,3})\.json$/.exec(path);
    if (lc) return await levelChunk(gameDb, Number(lc[1]), res, req);
    if (req.method === 'GET' && (path === '/' || path === '/dash')) return loggedIn(req) ? redirect(res, '/overview') : html(res, 200, loginPage());
    if (req.method === 'POST' && path === '/login') return await login(req, res);
    if (req.method === 'POST' && path === '/logout') return redirect(res, '/', { 'Set-Cookie': `bb_s=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure(req)}` });
    // Everything below is the panel: only with a session.
    const page = PAGES[path];
    if (!loggedIn(req)) return page || req.method === 'POST' || path.startsWith('/play/') || path.startsWith('/looks/') || path.startsWith('/cards/svg/') || path === '/cities/progress' ? redirect(res, '/') : send(res, 404, 'not found');
    if (req.method === 'GET' && page) {
      // Platform choice (Tümü / iOS / Android): a link sets it, a cookie keeps it for every page.
      const asked = url.searchParams.has('os');
      const os = asked ? url.searchParams.get('os') : cookies(req).bb_os;
      const ok = OS_CHOICES.includes(os);
      // Only the pages that show the switch are narrowed; the others never filter unseen.
      if (ok && OS_PAGES.has(path)) url.searchParams.set('os', os);
      else url.searchParams.delete('os');
      const set = asked ? { 'Set-Cookie': `bb_os=${ok ? os : ''}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${ok ? 180 * 86400 : 0}${secure(req)}` } : {};
      return html(res, 200, await page(db, url), set);
    }
    // Play-test page (built by `npm run build:play`): panel only, nothing is saved or sent.
    if (req.method === 'GET' && path === '/play/level.json') return await playLevel(db, url, res);
    if (req.method === 'GET' && path === '/cities/progress') return await citiesProgress(db, res);
    if (req.method === 'GET' && path === '/alerts') return await alertsJson(db, res);
    if (req.method === 'GET' && path.startsWith('/play/')) return servePlay(path, res);
    if (req.method === 'GET' && path.startsWith('/looks/')) return serveLook(path, res);
    if (req.method === 'GET' && path.startsWith('/cards/svg/')) return serveCard(path, res);
    if (req.method === 'POST') {
      const body = await readBody(req, res, path === '/releases/import' ? IMPORT_MAX : MAX_BODY);
      if (body === null) return;
      const form = new URLSearchParams(body);
      const to = (await adsAction(db, path, form)) ?? (await versionAction(db, path, form)) ?? (await noticesAction(db, path, form)) ?? (await notifyAction(db, path, form)) ?? (await shopAction(db, path, form)) ?? (await challengeAction(db, path, form)) ?? (await giftAction(db, path, form)) ?? (await flagsAction(db, path, form)) ?? (await citiesAction(db, path, form)) ?? (await dailyAction(db, path, form)) ?? (await action(db, path, form));
      if (to) return redirect(res, withKind(to));
    }
    send(res, 404, 'not found');
  } catch (e) {
    // Log the error only: never the request (it would include the address).
    console.error('request failed:', e?.message ?? e);
    if (res.headersSent) return;
    // A query stopped by its time limit (57014), or no free game connection in time.
    if (e?.code === '57014') return send(res, 503, 'Sorgu süre sınırını aştı. Sayfayı biraz sonra yeniden açmayı dene ya da sürüm veya platform seçerek daralt.');
    if (/timeout exceeded when trying to connect/i.test(e?.message ?? '')) return send(res, 503, 'busy');
    send(res, 500, 'error');
  }
});

/**
 * Every message an action sends back says what it is (?kind=ok|err|info), so the page shows a green,
 * red or blue toast and puts back what was typed after a refusal. A refusal is an address with ?bad=,
 * or a message that says so; an action may also set kind itself.
 */
function withKind(to) {
  const [path, hash = ''] = to.split('#');
  const qi = path.indexOf('?');
  if (qi < 0) return to;
  const q = new URLSearchParams(path.slice(qi + 1));
  if (!q.has('msg') || q.has('kind')) return to;
  q.set('kind', q.has('bad') ? 'err' : flashKind(q.get('msg')));
  return `${path.slice(0, qi)}?${q}${hash ? `#${hash}` : ''}`;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml' };
const PLAY_DIR = new URL('./play/', import.meta.url).pathname;
function servePlay(path, res) {
  const rel = normalize(decodeURIComponent(path.slice('/play/'.length)) || 'play.html').replace(/^(\.\.[/\\])+/, '');
  const file = PLAY_DIR + rel;
  if (rel.includes('..') || !file.startsWith(PLAY_DIR) || !existsSync(file) || !statSync(file).isFile()) return send(res, 404, 'not found');
  const long = rel.startsWith('assets/');
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': long ? 'private, max-age=31536000, immutable' : 'no-store' });
  res.end(readFileSync(file));
}

/**
 * Shop thumbnails of the looks (`npm run look-thumbs`, made from the game's own drawing): panel only,
 * /looks/<id>.png and <id>@2x.png for the ids in the shop catalog, nothing else from the folder.
 */
const LOOKS_DIR = new URL('./looks/', import.meta.url).pathname;
/** One postcard's picture for the card picker (/cards/svg/41.svg), behind the login. */
function serveCard(path, res) {
  const m = /^\/cards\/svg\/(\d{1,3})\.svg$/.exec(path);
  const i = m ? Number(m[1]) : -1;
  if (!isCard(i)) return send(res, 404, 'not found');
  res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'private, max-age=86400' });
  res.end(standaloneSvg(cardSvg(i)));
}
/**
 * The game's art is written for inline HTML, which forgives an attribute given twice (the first one
 * counts); an SVG file is strict XML and would not show at all. Keeps each tag's first attribute.
 */
function standaloneSvg(svg) {
  const once = svg.replace(/<([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g, (_, tag, attrs, self) => {
    const seen = new Set();
    const kept = [...attrs.matchAll(/\s+([\w:-]+)="([^"]*)"/g)].filter(([, n]) => !seen.has(n) && seen.add(n)).map(([, n, v]) => ` ${n}="${v}"`).join('');
    return `<${tag}${kept}${self ? '/' : ''}>`;
  });
  return once.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
}

function serveLook(path, res) {
  const m = /^\/looks\/([a-z]+-[a-z]+)(@2x)?\.png$/.exec(path);
  const file = m && LOOK_IDS.has(m[1]) ? `${LOOKS_DIR}${m[1]}${m[2] ?? ''}.png` : null;
  if (!file || !existsSync(file)) return send(res, 404, 'not found');
  res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=3600' });
  res.end(readFileSync(file));
}

/** Daily: events and gifts (by the day they were sent) older than 24 months are deleted. */
async function prune() {
  const before = Math.floor(Date.now() / 1000) - KEEP_SECONDS;
  try {
    await untimed('DELETE FROM events WHERE received < $1', [before]);
  } catch (e) {
    console.error('prune failed:', e?.message ?? e);
  }
  try {
    await untimed('DELETE FROM gifts WHERE created < $1', [before]);
  } catch (e) {
    console.error('gift prune failed:', e?.message ?? e);
  }
  try {
    await pruneSummaries(untimed, before);
  } catch (e) {
    console.error('summary prune failed:', e?.message ?? e);
  }
}

for (const sql of [readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'), SCHEMA, CITY_SCHEMA, ADS_SCHEMA, BOTS_SCHEMA, NOTICES_SCHEMA, SHOP_SCHEMA, CHALLENGE_SCHEMA, GIFTS_SCHEMA, PLAYER_FLAGS_SCHEMA, DAILY_SCHEMA, REVENUE_SCHEMA]) await untimed(sql);
const maxConn = Number((await db.query('SHOW max_connections')).rows[0].max_connections);
console.log(`database connections: game ${GAME_MAX} + panel ${PANEL_MAX} of max_connections ${maxConn}`);
if (GAME_MAX + PANEL_MAX > maxConn - 10) console.error('warning: the two pools may use up the database connections');
await prune();
setInterval(prune, 24 * 3600 * 1000).unref();
const port = Number(process.env.PORT ?? 8080);
server.listen(port, () => console.log(`listening on ${port}`));
// Levels left in the generation queue by a restart (a deploy) carry on by themselves.
void runQueue(db);
// Automatic opening of the next city (Duraklar page setting; does nothing while it is off).
const autoTick = () => autoOpen(db).catch((e) => console.error('auto open failed:', e?.message ?? e));
setTimeout(autoTick, 30_000).unref();
setInterval(autoTick, 5 * 60 * 1000).unref();
// Daily puzzle: empty days are filled in and made in the background (never on a player's request).
const dailyTick = () => autoFillDaily(db).catch((e) => console.error('daily fill failed:', e?.message ?? e));
setTimeout(dailyTick, 20_000).unref();
setInterval(dailyTick, 60 * 60 * 1000).unref();
