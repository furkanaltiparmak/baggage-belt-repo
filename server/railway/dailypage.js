// Daily streak and the daily puzzle (1.2.0): settings ("Seri ve bulmaca" page) and the puzzle calendar
// ("Günün bulmacası" page). Contract with the game: docs/SERI-BULMACA.md.
//   - Settings live in app_settings ('streak', 'daily', 'records'); every number the game uses comes from here.
//   - One puzzle per calendar day (daily_puzzles), made in the background by the level worker with a
//     tier, a judge bot, a multiplier and a level number, like the city levels. Players never wait.
//   - The panel sends a list (one row per day) that goes onto the next empty days. When the list runs out,
//     the automatic setting (if on) makes the empty days, but only AHEAD days ahead.
//   - /levels.json carries {streak, daily, records}: kept for a minute, cleared by any change here.
//     Every day has a `rev`; the device says which revs it holds (dph) and gets only new or changed days.
//   - Past days are locked. Today and later can change; a remade day keeps its old puzzle until the new one is ready.
import { BOTS, botById } from './core/bots.ts';
import { bandFor, MULT_FIT_SCRIPT, MULT_MAX, MULT_MIN, presetsFor, TIER_KEYS, TIER_NAMES } from './difficulty.js';
import { LANG_TR, LANGS, work } from './editor.js';
import { esc, page } from './ui.js';

export const DAILY_SCHEMA = `
CREATE TABLE IF NOT EXISTS daily_puzzles (
  day TEXT PRIMARY KEY,          -- calendar day, YYYY-MM-DD (players' local day)
  tier TEXT NOT NULL,            -- easy | normal | hard | super
  bot TEXT NOT NULL,             -- judge: b0 | b3 | h10
  mult REAL NOT NULL,            -- difficulty multiplier, as on the Şehirler page
  n INTEGER NOT NULL,            -- level number it is made (and unpacked) as
  packed JSONB,                  -- the puzzle players get (null: not made yet)
  info JSONB,                    -- generation result: n, wr, band, inBand, bots, counts, salt
  title JSONB,                   -- optional {"tr": "Kış sabahı", "en": "Winter morning", ...}
  auto BOOLEAN NOT NULL DEFAULT false, -- made by the automatic setting (not from the list)
  pending BOOLEAN NOT NULL DEFAULT true, -- tier/bot/mult/n above wait to be made; packed stays until then
  ver INTEGER NOT NULL DEFAULT 1,      -- bumped by every change: a generation for an older ver is dropped
  rev INTEGER NOT NULL DEFAULT 0,      -- what the game compares: changes when packed or title changes
  updated BIGINT NOT NULL
);`;

const now = () => Math.floor(Date.now() / 1000);
const ITEM_KINDS = [['coins', 'Jeton'], ['crane', 'Vinç'], ['sorter', 'Ayırıcı'], ['dock', 'Rampa']];
const KIND_TR = Object.fromEntries(ITEM_KINDS);
const CHEST_NAMES = ['Bronz', 'Gümüş', 'Altın'];
const CLEAN_CHOICES = [1, 1.5, 2, 2.5, 3];
/** Default level number a puzzle is made as: past every mechanic's introduction (the challenge uses 201 on). */
export const DAILY_N = 250;
/**
 * Days sent to the game: UTC yesterday … UTC today + AHEAD (covers every time zone, and AHEAD days offline).
 * The automatic setting makes an empty day only when it is this close (it never fills far ahead).
 */
export const AHEAD = 2;
/** Most rows one list may have (about three months). */
const LIST_MAX = 120;

// ---------------------------------------------------------------- settings

/** The design's first values (BulAyar); the game has the same built in. */
export const STREAK_DEFAULTS = {
  // Switches the whole streak off in the game (ticket, chest, rescue, reminder): a way out if it misbehaves.
  on: true,
  tickets: [{ k: 'coins', n: 30 }, { k: 'coins', n: 40 }, { k: 'coins', n: 60 }, { k: 'crane', n: 1 }, { k: 'coins', n: 80 }, { k: 'sorter', n: 1 }],
  chestAd: true,
  chests: [
    { from: 1, coins: 150, crane: 1, sorter: 0, dock: 0 },
    { from: 2, coins: 250, crane: 1, sorter: 1, dock: 0 },
    { from: 3, coins: 400, crane: 1, sorter: 1, dock: 1 },
  ],
  save: { price: 400, coin: true, ad: true },
};
export const DAILY_DEFAULTS = { on: true, from: 10, at: 0, reward: 200, clean: 2, auto: { on: true, tier: 'normal', bot: 'b3', mult: 1, n: DAILY_N } };
export const RECORDS_DEFAULTS = { from: 21 };
const LIM = { coins: [1, 100_000], item: [1, 99], chestCoins: [0, 100_000], chestItem: [0, 99], week: [1, 52], price: [0, 100_000], from: [1, 5000], reward: [0, 100_000], n: [1, 5000] };

