// Level editor and releases. Changes are drafts until "publish": then the game downloads them at
// its next launch (GET /levels.json). Every saved level has passed the same checks as the shipped
// ones: the solver finds a way to win, and the bot's win rate is shown next to the tier's band.
import { Worker } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { unpack } from './core/pack.ts';
import { tierFor } from './core/tier.ts';
import { BANDS, cityName, postcardStats } from './pages.js';
import { cityCard as handDrawn, CARD_COUNT as HAND_DRAWN } from './postcard/cities.ts';
import { compose } from './postcard/kit.ts';
import { SPECS } from './postcard/specs.ts';
import { CITIES } from './pages.js';
import { badge, dangerZone, empty, esc, flashOf, fmt, header, more, numField, page, table } from './ui.js';
import { botName } from './terms.js';
import { adRulesForGame, helpForGame } from './adsettings.js';
import { versionForGame } from './versionpage.js';
import { noticeForGame } from './noticespage.js';
import { notifyForGame } from './notifypage.js';
import { setDiscountForGame, shopForGame } from './shoppage.js';
import { challengeForGame, challengeLevel } from './challengepage.js';
import { saveMeta } from './botspage.js';
import { bagRewardForGame, cityJob, legacyNames, loadPlan, placeOf, planCodes, planSnapshot, planUnpublished, rebuildRange, releaseCodes, targetOf } from './citiespage.js';
import { BOTS, botById } from './core/bots.ts';
import { dailyForGame, dailyPacked } from './dailypage.js';

const MECHS = [['diag', 'Çapraz'], ['barrier', 'Bariyer'], ['long', 'Uzun araç'], ['train', 'Tren'], ['spin', 'Döner tabla'], ['fog', 'Sis'], ['gate', 'Kapı']];
const TIERS = [['easy', 'Kolay'], ['normal', 'Normal'], ['hard', 'Zor'], ['super', 'Çok zor']];
const TIER_TR = Object.fromEntries(TIERS);
const COLORS = ['#E5533C', '#3D8BF2', '#F4C430', '#2FB37A', '#9B6BF0', '#FF8A1F', '#F27CB4', '#2CC5D6'];
const MAX_LEVEL = 5000;
/** Levels open when nothing is published: the first five cities (same as the game's OPEN_DEFAULT). */
const OPEN_DEFAULT = 100;
/** Postcards open when nothing is published (the game's CARDS_DEFAULT). */
const CARDS_DEFAULT = 10;
const PER_CITY = 20;
const now = () => Math.floor(Date.now() / 1000);

// ---------------------------------------------------------------- worker

let worker = null;
let seq = 0;
const waiting = new Map();
export function work(job, args) {
  if (!worker) {
    worker = new Worker(new URL('./levelwork.js', import.meta.url));
    worker.on('message', ({ id, ok, result, error }) => {
      const w = waiting.get(id);
      waiting.delete(id);
      if (w) ok ? w.resolve(result) : w.reject(new Error(error));
    });
    worker.on('error', (e) => {
      for (const w of waiting.values()) w.reject(e);
      waiting.clear();
      worker = null;
    });
  }
  const id = ++seq;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    worker.postMessage({ id, job, args });
  });
}

// ---------------------------------------------------------------- data

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS level_drafts (
  lv INTEGER PRIMARY KEY,
  packed JSONB,              -- null: take the level out of the published set
  info JSONB,                -- checks: solvable, bot win rate, counts
  note TEXT,
  created BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS level_releases (
  version SERIAL PRIMARY KEY,
  created BIGINT NOT NULL,
  note TEXT,
  levels JSONB NOT NULL,     -- {"52": packed level, ...}
  active BOOLEAN NOT NULL DEFAULT false
);
-- Highest level number open to play in this release (later levels show "coming soon").
ALTER TABLE level_releases ADD COLUMN IF NOT EXISTS open INTEGER;
-- How many postcards can be built in this release.
ALTER TABLE level_releases ADD COLUMN IF NOT EXISTS cards INTEGER;
-- City names per group of 20 levels: {"100": "tr|en|de|es|fr|it|pt|ru|ja|ko|zh"}.
ALTER TABLE level_releases ADD COLUMN IF NOT EXISTS names JSONB;
CREATE TABLE IF NOT EXISTS name_drafts (
  g INTEGER PRIMARY KEY,     -- city group, 0-based (levels g*20+1 … g*20+20)
  names TEXT NOT NULL,
  created BIGINT NOT NULL
);`;

let cache = null;
let checkedAt = 0;
/**
 * How long the kept release is trusted before a small query checks it is still the active one. A publish
 * from this panel clears the cache at once; this catches a release changed outside this process (a
 * script such as copy-from-live.js, another instance during a deploy), which otherwise stayed until restart.
 */
export const RELEASE_RECHECK_MS = 15_000;
const idOf = (row) => (row ? `${row.version}-${row.created}` : '0');
/** The published set the game downloads: {v, levels}; v = 0 when nothing is published. */
export async function active(db) {
  if (cache && Date.now() - checkedAt < RELEASE_RECHECK_MS) return cache;
  if (cache) {
    const head = (await db.query('SELECT version, created FROM level_releases WHERE active ORDER BY version DESC LIMIT 1')).rows[0];
    checkedAt = Date.now();
    if (idOf(head) === cache.id) return cache;
  }
  const r = await db.query('SELECT version, created, levels, open, cards, names, cities, codes FROM level_releases WHERE active ORDER BY version DESC LIMIT 1');
  const row = r.rows[0];
  cache = row ? { v: row.version, levels: row.levels, open: row.open ?? OPEN_DEFAULT, cards: row.cards ?? CARDS_DEFAULT, names: row.names ?? {}, cities: row.cities ?? null, codes: row.codes ?? null } : { v: 0, levels: {}, open: OPEN_DEFAULT, cards: CARDS_DEFAULT, names: {}, cities: null, codes: null };
  // Release id: version plus publish time, so a copy kept on a device is never taken as current
  // by mistake (for example after the database was rebuilt and numbering started again).
  cache.id = idOf(row);
  checkedAt = Date.now();
  chunkCache.clear();
  return cache;
}

/** Levels in the file that ships with the app (later ones come as level files, below). */
const BUNDLED = 100;

// Compressed bodies, kept: /levels.json and the level files are the same for every player until a setting
// or the release changes, so gzip runs once per distinct body, not on every request. Small, oldest out first.
const GZ_MAX = 24;
const gzCache = new Map();
function gzipped(body) {
  let gz = gzCache.get(body);
  if (gz) {
    gzCache.delete(body);
  } else {
    gz = gzipSync(body);
    if (gzCache.size >= GZ_MAX) gzCache.delete(gzCache.keys().next().value);
  }
  gzCache.set(body, gz);
  return gz;
}

function json(req, res, body, maxAge) {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${maxAge}`, 'Access-Control-Allow-Origin': '*', Vary: 'Accept-Encoding' };
  if (/\bgzip\b/.test(req.headers['accept-encoding'] ?? '') && body.length > 1024) {
    res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip' });
    return res.end(gzipped(body));
  }
  res.writeHead(200, headers);
  res.end(body);
}

/**
 * GET /levels.json?have=N: what is published (version, open limits, city names, and changed
 * levels inside the app's own file), or just {v} when the device already has it.
 */
export async function levelsJson(db, url, res, req) {
  const a = await active(db);
  // Ad pacing rides along in both answers, so a change reaches devices whose levels are current.
  const ads = await adRulesForGame(db);
  // Version rules ride along too: a forced update must reach every device, not only those with new levels.
  const update = await versionForGame(db);
  const notice = await noticeForGame(db);
  const notify = await notifyForGame(db);
  const shop = await shopForGame(db);
  const challenge = await challengeForGame(db);
  const help = await helpForGame(db);
  // Bag reward (Tug & Tag, 1.3.0): coins for a completed bag; older apps ignore it.
  const bagReward = await bagRewardForGame(db);
  const setDiscount = await setDiscountForGame(db);
  // Streak, daily puzzle and records (1.2): settings and the puzzles of the window, in both answers.
  const { streak, daily, records } = await dailyForGame(db, url);
  // City codes ride along too (a few bytes): devices that already hold the release get them without a new one.
  if (url.searchParams.get('have') === a.id) return json(req, res, JSON.stringify({ v: a.v, id: a.id, codes: releaseCodes(a) ?? undefined, ads, update, notice, notify, shop, challenge, help, bagReward, setDiscount, streak, daily, records }), 60);
  const levels = Object.fromEntries(Object.entries(a.levels).filter(([n]) => Number(n) <= BUNDLED));
  json(req, res, JSON.stringify({ v: a.v, id: a.id, open: a.open, cards: a.cards, names: a.names, cities: a.cities ?? undefined, codes: releaseCodes(a) ?? undefined, ads, update, notice, notify, shop, challenge, help, bagReward, setDiscount, streak, daily, records, levels }), 60);
}

