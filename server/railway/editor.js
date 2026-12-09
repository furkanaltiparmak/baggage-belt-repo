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
import { esc, page, table } from './ui.js';
import { adRulesForGame } from './adsettings.js';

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
function work(job, args) {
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
/** The published set the game downloads: {v, levels}; v = 0 when nothing is published. */
async function active(db) {
  if (cache) return cache;
  const r = await db.query('SELECT version, created, levels, open, cards, names FROM level_releases WHERE active ORDER BY version DESC LIMIT 1');
  const row = r.rows[0];
  cache = row ? { v: row.version, levels: row.levels, open: row.open ?? OPEN_DEFAULT, cards: row.cards ?? CARDS_DEFAULT, names: row.names ?? {} } : { v: 0, levels: {}, open: OPEN_DEFAULT, cards: CARDS_DEFAULT, names: {} };
  // Release id: version plus publish time, so a copy kept on a device is never taken as current
  // by mistake (for example after the database was rebuilt and numbering started again).
  cache.id = row ? `${row.version}-${row.created}` : '0';
  chunkCache.clear();
  return cache;
}

/** Levels in the file that ships with the app (later ones come as level files, below). */
const BUNDLED = 100;

function json(req, res, body, maxAge) {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${maxAge}`, 'Access-Control-Allow-Origin': '*', Vary: 'Accept-Encoding' };
  if (/\bgzip\b/.test(req.headers['accept-encoding'] ?? '') && body.length > 1024) {
    res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip' });
    return res.end(gzipSync(body));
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
  if (url.searchParams.get('have') === a.id) return json(req, res, JSON.stringify({ v: a.v, id: a.id, ads }), 60);
  const levels = Object.fromEntries(Object.entries(a.levels).filter(([n]) => Number(n) <= BUNDLED));
  json(req, res, JSON.stringify({ v: a.v, id: a.id, open: a.open, cards: a.cards, names: a.names, ads, levels }), 60);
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
  const pick = `<form method="get" class="row"><label>Bölüm numarası<input type="number" name="lv" min="1" max="${MAX_LEVEL}" value="${n || ''}" required></label><button class="primary">Aç</button></form>`;
  const batch = `<h2>Toplu yeni bölüm</h2><div class="panel"><p class="muted small" style="margin-top:0">Pakette 2000 bölüm var; sonrası oyunda kendiliğinden üretiliyor. Buradan herhangi bir aralığı yeniden üretip taslağa koyabilirsin (bir seferde en fazla 10).</p>
    <form method="post" action="/editor/batch" class="row"><label>İlk bölüm<input type="number" name="from" min="1" max="${MAX_LEVEL}" required></label><label>Adet<input type="number" name="count" min="1" max="10" value="5"></label>
    <label>Zorluk<select name="tier"><option value="">Bölümün sırasına göre</option>${TIERS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
    <button class="primary">Üret ve taslağa ekle</button></form></div>`;
  if (!n || n < 1 || n > MAX_LEVEL) return page('/editor', 'Bölüm düzenleyici', `<h1>Bölüm düzenleyici</h1><p class="muted">Bir bölüm aç, düzenle, taslağa koy; "Yayınlar" sayfasından yayınla.</p>${pick}${batch}`, { flash: msg });

  const a = await active(db);
  const draftRow = (await db.query('SELECT * FROM level_drafts WHERE lv = $1', [n])).rows[0];
  const livePacked = a.levels[String(n)] ?? null;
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
  const col = (title, item, note) => `<div class="panel"><h2 style="margin-top:0">${title}</h2>${note ?? ''}${levelSvg(n, item.packed)}<div style="margin-top:12px">${infoBlock(item)}</div></div>`;
  const mechChecks = MECHS.map(([v, l]) => `<label><input type="checkbox" name="mech" value="${v}">${l}</label>`).join('');
  const tierSel = `<select name="tier"><option value="">Şimdiki (${esc(TIER_TR[live.tier] ?? live.tier)})</option>${TIERS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
  const body = `<div class="top"><div><h1>Bölüm ${n} · ${esc(cityName(Math.floor((n - 1) / PER_CITY)))}</h1><p class="muted" style="margin:0">${n <= a.open ? '<span class="tag green">Oyunculara açık</span>' : `<span class="tag">Kilitli: <a href="/groups?g=${Math.floor((n - 1) / PER_CITY) + 1}">Şehirler</a> sayfasından açılır</span>`} Paketteki zorluk: ${esc(TIER_TR[tierFor(n)])}. ${livePacked ? `<span class="tag yellow">Yayında: v${a.v}</span>` : '<span class="tag">Paketteki hali</span>'} ${draftRow ? '<span class="tag green">Taslak var</span>' : ''}</p></div>${pick}</div>
    <div class="grid2">${col('Oyundaki hali', live)}${draft ? col('Taslak', draft, `<form method="post" action="/editor/discard" class="inline"><input type="hidden" name="lv" value="${n}"><button>Taslağı sil</button></form> <a class="btn" href="/releases">Yayınlara git</a><p></p>`) : draftRow ? `<div class="panel"><h2 style="margin-top:0">Taslak</h2><p>Bu bölüm bir sonraki yayında <b>paketteki haline döner</b>.</p><form method="post" action="/editor/discard"><input type="hidden" name="lv" value="${n}"><button>Taslağı sil</button></form></div>` : ''}</div>
    <h2>Gerçek oyuncular</h2>${table(real.rows, [['lvv', 'Hangi hali', (v) => (Number(v) ? `yayın v${esc(v)}` : 'paket')], ['attempts', 'Deneme'], ['win_first', 'İlk deneme kazanma %'], ['quit_pct', 'Bırakma %'], ['fails', 'Kayıp']])}
    <h2>Yeni düzen üret</h2><div class="panel"><form method="post" action="/editor/generate" class="row" style="flex-direction:column;align-items:stretch;gap:14px">
      <input type="hidden" name="lv" value="${n}">
      <div class="row"><label>Zorluk${tierSel}</label><label>Rampa (boş = otomatik)<input type="number" name="docks" min="2" max="6" placeholder="4"></label><label>Bant yeri (boş = otomatik)<input type="number" name="belt" min="5" max="18"></label><label>Not<input name="note" placeholder="ör. oyuncular takılıyor"></label></div>
      <div><span class="muted small">Mekanikler (hiçbiri seçilmezse bölümün sırasına göre seçilir)</span><div class="checks">${mechChecks}</div></div>
      <div><button class="primary">Üret ve taslağa koy</button> <span class="muted small">Birkaç saniye sürebilir: bölüm çözülebilir mi bakılır, bot 400 kez oynar.</span></div></form></div>
    <h2>Aynı düzende küçük ayar</h2><div class="panel"><form method="post" action="/editor/tweak" class="row"><input type="hidden" name="lv" value="${n}">
      <label>Rampa<input type="number" name="docks" min="1" max="6" value="${(draft ?? live).docks}"></label><label>Bant yeri<input type="number" name="belt" min="4" max="18" value="${(draft ?? live).belt}"></label>
      <button class="primary">Uygula ve taslağa koy</button><span class="muted small">${draft ? 'Taslağın üzerinde' : 'Oyundaki halin üzerinde'} yapılır.</span></form></div>
    ${livePacked ? `<h2>Yayından kaldır</h2><div class="panel"><form method="post" action="/editor/unpublish" class="row"><input type="hidden" name="lv" value="${n}"><button class="danger">Paketteki haline döndür (taslak)</button></form></div>` : ''}`;
  return page('/editor', `Bölüm ${n}`, body, { flash: msg });
}

async function saveDraft(db, n, result, note) {
  await db.query(`INSERT INTO level_drafts (lv, packed, info, note, created) VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (lv) DO UPDATE SET packed = EXCLUDED.packed, info = EXCLUDED.info, note = EXCLUDED.note, created = EXCLUDED.created`,
  [n, result ? JSON.stringify(result.packed) : null, result ? JSON.stringify({ ...result, packed: undefined }) : null, note || null, now()]);
}

const num = (v, lo, hi) => {
  const x = Number(v);
  return Number.isInteger(x) && x >= lo && x <= hi ? x : undefined;
};

/** POST actions of the editor and the releases page. Returns where to go next. */
export async function action(db, path, form) {
  const n = num(form.get('lv'), 1, MAX_LEVEL);
  const back = (lv, msg) => `/editor?lv=${lv}&msg=${encodeURIComponent(msg)}`;
  if (path === '/editor/generate' && n) {
    const tier = TIERS.some(([v]) => v === form.get('tier')) ? form.get('tier') : undefined;
    const mech = form.getAll('mech').filter((m) => MECHS.some(([v]) => v === m));
    const r = await work('generate', { n, salt: 1 + Math.floor(Math.random() * 1e6), tier, mech: mech.length ? mech : undefined, docks: num(form.get('docks'), 2, 6), belt: num(form.get('belt'), 5, 18) });
    if (!r.solvable) return back(n, 'Üretilen düzen çözülemedi, taslağa konmadı. Tekrar dene.');
    await saveDraft(db, n, r, form.get('note'));
    return back(n, `Yeni düzen taslağa kondu. Bot kazanma: ${r.wr}% (bant ${r.band[0]}–${r.band[1]}%).`);
  }
  if (path === '/editor/tweak' && n) {
    const a = await active(db);
    const d = (await db.query('SELECT packed FROM level_drafts WHERE lv = $1', [n])).rows[0];
    const base = d?.packed ?? a.levels[String(n)] ?? (await work('inspect', { n })).packed;
    const r = await work('tweak', { n, packed: base, docks: num(form.get('docks'), 1, 6), belt: num(form.get('belt'), 4, 18) });
    if (!r.solvable) return back(n, 'Bu ayarla bölüm çözülemiyor, taslağa konmadı.');
    await saveDraft(db, n, r, 'küçük ayar');
    return back(n, `Ayar taslağa kondu. Bot kazanma: ${r.wr}%.`);
  }
  if (path === '/editor/discard' && n) {
    await db.query('DELETE FROM level_drafts WHERE lv = $1', [n]);
    return form.get('to') === 'releases' ? '/releases?msg=Taslak%20silindi.' : back(n, 'Taslak silindi.');
  }
  if (path === '/editor/unpublish' && n) {
    await saveDraft(db, n, null, 'paketteki haline dön');
    return back(n, 'Bir sonraki yayında bu bölüm paketteki haline döner.');
  }
  if (path === '/editor/batch') {
    const from = num(form.get('from'), 1, MAX_LEVEL);
    const count = num(form.get('count'), 1, 10) ?? 5;
    if (!from) return '/editor?msg=İlk%20bölüm%20numarası%20gerekli.';
    const tier = TIERS.some(([v]) => v === form.get('tier')) ? form.get('tier') : undefined;
    let ok = 0;
    for (let k = 0; k < count && from + k <= MAX_LEVEL; k++) {
      const r = await work('generate', { n: from + k, salt: 1 + Math.floor(Math.random() * 1e6), tier });
      if (r.solvable) {
        await saveDraft(db, from + k, r, 'toplu üretim');
        ok++;
      }
    }
    return `/releases?msg=${encodeURIComponent(`${ok} bölüm taslağa kondu.`)}`;
  }
  if (path === '/releases/publish') {
    const drafts = (await db.query('SELECT lv, packed FROM level_drafts')).rows;
    const nameDrafts = (await db.query('SELECT g, names FROM name_drafts')).rows;
    if (!drafts.length && !nameDrafts.length) return '/releases?msg=Yayınlanacak%20taslak%20yok.';
    const levels = { ...(await active(db)).levels };
    const names = { ...(await active(db)).names };
    for (const d of nameDrafts) names[String(d.g)] = d.names;
    for (const d of drafts) {
      if (d.packed) levels[String(d.lv)] = d.packed;
      else delete levels[String(d.lv)];
    }
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE level_releases SET active = false WHERE active');
      const cur = await active(db);
      const v = await client.query('INSERT INTO level_releases (created, note, levels, active, open, cards, names) VALUES ($1, $2, $3, true, $4, $5, $6) RETURNING version', [now(), form.get('note') || null, JSON.stringify(levels), cur.open, cur.cards, JSON.stringify(names)]);
      await client.query('DELETE FROM level_drafts');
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
    // A new release with the same levels and a new open limit: live at the players' next launch.
    const open = num(form.get('open'), 1, MAX_LEVEL);
    if (open === undefined) return '/groups';
    const a = await active(db);
    if (open === a.open) return '/groups';
    // Past the shipped pool, every level must be published before it can open.
    for (let n = Math.max(a.open, 2000) + 1; n <= open; n++) {
      if (!a.levels[String(n)]) return `/groups?msg=${encodeURIComponent(`${n}. bölüm henüz yayınlanmadı. Önce yeni şehri üretip "Yayınlar"dan yayınla, sonra aç.`)}`;
    }
    const note = form.get('note') || (open > a.open ? `${open}. bölüme kadar açıldı` : `${open}. bölümden sonrası kapatıldı`);
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE level_releases SET active = false WHERE active');
      const v = await client.query('INSERT INTO level_releases (created, note, levels, active, open, cards, names) VALUES ($1, $2, $3, true, $4, $5, $6) RETURNING version', [now(), note, JSON.stringify(a.levels), open, a.cards, JSON.stringify(a.names)]);
      await client.query('COMMIT');
      cache = null;
      return `/groups?msg=${encodeURIComponent(`Yayın v${v.rows[0].version}: oyunda ${open}. bölüme kadar açık. Oyuncular bir sonraki açılışta görür.`)}`;
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }
  if (path === '/cards/open') {
    const cards = num(form.get('cards'), 1, 100000);
    const a = await active(db);
    if (cards === undefined || cards === a.cards) return '/cards';
    const note = form.get('note') || (cards > a.cards ? `${cards}. kartpostala kadar açıldı` : `${cards}. kartpostaldan sonrası kapatıldı`);
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE level_releases SET active = false WHERE active');
      const v = await client.query('INSERT INTO level_releases (created, note, levels, active, open, cards, names) VALUES ($1, $2, $3, true, $4, $5, $6) RETURNING version', [now(), note, JSON.stringify(a.levels), a.open, cards, JSON.stringify(a.names)]);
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
  if (path === '/groups/name') {
    const g = num(form.get('g'), 0, 100000);
    if (g === undefined) return '/groups';
    const parts = LANGS.map((l) => String(form.get(l) ?? '').replace(/[|<>]/g, '').trim().slice(0, 40));
    if (!parts[0] || !parts[1]) return `/groups?g=${g + 1}&msg=${encodeURIComponent('Türkçe ve İngilizce isim gerekli.')}`;
    await db.query('INSERT INTO name_drafts (g, names, created) VALUES ($1, $2, $3) ON CONFLICT (g) DO UPDATE SET names = EXCLUDED.names, created = EXCLUDED.created', [g, parts.join('|'), now()]);
    return `/groups?g=${g + 1}&msg=${encodeURIComponent('İsim taslağa kondu; "Yayınlar"dan yayınlayınca oyunda görünür.')}`;
  }
  if (path === '/groups/new') {
    if (job?.running) return '/groups?msg=Bir%20%C5%9Fehir%20zaten%20%C3%BCretiliyor.';
    const g = await nextGroup(db);
    const name = await autoName(db, g);
    await db.query('INSERT INTO name_drafts (g, names, created) VALUES ($1, $2, $3) ON CONFLICT (g) DO UPDATE SET names = EXCLUDED.names, created = EXCLUDED.created', [g, name, now()]);
    void runNewCity(db, g, name);
    return `/groups?msg=${encodeURIComponent(`${name.split('|')[0]} üretiliyor: bölüm ${g * PER_CITY + 1}–${g * PER_CITY + PER_CITY}. Sayfa ilerlemeyi gösterir.`)}`;
  }
  if (path === '/privacy/delete') {
    const pid = String(form.get('pid') ?? '').trim().toLowerCase();
    if (!/^[0-9a-f-]{36}$/.test(pid)) return '/privacy?msg=Bu%20bir%20oyuncu%20kimli%C4%9Fi%20de%C4%9Fil.';
    const r = await db.query('DELETE FROM events WHERE pid = $1', [pid]);
    return `/privacy?msg=${encodeURIComponent(`${r.rowCount} olay silindi.`)}`;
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
    await db.query('UPDATE level_releases SET active = (version = $1)', [v]);
    cache = null;
    return `/releases?msg=${encodeURIComponent(v ? `Yayın v${v} yeniden etkin.` : 'Hiçbir yayın etkin değil: oyun paketteki bölümleri kullanır.')}`;
  }
  return null;
}

export async function releases(db, url) {
  const [drafts, rels, a, nameDrafts] = await Promise.all([
    db.query('SELECT lv, packed IS NULL AS removal, info, note, created FROM level_drafts ORDER BY lv'),
    db.query(`SELECT version, created, note, active, open, cards, (SELECT COUNT(*) FROM jsonb_object_keys(levels)) AS n FROM level_releases ORDER BY version DESC LIMIT 50`),
    active(db),
    db.query('SELECT g, names FROM name_drafts ORDER BY g'),
  ]);
  const when = (ts) => new Date(ts * 1000).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
  const draftRows = drafts.rows.map((d) => ({ ...d, wr: d.info?.wr, band: d.info?.band, tier: d.info?.tier }));
  const body = `<h1>Yayınlar</h1><p class="muted">Taslaklar yayınlanınca oyun onları bir sonraki açılışta indirir. Eski bir yayına tek tıkla dönülebilir.</p>
    <h2>Taslaklar (${draftRows.length})</h2>
    ${table(draftRows, [
      ['lv', 'Bölüm', (v) => `<a href="/editor?lv=${v}">${v}</a>`], ['removal', 'Değişiklik', (v) => (v ? '<span class="tag red">pakete dön</span>' : '<span class="tag green">yeni düzen</span>')],
      ['tier', 'Zorluk', (v) => esc(TIER_TR[v] ?? v ?? '–')], ['wr', 'Bot kazanma %', (v, r) => (v === undefined || v === null ? '–' : `${v}% <span class="muted small">(${r.band?.[0]}–${r.band?.[1]})</span>`)],
      ['note', 'Not'], ['created', 'Zaman', (v) => esc(when(v))],
      ['lv', '', (v) => `<form method="post" action="/editor/discard" class="inline"><input type="hidden" name="lv" value="${v}"><input type="hidden" name="to" value="releases"><button>Sil</button></form>`],
    ], { empty: 'Taslak yok. Bölüm düzenleyiciden ekleyebilirsin.' })}
    ${nameDrafts.rows.length ? `<h2>İsim taslakları (${nameDrafts.rows.length})</h2><p>${nameDrafts.rows.map((r) => `<a class="tag yellow" href="/groups?g=${r.g + 1}">${esc(r.g + 1)}. şehir: ${esc(r.names.split('|')[0])}</a>`).join(' ')}</p>` : ''}
    ${draftRows.length || nameDrafts.rows.length ? `<div class="panel"><form method="post" action="/releases/publish" class="row"><label style="flex:1">Yayın notu<input name="note" placeholder="ör. 52. bölüm kolaylaştı"></label><button class="primary">Yayınla (${draftRows.length} bölüm, ${nameDrafts.rows.length} isim)</button></form></div>` : ''}
    <h2>Yayın geçmişi</h2><p class="muted small">Şu an oyunda: ${a.v ? `v${a.v}, ${a.open}. bölüme kadar açık, ${Object.keys(a.levels).length} düzenlenmiş bölüm` : `hiçbir yayın: paketteki bölümler, ilk ${OPEN_DEFAULT} bölüm açık`}.</p>
    ${table(rels.rows, [
      ['version', 'Sürüm', (v) => `v${v}`], ['created', 'Zaman', (v) => esc(when(v))], ['open', 'Açık bölüm', (v) => esc(v ?? OPEN_DEFAULT)], ['cards', 'Açık kartpostal', (v) => esc(v ?? CARDS_DEFAULT)], ['n', 'Düzenlenmiş bölüm'], ['note', 'Not'],
      ['active', 'Durum', (v) => (v ? '<span class="tag yellow">oyunda</span>' : '')],
      ['version', '', (v, r) => (r.active ? '' : `<form method="post" action="/releases/activate" class="inline"><input type="hidden" name="version" value="${v}"><button>Bu yayına dön</button></form>`)],
    ], { empty: 'Henüz yayın yok.' })}
    ${a.v ? `<div class="panel"><form method="post" action="/releases/activate"><input type="hidden" name="version" value="0"><button class="danger">Tüm yayınları durdur (paketteki bölümlere dön)</button></form></div>` : ''}
    ${a.v ? `<h2>Yayındaki bölümler</h2><p>${Object.keys(a.levels).map(Number).sort((x, y) => x - y).map((k) => `<a class="tag" href="/editor?lv=${k}">${k}</a>`).join(' ')}</p>` : ''}`;
  return page('/releases', 'Yayınlar', body, { flash: url.searchParams.get('msg') ?? '' });
}

// ---------------------------------------------------------------- cities (groups of 20)

/**
 * Cities: every 20 levels are one city (İstanbul, Paris, …). All 2000 shipped levels are in the
 * app; a city opens to players when the open limit passes it. Open a whole city, or part of it.
 */
export async function groups(db, url) {
  const a = await active(db);
  const g = Number(url.searchParams.get('g'));
  const [drafts, reach, nameDrafts] = await Promise.all([
    db.query('SELECT lv FROM level_drafts'),
    db.query(`SELECT (lv - 1) / ${PER_CITY} AS g, COUNT(DISTINCT pid) AS players, COUNT(*) FILTER (WHERE try = 1) AS starts
      FROM events WHERE name = 'level_start' AND lv IS NOT NULL GROUP BY 1`),
    db.query('SELECT g, names FROM name_drafts'),
  ]);
  const draftNames = new Map(nameDrafts.rows.map((r) => [r.g, r.names]));
  /** Name shown for group i: a draft, else the published one, else the game's built-in list. */
  const nameOf = (i) => (draftNames.get(i) ?? a.names[String(i)] ?? '').split('|')[0] || cityName(i);
  const total = await nextGroup(db);
  const draftSet = new Set(drafts.rows.map((r) => r.lv));
  const reached = new Map(reach.rows.map((r) => [r.g, r]));
  const edited = new Set(Object.keys(a.levels).map(Number));
  const openForm = (open, label, cls = '', confirm = '') => `<form method="post" action="/groups/open" class="inline"${confirm ? ` onsubmit="return confirm('${esc(confirm)}')"` : ''}><input type="hidden" name="open" value="${open}"><button class="${cls}">${esc(label)}</button></form>`;
  const groupsTotal = Math.max(total, Math.ceil(a.open / PER_CITY));
  const rows = Array.from({ length: groupsTotal }, (_, i) => {
    const first = i * PER_CITY + 1, last = first + PER_CITY - 1;
    const openN = Math.max(0, Math.min(PER_CITY, a.open - first + 1));
    const r = reached.get(i) ?? {};
    let ed = 0, dr = 0;
    for (let n = first; n <= last; n++) {
      if (edited.has(n)) ed++;
      if (draftSet.has(n)) dr++;
    }
    const ready = first <= 2000 || ed === PER_CITY;
    return { i, first, last, openN, ed, dr, ready, players: r.players ?? 0, starts: r.starts ?? 0 };
  });
  const status = (r) => (r.openN === PER_CITY ? '<span class="tag green">açık</span>' : r.openN ? `<span class="tag yellow">${r.openN}/20 açık</span>` : r.ready ? '<span class="tag">hazır, kilitli</span>' : r.dr ? '<span class="tag yellow">taslakta</span>' : '<span class="tag red">bölümler yok</span>');
  const acts = (r) => {
    const out = [];
    if (!r.ready) return r.dr ? '<a class="btn" href="/releases">Yayınlara git</a>' : '';
    if (r.openN < PER_CITY) out.push(openForm(r.last, 'Şehri aç', 'primary'));
    if (r.openN < 10) out.push(openForm(r.first + 9, 'İlk 10 bölümü aç'));
    if (r.openN > 0) out.push(openForm(r.first - 1, 'Buradan itibaren kapat', 'danger', `${r.first}. bölümden sonrası kapanacak. Oraya ulaşmış oyuncular oynamaya devam edebilir. Emin misin?`));
    return out.join(' ');
  };
  let detail = '';
  if (g >= 1 && g <= groupsTotal) {
    const first = (g - 1) * PER_CITY + 1;
    const lv = Array.from({ length: PER_CITY }, (_, k) => first + k).map((n) => ({
      n, open: n <= a.open, edited: edited.has(n), draft: draftSet.has(n), tier: tierFor(n),
    }));
    detail = `<h2>${esc(nameOf(g - 1))} · bölüm ${first}–${first + PER_CITY - 1}</h2>
      <div class="panel"><p class="muted small" style="margin-top:0">Şehrin adı, 11 dilde. Boş bırakılan diller İngilizce adı kullanır. Değişiklik taslağa gider; "Yayınlar"dan yayınlanınca oyunda görünür.</p>${nameForm(g - 1, draftNames.get(g - 1) ?? a.names[String(g - 1)] ?? (g - 1 < 40 ? '' : ''))}</div>${table(lv, [
      ['n', 'Bölüm', (v) => `<a href="/editor?lv=${v}">${v}</a>`], ['tier', 'Zorluk', (v) => esc(TIER_TR[v] ?? v)],
      ['open', 'Durum', (v) => (v ? '<span class="tag green">açık</span>' : '<span class="tag">kilitli</span>')],
      ['edited', 'Panelde düzenlenmiş', (v) => (v ? `<span class="tag yellow">v${a.v}</span>` : '')], ['draft', 'Taslak', (v) => (v ? '<span class="tag green">var</span>' : '')],
      ['n', '', (v) => (v > a.open ? openForm(v, 'Buraya kadar aç') : '')],
    ])}`;
  }
  const j = jobState();
  const jobHtml = j ? `<div class="flash">${j.running ? `<b>${esc(j.name)}</b> üretiliyor: ${j.done} / ${j.total} bölüm. Sayfa kendiliğinden yenilenir.` : j.error ? `Üretim durdu: ${esc(j.error)}` : `<b>${esc(j.name)}</b> hazır: ${j.done} bölüm taslakta. <a href="/releases">Yayınlar</a> sayfasından yayınla, sonra buradan aç.`}</div>` : '';
  const body = `${j?.running ? '<meta http-equiv="refresh" content="4">' : ''}${jobHtml}<h1>Şehirler</h1><p class="muted">Her 20 bölüm bir şehir. Uygulamada yalnızca ilk 100 bölüm var; sonrası açıldıkça oyun onları buradan indirir. Kapalı bölümler sunucudan hiç çıkmaz, oyunda "Yeni şehirler yakında" görünür. 2000. bölüme kadar bölümler hazır; daha ötesi için "Yeni şehir oluştur" ile üret, yayınla, sonra aç. Açmak yeni bir yayın oluşturur, oyuncuların bir sonraki açılışında geçerli olur.</p>
    <div class="cards">${cardsHtml([['Şu an açık', `${a.open}. bölüme kadar`], ['Açık şehir', `${Math.floor(a.open / PER_CITY)}${a.open % PER_CITY ? ` + ${a.open % PER_CITY} bölüm` : ''}`], ['Yayın', a.v ? `v${a.v}` : 'yok (paket)']])}</div>
    <div class="panel row" style="justify-content:space-between"><div><b>Yeni şehir oluştur</b><p class="muted small" style="margin:4px 0 0">Sıradaki 20 bölümü (${total * PER_CITY + 1}–${total * PER_CITY + PER_CITY}) zorluk sırası ve mekanikleriyle üretir, şehre 11 dilde otomatik bir isim verir ve hepsini taslağa koyar. Birkaç dakika sürer.</p></div>
      <form method="post" action="/groups/new"><button class="primary" ${j?.running ? 'disabled' : ''}>Yeni şehir oluştur</button></form></div>
    <div class="panel"><form method="post" action="/groups/open" class="row"><label>Açık bölüm sınırı (elle)<input type="number" name="open" min="1" max="${MAX_LEVEL}" value="${a.open}"></label><label style="flex:1">Not<input name="note" placeholder="ör. Paris açıldı"></label><button class="primary">Uygula</button></form></div>
    ${detail}
    <h2>Tüm şehirler</h2>${table(rows, [
      ['i', 'Şehir', (v) => `<a href="/groups?g=${v + 1}">${esc(nameOf(v))}</a>${draftNames.has(v) ? ' <span class="tag yellow">isim taslakta</span>' : ''}`], ['first', 'Bölümler', (v, r) => `${v}–${r.last}`], ['openN', 'Durum', (v, r) => status(r)],
      ['ed', 'Düzenlenmiş'], ['dr', 'Taslak'], ['players', 'Ulaşan oyuncu'], ['i', '', (v, r) => acts(r)],
    ])}`;
  return page('/groups', 'Şehirler', body, { flash: url.searchParams.get('msg') ?? '' });
}

const cardsHtml = (items) => items.map(([label, v]) => `<div class="card"><b>${esc(v)}</b><span>${esc(label)}</span></div>`).join('');

/** Deleting one player's data on request: they find their player ID in the game's settings. */
export async function privacy(db, url) {
  const vs = await db.query(`SELECT COALESCE(v, '') AS v, COUNT(*) AS events, COUNT(DISTINCT pid) AS players,
      MIN(ts) AS first, MAX(ts) AS last FROM events GROUP BY 1 ORDER BY 1`);
  const day = (ts) => new Date(Number(ts) * 1000).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul' });
  const rows = vs.rows.map((r) => `<tr><td><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="v" value="${esc(r.v)}"> <code>${esc(r.v || '(sürümsüz)')}</code></label></td><td>${esc(r.events)}</td><td>${esc(r.players)}</td><td>${esc(day(r.first))} – ${esc(day(r.last))}</td></tr>`).join('');
  const body = `<h1>Veri silme</h1><p class="muted">Bir oyuncu verilerinin silinmesini isterse, oyunun Ayarlar ekranındaki "Oyuncu kimliği"ni gönderir. O kimlikle gelen bütün olaylar buradan kalıcı olarak silinir. Kimliği olmayan eski olaylar (build 5 öncesi) zaten kimseye bağlanamaz. Oyuncunun geçmişini silmeden önce görmek için <a href="/players">Oyuncular</a> sayfasında kimliği arayabilirsin.</p>
    <div class="panel"><form method="post" action="/privacy/delete" class="row" onsubmit="return confirm('Bu oyuncunun bütün olayları kalıcı olarak silinecek. Emin misin?')">
      <label style="flex:1">Oyuncu kimliği<input name="pid" placeholder="xxxxxxxx-xxxx-4xxx-xxxx-xxxxxxxxxxxx" required pattern="[0-9a-fA-F-]{36}"></label><button class="danger">Kalıcı olarak sil</button></form></div>
    <h2>Sürüme göre sil (test verisi)</h2>
    <p class="muted">Yayından önceki test build'lerinin istatistiklerini temizlemek için: seçtiğin sürümlerden gelen bütün olaylar (oyuncular, bölümler, oturumlar, satın alma denemeleri) kalıcı olarak silinir, geri alınamaz. Yayınlar, bölümler, kartpostal ve reklam ayarları etkilenmez.</p>
    ${vs.rows.length ? `<div class="panel"><form method="post" action="/privacy/delete-versions" onsubmit="return confirm('Seçilen sürümlerin bütün olayları kalıcı olarak silinecek. Geri alınamaz. Emin misin?')">
      <div class="scroll"><table><thead><tr><th>Sürüm</th><th>Olay</th><th>Oyuncu</th><th>Tarih aralığı</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="row" style="margin-top:12px"><label>Onay için <b>SİL</b> yaz<input name="confirm" required autocomplete="off" size="6"></label><button class="danger">Seçilen sürümleri kalıcı olarak sil</button></div>
    </form></div>` : '<p class="muted">Hiç olay yok.</p>'}`;
  return page('/privacy', 'Veri silme', body, { flash: url.searchParams.get('msg') ?? '' });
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
  const form = (n, label, cls = '', confirm = '') => `<form method="post" action="/cards/open" class="inline"${confirm ? ` onsubmit="return confirm('${esc(confirm)}')"` : ''}><input type="hidden" name="cards" value="${n}"><button class="${cls}">${esc(label)}</button></form>`;
  const tiles = Array.from({ length: Math.min(PAGE, CARD_TOTAL - from) }, (_, k) => {
    const i = from + k, n = i + 1, open = n <= a.cards;
    return `<div class="panel" style="margin:0;padding:10px"><div style="background:#F4F1E8;padding:6px;border-radius:6px">${cardSvg(i)}</div>
      <div class="row" style="justify-content:space-between;margin-top:8px"><b>${n}. ${esc(cardName(i))}</b>${open ? '<span class="tag green">açık</span>' : '<span class="tag">kilitli</span>'}</div>
      <div style="margin-top:8px">${open ? (n === a.cards ? '' : form(n, 'Buradan sonrasını kapat', 'danger', `${n}. kartpostaldan sonrası kapanacak. Emin misin?`)) : form(n, 'Buraya kadar aç', 'primary')}</div></div>`;
  }).join('');
  const pages = Array.from({ length: Math.ceil(CARD_TOTAL / PAGE) }, (_, i) => `<a class="btn ${i === p ? 'primary' : ''}" href="/cards?p=${i}">${i * PAGE + 1}–${Math.min(CARD_TOTAL, (i + 1) * PAGE)}</a>`).join(' ');
  const stats = await postcardStats(db, url);
  const body = `<h1>Kartpostallar</h1><p class="muted">${CARD_TOTAL} kartpostalın hepsi uygulamanın içinde hazır. Oyuncular yalnızca açık olanları yıldızla tamamlayabilir; sonraki kart oyunda "Yeni kartpostallar yakında" olarak görünür. Bölümlerden bağımsızdır. Açmak yeni bir yayın oluşturur, oyuncuların bir sonraki açılışında geçerli olur.</p>
    <div class="cards">${cardsHtml([['Açık kartpostal', `${a.cards} / ${CARD_TOTAL}`], ['Yayın', a.v ? `v${a.v}` : 'yok (paket)']])}</div>
    <div class="panel"><form method="post" action="/cards/open" class="row"><label>Açık kartpostal sayısı (elle)<input type="number" name="cards" min="1" max="${CARD_TOTAL}" value="${a.cards}"></label><label style="flex:1">Not<input name="note" placeholder="ör. Avrupa kartları açıldı"></label><button class="primary">Uygula</button></form></div>
    <p style="margin-top:16px">${pages}</p>
    <div class="grid2" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${tiles}</div>
    <h2>Oyuncular</h2>${stats}`;
  return page('/cards', 'Kartpostallar', body, { flash: url.searchParams.get('msg') ?? '' });
}

// ---------------------------------------------------------------- new cities

const LANGS = ['tr', 'en', 'de', 'es', 'fr', 'it', 'pt', 'ru', 'ja', 'ko', 'zh'];
const LANG_TR = { tr: 'Türkçe', en: 'İngilizce', de: 'Almanca', es: 'İspanyolca', fr: 'Fransızca', it: 'İtalyanca', pt: 'Portekizce', ru: 'Rusça', ja: 'Japonca', ko: 'Korece', zh: 'Çince' };
/** A city being generated in the background: {g, done, total, running, error}. */
let job = null;

/** Next free city group after the shipped 100 and anything already published or drafted. */
async function nextGroup(db) {
  const a = await active(db);
  const [d, nd] = await Promise.all([db.query('SELECT MAX(lv) AS m FROM level_drafts'), db.query('SELECT MAX(g) AS m FROM name_drafts')]);
  const maxLevel = Math.max(2000, ...Object.keys(a.levels).map(Number), Number(d.rows[0].m ?? 0));
  const byLevels = Math.ceil(maxLevel / PER_CITY);
  const byNames = Math.max(-1, ...Object.keys(a.names).map(Number).filter((g) => g >= 100), Number(nd.rows[0].m ?? -1)) + 1;
  return Math.max(byLevels, byNames, 100);
}

/** A city name in 11 languages for group g: the first postcard city not yet used for levels. */
async function autoName(db, g) {
  const a = await active(db);
  const nd = await db.query('SELECT names FROM name_drafts');
  const used = new Set([...CITIES, ...Object.values(a.names), ...nd.rows.map((r) => r.names)].map((s) => String(s).split('|')[0].replace(/ \d+$/, '')));
  const pool = SPECS.map((s) => s.n).filter((n) => !/ \d+$/.test(n.split('|')[0]));
  const free = pool.find((n) => !used.has(n.split('|')[0]));
  if (free) return free.split('|').map((x, i, all) => x || all[1]).join('|');
  // Every postcard city is used: start a second round ("Kapadokya 2").
  const base = pool[(g - 100) % pool.length].split('|').map((x, i, all) => x || all[1]);
  const round = Math.floor((g - 100) / pool.length) + 2;
  return base.map((x) => `${x} ${round}`).join('|');
}

/** Generates the 20 levels of group g (tier rhythm and mechanics as for every level) into drafts. */
async function runNewCity(db, g, name) {
  job = { g, name: name.split('|')[0], done: 0, total: PER_CITY, running: true, error: '' };
  try {
    for (let k = 0; k < PER_CITY; k++) {
      const n = g * PER_CITY + k + 1;
      // Salt 0: the same level the game used to make for this number; retry with others if needed.
      let r = await work('generate', { n, salt: 0 });
      for (let s = 1; !r.solvable && s < 5; s++) r = await work('generate', { n, salt: s });
      if (r.solvable) await saveDraft(db, n, r, `yeni şehir: ${job.name}`);
      job.done++;
    }
  } catch (e) {
    job.error = String(e?.message ?? e);
  } finally {
    job.running = false;
  }
}

export function nameForm(g, names) {
  const parts = (names ?? '').split('|');
  return `<form method="post" action="/groups/name" class="row"><input type="hidden" name="g" value="${g}">${LANGS.map((l, i) => `<label>${LANG_TR[l]}<input name="${l}" value="${esc(parts[i] ?? '')}" maxlength="40" ${i < 2 ? 'required' : ''}></label>`).join('')}<button class="primary">İsmi taslağa koy</button></form>`;
}
export const jobState = () => job;