const intIn = (v, [lo, hi], d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
const bool = (v, d) => (typeof v === 'boolean' ? v : d);

export function cleanStreak(v) {
  const o = v && typeof v === 'object' ? v : {};
  const D = STREAK_DEFAULTS;
  const tickets = D.tickets.map((d, i) => {
    const t = Array.isArray(o.tickets) ? o.tickets[i] : null;
    const k = t && KIND_TR[t.k] ? t.k : d.k;
    return { k, n: intIn(t?.n, k === 'coins' ? LIM.coins : LIM.item, k === d.k ? d.n : 1) };
  });
  let prev = 0;
  const chests = D.chests.map((d, i) => {
    const c = Array.isArray(o.chests) ? o.chests[i] : null;
    // Weeks must rise: a tier never starts before the one below it.
    const from = Math.max(intIn(c?.from, LIM.week, d.from), prev + 1);
    prev = from;
    return { from, coins: intIn(c?.coins, LIM.chestCoins, d.coins), crane: intIn(c?.crane, LIM.chestItem, d.crane), sorter: intIn(c?.sorter, LIM.chestItem, d.sorter), dock: intIn(c?.dock, LIM.chestItem, d.dock) };
  });
  const s = o.save && typeof o.save === 'object' ? o.save : {};
  return { on: bool(o.on, D.on), tickets, chestAd: bool(o.chestAd, D.chestAd), chests, save: { price: intIn(s.price, LIM.price, D.save.price), coin: bool(s.coin, D.save.coin), ad: bool(s.ad, D.save.ad) } };
}

export function cleanDaily(v) {
  const o = v && typeof v === 'object' ? v : {};
  const D = DAILY_DEFAULTS;
  const a = o.auto && typeof o.auto === 'object' ? o.auto : {};
  const tier = TIER_KEYS.includes(a.tier) ? a.tier : D.auto.tier;
  const bot = BOTS.some((b) => b.id === a.bot) ? a.bot : D.auto.bot;
  return {
    on: bool(o.on, D.on),
    from: intIn(o.from, LIM.from, D.from),
    at: Number.isInteger(o.at) && o.at >= 0 && o.at < 1440 ? o.at : D.at,
    reward: intIn(o.reward, LIM.reward, D.reward),
    clean: CLEAN_CHOICES.includes(o.clean) ? o.clean : D.clean,
    auto: { on: bool(a.on, D.auto.on), tier, bot, mult: Number.isFinite(a.mult) && a.mult >= MULT_MIN && a.mult <= MULT_MAX ? a.mult : D.auto.mult, n: intIn(a.n, LIM.n, D.auto.n) },
  };
}

export function cleanRecords(v) {
  const o = v && typeof v === 'object' ? v : {};
  return { from: intIn(o.from, LIM.from, RECORDS_DEFAULTS.from) };
}

async function readSetting(db, key, clean) {
  const r = await db.query('SELECT value, updated FROM app_settings WHERE key = $1', [key]);
  return { ...clean(r.rows[0]?.value), updated: r.rows[0] ? Number(r.rows[0].updated) : 0 };
}
const writeSetting = (db, key, value) => db.query('INSERT INTO app_settings (key, value, updated) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated', [key, JSON.stringify(value), now()]);

// ---------------------------------------------------------------- days

/** YYYY-MM-DD of the UTC day `offset` days from today. */
export const utcDay = (offset = 0, t = Date.now()) => new Date(t + offset * 86400_000).toISOString().slice(0, 10);
const addDays = (day, k) => new Date(Date.parse(`${day}T00:00:00Z`) + k * 86400_000).toISOString().slice(0, 10);
const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && addDays(s, 0) === s;
const dayId = (day) => Number(day.replaceAll('-', ''));
/** Window sent to the game today: [first, last]. */
const windowNow = () => [utcDay(-1), utcDay(AHEAD)];
/** Past days (before UTC today) never change: players have played them. Today and later can. */
const lockedDay = (day) => day < utcDay();
/** Today (and tomorrow, already begun east of UTC) may have been played: the panel warns before changing them. */
const liveDay = (day) => day >= utcDay() && day <= utcDay(1);
const label = (r) => `${TIER_NAMES[r.tier] ?? r.tier} · ${({ b0: 'B0', b3: 'B3', h10: 'H10' })[r.bot] ?? r.bot} ×${Number(r.mult)} · ${r.n}`;
/** Level number the live puzzle was made as (the row's n may already be the next request's). */
const liveN = (r) => r.info?.n ?? r.n;

// ---------------------------------------------------------------- for the game (/levels.json)

let gameCache = null; // {streak, daily, records, days, until, day}
export function clearDailyCache() {
  gameCache = null;
}

async function gameData(db) {
  const t = now();
  const today = utcDay();
  if (gameCache && gameCache.until > t && gameCache.day === today) return gameCache;
  const [st, dl, rc] = await Promise.all([readSetting(db, 'streak', cleanStreak), readSetting(db, 'daily', cleanDaily), readSetting(db, 'records', cleanRecords)]);
  const { updated: _u, ...streak } = st;
  let days = [];
  if (dl.on) {
    const [first, last] = windowNow();
    const rows = (await db.query('SELECT day, n, info, packed, title, rev FROM daily_puzzles WHERE day BETWEEN $1 AND $2 AND packed IS NOT NULL ORDER BY day', [first, last])).rows;
    days = rows.map((r) => ({ id: dayId(r.day), date: r.day, n: liveN(r), rev: r.rev, level: r.packed, ...(r.title && Object.keys(r.title).length ? { title: r.title } : {}) }));
  }
  const daily = { on: dl.on, from: dl.from, at: dl.at, reward: dl.reward, clean: dl.clean };
  // Kept a minute, and never past UTC midnight (the window moves then).
  const midnight = Math.floor(Date.parse(`${utcDay(1)}T00:00:00Z`) / 1000);
  gameCache = { streak, daily, records: { from: rc.from }, days, day: today, until: Math.min(t + 60, midnight) };
  return gameCache;
}

/**
 * {streak, daily, records} for /levels.json. `dph` lists the days the device holds as id.rev
 * ("20261215.3,20261216.1"): those come without `level` and `title` (the device keeps its copy).
 */
export async function dailyForGame(db, url) {
  const g = await gameData(db);
  const have = new Set(String(url.searchParams.get('dph') ?? '').split(',').slice(0, 16).filter((x) => /^\d{8}\.\d{1,9}$/.test(x)));
  const days = g.days.map((d) => (have.has(`${d.id}.${d.rev}`) ? { id: d.id, date: d.date, n: d.n, rev: d.rev } : d));
  return { streak: g.streak, daily: g.daily.on ? { ...g.daily, days } : { on: false }, records: g.records };
}

/** The packed puzzle of a day, for the panel's play-test page (src=dp:YYYY-MM-DD). */
export async function dailyPacked(db, day) {
  if (!isDay(day)) return null;
  return (await db.query('SELECT packed FROM daily_puzzles WHERE day = $1', [day])).rows[0]?.packed ?? null;
}

// ---------------------------------------------------------------- generation (background)

let running = false;
let current = null; // day being made
let lastError = '';

/** Makes the waiting days one after another (soonest first) in the level worker. Only one loop runs. */
export async function runDaily(db) {
  if (running) return;
  running = true;
  lastError = '';
  try {
    for (;;) {
      const next = (await db.query('SELECT day, tier, bot, mult, n, ver FROM daily_puzzles WHERE pending AND day >= $1 ORDER BY day LIMIT 1', [utcDay(-1)])).rows[0];
      if (!next) break;
      current = next.day;
      const mult = Number(next.mult);
      const salt = dayId(next.day) % 1_000_000 + Math.floor(Math.random() * 1e6);
      const r = await work('generate', { n: next.n, salt, bot: next.bot, tier: next.tier, target: bandFor(next.tier, mult) });
      const { packed, ...info } = r;
      // Changed while it was being made: that newer request gets its own turn. A new rev makes devices
      // holding the old puzzle fetch it again.
      const done = await db.query('UPDATE daily_puzzles SET packed = $1, info = $2, pending = false, rev = rev + 1, updated = $3 WHERE day = $4 AND ver = $5 AND pending',
        [JSON.stringify(packed), JSON.stringify({ ...info, n: next.n, salt, at: now() }), now(), next.day, next.ver]);
      if (done.rowCount) clearDailyCache();
    }
  } catch (e) {
    lastError = String(e?.message ?? e);
  } finally {
    running = false;
    current = null;
  }
}

/**
 * If the automatic setting is on, makes the empty days among UTC yesterday … today + AHEAD with it
 * (only that close: the list is the plan, this only keeps a day from being empty). Then runs the queue.
 */
export async function autoFillDaily(db) {
  const dl = await readSetting(db, 'daily', cleanDaily);
  if (dl.on && dl.auto.on) {
    const days = Array.from({ length: AHEAD + 2 }, (_, k) => utcDay(k - 1));
    const a = dl.auto;
    await db.query(`INSERT INTO daily_puzzles (day, tier, bot, mult, n, auto, updated)
      SELECT d, $2, $3, $4, $5, true, $6 FROM unnest($1::text[]) AS d ON CONFLICT (day) DO NOTHING`, [days, a.tier, a.bot, a.mult, a.n, now()]);
  }
  void runDaily(db);
}

/** Puts one day in the queue with these settings (keeps its live puzzle until the new one is made). */
async function queueDay(db, day, { tier, bot, mult, n }, title) {
  await db.query(`INSERT INTO daily_puzzles (day, tier, bot, mult, n, title, auto, pending, updated) VALUES ($1, $2, $3, $4, $5, $6, false, true, $7)
    ON CONFLICT (day) DO UPDATE SET tier = EXCLUDED.tier, bot = EXCLUDED.bot, mult = EXCLUDED.mult, n = EXCLUDED.n,
      title = ${title === undefined ? 'daily_puzzles.title' : 'EXCLUDED.title'}, auto = false, pending = true, ver = daily_puzzles.ver + 1, updated = EXCLUDED.updated`,
  [day, tier, bot, mult, n, title ? JSON.stringify(title) : null, now()]);
}

/**
 * Lays a list (one row per day) onto days from `start` on: the next empty ones (no puzzle, or one the
 * automatic setting made for a later day than today), or every day when `overwrite`. Never a past day,
 * and never today once it has a puzzle (players may be on it). Returns {first, last, placed}.
 */
async function placeList(db, list, start, overwrite) {
  const today = utcDay();
  let day = start && start > today ? start : today;
  const rows = new Map((await db.query('SELECT day, auto, packed IS NOT NULL AS made FROM daily_puzzles WHERE day >= $1', [day])).rows.map((r) => [r.day, r]));
  const free = (d) => {
    const r = rows.get(d);
    if (!r) return true;
    if (d === today && r.made) return false;
    return overwrite || (r.auto && d > today);
  };
  const placed = [];
  for (const item of list) {
    while (!free(day)) day = addDays(day, 1);
    await queueDay(db, day, item);
    placed.push(day);
    day = addDays(day, 1);
  }
  clearDailyCache();
  void runDaily(db);
  return { first: placed[0], last: placed.at(-1), placed: placed.length };
}

/** First day from today on with no puzzle planned (the list ends the day before). */
async function firstEmptyDay(db) {
  const today = utcDay();
  const have = new Set((await db.query('SELECT day FROM daily_puzzles WHERE day >= $1 AND day < $2', [today, addDays(today, 400)])).rows.map((r) => r.day));
  let d = today;
  while (have.has(d)) d = addDays(d, 1);
  return d;
}
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400_000);

