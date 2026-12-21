#!/usr/bin/env node
// Copies the live game's content into a TEST panel's database ("canlıdan tazele"): the published
// levels and their open limit, the city plan, codes and postcards, the shop, and the settings the game gets
// (ads, notifications, help, update rules, the running challenge, the shown notice, the sale; and
// from 1.2 on the streak, daily puzzle and records settings). Player data is never copied: no
// events, gifts or player ids.
//
// The source is the live server's PUBLIC game endpoints (/levels.json, /levels/N.json, /plan.json),
// read like a phone reads them; nothing is ever written there. The target is this process's
// DATABASE_URL, so run it inside the test environment on Railway (it sits here, not in tools/, which
// is not uploaded):
//
//   npx @railway/cli ssh -p <project> -e staging -s analytics -- node copy-from-live.js           (dry run)
//   npx @railway/cli ssh -p <project> -e staging -s analytics -- node copy-from-live.js --write   (writes)
//
// It refuses to write in the production environment (RAILWAY_ENVIRONMENT_NAME), or anywhere outside
// Railway unless --local is given (a database on this computer). Safe to run again: each run makes
// the test panel match live as it is then (a new active release; older releases stay in history).
//
// Not in the public endpoints, so not copied: levels published past the open limit (closed levels
// never leave the server), drafts, notices and campaigns that are not showing now, the challenge's
// judge bot and multipliers, a city's "Bagaj Puanı" switch, the bot statistics.
import pg from 'pg';

// The live server's own domain (docs/gelir/analitik.md); the up.railway.app address stays open for 1.1.0.
const LIVE = 'https://baggagebelt-api.sixfinstudio.com';
const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? def : process.argv[i + 1]; };
const has = (name) => process.argv.includes(`--${name}`);
const from = String(arg('from', LIVE)).replace(/\/$/, '');
const write = has('write');
const env = process.env.RAILWAY_ENVIRONMENT_NAME ?? '';
const now = () => Math.floor(Date.now() / 1000);

function stop(msg) {
  console.error(`DURDU: ${msg}`);
  process.exit(1);
}
if (/production/i.test(env)) stop(`Bu araç production ortamında çalışmaz (RAILWAY_ENVIRONMENT_NAME=${env}). Yalnızca test ortamına yazar.`);
if (!env && !has('local')) stop('Railway dışında çalışıyor. Test ortamında "railway ssh -e staging" ile çalıştır (bilgisayardaki bir veritabanı için --local).');
if (!process.env.DATABASE_URL) stop('DATABASE_URL yok.');
const own = process.env.RAILWAY_PUBLIC_DOMAIN;
if (own && from.includes(own)) stop('Kaynak bu sunucunun kendisi.');