/** Shipped levels kept on the server (the pool the app no longer carries past level 100). */
const shippedChunks = new Map();
function shippedChunk(i) {
  if (!shippedChunks.has(i)) {
    try {
      shippedChunks.set(i, JSON.parse(readFileSync(new URL(`./levels/chunk-${String(i).padStart(3, '0')}.json`, import.meta.url), 'utf8')));
    } catch {
      shippedChunks.set(i, []);
    }
  }
  return shippedChunks.get(i);
}

const chunkCache = new Map();
/**
 * GET /levels/{i}.json: levels i*100+1 … i*100+100 as the game should play them: published
 * changes over the shipped pool, and null past the open limit (closed levels never leave here).
 */
export async function levelChunk(db, i, res, req) {
  const a = await active(db);
  let body = chunkCache.get(i);
  if (!body) {
    const base = shippedChunk(i);
    const out = Array.from({ length: 100 }, (_, k) => {
      const n = i * 100 + k + 1;
      if (n > a.open) return null;
      return a.levels[String(n)] ?? base[k] ?? null;
    });
    while (out.length && out[out.length - 1] === null) out.pop();
    body = JSON.stringify(out);
    chunkCache.set(i, body);
  }
  json(req, res, body, 3600);
}

/**
 * GET /play/level.json?lv=N&src=draft|live|pack: one level for the panel's play-test page.
 * draft: the pending draft; live: what players get now; pack: the shipped (pool) layout.
 */
export async function playLevel(db, url, res) {
  const n = num(url.searchParams.get('lv'), 1, MAX_LEVEL);
  const src = url.searchParams.get('src');
  const out = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  };
  if (!n) return out(400, { error: 'lv' });
  let packed = null;
  if (src?.startsWith('dp:')) packed = await dailyPacked(db, src.slice(3));
  else if (src === 'ch') packed = await challengeLevel(db, Number(url.searchParams.get('c')) || 0, n);
  else if (src === 'draft') packed = (await db.query('SELECT packed FROM level_drafts WHERE lv = $1', [n])).rows[0]?.packed ?? null;
  else {
    const fromPool = shippedChunk(Math.floor((n - 1) / 100))[(n - 1) % 100] ?? null;
    packed = src === 'pack' ? fromPool : ((await active(db)).levels[String(n)] ?? fromPool);
  }
  if (!packed) return out(404, { error: 'yok' });
  out(200, { packed });
}

// ---------------------------------------------------------------- drawing