// ---------------------------------------------------------------- statistics

const WEEK = 7 * 86400;
/** Last 7 days of streak and puzzle events: players per action. */
async function summary(db) {
  const r = (await db.query(`SELECT
      COUNT(DISTINCT pid) FILTER (WHERE name = 'streak' AND data->>'act' = 'count') AS counted,
      MAX((data->>'n')::int) FILTER (WHERE name = 'streak' AND data->>'act' = 'count') AS top,
      COUNT(*) FILTER (WHERE name = 'streak' AND data->>'act' = 'claim') AS claims,
      COUNT(*) FILTER (WHERE name = 'streak' AND data->>'act' = 'claim' AND data->>'x2' IN ('1', 'true')) AS claims2,
      COUNT(*) FILTER (WHERE name = 'streak' AND data->>'act' = 'save_ad') AS save_ad,
      COUNT(*) FILTER (WHERE name = 'streak' AND data->>'act' = 'save_coin') AS save_coin,
      COUNT(*) FILTER (WHERE name = 'streak' AND data->>'act' = 'break') AS breaks,
      COUNT(DISTINCT pid) FILTER (WHERE name = 'dp' AND data->>'act' = 'start') AS dp_start,
      COUNT(DISTINCT pid) FILTER (WHERE name = 'dp' AND data->>'act' = 'win') AS dp_win,
      -- A puzzle solved again counts once (per player and puzzle); coins are only paid on the first solve.
      COUNT(DISTINCT pid::text || ':' || (data->>'id')) FILTER (WHERE name = 'dp' AND data->>'act' = 'win' AND data->>'clean' IN ('1', 'true')) AS dp_clean,
      SUM((data->>'coins')::int) FILTER (WHERE name = 'dp' AND data->>'act' = 'win' AND data->>'coins' ~ '^[0-9]{1,7}$') AS dp_coins,
      percentile_disc(0.5) WITHIN GROUP (ORDER BY (data->>'sec')::int) FILTER (WHERE name = 'dp' AND data->>'act' = 'win' AND data->>'sec' ~ '^[0-9]{1,6}$' AND data->>'coins' ~ '^[1-9]') AS dp_sec,
      COUNT(*) FILTER (WHERE name = 'record') AS records
    FROM events WHERE name IN ('streak', 'dp', 'record') AND ts > $1`, [now() - WEEK])).rows[0];
  const n = (k) => Number(r[k] ?? 0);
  const pctOf = (a, b) => (b ? `%${Math.round((100 * a) / b)}` : '–');
  return `<h2>Son 7 gün</h2><div class="cards">${[
    ['Seriye sayılan oyuncu', n('counted')], ['En uzun seri', r.top ?? '–'], ['Alınan bilet / sandık', `${n('claims')} (${n('claims2')} reklamla 2 kat)`],
    ['Kurtarma: reklam / jeton', `${n('save_ad')} / ${n('save_coin')}`], ['Bozulan seri', n('breaks')],
    ['Bulmacayı açan oyuncu', n('dp_start')], ['Çözen oyuncu', `${n('dp_win')} (${pctOf(n('dp_win'), n('dp_start'))})`], ['Yardımsız çözüm', n('dp_clean')], ['Bulmacadan verilen jeton', n('dp_coins')],
    ['İlk çözüm süresi (ortanca)', r.dp_sec == null ? '–' : `${Math.floor(r.dp_sec / 60)} dk ${r.dp_sec % 60} sn`], ['Yeni rekor', n('records')],
  ].map(([l, v]) => `<div class="card"><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
}

/** Players who opened and solved each puzzle (by its id) between two days. */
async function solvedBetween(db, a, b) {
  const rows = (await db.query(`SELECT data->>'id' AS id, COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'start') AS s, COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'win') AS w
      FROM events WHERE name = 'dp' AND ts BETWEEN $1 AND $2 AND data->>'id' BETWEEN $3 AND $4 GROUP BY 1`,
  [Math.floor(Date.parse(`${a}T00:00:00Z`) / 1000) - 86400, Math.floor(Date.parse(`${b}T00:00:00Z`) / 1000) + 3 * 86400, String(dayId(a)), String(dayId(b))])).rows;
  return new Map(rows.map((r) => [r.id, { s: Number(r.s), w: Number(r.w) }]));
}

// ---------------------------------------------------------------- pages