async function get(path) {
  const r = await fetch(`${from}${path}`, { headers: { 'User-Agent': 'baggage-belt-copy-from-live' }, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) stop(`${path}: HTTP ${r.status}`);
  return r.json();
}

// ---------------------------------------------------------------- read live (public, read only)

const live = await get('/levels.json');
const plan = await get('/plan.json');
if (!live.v || !live.levels) stop('Canlıda yayında bölüm sürümü yok (v 0).');
const levels = { ...live.levels }; // levels up to 100 that differ from the app's own
const above = plan.published.filter((n) => n <= live.open);
const closed = plan.published.filter((n) => n > live.open);
for (const i of [...new Set(above.map((n) => Math.floor((n - 1) / 100)))]) {
  const chunk = await get(`/levels/${i}.json`);
  for (const n of above.filter((x) => Math.floor((x - 1) / 100) === i)) {
    const p = chunk[(n - 1) % 100];
    if (!p) stop(`${n}. bölüm /levels/${i}.json içinde yok.`);
    levels[String(n)] = p;
  }
}
if (!Array.isArray(live.cities) || live.cities.length !== plan.plan.length) stop(`Durak sayısı tutmuyor: levels.json ${live.cities?.length}, plan.json ${plan.plan.length}.`);

// Settings as the panel stores them, from what the game gets.
const notifyPart = (p) => (p ? { on: true, ...p } : { on: false });
const settings = {
  ads: live.ads,
  help: live.help,
  shop: live.shop?.items,
  notify: live.notify ? (live.notify.on ? { on: true, daily: notifyPart(live.notify.daily), missed: notifyPart(live.notify.missed) } : { on: false }) : undefined,
  version: live.update ? { min: live.update.min ?? '', latest: live.update.latest ?? '', url: live.update.url } : null, // null: none on live
  streak: live.streak,
  records: live.records,
};

// ---------------------------------------------------------------- compare with the test database

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2, ssl: /localhost|127\.0\.0\.1|\.internal/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false } });
const q = (sql, params) => db.query(sql, params);
const tableExists = async (t) => (await q('SELECT to_regclass($1) AS t', [t])).rows[0].t !== null;
for (const t of ['level_releases', 'city_plan', 'app_settings', 'challenges', 'challenge_levels', 'notices', 'shop_campaigns']) {
  if (!(await tableExists(t))) stop(`Hedefte ${t} tablosu yok: panel bu veritabanıyla en az bir kez açılmış olmalı.`);
}
const cur = (await q('SELECT version, open, cards, levels, cities FROM level_releases WHERE active ORDER BY version DESC LIMIT 1')).rows[0];
const curPlan = (await q('SELECT idx, len, names, code, points FROM city_plan ORDER BY idx')).rows;
// Postcard per stop (1.3.0): the third item of live's cities; a panel without the column (older) skips it.
const hasCard = (await q("SELECT 1 FROM information_schema.columns WHERE table_name = 'city_plan' AND column_name = 'card'")).rows.length > 0;
const liveCard = (i) => { const k = live.cities[i]?.[2]; return Number.isInteger(k) && k >= 0 && k < 300 ? k : null; };
const curSet = new Map((await q('SELECT key, value FROM app_settings')).rows.map((r) => [r.key, r.value]));
const nowT = now();
const liveCh = (await q('SELECT id FROM challenges WHERE starts <= $1 AND ends > $1', [nowT])).rows.map((r) => r.id);
const liveNotices = (await q('SELECT id FROM notices WHERE active')).rows.map((r) => r.id);
const liveSales = (await q('SELECT id FROM shop_campaigns WHERE starts <= $1 AND ends > $1', [nowT])).rows.map((r) => r.id);
const events = Number((await q('SELECT COUNT(*) AS n FROM events')).rows[0].n);

