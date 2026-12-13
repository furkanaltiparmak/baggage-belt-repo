// Baggage Belt server, on Railway with PostgreSQL: anonymous gameplay statistics and the admin panel.
//
//   POST /e            events from the game: {"events": [...]} (see src/services/analytics.ts)
//   GET  /levels.json  levels published from the panel; the game downloads them at launch
//   GET  /             login, then the panel (sidebar: data pages, level editor, releases)
//   GET  /health       liveness check for Railway
//
// Environment: DATABASE_URL (from Railway's PostgreSQL), DASH_PASSWORD, PORT (set by Railway).
// Privacy: no ids are received and the client IP address is never read, logged or stored.
// Events older than 24 months are deleted, as the privacy policy says.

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
import { shopAction, shopPage, SHOP_SCHEMA } from './shoppage.js';
import { challengeAction, challengePage, CHALLENGE_SCHEMA } from './challengepage.js';
import { claimGifts, giftAction, giftPage, giftsJson, GIFTS_SCHEMA } from './giftpage.js';
import { citiesAction, citiesPage, citiesProgress, CITY_SCHEMA, runQueue } from './citiespage.js';
import { alertsJson, autoOpen } from './alerts.js';
import { difficultyPage } from './difficultypage.js';
import { loginPage } from './ui.js';
import pg from 'pg';

const NAMES = new Set(['app_open', 'level_start', 'level_end', 'level_fail', 'booster', 'ad_reward', 'build', 'help_pack', 'tutorial', 'screen', 'tip', 'shop', 'session', 'share', 'review_ask', 'notice', 'notify', 'cosm', 'chal', 'gift']);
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
  for (const e of events.slice(0, MAX_EVENTS)) {
    if (!e || !NAMES.has(e.e)) continue;
    const { e: name, ts, v, lang, os, inst, day, lv, tier, try: tr, res: result, pid, ...rest } = e;
    const tsOk = int(ts) && Math.abs(int(ts) - now) < 60 * 86400 ? int(ts) : now;
    const pidOk = typeof pid === 'string' && /^[0-9a-f-]{36}$/i.test(pid) ? pid.toLowerCase() : null;
    const row = [name, tsOk, now, str(v), str(lang, 8), str(os, 8), str(inst, 10), int(day), int(lv), str(tier, 8), int(tr), str(result, 8), JSON.stringify(rest).slice(0, 2000), pidOk];
    const base = vals.length;
    cols.push(`(${row.map((_, i) => `$${base + i + 1}`).join(',')})`);
    vals.push(...row);
  }
  if (cols.length) {
    await db.query(`INSERT INTO events (name, ts, received, v, lang, os, inst, day, lv, tier, try, res, data, pid) VALUES ${cols.join(',')}`, vals);
  }
  send(res, 200, 'ok');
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
const PAGES = { '/overview': overview, '/players': players, '/levels': levels, '/funnels': funnels, '/sessions': sessions, '/economy': economy, '/cards': postcards, '/editor': editor, '/releases': releases, '/groups': citiesPage, '/difficulty': difficultyPage, '/privacy': privacy, '/ads': adsPage, '/bots': botsPage, '/version': versionPage, '/notices': noticesPage, '/notify': notifyPage, '/shop': shopPage, '/challenge': challengePage, '/gifts': giftPage };

// ---------------------------------------------------------------- server

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://x');
    const path = url.pathname;
    if (req.method === 'OPTIONS') return send(res, 204, '');
    if (req.method === 'POST' && path === '/e') return await ingest(req, res);
    if (req.method === 'GET' && path === '/health') return send(res, 200, 'ok');
    if (req.method === 'GET' && path === '/levels.json') return await levelsJson(db, url, res, req);
    if (req.method === 'GET' && path === '/plan.json') return await planJson(db, res);
    // Gifts for one player (by the random ID the game shows in Settings), and the game's "taken" report.
    if (req.method === 'GET' && path === '/gifts.json') return await giftsJson(db, url, res);
    if (req.method === 'POST' && path === '/gifts/claim') {
      const body = await readBody(req, res);
      if (body === null) return;
      return await claimGifts(db, body, res);
    }
    const lc = req.method === 'GET' && /^\/levels\/(\d{1,3})\.json$/.exec(path);
    if (lc) return await levelChunk(db, Number(lc[1]), res, req);
    if (req.method === 'GET' && (path === '/' || path === '/dash')) return loggedIn(req) ? redirect(res, '/overview') : html(res, 200, loginPage());
    if (req.method === 'POST' && path === '/login') return await login(req, res);
    if (req.method === 'POST' && path === '/logout') return redirect(res, '/', { 'Set-Cookie': `bb_s=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure(req)}` });
    // Everything below is the panel: only with a session.
    const page = PAGES[path];
    if (!loggedIn(req)) return page || req.method === 'POST' || path.startsWith('/play/') || path === '/cities/progress' ? redirect(res, '/') : send(res, 404, 'not found');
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
    if (req.method === 'POST') {
      const body = await readBody(req, res, path === '/releases/import' ? IMPORT_MAX : MAX_BODY);
      if (body === null) return;
      const form = new URLSearchParams(body);
      const to = (await adsAction(db, path, form)) ?? (await versionAction(db, path, form)) ?? (await noticesAction(db, path, form)) ?? (await notifyAction(db, path, form)) ?? (await shopAction(db, path, form)) ?? (await challengeAction(db, path, form)) ?? (await giftAction(db, path, form)) ?? (await citiesAction(db, path, form)) ?? (await action(db, path, form));
      if (to) return redirect(res, to);
    }
    send(res, 404, 'not found');
  } catch (e) {
    // Log the error only: never the request (it would include the address).
    console.error('request failed:', e?.message ?? e);
    if (!res.headersSent) send(res, 500, 'error');
  }
});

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

async function prune() {
  try {
    await db.query('DELETE FROM events WHERE received < $1', [Math.floor(Date.now() / 1000) - KEEP_SECONDS]);
  } catch (e) {
    console.error('prune failed:', e?.message ?? e);
  }
}

await db.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
await db.query(SCHEMA);
await db.query(CITY_SCHEMA);
await db.query(ADS_SCHEMA);
await db.query(BOTS_SCHEMA);
await db.query(NOTICES_SCHEMA);
await db.query(SHOP_SCHEMA);
await db.query(CHALLENGE_SCHEMA);
await db.query(GIFTS_SCHEMA);
await prune();
setInterval(prune, 24 * 3600 * 1000).unref();
const port = Number(process.env.PORT ?? 8080);
server.listen(port, () => console.log(`listening on ${port}`));
// Levels left in the generation queue by a restart (a deploy) carry on by themselves.
void runQueue(db);
// Automatic opening of the next city (Şehirler page setting; does nothing while it is off).
const autoTick = () => autoOpen(db).catch((e) => console.error('auto open failed:', e?.message ?? e));
setTimeout(autoTick, 30_000).unref();
setInterval(autoTick, 5 * 60 * 1000).unref();