const CSS = `<style>
.cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}
.cal .hd{font-size:11px;font-weight:700;letter-spacing:.1em;color:var(--muted);text-align:center;padding:4px 0}
.cal a.c,.cal span.c{display:flex;flex-direction:column;gap:4px;min-height:74px;padding:8px 9px;border-radius:10px;background:var(--raised);border:1px solid var(--line);color:var(--soft);text-decoration:none;font-size:12px;line-height:1.3;min-width:0}
.cal a.c:hover{border-color:var(--line2);background:var(--hover)}
.cal .c b{font-family:var(--cond);font-size:18px;color:var(--text)}
.cal .c.past{background:transparent;color:var(--muted)}
.cal .c.today{border-color:var(--yellow);background:rgba(255,199,44,.08)}
.cal .c.made{border-color:rgba(67,214,147,.35)}
.cal .c.miss{border-color:rgba(255,115,96,.45)}
.cal .c.wait{border-style:dashed}
.cal .c.empty{background:transparent;border-style:dashed;color:var(--muted)}
.cal .c.sel{outline:2px solid var(--yellow);outline-offset:1px}
.cal .c.out{visibility:hidden}
.tix{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.tix label{background:var(--raised);border:1px solid var(--line);border-radius:10px;padding:10px}
.chest td input{width:86px}
.list td{padding:4px 6px}.list td.ln{color:var(--muted);font-size:12px}.list select{min-width:0}
@media (max-width:700px){.cal .c{min-height:56px;font-size:10.5px;padding:6px}.cal .c em{display:none}}
</style>`;

const tierOptions = (cur) => TIER_KEYS.map((t) => `<option value="${t}" ${t === cur ? 'selected' : ''}>${TIER_NAMES[t]}</option>`).join('');
const botOptions = (cur) => BOTS.map((b) => `<option value="${b.id}" ${b.id === cur ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
const multOptions = (cur, bot) => [...new Set([...presetsFor(bot), cur])].sort((x, y) => x - y).map((p) => `<option value="${p}" ${p === cur ? 'selected' : ''}>×${p}${p === 1 ? ' (normal)' : p < 1 ? ' (daha kolay)' : ' (daha zor)'}</option>`).join('');
const bandText = (tier, mult) => {
  const [lo, hi] = bandFor(tier, mult);
  return `%${Math.round(lo * 100)}–${Math.round(hi * 100)}`;
};
/** Tier, judge and multiplier fields, with the judge's target that follows them (BAND_SCRIPT). */
const pickers = (p, { tier, bot, mult }) => `<label>Zorluk<select name="${p}tier" data-band>${tierOptions(tier)}</select></label>
  <label>Hakem bot<select name="${p}bot" data-bot-for="${p}mult">${botOptions(bot)}</select></label>
  <label>Çarpan<select name="${p}mult" data-band>${multOptions(mult, bot)}</select></label>
  <p class="gprev" style="flex-basis:100%"><span class="muted">Hakem botun kazanma hedefi:</span> <b data-band-out>${bandText(tier, mult)}</b></p>`;
const BAND_SCRIPT = `<script>(function(){var B={easy:.275,normal:.475,hard:.685,super:.86},H={easy:.075,normal:.075,hard:.065,super:.04};
function band(t,m){var l=Math.min(.98,B[t]*m),w=1-l,h=Math.min(H[t],Math.max(.01,w*.5));return '%'+Math.round(Math.max(0,w-h)*100)+'–'+Math.round(Math.min(1,w+h)*100)}
document.querySelectorAll('[data-band-out]').forEach(function(o){var f=o.closest('form');function upd(){var t=f.querySelector('select[name$=tier]'),m=f.querySelector('select[name$=mult]');o.textContent=band(t.value,parseFloat(m.value)||1)}
  f.querySelectorAll('select').forEach(function(s){s.addEventListener('change',upd)})});
document.querySelectorAll('form').forEach(function(f){f.addEventListener('submit',function(ev){var b=ev.submitter;if(f.dataset.sent){ev.preventDefault();return}
  var msg=b&&b.dataset.confirm;if(msg&&!confirm(msg)){ev.preventDefault();return}f.dataset.sent='1'})});
var pr=document.querySelector('[data-dprogress]');if(pr)setTimeout(function(){location.reload()},8000);})();</script>${MULT_FIT_SCRIPT}`;

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const WDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const dayTitle = (day) => {
  const d = new Date(`${day}T00:00:00Z`);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} · ${WDAYS[d.getUTCDay()]}`;
};
const resultText = (info, bot) => {
  if (!info) return '';
  const b = botById(bot);
  return `${esc(b.name)} · ${b.runs} oyun · %${info.wr} kazandı ${info.inBand === false ? '<span class="bad">✗ hedefin dışında</span>' : '<span class="good">✓</span>'}`;
};

/** One row of the list: tier, judge, multiplier, level number, and the judge's target. */
const listRow = ({ tier, bot, mult, n }) => `<tr><td class="ln"></td><td><select name="l_tier">${tierOptions(tier)}</select></td><td><select name="l_bot">${botOptions(bot)}</select></td>
  <td><select name="l_mult" data-plain>${[...new Set([...presetsFor(bot), mult])].sort((x, y) => x - y).map((p) => `<option value="${p}" ${p === mult ? 'selected' : ''}>×${p}</option>`).join('')}</select></td>
  <td><input type="number" name="l_n" value="${n}" min="1" max="5000" style="width:84px"></td><td class="muted small" data-row-band>${bandText(tier, mult)}</td>
  <td><button type="button" class="link" data-row-del aria-label="Satırı sil">✕</button></td></tr>`;
const LIST_SCRIPT = `<script>(function(){var f=document.getElementById('liste');if(!f)return;var tb=f.querySelector('tbody'),B={easy:.275,normal:.475,hard:.685,super:.86},H={easy:.075,normal:.075,hard:.065,super:.04};
function band(t,m){var l=Math.min(.98,B[t]*m),w=1-l,h=Math.min(H[t],Math.max(.01,w*.5));return '%'+Math.round(Math.max(0,w-h)*100)+'–'+Math.round(Math.min(1,w+h)*100)}
function upd(){var rows=tb.querySelectorAll('tr');rows.forEach(function(r,i){r.querySelector('.ln').textContent=i+1;r.querySelector('[data-row-band]').textContent=band(r.querySelector('[name=l_tier]').value,parseFloat(r.querySelector('[name=l_mult]').value)||1)});
  f.querySelector('[data-count]').textContent=rows.length;f.querySelector('button.primary').disabled=!rows.length}
function copy(k){var last=tb.querySelector('tr:last-child');if(!last)return;for(var i=0;i<k&&tb.children.length<${LIST_MAX};i++){var c=last.cloneNode(true);
  c.querySelectorAll('select').forEach(function(s,j){s.value=last.querySelectorAll('select')[j].value});tb.appendChild(c)}upd()}
f.addEventListener('change',function(e){var r=e.target.closest('tr');if(!r)return;if(e.target.name==='l_bot')window.bbFitMult(e.target,r.querySelector('[name=l_mult]'));upd()});
f.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-row-del')){if(tb.children.length>1)b.closest('tr').remove();upd()}
  else if(b.hasAttribute('data-add')){copy(Math.max(1,Math.min(${LIST_MAX},parseInt(f.querySelector('[name=addn]').value,10)||1)))}});
upd()})();</script>`;