// Key order does not count (PostgreSQL's JSONB keeps its own order).
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const lines = [];
const say = (s) => lines.push(s);
say(`Kaynak: ${from} (yalnızca okunur)`);
say(`Hedef: ${env || 'yerel'} veritabanı (${events} olay var; olaylara, hediyelere ve oyuncu verisine dokunulmaz)`);
say('');
say(`Bölüm sürümü: canlı v${live.v}, açık ${live.open}, kartpostal ${live.cards}, ${Object.keys(levels).length} bölüm (100'e kadar ${Object.keys(live.levels).length}, sonrası ${above.length})`);
say(`  test şimdi: ${cur ? `v${cur.version}, açık ${cur.open}, kartpostal ${cur.cards}, ${Object.keys(cur.levels).length} bölüm${same(cur.levels, levels) && cur.open === live.open && cur.cards === live.cards && same(cur.cities, live.cities) ? ' (aynı)' : ''}` : 'yayında sürüm yok'}`);
say(`  → yeni etkin sürüm eklenir (eskiler geçmişte kalır)`);
if (closed.length) say(`  ! Canlıda yayınlanmış ama kapalı ${closed.length} bölüm (${closed[0]}–${closed.at(-1)}) herkese açık uçlarda yok: kopyalanmaz.`);
say(`Durak planı: ${plan.plan.length} durak (${plan.plan.map((c) => `${c.code} ${c.len}`).join(', ')})`);
say(`  test şimdi: ${curPlan.length} durak${curPlan.length > plan.plan.length ? `; fazla ${curPlan.length - plan.plan.length} durak silinir` : ''}. "Bagaj Puanı" ayarı testteki gibi kalır.`);
if (hasCard) say(`  kartpostal numarası: ${live.cities.some((_, i) => liveCard(i) !== null) ? `canlıdaki gibi (${live.cities.map((_, i) => liveCard(i) ?? '–').join(', ')})` : 'canlıda yok (1.2.0); boş kalır, panel adı olan durağa adının çizimini verir'}`);
for (const [k, v] of Object.entries(settings)) {
  if (v === undefined) { say(`Ayar ${k}: canlıda yok, dokunulmaz`); continue; }
  say(`Ayar ${k}: ${v === null ? (curSet.has(k) ? 'canlıda yok → testteki silinir' : 'ikisinde de yok') : same(curSet.get(k), v) ? 'aynı' : curSet.has(k) ? 'değişir' : 'eklenir'}`);
}
if (live.daily) say(`Ayar daily: canlıdaki değerler (otomatik ayar testteki gibi kalır); bulmaca günleri kopyalanmaz, test kendisi üretir`);
const ch = live.challenge;
say(`Meydan okuma: ${ch ? `canlıda #${ch.id} "${ch.title?.tr ?? ''}", ${ch.levels.length} bölüm, bitiş ${new Date(ch.ends * 1000).toISOString().slice(0, 16)} → testte #${ch.id} olarak yazılır (hakem bot ve çarpan canlıda görünmez: Bakış 3 ×1 yazılır)` : 'canlıda yok'}${liveCh.filter((id) => id !== ch?.id).length ? `; testte şu an yayında olan #${liveCh.filter((id) => id !== ch?.id).join(', #')} şimdi bitirilir` : ''}`);
const nt = live.notice;
say(`Duyuru: ${nt ? `canlıda #${nt.id} "${nt.title?.tr ?? ''}" → testte #${nt.id} yayında` : 'canlıda yok'}${liveNotices.filter((id) => id !== nt?.id).length ? `; testteki #${liveNotices.filter((id) => id !== nt?.id).join(', #')} kapatılır` : ''}`);
const sale = live.shop?.sale;
say(`Kampanya: ${sale ? `canlıda #${sale.id} → testte #${sale.id} yayında` : 'canlıda yok'}${liveSales.filter((id) => id !== sale?.id).length ? `; testteki #${liveSales.filter((id) => id !== sale?.id).join(', #')} şimdi bitirilir` : ''}`);
say('');
console.log(lines.join('\n'));

if (!write) {
  console.log('Kuru çalıştırma: hiçbir şey yazılmadı. Yazmak için --write ekle.');
  await db.end();
  process.exit(0);
}

// ---------------------------------------------------------------- write (one transaction)

const c = await db.connect();
try {
  await c.query('BEGIN');
  // Release: the live levels, limit, postcards, city names and codes, as the new active one.
  await c.query('UPDATE level_releases SET active = false WHERE active');
  const rel = await c.query('INSERT INTO level_releases (created, note, levels, active, open, cards, names, cities, codes) VALUES ($1, $2, $3, true, $4, $5, $6, $7, $8) RETURNING version',
    [nowT, `Canlıdan kopya (canlı v${live.v}, ${new Date().toISOString().slice(0, 16)} UTC)`, JSON.stringify(levels), live.open, live.cards, JSON.stringify(live.names ?? {}), JSON.stringify(live.cities), JSON.stringify(live.codes ?? null)]);
  // City plan: lengths, judges and multipliers, names, codes, postcards ("Bagaj Puanı" stays as it is here).
  for (const p of plan.plan) {
    await c.query(`INSERT INTO city_plan (idx, len, names, groups, code, points, updated) VALUES ($1, $2, $3, $4, $5, false, $6)
      ON CONFLICT (idx) DO UPDATE SET len = EXCLUDED.len, names = EXCLUDED.names, groups = EXCLUDED.groups, code = EXCLUDED.code, updated = EXCLUDED.updated`,
    [p.idx, p.len, live.cities[p.idx][1], JSON.stringify(p.groups), p.code, nowT]);
    if (hasCard) await c.query('UPDATE city_plan SET card = $1 WHERE idx = $2', [liveCard(p.idx), p.idx]);
  }
  await c.query('DELETE FROM city_plan WHERE idx >= $1', [plan.plan.length]);
  if (await tableExists('gen_queue')) await c.query('DELETE FROM gen_queue'); // queued generation was for the old plan
  // Settings.
  for (const [k, v] of Object.entries(settings)) {
    if (v === undefined) continue;
    if (v === null) await c.query('DELETE FROM app_settings WHERE key = $1', [k]);
    else await c.query('INSERT INTO app_settings (key, value, updated) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated', [k, JSON.stringify(v), nowT]);
  }
  if (live.daily) {
    const { days: _d, ...d } = live.daily;
    const keep = curSet.get('daily')?.auto;
    await c.query('INSERT INTO app_settings (key, value, updated) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated', ['daily', JSON.stringify(keep ? { ...d, auto: keep } : d), nowT]);
  }
  // The running challenge, under the same id (the game keeps its progress by id).
  await c.query('UPDATE challenges SET ends = $1 WHERE starts <= $1 AND ends > $1 AND id <> $2', [nowT, ch?.id ?? -1]);
  if (ch) {
    await c.query(`INSERT INTO challenges (id, title, starts, ends, len, bot, mult, bonus, created, from_level) VALUES ($1, $2, $3, $4, $5, 'b3', '{}', $6, $3, $7)
      ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, starts = LEAST(challenges.starts, EXCLUDED.starts), ends = EXCLUDED.ends, len = EXCLUDED.len, bonus = EXCLUDED.bonus, from_level = EXCLUDED.from_level`,
    [ch.id, JSON.stringify(ch.title), nowT, ch.ends, ch.levels.length, ch.bonus, ch.from ?? 21]);
    await c.query('DELETE FROM challenge_levels WHERE cid = $1', [ch.id]);
    // The public endpoint has the layouts only, not how they were judged: info says so (no made-up win
    // rate; the panel shows "bilinmiyor"). If a later source carries info, it is kept as it is.
    const infos = Array.isArray(ch.info) ? ch.info : [];
    for (const [k, p] of ch.levels.entries()) {
      const info = infos[k] && typeof infos[k] === 'object' ? infos[k] : { copied: 'live', at: nowT };
      await c.query('INSERT INTO challenge_levels (cid, k, packed, info) VALUES ($1, $2, $3, $4)', [ch.id, k + 1, JSON.stringify(p), JSON.stringify(info)]);
    }
    await c.query("SELECT setval(pg_get_serial_sequence('challenges', 'id'), GREATEST((SELECT MAX(id) FROM challenges), 1))");
  }
  // The notice on show.
  await c.query('UPDATE notices SET active = false, updated = $1 WHERE active AND id <> $2', [nowT, nt?.id ?? -1]);
  if (nt) {
    const texts = Object.fromEntries([...new Set([...Object.keys(nt.title ?? {}), ...Object.keys(nt.body ?? {})])].map((l) => [l, { t: nt.title?.[l] ?? '', b: nt.body?.[l] ?? '', k: nt.button?.[l] ?? '' }]));
    await c.query(`INSERT INTO notices (id, texts, url, starts, ends, min_v, max_v, active, created, updated) VALUES ($1, $2, $3, NULL, NULL, $4, $5, true, $6, $6)
      ON CONFLICT (id) DO UPDATE SET texts = EXCLUDED.texts, url = EXCLUDED.url, starts = NULL, ends = NULL, min_v = EXCLUDED.min_v, max_v = EXCLUDED.max_v, active = true, updated = EXCLUDED.updated`,
    [nt.id, JSON.stringify(texts), nt.url ?? null, nt.minV ?? null, nt.maxV ?? null, nowT]);
    await c.query("SELECT setval(pg_get_serial_sequence('notices', 'id'), GREATEST((SELECT MAX(id) FROM notices), 1))");
  }
  // The sale on show.
  await c.query('UPDATE shop_campaigns SET ends = $1 WHERE starts <= $1 AND ends > $1 AND id <> $2', [nowT, sale?.id ?? -1]);
  if (sale) {
    await c.query(`INSERT INTO shop_campaigns (id, name, starts, ends, banner, prices, created) VALUES ($1, $2, $3, $4, $5, $6, $3)
      ON CONFLICT (id) DO UPDATE SET starts = LEAST(shop_campaigns.starts, EXCLUDED.starts), ends = EXCLUDED.ends, banner = EXCLUDED.banner, prices = EXCLUDED.prices`,
    [sale.id, `Canlıdan #${sale.id}`, nowT, sale.ends, JSON.stringify(sale.banner), JSON.stringify(sale.prices)]);
    await c.query("SELECT setval(pg_get_serial_sequence('shop_campaigns', 'id'), GREATEST((SELECT MAX(id) FROM shop_campaigns), 1))");
  }
  await c.query('COMMIT');
  console.log(`Yazıldı: test panelinde yeni etkin sürüm v${rel.rows[0].version}. Panel ayarları önbellekte tutuyor: değişikliklerin hepsinin görünmesi için servisi yeniden başlat: npx @railway/cli restart -p <proje> -e staging -s analytics -y`);
} catch (e) {
  await c.query('ROLLBACK');
  stop(`Yazılamadı, hiçbir şey değişmedi: ${e.message}`);
} finally {
  c.release();
  await db.end();
}