/** Top view of a level: cells, vehicles (the light shows the way they drive), fixtures, the bag queue. */
function levelSvg(n, packed) {
  const l = unpack(n, packed);
  const S = 44, pad = 10, W = l.cols * S + pad * 2, H = l.rows * S + pad * 2;
  const cx = (x) => pad + x * S + S / 2, cy = (y) => pad + y * S + S / 2;
  const DX = [0, 1, 0, -1, 1, 1, -1, -1], DY = [-1, 0, 1, 0, -1, 1, 1, -1], DEG = [0, 90, 180, 270, 45, 135, 225, 315];
  let out = '';
  for (let y = 0; y < l.rows; y++) for (let x = 0; x < l.cols; x++) out += `<rect x="${pad + x * S + 2}" y="${pad + y * S + 2}" width="${S - 4}" height="${S - 4}" rx="6" fill="none" stroke="#2E3748" stroke-width="1.5"/>`;
  for (const b of l.barriers ?? []) out += `<rect x="${cx(b.x) - 16}" y="${cy(b.y) - 4}" width="32" height="8" rx="4" fill="#F4F1E8"/><circle cx="${cx(b.x)}" cy="${cy(b.y) - 8}" r="7" fill="${COLORS[b.color]}" stroke="#111318" stroke-width="2"/>`;
  for (const g of l.gates ?? []) out += `<rect x="${cx(g.x) - 16}" y="${cy(g.y) - 4}" width="32" height="8" rx="2" fill="#FFC72C" stroke="#111318"/><circle cx="${cx(g.x) - 14}" cy="${cy(g.y) - 12}" r="3.5" fill="${g.open ? '#2FB37A' : '#E5533C'}"/>`;
  for (const c of l.carts) {
    if (c.role === 1) {
      const t = l.carts[c.link];
      out += `<line x1="${cx(c.x)}" y1="${cy(c.y)}" x2="${cx(t.x)}" y2="${cy(t.y)}" stroke="#FFC72C" stroke-width="4" stroke-dasharray="4 4"/>`;
    }
  }
  for (const c of l.carts) {
    const col = c.hidden ? '#8A94A6' : COLORS[c.color];
    const long = c.role === 3;
    const x = long ? (cx(c.x) + cx(c.x - DX[c.dir])) / 2 : cx(c.x), y = long ? (cy(c.y) + cy(c.y - DY[c.dir])) / 2 : cy(c.y);
    const h = long ? S * 2 - 12 : S - 12, w = c.seats === 2 ? S - 20 : S - 14;
    if (c.spin) out += `<circle cx="${cx(c.x)}" cy="${cy(c.y)}" r="${S / 2 - 2}" fill="none" stroke="#FFC72C" stroke-width="2" stroke-dasharray="5 4"/>`;
    const light = c.role === 2 ? '' : `<path d="M-9 ${-h / 2}l-5 -9h28l-5 9z" fill="#FFF3C4" opacity=".35"/>`;
    out += `<g transform="translate(${x} ${y}) rotate(${DEG[c.dir]})">${light}<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="6" fill="${col}" stroke="#111318" stroke-width="1.5"/>
      ${c.role === 2 ? '' : `<rect x="${-w / 2 + 3}" y="${-h / 2 + 3}" width="${w - 6}" height="7" rx="2" fill="#1A2030"/>`}</g>`;
    if (c.hidden) out += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">?</text>`;
    if (c.lock) out += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="14" font-weight="700" fill="#111318" stroke="#FFC72C" stroke-width="4" paint-order="stroke">${c.lock}</text>`;
    if (c.fog) out += `<circle cx="${cx(c.x)}" cy="${cy(c.y)}" r="${S / 2 - 3}" fill="#C3CAD6" opacity=".55"/>`;
  }
  const queue = l.queue.slice(0, 80).map((q) => `<i style="background:${COLORS[q]}"></i>`).join('');
  return `<svg class="lvsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bölüm ${n}">${out}</svg><div class="queue" title="Valiz sırası (ilk 80)">${queue}</div>`;
}

function infoBlock(i) {
  const [lo, hi] = i.band ?? BANDS[i.tier] ?? [0, 100];
  const ok = i.wr >= lo && i.wr <= hi;
  return `<div class="kv">
    <span>Çözülebilir</span><b class="${i.solvable ? 'good' : 'bad'}">${i.solvable ? 'evet' : 'HAYIR'}</b>
    <span>Bot kazanma</span><b class="${ok ? 'good' : 'bad'}">${i.wr}% <span class="muted small">(bant ${lo}–${hi}%)</span></b>
    <span>Zorluk</span><b>${esc(TIER_TR[i.tier] ?? i.tier)}</b>
    <span>Garaj</span><b>${i.cols} × ${i.rows}, ${i.carts} araç, ${i.colors} renk</b>
    <span>Valiz / uçuş</span><b>${i.bags} valiz, ${i.flights} uçuş</b>
    <span>Bant / rampa</span><b>${i.belt} yer, ${i.docks} rampa</b>
    <span>Mekanikler</span><b class="small">${[['gizli', i.hidden], ['kilit', i.locks], ['tren', i.trains], ['uzun', i.long], ['çapraz', i.diag], ['tabla', i.spin], ['sis', i.fog], ['bariyer', i.barriers], ['kapı', i.gates]].filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ') || '–'}</b>
  </div>`;
}

// ---------------------------------------------------------------- pages

export async function editor(db, url) {
  const n = Number(url.searchParams.get('lv'));
  const msg = url.searchParams.get('msg') ?? '';
  // Levels are found from the Duraklar page (filters, then a city's level table).
  if (!n || n < 1 || n > MAX_LEVEL) return page('/groups', 'Bölüm', `<h1>Bölüm</h1><p class="muted">Bölümler artık <a href="/groups">Duraklar</a> sayfasından açılıyor: durağı bul, bölüm tablosunda numaraya tıkla.</p>`, flashOf(url));

  const a = await active(db);
  const draftRow = (await db.query('SELECT * FROM level_drafts WHERE lv = $1', [n])).rows[0];
  const plan = await loadPlan(db);
  const place = placeOf(plan, n);
  const meta = (await db.query('SELECT bot, bots FROM level_meta WHERE lv = $1', [n])).rows[0];
  const livePacked = a.levels[String(n)] ?? null;
  // Past the app's own 100 a level exists only once it is made in the panel and published.
  const none = n > BUNDLED && !livePacked;
  const [live, real] = await Promise.all([
    work('inspect', { n, packed: livePacked }),
    db.query(`SELECT COALESCE((data->>'lvv')::int, 0) AS lvv,
        COUNT(*) FILTER (WHERE name = 'level_end') AS attempts,
        ROUND(100.0 * COUNT(*) FILTER (WHERE name = 'level_end' AND try = 1 AND res = 'win' AND COALESCE((data->>'cont')::int, 0) = 0
          AND COALESCE((data->>'crane')::int, 0) + COALESCE((data->>'sorter')::int, 0) + COALESCE((data->>'dock')::int, 0) = 0)
          / NULLIF(COUNT(*) FILTER (WHERE name = 'level_end' AND try = 1), 0), 1) AS win_first,
        ROUND(100.0 * COUNT(*) FILTER (WHERE name = 'level_end' AND res IN ('quit', 'giveup')) / NULLIF(COUNT(*) FILTER (WHERE name = 'level_end'), 0), 1) AS quit_pct,
        COUNT(*) FILTER (WHERE name = 'level_fail') AS fails
      FROM events WHERE lv = $1 AND name IN ('level_end', 'level_fail') GROUP BY 1 ORDER BY 1`, [n]),
  ]);
  const draft = draftRow?.packed ? { packed: draftRow.packed, ...draftRow.info } : null;
  const pct = (v) => (v === undefined || v === null ? '–' : `%${Math.round(Number(v))}`);
  const botLine = (b, judge) => (b ? `<p class="botline">${BOTS.map((x) => `<span class="${x.id === judge ? 'judge' : ''}">${esc(botName(x.id))} <b>${pct(b[x.id])}</b></span>`).join('')}</p>` : '');
  const col = (title, item, note, bots, judge) => `<div class="panel"><h2 style="margin-top:0">${title}</h2>${note ?? ''}${levelSvg(n, item.packed)}${botLine(bots, judge)}<div style="margin-top:12px">${infoBlock(item)}</div></div>`;
  const grp = targetOf(plan, n, live.tier);
  const grpBot = botById(grp.bot);
  const mechChecks = MECHS.map(([v, l]) => `<label><input type="checkbox" name="mech" value="${v}">${l}</label>`).join('');
  const tierSel = `<select name="tier"><option value="">Şimdiki (${esc(TIER_TR[live.tier] ?? live.tier)})</option>${TIERS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
  const botSel = `<select name="bot"><option value="">Grubun botu (${esc(botName(grpBot.id))})</option>${BOTS.map((b) => `<option value="${b.id}">${esc(botName(b.id))}</option>`).join('')}</select>`;
  const rbr = await rebuildRange(db);
  const locked = n <= a.open && !(rbr && n >= rbr[0] && n <= rbr[1]);
  const em = locked ? `<label style="flex:1 1 100%">Acil düzeltme sebebi (en az ${EMERGENCY_MIN} harf)<input name="emergency" minlength="${EMERGENCY_MIN}" maxlength="200" required placeholder="ör. bölüm açılınca oyun donuyor"></label>` : '';
  // Way back to the city, and the levels on either side.
  const back = place ? `<p style="margin:0 0 6px"><a href="/groups?c=${place.city.idx}">← ${esc(place.city.name)}</a></p>` : '<p style="margin:0 0 6px"><a href="/groups">← Duraklar</a></p>';
  const nav = `<span class="row">${n > 1 ? `<a class="btn" href="/editor?lv=${n - 1}" aria-label="Önceki bölüm">‹ ${n - 1}</a>` : ''}${n < MAX_LEVEL ? `<a class="btn" href="/editor?lv=${n + 1}" aria-label="Sonraki bölüm">${n + 1} ›</a>` : ''}</span>`;
  const badges = [
    n <= a.open ? badge('green', 'oyunda', 'Oyunculara açık') : badge('', 'kapalı', 'Durak sayfasından açılır'),
    livePacked ? badge('info', `yayın v${a.v}`, 'Oyundaki hali panelden yayınlandı') : none ? badge('red', 'yayınlanmadı') : badge('', 'uygulamadaki hali'),
    draftRow ? badge('yellow', 'taslak var') : '',
    locked ? badge('', 'kilitli', 'Oyunculara açık; değiştirilemez') : '',
  ].join(' ');
  const discardBtn = (label) => `<form method="post" action="/editor/discard" class="inline"><input type="hidden" name="lv" value="${n}"><button data-confirm="Bölüm ${n} taslağı silinsin mi? Oyundaki hali değişmez; taslak geri gelmez." data-confirm-ok="Taslağı sil" data-confirm-tone="calm">${label}</button></form>`;
  const draftCol = draft ? col('Taslak', draft, `<p class="row" style="margin:0 0 10px">${discardBtn('Taslağı sil')} <a class="btn" href="/releases">Yayınlara git</a></p>`, draft.bots, draft.bot)
    : draftRow ? `<div class="panel"><h2 style="margin-top:0">Taslak</h2><p>Bu bölüm bir sonraki yayında <b>uygulamadaki haline döner</b>.</p>${discardBtn('Taslağı sil')}</div>`
    : `<div class="panel">${empty({ title: 'Taslak yok', why: 'Aşağıdan yeni düzen üretebilir ya da küçük ayar yapabilirsin. Taslak, Yayınlar sayfasından yayınlanana kadar oyunculara gitmez.' })}</div>`;
  const liveCol = none ? `<div class="panel"><h2 style="margin-top:0">Oyundaki hali</h2>${empty({ title: 'Henüz yayınlanmadı', why: `Oyuncular için bir düzeni yok. ${draft ? 'Yandaki taslağı Yayınlar\'dan yayınla.' : 'Aşağıdan "Yeni düzen üret" ile ya da Duraklar sayfasından üret.'}` })}</div>` : col('Oyundaki hali', live, '', meta?.bots, meta?.bot);
  const tabsDef = [
    ['gen', 'Yeni düzen üret', `<p class="lead" style="padding:0 0 12px">Bölüm baştan yeniden üretilir ve taslağa konur. Oyundaki hali, taslak yayınlanana kadar değişmez.</p>
      <form method="post" action="/editor/generate" class="row" style="flex-direction:column;align-items:stretch;gap:14px">
      <input type="hidden" name="lv" value="${n}">${em}
      <p class="muted small" style="margin:0">Grubun ayarı (${place ? `${esc(place.city.name)}, bölüm ${place.city.start + place.gi * 10}–${Math.min(place.city.end, place.city.start + place.gi * 10 + 9)}` : 'plan dışı'}): <b>hakem ${esc(botName(grpBot.id))} ×${String(grp.mult).replace('.', ',')}</b>. Zorluk türünü değiştirirsen o türün hedefi bu botla ve ayarla kurulur.</p>
      <div class="row"><label>Zorluk${tierSel}</label><label>Hakem bot${botSel}</label><label style="flex:2">Not<input name="note" placeholder="ör. oyuncular takılıyor"></label></div>
      <div><span class="muted small">Mekanikler (hiçbiri seçilmezse bölümün sırasına göre seçilir)</span><div class="checks">${mechChecks}</div></div>
      <div class="row"><button class="primary">Üret ve taslağa koy</button><span class="muted small">Acemi bot ile birkaç saniye, Dikkatli ve Usta ile yarım–bir dakika sürer; sayfa bu sırada bekler.</span></div></form>`],
    ...(none && !draft ? [] : [['tweak', 'Küçük ayar', `<p class="lead" style="padding:0 0 12px">Düzen aynı kalır; yalnızca rampa sayısı ve bant yeri değişir. Sonuç taslağa konur (${draft ? 'taslağın' : 'oyundaki halin'} üzerinde).</p>
      <form method="post" action="/editor/tweak" class="row" style="align-items:flex-end"><input type="hidden" name="lv" value="${n}">${em}
      <label>Rampa${numField({ name: 'docks', value: (draft ?? live).docks, unit: 'rampa', min: 1, max: 6 })}</label><label>Bant yeri${numField({ name: 'belt', value: (draft ?? live).belt, unit: 'sıra', min: 4, max: 18 })}</label>
      <button class="primary">Uygula ve taslağa koy</button></form>`]]),
    ...(livePacked && n <= BUNDLED ? [['revert', 'Uygulamadaki haline dön', `<p class="lead" style="padding:0 0 12px">Panelden yayınlanmış düzen kalkar; bölüm uygulamanın içindeki haline döner. Bu bir taslak olarak eklenir, yayınlanınca geçerli olur.</p>
      <form method="post" action="/editor/unpublish" class="row" style="align-items:flex-end" data-confirm="Bölüm ${n} uygulamadaki haline dönecek (bir sonraki yayında). Emin misin?" data-confirm-ok="Taslak olarak ekle" data-confirm-title="Uygulamadaki haline dön"><input type="hidden" name="lv" value="${n}">${em}<button class="danger">Uygulamadaki haline döndür (taslak)</button></form>`]] : []),
  ];
  const ltabs = `<div class="panel ltabs"><nav class="tabsbar" role="tablist">${tabsDef.map(([k, l], i) => `<a href="#t-${k}" role="tab" data-ltab="${k}" class="${i === 0 ? 'on' : ''}">${esc(l)}</a>`).join('')}</nav>${tabsDef.map(([k, , html], i) => `<div class="ltab" id="t-${k}"${i ? ' hidden' : ''}>${html}</div>`).join('')}</div>
    <script>(function(){var w=document.querySelector('.ltabs');if(!w)return;function show(k){w.querySelectorAll('[data-ltab]').forEach(function(a){a.classList.toggle('on',a.dataset.ltab===k)});w.querySelectorAll('.ltab').forEach(function(d){d.hidden=d.id!=='t-'+k})}
      w.addEventListener('click',function(e){var a=e.target.closest('[data-ltab]');if(!a)return;e.preventDefault();show(a.dataset.ltab)});var h=location.hash.replace('#t-','');if(h&&w.querySelector('#t-'+h))show(h);
      var bad=w.querySelector('.ltab [aria-invalid=true]');if(bad)show(bad.closest('.ltab').id.slice(2))})();</script>`;
  const body = `${header(`Bölüm ${n} · ${place?.city.name ?? cityName(Math.floor((n - 1) / PER_CITY))}`, `${badges} <span class="muted small">Uygulamadaki zorluk: ${esc(TIER_TR[tierFor(n)])}.</span>`, { actions: nav })}
    <div class="row" style="margin-bottom:16px">${none ? '<button class="btn" disabled title="Bu bölümün henüz oyunda bir düzeni yok">▶ Oyna</button>' : `<a class="btn primary" href="/play/play.html?lv=${n}&src=live">▶ Oyna${livePacked ? ' (oyundaki)' : ''}</a>`}${draft ? `<a class="btn primary" href="/play/play.html?lv=${n}&src=draft">▶ Taslağı oyna</a>` : ''}<span class="muted small">Yalnızca deneme: hiçbir şey kaydedilmez ya da gönderilmez, jokerler sınırsız.</span></div>
    <div class="grid2">${liveCol}${draftCol}</div>
    <h2>Gerçek oyuncular</h2>${table(real.rows, [['lvv', 'Hangi hali', (v) => (Number(v) ? `yayın v${esc(v)}` : 'uygulamadaki')], ['attempts', 'Deneme', (v) => fmt.num(v)], ['win_first', 'İlk denemede kazanma', (v) => (v == null ? '–' : fmt.pct(v))], ['quit_pct', 'Bırakma', (v) => (v == null ? '–' : fmt.pct(v))], ['fails', 'Kayıp', (v) => fmt.num(v)]], { empty: 'Bu bölümü henüz kimse oynamadı.' })}
    <h2>Değiştir</h2>
    ${locked ? `<div class="panel"><p style="margin-top:0">${badge('', 'kilitli')} Bu bölüm oyuncularda açık; oynayanların gördüğü bölüm değişmesin diye değiştirilemez.</p><details><summary class="bad">Acil düzeltme (yalnızca bozuk bir bölüm için)</summary><p class="muted small">Bölüm oyunu bozuyorsa ya da geçilemiyorsa kullan. Sebep zorunlu ve yayın notuna yazılır. Oyuncular yeni hali bir sonraki açılışta alır.</p>${ltabs}</details></div>` : ltabs}`;
  return page('/groups', `Bölüm ${n}`, `${back}${body}`, flashOf(url));
}

export async function saveDraft(db, n, result, note) {
  await db.query(`INSERT INTO level_drafts (lv, packed, info, note, created) VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (lv) DO UPDATE SET packed = EXCLUDED.packed, info = EXCLUDED.info, note = EXCLUDED.note, created = EXCLUDED.created`,
  [n, result ? JSON.stringify(result.packed) : null, result ? JSON.stringify({ ...result, packed: undefined }) : null, note || null, now()]);
}

/**
 * Open levels are played: their layout stays as it is. A change to one is allowed only as an
 * emergency fix (a broken level), with a written reason that goes into the release note.
 */
const EMERGENCY_MIN = 10;
const emergencyReason = (form) => {
  const r = String(form.get('emergency') ?? '').trim().slice(0, 200);
  return r.length >= EMERGENCY_MIN ? r : '';
};
const lockedMsg = (n, open) => `${n}. bölüm oyunculara açık (${open}. bölüme kadar açık). Açık bölümler değiştirilemez; bölüm bozuksa sayfadaki "Acil düzeltme"yi kullan.`;

export const num = (v, lo, hi) => {
  const x = Number(v);
  return Number.isInteger(x) && x >= lo && x <= hi ? x : undefined;
};

/** POST actions of the editor and the releases page. Returns where to go next. */
/**
 * GET /plan.json (public): the city plan with its judges and multipliers, the open limit and which
 * levels past 100 are published. Read by tools/gen-local.js, which makes levels on another computer
 * into a file that is then loaded on the Yayınlar page ("Taslak yükle"). Level design only: no
 * player data.
 */
export async function planJson(db, res) {
  const [a, plan] = await Promise.all([active(db), loadPlan(db)]);
  const published = Object.keys(a.levels).map(Number).filter((n) => n > BUNDLED).sort((x, y) => x - y);
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify({ v: a.v, open: a.open, published, plan: plan.map((c) => ({ idx: c.idx, name: c.name, code: c.code, start: c.start, end: c.end, len: c.len, groups: c.groups })) }));
}

/** Largest drafts file the Yayınlar page takes (server.js reads this much for /releases/import). */
export const IMPORT_MAX = 8 * 1024 * 1024;

/**
 * Opens levels up to `open` to players: a new release with the same levels and the new limit,
 * live at the players' next launch. Used by "Oyunculara aç", the Gelişmiş box and the automatic
 * opening (citiespage.js autoOpen). Returns {ok, msg, v} or {ok: false, msg}.
 */
export async function openLevels(db, open, note = '') {
  const a = await active(db);
  if (open === a.open) return { ok: false, same: true, msg: '' };
  if (open < a.open) return { ok: false, msg: `Açık bölüm sınırı yalnızca artabilir (şu an ${a.open}). Açılmış bölümleri oynayanlar var; kapatılamaz.` };
  // A prepared city must be published first, or players would get the old layouts (and keep them).
  const pending = (await db.query('SELECT MIN(lv) AS m FROM level_drafts WHERE lv > $1 AND lv <= $2', [a.open, open])).rows[0].m;
  if (pending) return { ok: false, msg: `${pending}. bölümün yayınlanmamış taslağı var. Önce "Yayınlar"dan yayınla, sonra aç; yoksa oyuncular eski hâlini alır.` };
  // Past the app's own 100, every level must be made and published from the panel, inside the city plan.
  const planEnd = (await loadPlan(db)).at(-1).end;
  if (open > planEnd) return { ok: false, msg: `Durak planı ${planEnd}. bölümde bitiyor. Önce Duraklar sayfasında "+ Yeni durak".` };
  for (let n = Math.max(a.open, BUNDLED) + 1; n <= open; n++) {
    if (!a.levels[String(n)]) return { ok: false, msg: `${n}. bölüm henüz yayınlanmadı. Önce durağı üretip "Yayınlar"dan yayınla, sonra aç.` };
  }
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE level_releases SET active = false WHERE active');
    const v = await client.query('INSERT INTO level_releases (created, note, levels, active, open, cards, names, cities, codes) VALUES ($1, $2, $3, true, $4, $5, $6, $7, $8) RETURNING version', [now(), note || `${open}. bölüme kadar açıldı`, JSON.stringify(a.levels), open, a.cards, JSON.stringify(a.names), JSON.stringify(a.cities), JSON.stringify(a.codes)]);
    await client.query('COMMIT');
    cache = null;
    const ver = v.rows[0].version;
    return { ok: true, v: ver, msg: `Yayın v${ver}: oyunda ${open}. bölüme kadar açık. Oyuncular bir sonraki açılışta görür.` };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function action(db, path, form) {
  const n = num(form.get('lv'), 1, MAX_LEVEL);
  const back = (lv, msg) => `/editor?lv=${lv}&msg=${encodeURIComponent(msg)}`;
  if (['/editor/generate', '/editor/tweak', '/editor/unpublish'].includes(path) && n) {
    const a = await active(db);
    const rb = await rebuildRange(db);
    const rebuilding = rb && n >= rb[0] && n <= rb[1];
    if (n <= a.open && !rebuilding && !emergencyReason(form)) return back(n, lockedMsg(n, a.open));
  }
  const noteOf = (fallback) => (emergencyReason(form) ? `ACİL: ${emergencyReason(form)}` : form.get('note') || fallback);
  if (path === '/editor/generate' && n) {
    if (cityJob()?.running) return back(n, 'Duraklar sayfasında bir üretim sürüyor; bitince tekrar dene.');
    const tier = TIERS.some(([v]) => v === form.get('tier')) ? form.get('tier') : undefined;
    const mech = form.getAll('mech').filter((m) => MECHS.some(([v]) => v === m));
    const plan = await loadPlan(db);
    const { live } = { live: await work('inspect', { n, packed: (await active(db)).levels[String(n)] ?? null }) };
    const g = targetOf(plan, n, tier ?? live.tier);
    const bot = BOTS.some((b) => b.id === form.get('bot')) ? form.get('bot') : g.bot;
    const r = await work('generate', { n, salt: 1 + Math.floor(Math.random() * 1e6), tier: tier ?? live.tier, mech: mech.length ? mech : undefined, bot, target: g.target });
    if (!r.solvable) return back(n, 'Üretilen düzen çözülemedi, taslağa konmadı. Tekrar dene.');
    await saveDraft(db, n, r, noteOf(`${botName(bot)} ×${g.mult}`));
    return back(n, `Yeni düzen taslağa kondu. ${botName(bot)} kazanma: %${r.wr} (hedef ${r.band[0]}–${r.band[1]})${r.inBand === false ? ', hedefin dışında: en yakını alındı' : ''}.`);
  }
  if (path === '/editor/tweak' && n) {
    const a = await active(db);
    const d = (await db.query('SELECT packed FROM level_drafts WHERE lv = $1', [n])).rows[0];
    if (!d?.packed && !a.levels[String(n)] && n > BUNDLED) return back(n, 'Bu bölümün henüz düzeni yok; önce üret.');
    const base = d?.packed ?? a.levels[String(n)] ?? (await work('inspect', { n })).packed;
    const r = await work('tweak', { n, packed: base, docks: num(form.get('docks'), 1, 6), belt: num(form.get('belt'), 4, 18) });
    if (!r.solvable) return back(n, 'Bu ayarla bölüm çözülemiyor, taslağa konmadı.');
    await saveDraft(db, n, r, noteOf('küçük ayar'));
    return back(n, `Ayar taslağa kondu. Bot kazanma: ${r.wr}%.`);
  }
  if (path === '/editor/discard' && n) {
    await db.query('DELETE FROM level_drafts WHERE lv = $1', [n]);
    return form.get('to') === 'releases' ? '/releases?msg=Taslak%20silindi.' : back(n, 'Taslak silindi.');
  }
  if (path === '/editor/unpublish' && n > BUNDLED) return back(n, '100. bölümden sonrasının paketteki hali yok; yayından kaldırılamaz.');
  if (path === '/editor/unpublish' && n) {
    await saveDraft(db, n, null, noteOf('paketteki haline dön'));
    return back(n, 'Bir sonraki yayında bu bölüm paketteki haline döner.');
  }
  if (path === '/releases/import') {
    // A drafts file made by tools/gen-local.js --out: checked level by level, then saved as drafts.
    let file;
    try { file = JSON.parse(String(form.get('file') ?? '')); } catch { return '/releases?msg=' + encodeURIComponent('Dosya okunamadı (JSON değil).'); }
    const list = Array.isArray(file?.levels) ? file.levels : null;
    if (!list?.length) return '/releases?msg=' + encodeURIComponent('Dosyada bölüm yok.');
    const a = await active(db);
    const plan = await loadPlan(db);
    const planEnd = plan.at(-1)?.end ?? 0;
    const busy = (await db.query('SELECT MIN(lv) AS lo, MAX(lv) AS hi FROM gen_queue WHERE NOT done')).rows[0];
    const overwrite = form.get('overwrite') === '1';
    const existing = new Set((await db.query('SELECT lv FROM level_drafts')).rows.map((r) => r.lv));
    const bad = [], skipped = [];
    const ok = [];
    for (const l of list) {
      const n = Number(l?.lv);
      if (!Number.isInteger(n) || n <= BUNDLED || n > MAX_LEVEL) { bad.push(`${l?.lv}: numara geçersiz`); continue; }
      if (n <= a.open) { bad.push(`${n}: oyunculara açık`); continue; }
      if (n > planEnd) { bad.push(`${n}: durak planının dışında`); continue; }
      if (busy.lo !== null && n >= busy.lo && n <= busy.hi) { bad.push(`${n}: panelde üretiliyor`); continue; }
      try { unpack(n, l.packed); } catch { bad.push(`${n}: bölüm verisi bozuk`); continue; }
      if (!overwrite && (existing.has(n) || a.levels[String(n)])) { skipped.push(n); continue; }
      ok.push(l);
    }
    if (bad.length) return '/releases?msg=' + encodeURIComponent(`Yüklenmedi, hiçbir şey değişmedi. Sorunlu bölümler: ${bad.slice(0, 8).join('; ')}${bad.length > 8 ? ` ve ${bad.length - 8} tane daha` : ''}.`);
    for (const l of ok) await saveDraft(db, Number(l.lv), { packed: l.packed, ...(l.info ?? {}) }, String(l.note ?? 'Mac').slice(0, 200));
    const range = ok.length ? `${Math.min(...ok.map((l) => l.lv))}–${Math.max(...ok.map((l) => l.lv))}` : '';
    return '/releases?msg=' + encodeURIComponent(`${ok.length} bölüm taslağa kondu${range ? ` (${range})` : ''}.${skipped.length ? ` ${skipped.length} bölüm zaten taslakta ya da yayında olduğu için atlandı (üzerine yazmak için kutuyu işaretle).` : ''} Kontrol edip yayınla.`);
  }
  if (path === '/releases/publish') {
    const rb = await rebuildRange(db);
    const { open: openNow } = await active(db);
    // Drafts that rebuild open levels (one-time exception) go out only when that box is ticked.
    const isRebuild = (lv) => rb && lv >= rb[0] && lv <= rb[1] && lv <= openNow;
    const withRebuild = form.get('rebuild') === '1';
    const drafts = (await db.query('SELECT lv, packed, info FROM level_drafts')).rows.filter((d) => withRebuild || !isRebuild(d.lv));
    const nameDrafts = (await db.query('SELECT g, names FROM name_drafts')).rows;
    if (!drafts.length && !nameDrafts.length && !planUnpublished(await active(db), await loadPlan(db))) return '/releases?msg=Yayınlanacak%20taslak%20yok.';
    const { open } = await active(db);
    const blocked = (await db.query("SELECT lv FROM level_drafts WHERE lv <= $1 AND COALESCE(note, '') NOT LIKE 'ACİL: %' ORDER BY lv", [open])).rows.map((r) => r.lv).filter((lv) => !isRebuild(lv));
    if (blocked.length) return `/releases?msg=${encodeURIComponent(`Yayınlanmadı: ${blocked.join(', ')}. bölüm oyunculara açık ve taslağı acil düzeltme değil. Bu taslakları sil ya da bölüm sayfasından acil düzeltme olarak yeniden yap.`)}`;
    const levels = { ...(await active(db)).levels };
    // City plan (Duraklar page): names for the 1.0 app by group of 20, the whole plan for 1.1.
    const plan = await loadPlan(db);
    const names = { ...(await active(db)).names, ...legacyNames(plan) };
    for (const d of nameDrafts) names[String(d.g)] = d.names;
    const cities = planSnapshot(plan);
    for (const d of drafts) {
      if (d.packed) levels[String(d.lv)] = d.packed;
      else delete levels[String(d.lv)];
    }
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE level_releases SET active = false WHERE active');
      const cur = await active(db);
      const v = await client.query('INSERT INTO level_releases (created, note, levels, active, open, cards, names, cities, codes) VALUES ($1, $2, $3, true, $4, $5, $6, $7, $8) RETURNING version', [now(), form.get('note') || null, JSON.stringify(levels), cur.open, cur.cards, JSON.stringify(names), JSON.stringify(cities), JSON.stringify(planCodes(plan))]);
      await saveMeta(client, drafts, v.rows[0].version);
      await client.query('DELETE FROM level_drafts WHERE lv = ANY($1::int[])', [drafts.map((d) => d.lv)]);
      await client.query('DELETE FROM name_drafts');
      await client.query('COMMIT');
      cache = null;
      return `/releases?msg=${encodeURIComponent(`Yayın v${v.rows[0].version} yayında. Oyuncular bir sonraki açılışta alır.`)}`;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }
  if (path === '/groups/open') {
    // From a city's page ("Oyunculara aç"): go back to that page.
    const ci = form.get('c') ? num(form.get('c'), 0, 100000) : undefined;
    const open = num(form.get('open'), 1, MAX_LEVEL);
    // From the Ayarlar tab ("Açık bölüm sınırı"): back to that tab.
    const where = ci !== undefined ? `c=${ci}` : form.get('tab') === 'ayarlar' ? 'tab=ayarlar' : '';
    if (open === undefined) return `/groups${where ? `?${where}` : ''}`;
    const r = await openLevels(db, open, form.get('note') || '');
    if (r.same) return `/groups${where ? `?${where}` : ''}`;
    return `/groups?${where ? `${where}&` : ''}msg=${encodeURIComponent(r.msg)}`;
  }
  if (path === '/cards/open') {
    const cards = num(form.get('cards'), 1, 100000);
    const a = await active(db);
    if (cards === undefined || cards === a.cards) return '/cards';
    if (cards < a.cards) return `/cards?msg=${encodeURIComponent(`Açık kartpostal sayısı yalnızca artabilir (şu an ${a.cards}). Açılmış kartpostalları dolduranlar var; kapatılamaz.`)}`;
    const note = form.get('note') || `${cards}. kartpostala kadar açıldı`;
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE level_releases SET active = false WHERE active');
      const v = await client.query('INSERT INTO level_releases (created, note, levels, active, open, cards, names, cities, codes) VALUES ($1, $2, $3, true, $4, $5, $6, $7, $8) RETURNING version', [now(), note, JSON.stringify(a.levels), a.open, cards, JSON.stringify(a.names), JSON.stringify(a.cities), JSON.stringify(a.codes)]);
      await client.query('COMMIT');
      cache = null;
      return `/cards?p=${Math.floor((cards - 1) / 30)}&msg=${encodeURIComponent(`Yayın v${v.rows[0].version}: ${cards} kartpostal açık. Oyuncular bir sonraki açılışta görür.`)}`;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }
  if (path === '/privacy/delete') {
    const pid = String(form.get('pid') ?? '').trim().toLowerCase();
    if (!/^[0-9a-f-]{36}$/.test(pid)) return '/privacy?msg=Bu%20bir%20oyuncu%20kimli%C4%9Fi%20de%C4%9Fil.';
    const r = await db.query('DELETE FROM events WHERE pid = $1', [pid]);
    // Gifts sent to this ID go too (waiting or taken).
    const g = await db.query('DELETE FROM gifts WHERE pid = $1', [pid]);
    // And the panel's settings for it (Oyuncu ayarları).
    const fl = await db.query('DELETE FROM player_flags WHERE pid = $1', [pid]);
    return `/privacy?msg=${encodeURIComponent(`${r.rowCount} olay${g.rowCount ? ` ve ${g.rowCount} hediye` : ''}${fl.rowCount ? ', oyuncu ayarları' : ''} silindi.`)}`;
  }
  if (path === '/privacy/delete-versions') {
    const versions = form.getAll('v').map((v) => String(v).slice(0, 40));
    if (String(form.get('confirm') ?? '').trim().toLocaleUpperCase('tr-TR') !== 'SİL') return `/privacy?msg=${encodeURIComponent('Onay için SİL yazılmadı; hiçbir şey silinmedi.')}`;
    if (!versions.length) return `/privacy?msg=${encodeURIComponent('Sürüm seçilmedi; hiçbir şey silinmedi.')}`;
    const named = versions.filter((v) => v !== '');
    const r = await db.query('DELETE FROM events WHERE v = ANY($1::text[])' + (versions.includes('') ? ' OR v IS NULL' : ''), [named]);
    return `/privacy?msg=${encodeURIComponent(`${r.rowCount} olay silindi (${versions.map((v) => v || 'sürümsüz').join(', ')}).`)}`;
  }
  if (path === '/releases/activate') {
    const v = num(form.get('version'), 0, 1e9);
    if (v === undefined) return '/releases';
    const why = await activateBlock(db, v);
    if (why) return `/releases?msg=${encodeURIComponent(why)}`;
    await db.query('UPDATE level_releases SET active = (version = $1)', [v]);
    cache = null;
    return `/releases?msg=${encodeURIComponent(v ? `Yayın v${v} yeniden etkin.` : 'Hiçbir yayın etkin değil: oyun paketteki bölümleri kullanır.')}`;
  }
  return null;
}

/**
 * Why an old release cannot be made current (or '' when it can): it must not close levels or
 * postcards that are open now, nor change an open level's layout.
 */
async function activateBlock(db, v) {
  const a = await active(db);
  const r = v ? (await db.query('SELECT levels, open, cards FROM level_releases WHERE version = $1', [v])).rows[0] : { levels: {}, open: OPEN_DEFAULT, cards: CARDS_DEFAULT };
  if (!r) return 'Böyle bir yayın yok.';
  const open = r.open ?? OPEN_DEFAULT, cards = r.cards ?? CARDS_DEFAULT;
  const name = v ? `v${v} yayınına` : 'Paketteki bölümlere';
  if (open < a.open) return `${name} dönülemez: orada ${open}. bölüme kadar açık, şu an ${a.open}. Açık bölümler kapatılamaz.`;
  if (cards < a.cards) return `${name} dönülemez: orada ${cards} kartpostal açık, şu an ${a.cards}. Açık kartpostallar kapatılamaz.`;
  const keys = new Set([...Object.keys(a.levels), ...Object.keys(r.levels ?? {})].filter((k) => Number(k) <= a.open));
  const diff = [...keys].filter((k) => JSON.stringify(a.levels[k] ?? null) !== JSON.stringify(r.levels?.[k] ?? null)).map(Number).sort((x, y) => x - y);
  if (diff.length) return `${name} dönülemez: açık bölümlerden ${diff.slice(0, 8).join(', ')}${diff.length > 8 ? '…' : ''} orada farklı. Açık bölümler değiştirilemez.`;
  return '';
}

export async function releases(db, url) {
  const [drafts, rels, a, nameDrafts] = await Promise.all([
    db.query('SELECT lv, packed IS NULL AS removal, info, note, created FROM level_drafts ORDER BY lv'),
    db.query(`SELECT version, created, note, active, open, cards, (SELECT COUNT(*) FROM jsonb_object_keys(levels)) AS n FROM level_releases ORDER BY version DESC LIMIT 50`),
    active(db),
    db.query('SELECT g, names FROM name_drafts ORDER BY g'),
  ]);
  const rb = await rebuildRange(db);
  const isRebuild = (lv) => rb && lv >= rb[0] && lv <= rb[1] && lv <= a.open;
  const rebuildCount = drafts.rows.filter((d) => isRebuild(d.lv)).length;
  const blocks = new Map();
  for (const r of rels.rows) if (!r.active) blocks.set(r.version, await activateBlock(db, r.version));
  const draftRows = drafts.rows.map((d) => ({ ...d, wr: d.info?.wr, band: d.info?.band, tier: d.info?.tier }));
  const ready = draftRows.length - rebuildCount;
  const editedLevels = Object.keys(a.levels).map(Number).sort((x, y) => x - y);
  const publish = draftRows.length || nameDrafts.rows.length ? `<form method="post" action="/releases/publish" class="panel setcard" data-confirm="${ready} bölüm${nameDrafts.rows.length ? ` ve ${nameDrafts.rows.length} durak adı` : ''} yayınlanacak. Oyuncular bir sonraki açılışta indirir." data-confirm-ok="Yayınla" data-confirm-tone="calm" data-confirm-title="Yayınla">
      <div class="card-h"><h2>Yayına hazır: ${ready} taslak${nameDrafts.rows.length ? `, ${nameDrafts.rows.length} durak adı` : ''}</h2></div>
      <div class="row" style="padding:0 20px 16px;align-items:flex-end"><label style="flex:1">Yayın notu<input name="note" placeholder="ör. 52. bölüm kolaylaştı"></label><button class="primary">Yayınla</button></div>
      ${rebuildCount ? `<div style="padding:0 20px 16px"><label class="tick"><input type="checkbox" name="rebuild" value="1">Yeniden yapılandırma taslaklarını da yayınla</label><p class="muted small" style="margin:4px 0 0">${rebuildCount} bölüm (${rb[0]}–${rb[1]}). Bu bölümler oyuncularda açık; işaretlersen oyuncular yeni hallerini alır.</p></div>` : ''}
    </form>` : '';
  const body = `${header('Yayınlar', 'Taslaklar yayınlanınca oyun onları bir sonraki açılışta indirir. Eski bir yayına dönülebilir; ama açık bölümleri kapatan ya da değiştiren bir yayına dönülemez.')}
    ${publish}
    <h2>Taslaklar <span class="muted small">${draftRows.length}</span></h2>
    ${table(draftRows, [
      ['lv', 'Bölüm', (v) => `<a href="/editor?lv=${v}">${v}</a>`], ['removal', 'Değişiklik', (v) => (v ? badge('red', 'uygulamadakine dön') : badge('green', 'yeni düzen'))],
      ['tier', 'Zorluk', (v) => esc(TIER_TR[v] ?? v ?? '–')], ['wr', 'Hakem sonucu', (v, r) => (v === undefined || v === null ? '–' : `${fmt.pct(v)} <span class="muted small">(hedef ${r.band?.[0]}–${r.band?.[1]})</span>`)],
      ['note', 'Not', (v, r) => (isRebuild(r.lv) ? `${badge('yellow', 'yeniden yapılandırma')} ${esc(v ?? '')}` : r.lv <= a.open ? (String(v ?? '').startsWith('ACİL: ') ? `${badge('red', 'acil düzeltme')} ${esc(String(v).slice(6))}` : badge('red', 'açık bölüm: yayınlanamaz')) : esc(v ?? '–'))], ['created', 'Zaman', (v) => esc(fmt.dateTime(Number(v) * 1000))],
      ['lv', 'Sil', (v) => `<form method="post" action="/editor/discard" class="inline"><input type="hidden" name="lv" value="${v}"><input type="hidden" name="to" value="releases"><button class="iconb red" aria-label="Bölüm ${v} taslağını sil" data-confirm="Bölüm ${v} taslağı silinsin mi? Oyundaki hali değişmez; taslak geri gelmez." data-confirm-ok="Taslağı sil" data-confirm-tone="calm">✕</button></form>`],
    ], { empty: empty({ title: 'Taslak yok', why: 'Bölüm sayfasından ya da Duraklar\'den üretilen bölümler burada birikir.' }) })}
    ${nameDrafts.rows.length ? `<h2>Durak adı taslakları <span class="muted small">${nameDrafts.rows.length}</span></h2><p>${nameDrafts.rows.map((r) => `<a class="tag yellow" href="/groups?g=${r.g + 1}">${esc(r.g + 1)}. durak: ${esc(r.names.split('|')[0])}</a>`).join(' ')}</p>` : ''}
    <h2>Yayın geçmişi</h2><p class="muted small">Şu an oyunda: ${a.v ? `v${a.v}, ${a.open}. bölüme kadar açık, ${editedLevels.length} düzenlenmiş bölüm` : `hiçbir yayın: uygulamadaki bölümler, ilk ${OPEN_DEFAULT} bölüm açık`}.</p>
    ${table(rels.rows, [
      ['version', 'Sürüm', (v) => `v${v}`], ['created', 'Zaman', (v) => esc(fmt.dateTime(Number(v) * 1000))], ['open', 'Açık bölüm', (v) => esc(v ?? OPEN_DEFAULT)], ['cards', 'Açık kartpostal', (v) => esc(v ?? CARDS_DEFAULT)], ['n', 'Düzenlenmiş bölüm'], ['note', 'Not', (v) => esc(v || '–')],
      ['active', 'Durum', (v) => (v ? badge('green', 'oyunda') : '')],
      ['version', 'Geri dön', (v, r) => (r.active ? '' : blocks.get(v) ? `<span class="muted small">${esc(blocks.get(v))}</span>` : `<form method="post" action="/releases/activate" class="inline" data-confirm="Oyun v${v} yayınına dönecek; oyuncular bir sonraki açılışta o yayını indirir." data-confirm-ok="v${v} yayınına dön" data-confirm-tone="calm"><input type="hidden" name="version" value="${v}"><button>Bu yayına dön</button></form>`)],
    ], { empty: 'Henüz yayın yok.' })}
    ${a.v ? `<p class="muted">${editedLevels.length} bölümün panelde düzenlenmiş hali oyunda. ${more('Listeyi göster', `<p>${editedLevels.map((k) => `<a class="tag" href="/editor?lv=${k}">${k}</a>`).join(' ')}</p>`)}</p>` : ''}`;
  // Drafts made on another computer (tools/gen-local.js --out): the file is read in the browser and sent as text.
  const upload = `<details class="panel more"><summary><b>Gelişmiş: taslak yükle</b> <span class="muted small">Mac'te üretilen bölüm dosyası</span></summary>
    <form method="post" action="/releases/import" class="row" data-import><input type="file" accept=".json,application/json" required><textarea name="file" hidden></textarea>
      <label class="tick"><input type="checkbox" name="overwrite" value="1">Var olan taslakların ve kapalı yayındaki bölümlerin üzerine yaz</label>
      <button class="primary" disabled>Yükle</button><span class="muted small" data-info>Dosya seç.</span></form>
    <p class="muted small" style="margin:8px 0 0">Açık bölümler, durak planının dışındaki ve panelde o an üretilen bölümler reddedilir; bir sorun varsa hiçbiri yüklenmez. Yüklenenler taslak olur, yayınlayana kadar oyunculara gitmez.</p></details>
    <script>(function(){var f=document.querySelector('[data-import]');if(!f)return;var inp=f.querySelector('input[type=file]'),ta=f.querySelector('textarea'),btn=f.querySelector('button'),info=f.querySelector('[data-info]');
      inp.addEventListener('change',function(){var file=inp.files[0];btn.disabled=true;if(!file)return;var r=new FileReader();r.onload=function(){try{var j=JSON.parse(r.result),n=(j.levels||[]).length;if(!n)throw 0;var lv=j.levels.map(function(l){return l.lv});ta.value=r.result;info.textContent=n+' bölüm ('+Math.min.apply(null,lv)+'–'+Math.max.apply(null,lv)+')';btn.disabled=false}catch(e){info.textContent='Bu dosya okunamadı.'}};r.readAsText(file)});
      f.addEventListener('submit',function(){btn.disabled=true;info.textContent='Yükleniyor…'});})();</script>`;
  const stopAll = a.v && !(await activateBlock(db, 0)) ? dangerZone(`<form method="post" action="/releases/activate" class="row" style="padding:0 20px 18px" data-confirm="Bütün panel yayınları durur; oyun uygulamanın içindeki bölümlere döner. Panelde düzenlenmiş ${editedLevels.length} bölüm oyundan kalkar." data-confirm-word="DURDUR" data-confirm-ok="Tüm yayınları durdur" data-confirm-title="Tüm yayınları durdur"><input type="hidden" name="version" value="0"><span class="muted small" style="flex:1">Oyun uygulamanın içindeki bölümlere döner. Açık bölümleri değiştiren bir durumda bu düğme görünmez.</span><button class="danger">Tüm yayınları durdur</button></form>`) : '';
  return page('/releases', 'Yayınlar', body + upload + stopAll, flashOf(url));

}

const cardsHtml = (items) => items.map(([label, v]) => `<div class="card"><span>${esc(label)}</span><b>${esc(v)}</b></div>`).join('');

/** Deleting one player's data on request: they find their player ID in the game's settings. */
export async function privacy(db, url) {
  const vs = await db.query(`SELECT COALESCE(v, '') AS v, COUNT(*) AS events, COUNT(DISTINCT pid) AS players,
      MIN(ts) AS first, MAX(ts) AS last FROM events GROUP BY 1 ORDER BY 1`);
  const day = (ts) => fmt.date(Number(ts), true);
  const total = vs.rows.reduce((t, r) => t + Number(r.events), 0);
  const rows = vs.rows.map((r) => `<tr><td class="chk"><input type="checkbox" name="v" value="${esc(r.v)}" aria-label="${esc(r.v || 'sürümsüz')} seç"></td><td><code>${esc(r.v || '(sürümsüz)')}</code></td><td>${esc(Number(r.events).toLocaleString('tr-TR'))}</td><td>${esc(r.players)}</td><td>${esc(day(r.first))} – ${esc(day(r.last))}</td></tr>`).join('');
  const body = `${header('Veri silme', 'Oyuncu istekleri ve test verisi. Buradaki silmeler kalıcıdır, geri alınamaz.')}
    <div class="settings-grid">
      <div class="panel danger-zone">
        <div class="card-h"><h2>Bir oyuncunun verisini sil</h2>${badge('red', 'kalıcı')}</div>
        <ol class="steps"><li>Oyuncu, oyunun <b>Ayarlar</b> ekranındaki "Oyuncu kimliği"ni sana gönderir.</li>
          <li>İstersen önce <a href="/players">Oyuncular</a> sayfasında kimliği arayıp geçmişine bak.</li>
          <li>Kimliği aşağıya yapıştır ve sil; onay için kimliğin ilk 4 hanesini yazarsın. O kimlikle gelen bütün kayıtlar silinir.</li></ol>
        <form method="post" action="/privacy/delete" class="pidform" data-confirm-if="pid" data-confirm="{v} kimlikli oyuncunun bütün kayıtları ve bekleyen hediyeleri kalıcı olarak silinecek. Geri alınamaz." data-confirm-word="{v4}" data-confirm-ok="Kalıcı olarak sil" data-confirm-title="Oyuncu verisini sil">
          <label>Oyuncu kimliği<input name="pid" class="mono" placeholder="xxxxxxxx-xxxx-4xxx-xxxx-xxxxxxxxxxxx" required pattern="[0-9a-fA-F-]{36}" autocomplete="off" spellcheck="false"></label>
          <button class="danger">Kalıcı olarak sil</button></form>
        <p class="muted small" style="margin:12px 0 0">Kimliği olmayan eski olaylar (build 5 öncesi) kimseye bağlanamaz; onlar için bir şey yapmak gerekmez.</p>
      </div>
      <div class="panel">
        <div class="card-h"><h2>Durum</h2></div>
        <div class="cards mini">${[['Toplam kayıt', total.toLocaleString('tr-TR')], ['Sürüm', vs.rows.length], ['Saklama süresi', '24 ay']].map(([l, v]) => `<div class="card"><span>${l}</span><b>${esc(v)}</b></div>`).join('')}</div>
        <p class="muted small" style="margin:12px 0 0">24 aydan eski olaylar sunucu tarafından her gün kendiliğinden silinir (gizlilik politikası).</p>
      </div>
    </div>
    <h2>Sürüme göre sil (test verisi)</h2>
    <p class="muted small">Yayından önceki test build'lerinin istatistiklerini temizlemek için. Seçilen sürümlerden gelen bütün olaylar silinir. Yayınlar, bölümler, kartpostal ve reklam ayarları etkilenmez.</p>
    ${vs.rows.length ? `<form method="post" action="/privacy/delete-versions" class="panel danger-zone vertable" id="verform" data-confirm="Seçilen sürümlerin bütün kayıtları kalıcı olarak silinecek. Geri alınamaz." data-confirm-ok="Kalıcı olarak sil" data-confirm-title="Sürüm verisini sil">
      <label class="tick verall-m"><input type="checkbox" data-verall>Hepsini seç</label><style>.verall-m{display:none;padding:12px 16px 0}@media (max-width:720px){.verall-m{display:flex}}</style>
      <div class="scroll flat cardable"><table><thead><tr><th class="chk"><input type="checkbox" id="verall" data-verall aria-label="Hepsini seç"></th><th>Sürüm</th><th>Kayıt</th><th>Oyuncu</th><th>Tarih aralığı</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="setfoot"><span class="muted small" id="versel">Sürüm seçilmedi.</span><div class="row"><label class="inline-label"><span>Onay için <b>SİL</b> yaz</span><input name="confirm" required autocomplete="off" size="5"></label><button class="danger" id="verbtn" disabled>Seçilenleri kalıcı olarak sil</button></div></div>
    </form>
    <script>(function(){var f=document.getElementById('verform'),b=document.getElementById('verbtn'),t=document.getElementById('versel'),alls=[].slice.call(f.querySelectorAll('[data-verall]'));
      function boxes(){return [].slice.call(f.querySelectorAll('input[name=v]'))}
      function upd(){var n=boxes().filter(function(x){return x.checked}).length;t.textContent=n?n+' sürüm seçildi.':'Sürüm seçilmedi.';
        b.disabled=!(n&&f.confirm.value.trim().toLocaleUpperCase('tr-TR')==='SİL');alls.forEach(function(a){a.checked=!!n&&n===boxes().length})}
      alls.forEach(function(a){a.onchange=function(){boxes().forEach(function(x){x.checked=a.checked});upd()}});
      // The select-all boxes run upd from their own change handler; upd on their input event would undo the tick first.
      function other(e){if(!e.target.hasAttribute('data-verall'))upd()}f.addEventListener('input',other);f.addEventListener('change',other);upd()})();</script>` : '<p class="muted">Hiç olay yok.</p>'}`;
  return page('/privacy', 'Veri silme', body, flashOf(url));
}

// ---------------------------------------------------------------- postcards

const CARD_TOTAL = HAND_DRAWN + SPECS.length;
const PAGE = 30;
const cardName = (i) => (i < HAND_DRAWN ? CITIES[i] : SPECS[i - HAND_DRAWN].n.split('|')[0]);
const cardSvg = (i) => {
  const c = i < HAND_DRAWN ? handDrawn(i) : compose(SPECS[i - HAND_DRAWN], i);
  return `<svg class="lvsvg" viewBox="0 0 320 200" role="img" aria-label="${esc(cardName(i))}"><defs><linearGradient id="k${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset="1" stop-color="${c.sky[1]}"/></linearGradient><clipPath id="q${i}"><rect width="320" height="200"/></clipPath></defs><g clip-path="url(#q${i})"><rect width="320" height="200" fill="url(#k${i})"/>${c.pieces.join('')}</g></svg>`;
};

/**
 * Postcards: all 300 ship in the app; players can build the open ones (first 10 by default).
 * Open more from here; statistics of who builds what are below.
 */
export async function postcards(db, url) {
  const a = await active(db);
  const p = Math.max(0, Math.min(Math.floor((CARD_TOTAL - 1) / PAGE), Number(url.searchParams.get('p')) || 0));
  const from = p * PAGE;
  const form = (n, label, cls = '', confirm = '') => `<form method="post" action="/cards/open" class="inline"${confirm ? ` data-confirm="${esc(confirm)}" data-confirm-ok="${esc(label)}" data-confirm-tone="calm"` : ''}><input type="hidden" name="cards" value="${n}"><button class="${cls}">${esc(label)}</button></form>`;
  const tiles = Array.from({ length: Math.min(PAGE, CARD_TOTAL - from) }, (_, k) => {
    const i = from + k, n = i + 1, open = n <= a.cards;
    return `<div class="panel pcard" style="margin:0;padding:10px"><div style="background:#F4F1E8;padding:6px;border-radius:6px">${cardSvg(i)}</div>
      <div class="row" style="justify-content:space-between;margin-top:8px"><b>${n}. ${esc(cardName(i))}</b>${open ? badge('green', 'açık') : badge('', 'kilitli')}</div>
      ${open ? '' : `<div class="upto">${form(n, 'Buraya kadar aç', '', `${a.cards + 1}–${n} arası ${n - a.cards} kartpostal oyunculara açılacak. Açılan kartpostal geri kapatılamaz.`)}</div>`}</div>`;
  }).join('');
  const pages = Array.from({ length: Math.ceil(CARD_TOTAL / PAGE) }, (_, i) => `<a class="btn ${i === p ? 'primary' : ''}" href="/cards?p=${i}">${i * PAGE + 1}–${Math.min(CARD_TOTAL, (i + 1) * PAGE)}</a>`).join(' ');
  const stats = await postcardStats(db, url);
  // Bags (Tug & Tag, 1.3.0): the "bag" event {city, coins} comes once per finished bag.
  const bags = (await db.query("SELECT COUNT(*) AS n, COUNT(DISTINCT pid) AS p, COALESCE(SUM((data->>'coins')::int), 0) AS coins FROM events WHERE name = 'bag'")).rows[0];
  const body = `<style>.pcard .upto{margin-top:8px}@media (hover:hover){.pcard .upto{opacity:0;transition:opacity .15s}.pcard:hover .upto,.pcard:focus-within .upto{opacity:1}}</style>
    ${header('Kartpostallar', `${CARD_TOTAL} kartpostalın hepsi uygulamanın içinde hazır. Oyuncular yalnızca açık olanları yıldızla tamamlayabilir; sonraki kart oyunda "Yeni kartpostallar yakında" olarak görünür. Bölümlerden bağımsızdır.`)}
    <div class="cards">${cardsHtml([['Açık kartpostal', `${a.cards} / ${CARD_TOTAL}`], ['Bölüm yayını', a.v ? `v${a.v}` : 'yok (uygulamadaki)'], ['Tamamlanan çanta (1.3.0)', `${fmt.num(Number(bags.n))} · ${fmt.num(Number(bags.p))} oyuncu · ${fmt.num(Number(bags.coins))} jeton`]])}</div>
    <form method="post" action="/cards/open" class="panel setcard" data-confirm="Kartpostallar {v}. karta kadar açılacak. Açılan kartpostal geri kapatılamaz; oyuncular bir sonraki açılışta görür." data-confirm-if="cards" data-confirm-word="AÇ" data-confirm-ok="Kartpostalları aç" data-confirm-title="Kartpostal aç">
      <div class="card-h"><h2>Kartpostal aç</h2></div>
      <div class="row" style="padding:0 20px 18px;align-items:flex-end"><label>Kaçıncı kartpostala kadar açılsın?${numField({ name: 'cards', value: a.cards, unit: 'kart', min: a.cards + 1, max: CARD_TOTAL })}</label><label style="flex:1">Not<input name="note" placeholder="ör. Avrupa kartları açıldı"></label><button class="primary">Aç…</button></div>
      <p class="muted small" style="padding:0 20px 16px;margin:0">Yalnızca artar. Açmak yeni bir yayın oluşturur.</p></form>
    <p style="margin-top:16px" class="row">${pages}</p>
    <div class="grid2" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">${tiles}</div>
    <h2>Oyuncular</h2>${stats}`;
  return page('/cards', 'Kartpostallar', body, flashOf(url));
}

// ---------------------------------------------------------------- new cities

// The game's languages, in the order "|"-joined names use (city names: tr|en|…|zh|id|pl|nl|zh-Hant|ar,
// agreed with the game). New ones go at the end: older apps read names by position and stop after the
// 11th. Empty: English.
export const LANGS = ['tr', 'en', 'de', 'es', 'fr', 'it', 'pt', 'ru', 'ja', 'ko', 'zh', 'id', 'pl', 'nl', 'zh-Hant', 'ar'];
export const LANG_TR = { tr: 'Türkçe', en: 'İngilizce', de: 'Almanca', es: 'İspanyolca', fr: 'Fransızca', it: 'İtalyanca', pt: 'Portekizce', ru: 'Rusça', ja: 'Japonca', ko: 'Korece', zh: 'Çince (Basitleştirilmiş)', 'zh-Hant': 'Çince (Geleneksel)', id: 'Endonezce', pl: 'Lehçe', nl: 'Felemenkçe', ar: 'Arapça' };
/** Added with the worldwide launch (January 2027); their default texts were machine-translated. */
export const NEW_LANGS = ['id', 'pl', 'nl', 'zh-Hant', 'ar'];
/** "ar (Arapça)" for a language code from the analytics, the code alone when unknown. */
export const langLabel = (code) => (code && LANG_TR[code] ? `${code} (${LANG_TR[code]})` : String(code ?? '–'));