/** GET /daily: the puzzle calendar (?m=YYYY-MM), a day's form (?d=YYYY-MM-DD), the list, the automatic setting. */
export async function dailyPage(db, url) {
  const today = utcDay();
  const [first, last] = windowNow();
  const sel = isDay(url.searchParams.get('d')) ? url.searchParams.get('d') : null;
  const m = /^\d{4}-\d{2}$/.test(url.searchParams.get('m') ?? '') ? url.searchParams.get('m') : (sel ?? today).slice(0, 7);
  const mStart = `${m}-01`;
  const mEnd = addDays(addDays(mStart, 32).slice(0, 7) + '-01', -1);
  const COLS = 'day, tier, bot, mult, n, packed IS NOT NULL AS made, pending, info, title, auto, rev';
  const [rows, dl, rate, sum, waiting, empty] = await Promise.all([
    db.query(`SELECT ${COLS} FROM daily_puzzles WHERE day BETWEEN $1 AND $2 ORDER BY day`, [mStart, mEnd]),
    readSetting(db, 'daily', cleanDaily),
    solvedBetween(db, mStart, mEnd < today ? mEnd : today),
    summary(db),
    db.query('SELECT COUNT(*) AS n FROM daily_puzzles WHERE pending AND day >= $1', [first]),
    firstEmptyDay(db),
  ]);
  const byDay = new Map(rows.rows.map((r) => [r.day, r]));
  const pad = (new Date(`${mStart}T00:00:00Z`).getUTCDay() + 6) % 7;
  const cells = [];
  for (let k = 0; k < pad; k++) cells.push('<span class="c out"></span>');
  for (let day = mStart; day <= mEnd; day = addDays(day, 1)) {
    const r = byDay.get(day);
    const st = rate.get(String(dayId(day)));
    const solved = st && st.s ? `%${Math.round((100 * st.w) / st.s)} çözdü` : '';
    const making = running && current === day ? 'üretiliyor…' : 'sırada';
    let cls = 'c', txt;
    if (day < today) { cls += ' past'; txt = r?.made ? `${solved || '–'}<em>${esc(label(r))}</em>` : '<em>bulmaca yoktu</em>'; }
    else if (!r) { cls += ' empty'; txt = dl.auto.on ? '<em>boş: 2 gün kala otomatik</em>' : '<em>boş: bulmaca olmayacak</em>'; }
    else if (!r.made) { cls += ' wait'; txt = `${making}<em>${esc(label(r))}</em>`; }
    else {
      cls += r.info?.inBand === false ? ' miss' : ' made';
      txt = `${day === today ? `yayında${solved ? ` · ${solved.replace(' çözdü', '')}` : ''}` : r.info?.inBand === false ? '✗ hedef dışı' : '✓ hazır'}<em>${esc(label(r))}${r.pending ? ` · yenisi ${making}` : ''}${r.auto ? ' · otomatik' : ''}</em>`;
      if (r.pending) cls += ' wait';
    }
    if (day === today) cls += ' today';
    if (day === sel) cls += ' sel';
    cells.push(`<a class="${cls}" href="/daily?m=${m}&d=${day}#gun"><b>${Number(day.slice(8))}</b>${txt}</a>`);
  }
  const prevM = addDays(mStart, -1).slice(0, 7), nextM = addDays(mEnd, 1).slice(0, 7);
  const [y, mo] = m.split('-').map(Number);
  const busy = running || Number(waiting.rows[0].n) > 0;

  // How long the planned days last (from today, without a gap).
  const left = daysBetween(today, empty);
  const lastPlanned = addDays(empty, -1);
  const runOut = left === 0 ? `Bugün için bulmaca yok.` : `Bulmacalar ${lastPlanned} gününe kadar planlı: liste ${left === 1 ? 'yarın' : `${left} gün sonra`} bitiyor.`;
  const runOutNote = dl.auto.on ? `${runOut} Sonrası otomatik ayarla, her gün 2 gün kala üretilir.` : `${runOut} Otomatik üretim kapalı: ondan sonra oyunculara bulmaca gitmez. Listeyi uzatın ya da otomatik ayarı açın.`;

  // The selected day's form.
  let dayForm = '';
  if (sel) {
    const r = byDay.get(sel) ?? (await db.query(`SELECT ${COLS} FROM daily_puzzles WHERE day = $1`, [sel])).rows[0];
    const locked = lockedDay(sel);
    const live = liveDay(sel) && r?.made;
    const cur = r ? { tier: r.tier, bot: r.bot, mult: Number(r.mult), n: r.n } : dl.auto;
    const st = rate.get(String(dayId(sel)));
    const state = !r ? '<span class="tag">boş</span>' : !r.made ? '<span class="tag yellow">sırada</span>' : sel <= last && sel >= first ? '<span class="tag green">oyunculara gidiyor</span>' : '<span class="tag">hazır</span>';
    const warn = 'Bazı oyuncular bu bulmacayı çözmüş olabilir (bugün, doğudaki ülkelerde yarın da başlamış olabilir). Yeni bulmaca hazır olunca telefonlar onu indirir. Yine de değiştirilsin mi?';
    dayForm = `<form id="gun" method="post" action="/daily/day" class="panel setcard"><input type="hidden" name="d" value="${sel}">
      <div class="card-h"><h2>${esc(dayTitle(sel))} ${state}${r?.auto ? ' <span class="tag">otomatik</span>' : ''}${r?.pending && r?.made ? ' <span class="tag yellow">yenisi üretilecek</span>' : ''}</h2>${r?.made ? `<a class="btn" href="/play/play.html?lv=${liveN(r)}&src=${encodeURIComponent(`dp:${sel}`)}">▶ Önizle</a>` : ''}</div>
      ${locked ? `<p class="muted small" style="padding:0 20px">Geçmiş gün: değişmez.${st && st.s ? ` ${st.s} oyuncu açtı, ${st.w} çözdü.` : ''}</p>` : ''}
      ${live && !locked ? `<p class="flash" style="margin:0 20px">Dikkat: bu gün oynanıyor olabilir. Bazı oyuncular bu bulmacayı çözmüş olabilir; değişirse telefonlar yenisini indirir.${st && st.s ? ` Şimdiye kadar ${st.s} oyuncu açtı, ${st.w} çözdü.` : ''}</p>` : ''}
      <div class="setrow"><div><b>Zorluk ve hakem</b><span>Şehirler sayfasındaki gibi: hakem bot bu aralıkta kazanana kadar yeni düzen denenir. Yeniden üretilirken oyuncular eskisini almaya devam eder.</span></div>
        <div class="nctl"${locked ? ' style="pointer-events:none;opacity:.55"' : ''}>${pickers('', cur)}<label>Bölüm numarası<input type="number" name="n" value="${cur.n}" min="1" max="5000" style="width:96px"></label></div></div>
      ${r?.info ? `<div class="setrow"><div><b>Son üretim</b><span>${resultText(r.info, r.info.bot ?? r.bot)} · bölüm ${liveN(r)} · ${r.info.carts} araç, ${r.info.bags} valiz, ${r.info.colors} renk · sürüm ${r.rev}</span></div></div>` : ''}
      <div class="setrow"><div><b>Başlık (11 dil, isteğe bağlı)</b><span>Çoğu gün boş kalır. Boş diller İngilizceyi kullanır.</span>
        <details><summary class="small">Başlığı ${r?.title && Object.keys(r.title).length ? 'düzenle' : 'ekle'}</summary><div class="langgrid">${LANGS.map((l) => `<label>${LANG_TR[l]}<input name="t_${l}" value="${esc(r?.title?.[l] ?? '')}" maxlength="40" ${locked ? 'disabled' : ''}></label>`).join('')}</div></details></div></div>
      <div class="setfoot"><span class="muted small">Ödül ayarlardan: ${dl.reward} jeton, yardımsız ×${dl.clean}.</span>
        ${locked ? '' : `<span>${r?.made ? `<button name="do" value="title"${live ? ` data-confirm="${esc(warn)}"` : ''}>Yalnızca başlığı kaydet</button> ` : ''}<button class="primary" name="do" value="gen" ${r?.made ? `data-confirm="${esc(live ? warn : 'Bu günün bulmacası yeniden üretilsin mi? Yenisi hazır olunca eskisinin yerine geçer.')}"` : ''}>${r?.made ? 'YENİDEN ÜRET' : 'BOT İLE ÜRET'}</button></span>`}</div>
    </form>`;
  }

  const seg = (name, on) => `<div class="seg" role="radiogroup" aria-label="Otomatik üretim"><label><input type="radio" name="${name}" value="1" ${on ? 'checked' : ''}><span>Açık</span></label><label><input type="radio" name="${name}" value="0" ${on ? '' : 'checked'}><span>Kapalı</span></label></div>`;
  const body = `${CSS}<div class="top"><div><h1>Günün bulmacası</h1><p class="muted" style="margin:0">Herkes aynı gün aynı bulmacayı oynar (kendi yerel gününde). Üretim arka planda yapılır; oyuncu hiçbir zaman beklemez. Bugün (UTC) ${today}; oyunlara giden pencere ${first} – ${last}.</p></div>
      <a class="btn" href="/streak">Seri ve bulmaca ayarları</a></div>
    ${dl.on ? '' : '<p class="flash">Günün bulmacası ayarlardan kapalı: oyunculara gönderilmiyor, otomatik üretim yapılmıyor.</p>'}
    ${dl.on && (!dl.auto.on || left <= AHEAD) ? `<p class="flash">${esc(runOutNote)}</p>` : ''}
    ${busy ? `<p class="flash" data-dprogress>Bulmaca üretimi sürüyor: ${waiting.rows[0].n} gün sırada${current ? ` (şu an ${current})` : ''}. Sayfa kendiliğinden yenilenir.${lastError ? ` Son hata: ${esc(lastError)}` : ''}</p>` : lastError ? `<p class="flash">Son üretim hatası: ${esc(lastError)}</p>` : ''}
    <div class="panel"><div class="card-h"><h2>${MONTHS[mo - 1]} ${y}</h2><span class="row"><a class="btn" href="/daily?m=${prevM}">←</a><a class="btn" href="/daily">Bugün</a><a class="btn" href="/daily?m=${nextM}">→</a></span></div>
      <div class="legend"><span><i></i>bugün</span><span>✓ hazır (zorluk · bot ×çarpan · bölüm)</span><span>sırada: üretilecek</span><span>boş: ${dl.auto.on ? 'otomatik ayarla 2 gün kala üretilir' : 'bulmaca olmayacak'}</span><span>geçmiş günlerde: çözen oyuncu oranı</span></div>
      <div class="cal">${['PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT', 'PAZ'].map((d) => `<span class="hd">${d}</span>`).join('')}${cells.join('')}</div></div>
    ${dayForm}
    <form id="liste" method="post" action="/daily/list" class="panel" style="margin-top:12px"><div class="card-h"><h2>Üretim listesi</h2><span class="muted small">${esc(runOutNote)}</span></div>
      <p class="muted small">Her satır bir gün. Liste sıradaki boş günlere sırayla yerleşir ve üretim başlar (en çok ${LIST_MAX} satır, yaklaşık 3 ay). Otomatik ayarla yapılmış ileri günler boş sayılır. Geçmiş günler ve bulmacası olan bugün atlanır.</p>
      <div class="scroll flat"><table class="list"><thead><tr><th>#</th><th>Zorluk</th><th>Hakem bot</th><th>Çarpan</th><th>Bölüm no</th><th>Hedef</th><th></th></tr></thead><tbody>${listRow(dl.auto)}</tbody></table></div>
      <div class="row" style="margin-top:10px;align-items:flex-end"><label>Son satırı kopyala<input type="number" name="addn" value="1" min="1" max="${LIST_MAX}" style="width:80px"></label><button type="button" data-add>+ SATIR EKLE</button>
        <label>Başlangıç (isteğe bağlı)<input type="date" name="start" min="${today}"></label>
        <label class="row" style="align-items:center;flex-direction:row;gap:8px"><input type="checkbox" name="over" value="1" style="width:auto;min-height:0"> Dolu günlerin üzerine yaz</label></div>
      <div class="setfoot"><span class="muted small"><b data-count>1</b> satır</span><button class="primary">LİSTEYİ GÖNDER</button></div></form>
    <form method="post" action="/daily/auto" class="panel" style="margin-top:12px"><div class="card-h"><h2>Otomatik ayar</h2>${seg('a_on', dl.auto.on)}</div>
      <p class="muted small">Açıksa liste bitince boş günler bu ayarla üretilir, ama yalnızca ${AHEAD} gün kala (önden doldurmaz). Kapalıysa hiçbir gün kendiliğinden üretilmez.</p>
      <div class="row">${pickers('a_', dl.auto)}<label>Bölüm numarası<input type="number" name="a_n" value="${dl.auto.n}" min="1" max="5000" style="width:96px"></label></div>
      <div class="row" style="margin-top:12px"><button>Kaydet</button></div></form>
    ${sum}`;
  return page('/daily', 'Günün bulmacası', body + BAND_SCRIPT + LIST_SCRIPT, { flash: url.searchParams.get('msg') ?? '' });
}

/** GET /streak: every number of the streak and the puzzle (BulAyar). */
export async function streakPage(db, url) {
  const [st, dl, rc, sum] = await Promise.all([readSetting(db, 'streak', cleanStreak), readSetting(db, 'daily', cleanDaily), readSetting(db, 'records', cleanRecords), summary(db)]);
  const seg = (name, on, aria) => `<div class="seg" role="radiogroup" aria-label="${aria}"><label><input type="radio" name="${name}" value="1" ${on ? 'checked' : ''}><span>Açık</span></label><label><input type="radio" name="${name}" value="0" ${on ? '' : 'checked'}><span>Kapalı</span></label></div>`;
  const kindSel = (i, k) => `<select name="tk_${i}">${ITEM_KINDS.map(([v, l]) => `<option value="${v}" ${v === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const weekSel = (i, w) => `<select name="cw_${i}">${Array.from({ length: 8 }, (_, k) => k + 1).map((x) => `<option value="${x}" ${x === w ? 'selected' : ''}>${x}. hafta${i === 2 ? ' +' : ''}</option>`).join('')}</select>`;
  const hours = Array.from({ length: 24 }, (_, h) => `<option value="${h * 60}" ${h * 60 === dl.at ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('');
  const body = `${CSS}<div class="top"><div><h1>Seri ve bulmaca ayarları</h1><p class="muted" style="margin:0">Günlük ödül, sandık, kurtarma, günün bulmacası. Oyuncuya bir sonraki açılışta ulaşır. Oyunda sabit değer yok; panel ulaşılamazsa yalnızca varsayılanlar (bu ekrandaki ilk değerler) kullanılır.</p></div>
      <a class="btn" href="/daily">Günün bulmacası takvimi</a></div>
    <form method="post" action="/streak/save" class="panel setcard">
      <div class="card-h"><h2>Günlük seri</h2></div>
      <div class="setrow"><div><b>Seri özelliği</b><span>Kapalıyken oyunda seri, günlük bilet, sandık, kurtarma ve seri hatırlatması görünmez. Bir sorun çıkarsa güncelleme beklemeden kapatmak için.</span></div>${seg('streakOn', st.on, 'Seri özelliği')}</div>
      <div class="card-h" style="padding-top:22px"><h2>Günlük ödül biletleri</h2></div>
      <div class="setrow" style="display:block"><div class="tix">${st.tickets.map((t, i) => `<label>${i + 1}. gün<span class="row" style="gap:6px">${kindSel(i, t.k)}<input type="number" name="tn_${i}" value="${t.n}" min="1" max="100000" style="width:90px"></span></label>`).join('')}</div></div>
      <div class="setrow"><div><b>Sandığı reklamla 2 katı al</b></div>${seg('chestAd', st.chestAd, 'Sandık reklamla 2 kat')}</div>
      <div class="card-h" style="padding-top:22px"><h2>7. gün sandığı</h2><span class="muted small">Seri haftası floor((gün−1)/7)+1. Altından sonra hep altın: büyümez.</span></div>
      <div class="setrow" style="display:block"><div class="scroll flat"><table class="chest"><thead><tr><th>Kademe</th><th>Hangi hafta</th><th>Jeton</th><th>Vinç</th><th>Ayırıcı</th><th>Rampa</th></tr></thead><tbody>${st.chests.map((c, i) => `<tr><td><b>${CHEST_NAMES[i]}</b></td><td>${i === 0 ? '<input type="hidden" name="cw_0" value="1">1. hafta' : weekSel(i, c.from)}</td>${['coins', 'crane', 'sorter', 'dock'].map((k) => `<td><input type="number" name="c${k}_${i}" value="${c[k]}" min="0" max="${k === 'coins' ? 100000 : 99}"></td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
      <div class="card-h" style="padding-top:22px"><h2>Seriyi kurtarma</h2><span class="muted small">Kurtarma yalnızca 1 gün kaçırınca çıkar.</span></div>
      <div class="setrow"><div><b>Kurtarma fiyatı</b><span>Jetonla kurtarmanın bedeli.</span></div><div class="unit"><input type="number" name="price" value="${st.save.price}" min="0" max="100000"><em>jeton</em></div></div>
      <div class="setrow"><div><b>Jetonla kurtarma</b></div>${seg('saveCoin', st.save.coin, 'Jetonla kurtarma')}</div>
      <div class="setrow"><div><b>Reklamla kurtarma</b><span>Biri kapalıyken sayfada yalnızca diğer düğme kalır; ikisi de kapalıysa sayfa çıkmaz, seri sıfırlanır.</span></div>${seg('saveAd', st.save.ad, 'Reklamla kurtarma')}</div>
      <div class="card-h" style="padding-top:22px"><h2>Günün bulmacası</h2></div>
      <div class="setrow"><div><b>Günün bulmacası</b><span>Kapalıyken oyunculara gönderilmez, otomatik üretim yapılmaz. Takvim ve otomatik ayar Günün bulmacası sayfasında.</span></div>${seg('dailyOn', dl.on, 'Günün bulmacası')}</div>
      <div class="setrow"><div><b>Ödül</b></div><div class="unit"><input type="number" name="reward" value="${dl.reward}" min="0" max="100000"><em>jeton</em></div></div>
      <div class="setrow"><div><b>Yardımsız çarpanı</b><span>Joker ve devam kullanmadan çözünce ödül bu kadar katlanır.</span></div><select name="clean">${CLEAN_CHOICES.map((c) => `<option value="${c}" ${c === dl.clean ? 'selected' : ''}>×${c}</option>`).join('')}</select></div>
      <div class="setrow"><div><b>Açıldığı bölüm</b><span>Oyuncu bu bölümü kazandıktan sonra görür.</span></div><div class="unit"><input type="number" name="from" value="${dl.from}" min="1" max="5000"><em>'dan sonra</em></div></div>
      <div class="setrow"><div><b>Yeni bulmaca saati</b><span>Oyuncunun yerel saati.</span></div><select name="at">${hours}</select></div>
      <div class="card-h" style="padding-top:22px"><h2>Kişisel rekorlar</h2></div>
      <div class="setrow"><div><b>Rekorların açıldığı bölüm</b><span>Rekor ekranı ve "Yeni rekor!" oyuncu bu bölümü kazandıktan sonra görünür.</span></div><div class="unit"><input type="number" name="rfrom" value="${rc.from}" min="1" max="5000"><em>'dan sonra</em></div></div>
      <div class="setfoot"><span class="muted small">Oyuncuya bir sonraki açılışta ulaşır.</span><span><button type="submit" name="do" value="reset" class="link" data-confirm="Bütün değerler varsayılana dönsün mü?">VARSAYILANA DÖN</button> <button class="primary" name="do" value="save">KAYDET</button></span></div>
    </form>
    ${sum}`;
  return page('/streak', 'Seri ve bulmaca', body + BAND_SCRIPT, { flash: url.searchParams.get('msg') ?? '' });
}

// ---------------------------------------------------------------- actions

const pickOf = (form, p = '') => {
  const tier = TIER_KEYS.includes(form.get(`${p}tier`)) ? form.get(`${p}tier`) : null;
  const bot = BOTS.some((b) => b.id === form.get(`${p}bot`)) ? form.get(`${p}bot`) : null;
  const mult = Number(form.get(`${p}mult`));
  return tier && bot && Number.isFinite(mult) && mult >= MULT_MIN && mult <= MULT_MAX ? { tier, bot, mult } : null;
};
const titleOf = (form) => {
  const t = Object.fromEntries(LANGS.map((l) => [l, String(form.get(`t_${l}`) ?? '').replace(/[<>]/g, '').trim().slice(0, 40)]).filter(([, v]) => v));
  return Object.keys(t).length ? t : null;
};

/** POST /daily/… and /streak/…: returns where to go next, or null for other paths. */
export async function dailyAction(db, path, form) {
  if (!path.startsWith('/daily/') && !path.startsWith('/streak/')) return null;
  const back = (base, msg) => `${base}${base.includes('?') ? '&' : '?'}msg=${encodeURIComponent(msg)}`;

  if (path === '/streak/save') {
    if (form.get('do') === 'reset') {
      const dl = await readSetting(db, 'daily', cleanDaily);
      await writeSetting(db, 'streak', STREAK_DEFAULTS);
      await writeSetting(db, 'daily', { ...DAILY_DEFAULTS, auto: dl.auto });
      await writeSetting(db, 'records', RECORDS_DEFAULTS);
      clearDailyCache();
      return back('/streak', 'Varsayılan değerlere dönüldü.');
    }
    const n = (k) => (form.get(k) === null || form.get(k) === '' ? undefined : Number(form.get(k)));
    const raw = {
      on: form.get('streakOn') === '1',
      tickets: Array.from({ length: 6 }, (_, i) => ({ k: form.get(`tk_${i}`), n: n(`tn_${i}`) })),
      chestAd: form.get('chestAd') === '1',
      chests: Array.from({ length: 3 }, (_, i) => ({ from: n(`cw_${i}`), coins: n(`ccoins_${i}`), crane: n(`ccrane_${i}`), sorter: n(`csorter_${i}`), dock: n(`cdock_${i}`) })),
      save: { price: n('price'), coin: form.get('saveCoin') === '1', ad: form.get('saveAd') === '1' },
    };
    const st = cleanStreak(raw);
    // Anything out of range would quietly become a default: say so instead of saving.
    const bad = [];
    raw.tickets.forEach((t, i) => { if (st.tickets[i].n !== t.n) bad.push(`${i + 1}. gün miktarı`); });
    raw.chests.forEach((c, i) => ['coins', 'crane', 'sorter', 'dock'].forEach((k) => { if (st.chests[i][k] !== c[k]) bad.push(`${CHEST_NAMES[i]} ${KIND_TR[k].toLowerCase()}`); }));
    if (st.chests.some((c, i) => c.from !== raw.chests[i].from)) bad.push('sandık haftaları (artan sırada olmalı)');
    if (st.save.price !== raw.save.price) bad.push('kurtarma fiyatı');
    const prev = await readSetting(db, 'daily', cleanDaily);
    const dRaw = { on: form.get('dailyOn') === '1', reward: n('reward'), clean: n('clean'), from: n('from'), at: n('at'), auto: prev.auto };
    const dl = cleanDaily(dRaw);
    for (const [k, l] of [['reward', 'bulmaca ödülü'], ['from', 'açıldığı bölüm'], ['at', 'bulmaca saati'], ['clean', 'yardımsız çarpanı']]) if (dl[k] !== dRaw[k]) bad.push(l);
    const rRaw = { from: n('rfrom') };
    const rc = cleanRecords(rRaw);
    if (rc.from !== rRaw.from) bad.push('rekorların açıldığı bölüm');
    if (bad.length) return back('/streak', `Kaydedilmedi, geçersiz değer: ${bad.join(', ')}.`);
    await writeSetting(db, 'streak', st);
    const { updated: _u, ...dlv } = dl;
    await writeSetting(db, 'daily', dlv);
    await writeSetting(db, 'records', rc);
    clearDailyCache();
    if (dl.on && !prev.on) void autoFillDaily(db);
    return back('/streak', 'Kaydedildi. Oyuncular bir sonraki açılışta görür.');
  }

  if (path === '/daily/auto') {
    const p = pickOf(form, 'a_');
    const n = Number(form.get('a_n'));
    if (!p || !Number.isInteger(n) || n < LIM.n[0] || n > LIM.n[1]) return back('/daily', 'Otomatik ayar geçersiz, kaydedilmedi.');
    const dl = await readSetting(db, 'daily', cleanDaily);
    const { updated: _u, ...v } = dl;
    const on = form.get('a_on') === '1';
    await writeSetting(db, 'daily', { ...v, auto: { on, ...p, n } });
    if (on) void autoFillDaily(db);
    return back('/daily', on ? `Otomatik ayar açık: boş günler ${AHEAD} gün kala ${TIER_NAMES[p.tier]} · ${botById(p.bot).name} ×${p.mult} · bölüm ${n} ile üretilecek.` : 'Otomatik ayar kapalı: hiçbir gün kendiliğinden üretilmeyecek.');
  }

  if (path === '/daily/list') {
    const [tiers, bots, mults, ns] = ['l_tier', 'l_bot', 'l_mult', 'l_n'].map((k) => form.getAll(k));
    if (!tiers.length || tiers.length > LIST_MAX || [bots, mults, ns].some((a) => a.length !== tiers.length)) return back('/daily', `Liste geçersiz (1–${LIST_MAX} satır).`);
    const list = [];
    for (let i = 0; i < tiers.length; i++) {
      const p = pickOf(new URLSearchParams({ tier: tiers[i], bot: bots[i], mult: mults[i] }));
      const n = Number(ns[i]);
      if (!p || !Number.isInteger(n) || n < LIM.n[0] || n > LIM.n[1]) return back('/daily', `Liste gönderilmedi: ${i + 1}. satır geçersiz.`);
      list.push({ ...p, n });
    }
    const start = form.get('start');
    const r = await placeList(db, list, isDay(start) ? start : null, form.get('over') === '1');
    return back(`/daily?m=${r.first.slice(0, 7)}`, `${r.placed} gün sıraya eklendi: ${r.first} – ${r.last}. Üretim arka planda sürüyor.`);
  }

  if (path === '/daily/day') {
    const day = form.get('d');
    if (!isDay(day)) return '/daily';
    const at = `/daily?m=${day.slice(0, 7)}&d=${day}`;
    if (lockedDay(day)) return back(at, 'Geçmiş gün değişmez.');
    const title = titleOf(form);
    if (form.get('do') === 'title') {
      await db.query('UPDATE daily_puzzles SET title = $1, rev = CASE WHEN packed IS NULL THEN rev ELSE rev + 1 END, updated = $2 WHERE day = $3', [title ? JSON.stringify(title) : null, now(), day]);
      clearDailyCache();
      return back(at, 'Başlık kaydedildi.');
    }
    const p = pickOf(form);
    const n = Number(form.get('n'));
    if (!p || !Number.isInteger(n) || n < LIM.n[0] || n > LIM.n[1]) return back(at, 'Ayar geçersiz.');
    await queueDay(db, day, { ...p, n }, title);
    clearDailyCache();
    void runDaily(db);
    return back(at, `${dayTitle(day)} sıraya eklendi: ${TIER_NAMES[p.tier]} · ${botById(p.bot).name} ×${p.mult} · bölüm ${n}.`);
  }
  return null;
}
