// Daily streak and the daily puzzle (1.2.0): the streak settings ("Günlük seri" page) and the puzzle
// calendar, list, settings and summary ("Günün bulmacası" page, in tabs). Contract with the game: docs/panel/seri-ve-bulmaca.md.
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
import { attention, badge, cards, defLine, empty, esc, flashOf, fmt, header, helpBox, numField, page, resetButton, saveBar, setCard, settingRow, tabOf, tabs, toggle } from './ui.js';
import { botName } from './terms.js';

export const DAILY_SCHEMA = `
CREATE TABLE IF NOT EXISTS daily_puzzles (
  day TEXT PRIMARY KEY,          -- calendar day, YYYY-MM-DD (players' local day)
  tier TEXT NOT NULL,            -- easy | normal | hard | super
  bot TEXT NOT NULL,             -- judge: b0 | b3 | h10
  mult REAL NOT NULL,            -- difficulty multiplier, as on the Duraklar page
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
const multWord = (m) => (m === 1 ? 'normal' : m < 1 ? 'daha kolay' : 'daha zor');
const label = (r) => `${TIER_NAMES[r.tier] ?? r.tier} · hakem ${botName(r.bot)} · ${multWord(Number(r.mult))} (×${Number(r.mult)}) · bölüm ${r.n}`;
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
  return `<h2>Seri</h2>${cards([
    ['Seriye sayılan oyuncu', fmt.num(n('counted'))], ['En uzun seri', r.top == null ? '–' : `${r.top} gün`], ['Alınan bilet ve sandık', fmt.num(n('claims'))], ['Reklamla 2 katı alan', fmt.num(n('claims2'))],
    ['Reklamla kurtarma', fmt.num(n('save_ad'))], ['Jetonla kurtarma', fmt.num(n('save_coin'))], ['Bozulan seri', fmt.num(n('breaks'))], ['Yeni rekor', fmt.num(n('records'))],
  ])}<h2>Günün bulmacası</h2>${cards([
    ['Bulmacayı açan oyuncu', fmt.num(n('dp_start'))], ['Çözen oyuncu', fmt.num(n('dp_win')), pctOf(n('dp_win'), n('dp_start'))], ['Yardımsız çözüm', fmt.num(n('dp_clean'))], ['Bulmacadan verilen jeton', fmt.num(n('dp_coins'))],
    ['İlk çözüm süresi (ortanca)', r.dp_sec == null ? '–' : `${Math.floor(r.dp_sec / 60)} dk ${r.dp_sec % 60} sn`],
  ])}`;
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
.cal .c .b{align-self:flex-start;font-size:11px;padding:0 6px}
.calgrid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(320px,1fr);gap:16px;align-items:start}
.calgrid>.panel{margin-top:0}
.week{display:grid;grid-template-columns:repeat(7,minmax(118px,1fr));gap:10px;padding:14px 20px 18px;border-top:1px solid var(--line);overflow-x:auto}
.day{background:#11161F;border:1px solid var(--line2);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px}
.day .t{font-size:12px;color:var(--muted);font-weight:700;text-align:center}
.day select{min-height:36px;padding:4px 26px 4px 8px;font-size:13px;width:100%}
.day .unit{display:grid;grid-template-columns:minmax(0,1fr) auto}.day .unit input{width:100%;min-width:0}.day .unit em{min-width:0;padding:0 8px}
.day.chest{border-color:rgba(255,199,44,.45);background:linear-gradient(180deg,rgba(255,199,44,.1),#11161F);align-items:center;justify-content:center;text-align:center}
.day.chest .c{font-family:var(--cond);font-size:20px;color:var(--yellow)}
.day.chest a{font-size:12.5px;font-weight:700}
.chest td .unit input{width:90px}
.lead{padding:0 20px 14px;margin:0;color:var(--soft);font-size:14px}
@media (max-width:1100px){.calgrid{grid-template-columns:1fr}}
@media (max-width:700px){.cal .c{min-height:54px;font-size:10.5px;padding:5px}.cal .c .b{font-size:9.5px;padding:0 4px}.week{grid-template-columns:repeat(7,128px);padding:12px}}
</style>`;

const tierOptions = (cur) => TIER_KEYS.map((t) => `<option value="${t}" ${t === cur ? 'selected' : ''}>${TIER_NAMES[t]}</option>`).join('');
const botOptions = (cur) => BOTS.map((b) => `<option value="${b.id}" ${b.id === cur ? 'selected' : ''}>${esc(botName(b.id))}</option>`).join('');
const multOptions = (cur, bot) => [...new Set([...presetsFor(bot), cur])].sort((x, y) => x - y).map((p) => `<option value="${p}" ${p === cur ? 'selected' : ''}>${multWord(p)} ×${p}</option>`).join('');
const bandText = (tier, mult) => {
  const [lo, hi] = bandFor(tier, mult);
  return `%${Math.round(lo * 100)}–${Math.round(hi * 100)}`;
};
/** Tier, judge and multiplier fields, with the judge's target that follows them (BAND_SCRIPT). */
const pickers = (p, { tier, bot, mult }) => `<label>Zorluk<select name="${p}tier" data-band>${tierOptions(tier)}</select></label>
  <label>Hakem bot<select name="${p}bot" data-bot-for="${p}mult">${botOptions(bot)}</select></label>
  <label>Zorluk ayarı<select name="${p}mult" data-band>${multOptions(mult, bot)}</select></label>
  <p class="gprev" style="flex-basis:100%"><span class="muted">Hakem botun kazanma hedefi:</span> <b data-band-out>${bandText(tier, mult)}</b></p>`;
const BAND_SCRIPT = `<script>(function(){var B={easy:.275,normal:.475,hard:.685,super:.86},H={easy:.075,normal:.075,hard:.065,super:.04};
function band(t,m){var l=Math.min(.98,B[t]*m),w=1-l,h=Math.min(H[t],Math.max(.01,w*.5));return '%'+Math.round(Math.max(0,w-h)*100)+'–'+Math.round(Math.min(1,w+h)*100)}
document.querySelectorAll('[data-band-out]').forEach(function(o){var f=o.closest('form');function upd(){var t=f.querySelector('select[name$=tier]'),m=f.querySelector('select[name$=mult]');o.textContent=band(t.value,parseFloat(m.value)||1)}
  f.querySelectorAll('select').forEach(function(s){s.addEventListener('change',upd)})});
document.querySelectorAll('form').forEach(function(f){f.addEventListener('submit',function(ev){var b=ev.submitter;if(f.dataset.sent){ev.preventDefault();return}
  var msg=b&&b.dataset.confirm;f.dataset.sent='1'})});
var pr=document.querySelector('[data-dprogress]');if(pr)setTimeout(function(){location.reload()},8000);})();</script>${MULT_FIT_SCRIPT}`;

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const WDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const dayTitle = (day) => {
  const d = new Date(`${day}T00:00:00Z`);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${WDAYS[d.getUTCDay()]}`;
};
const resultText = (info, bot) => {
  if (!info) return '';
  const b = botById(bot);
  return `Hakem ${esc(botName(bot))}, ${b.runs} oyunda %${info.wr} kazandı ${info.inBand === false ? badge('red', 'hedef dışı') : badge('green', 'hedefte')}`;
};

/** One row of the list: tier, judge, multiplier, level number, and the judge's target. */
const listRow = ({ tier, bot, mult, n }) => `<tr><td class="ln"></td><td data-label="Zorluk"><select name="l_tier">${tierOptions(tier)}</select></td><td data-label="Hakem bot"><select name="l_bot">${botOptions(bot)}</select></td>
  <td data-label="Zorluk ayarı"><select name="l_mult" data-plain>${[...new Set([...presetsFor(bot), mult])].sort((x, y) => x - y).map((p) => `<option value="${p}" ${p === mult ? 'selected' : ''}>×${p}</option>`).join('')}</select></td>
  <td data-label="Bölüm no"><input type="number" inputmode="numeric" name="l_n" value="${n}" min="1" max="5000" style="width:84px"></td><td class="muted small" data-label="Hakem hedefi" data-row-band>${bandText(tier, mult)}</td>
  <td data-label="Satırı sil"><button type="button" class="iconb red" data-row-del aria-label="Satırı sil">✕</button></td></tr>`;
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

const DAILY_TABS = [['', 'Takvim'], ['liste', 'Üretim listesi'], ['ayarlar', 'Ayarlar'], ['ozet', 'Özet']];
const hourOptions = (at) => Array.from({ length: 24 }, (_, h) => `<option value="${h * 60}" ${h * 60 === at ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('');

/** GET /daily: tabs Takvim (?m=YYYY-MM, ?d=YYYY-MM-DD), Üretim listesi, Ayarlar, Özet. */
export async function dailyPage(db, url) {
  const tab = tabOf(url, DAILY_TABS.map(([k]) => k));
  const today = utcDay();
  const [first, last] = windowNow();
  const sel = isDay(url.searchParams.get('d')) ? url.searchParams.get('d') : null;
  const m = /^\d{4}-\d{2}$/.test(url.searchParams.get('m') ?? '') ? url.searchParams.get('m') : (sel ?? today).slice(0, 7);
  const mStart = `${m}-01`;
  const mEnd = addDays(addDays(mStart, 32).slice(0, 7) + '-01', -1);
  const COLS = 'day, tier, bot, mult, n, packed IS NOT NULL AS made, pending, info, title, auto, rev';
  const [rows, dl, rate, waiting, emptyDay] = await Promise.all([
    db.query(`SELECT ${COLS} FROM daily_puzzles WHERE day BETWEEN $1 AND $2 ORDER BY day`, [mStart, mEnd]),
    readSetting(db, 'daily', cleanDaily),
    solvedBetween(db, mStart, mEnd < today ? mEnd : today),
    db.query('SELECT COUNT(*) AS n FROM daily_puzzles WHERE pending AND day >= $1', [first]),
    firstEmptyDay(db),
  ]);
  const byDay = new Map(rows.rows.map((r) => [r.day, r]));
  const busy = running || Number(waiting.rows[0].n) > 0;

  // How long the planned days last (from today, without a gap).
  const left = daysBetween(today, emptyDay);
  const lastPlanned = addDays(emptyDay, -1);
  const runOut = left === 0 ? 'Bugün için bulmaca yok.' : `Bulmacalar ${fmt.day(lastPlanned)} gününe kadar hazır; liste ${left === 1 ? 'yarın' : `${left} gün sonra`} bitiyor.`;
  const runOutNote = dl.auto.on ? `${runOut} Sonrasını otomatik üretim yapar: her gün 2 gün kala.` : `${runOut} Otomatik üretim kapalı: ondan sonra oyunculara bulmaca gitmez. Listeyi uzat ya da Ayarlar sekmesinden otomatik üretimi aç.`;

  const top = [
    ...(dl.on ? [] : [{ title: 'Günün bulmacası kapalı', text: 'Oyunculara gönderilmiyor, otomatik üretim yapılmıyor.', href: '/daily?tab=ayarlar', link: 'Ayarlar', level: 'yellow' }]),
    ...(dl.on && (!dl.auto.on || left <= AHEAD) ? [{ title: left === 0 ? 'Bugün için bulmaca yok' : `Liste ${left === 1 ? 'yarın' : `${left} gün sonra`} bitiyor`, text: runOutNote, href: '/daily?tab=liste', link: 'Üretim listesi', level: left === 0 ? 'red' : 'yellow' }] : []),
  ];
  const progress = busy ? `<div class="gprog" data-dprogress><div class="gtext"><span>Bulmaca üretimi sürüyor: ${waiting.rows[0].n} gün sırada${current ? ` (şu an ${esc(fmt.day(current))})` : ''}. Sayfa kendiliğinden yenilenir.${lastError ? ` Son hata: ${esc(lastError)}` : ''}</span></div></div>` : lastError ? `<div class="gprog"><div class="gtext"><span>Son üretim hatası: ${esc(lastError)}</span></div></div>` : '';
  const head = header('Günün bulmacası', 'Herkes aynı gün aynı bulmacayı oynar (kendi yerel gününde). Üretim arka planda yapılır; oyuncu hiç beklemez.', { tabs: tabs('/daily', DAILY_TABS, tab) }) + attention(top) + progress;

  let body = '';
  if (tab === '') {
    const pad = (new Date(`${mStart}T00:00:00Z`).getUTCDay() + 6) % 7;
    const cells = [];
    for (let k = 0; k < pad; k++) cells.push('<span class="c out"></span>');
    for (let day = mStart; day <= mEnd; day = addDays(day, 1)) {
      const r = byDay.get(day);
      const st = rate.get(String(dayId(day)));
      let cls = 'c', txt;
      if (day < today) { cls += ' past'; txt = r?.made ? `<em>${st && st.s ? `%${Math.round((100 * st.w) / st.s)} çözdü` : '–'}</em>` : '<em>bulmaca yoktu</em>'; }
      else if (!r) { cls += ' empty'; txt = badge('', 'boş'); }
      else if (!r.made) { cls += ' wait'; txt = badge('yellow', running && current === day ? 'üretiliyor' : 'sırada'); }
      else {
        cls += r.info?.inBand === false ? ' miss' : ' made';
        txt = day >= first && day <= last && day <= utcDay(1) && day >= today ? badge('green', 'oyunda') : r.info?.inBand === false ? badge('red', 'hedef dışı') : badge('', 'hazır');
        if (r.pending) cls += ' wait';
      }
      if (day === today) cls += ' today';
      if (day === sel) cls += ' sel';
      cells.push(`<a class="${cls}" href="/daily?m=${m}&d=${day}#gun"><b>${Number(day.slice(8))}</b>${txt}</a>`);
    }
    const prevM = addDays(mStart, -1).slice(0, 7), nextM = addDays(mEnd, 1).slice(0, 7);
    const [y, mo] = m.split('-').map(Number);

    // The selected day's panel.
    let dayForm = `<div class="panel">${empty({ title: 'Bir gün seç', why: 'Takvimde bir güne dokununca zorluğu, hakemi, başlığı ve önizlemesi burada açılır.' })}</div>`;
    if (sel) {
      const r = byDay.get(sel) ?? (await db.query(`SELECT ${COLS} FROM daily_puzzles WHERE day = $1`, [sel])).rows[0];
      const locked = lockedDay(sel);
      const live = liveDay(sel) && r?.made;
      const cur = r ? { tier: r.tier, bot: r.bot, mult: Number(r.mult), n: r.n } : dl.auto;
      const st = rate.get(String(dayId(sel)));
      const state = !r ? badge('', 'boş') : !r.made ? badge('yellow', 'sırada') : sel <= last && sel >= first ? badge('green', 'oyunda') : badge('', 'hazır');
      const warn = 'Bazı oyuncular bu bulmacayı çözmüş olabilir (bugün, doğudaki ülkelerde yarın da başlamış olabilir). Yeni bulmaca hazır olunca telefonlar onu indirir.';
      dayForm = `<form id="gun" method="post" action="/daily/day" class="panel setcard"><input type="hidden" name="d" value="${sel}">
        <div class="card-h"><h2>${esc(dayTitle(sel))}</h2>${state}${r?.made ? `<a class="btn" href="/play/play.html?lv=${liveN(r)}&src=${encodeURIComponent(`dp:${sel}`)}">▶ Önizle</a>` : ''}</div>
        ${r?.auto || (r?.pending && r?.made) ? `<p class="lead">${r?.auto ? 'Otomatik üretimle yapıldı. ' : ''}${r?.pending && r?.made ? 'Yenisi üretilecek; hazır olana kadar oyuncular bunu alır.' : ''}</p>` : ''}
        ${locked ? `<p class="lead">Geçmiş gün: değişmez.${st && st.s ? ` ${st.s} oyuncu açtı, ${st.w} çözdü.` : ''}</p>` : ''}
        ${live && !locked ? `<p class="lead"><span class="b yellow">dikkat</span> Bu gün oynanıyor olabilir; değişirse telefonlar yenisini indirir.${st && st.s ? ` Şimdiye kadar ${st.s} oyuncu açtı, ${st.w} çözdü.` : ''}</p>` : ''}
        ${settingRow({ label: 'Zorluk ve hakem', help: 'Hakem bot bu aralıkta kazanana kadar yeni düzen denenir. Yeniden üretilirken oyuncular eskisini almaya devam eder.', wide: true, control: `<div class="nctl"${locked ? ' style="pointer-events:none;opacity:.55"' : ''}>${pickers('', cur)}<label>Bölüm numarası${numField({ name: 'n', value: cur.n, unit: 'bölüm', min: 1, max: 5000 })}</label></div>` })}
        ${r?.info ? settingRow({ label: 'Son üretim', help: `${resultText(r.info, r.info.bot ?? r.bot)} · bölüm ${liveN(r)} · ${r.info.carts} araç, ${r.info.bags} valiz, ${r.info.colors} renk` }) : ''}
        ${settingRow({ label: `Başlık (${LANGS.length} dil, isteğe bağlı)`, help: 'Çoğu gün boş kalır. Boş diller İngilizceyi kullanır.', wide: true, control: `<details><summary class="small">Başlığı ${r?.title && Object.keys(r.title).length ? 'düzenle' : 'ekle'}</summary><div class="langgrid">${LANGS.map((l) => `<label>${LANG_TR[l]}<input name="t_${l}" value="${esc(r?.title?.[l] ?? '')}" maxlength="40" dir="auto" ${locked ? 'disabled' : ''}></label>`).join('')}</div></details>` })}
        <div class="setfoot"><span class="muted small">Ödül Ayarlar sekmesinden: ${dl.reward} jeton, yardımsız çözünce ×${dl.clean}.</span>
          ${locked ? '' : `<span class="row">${r?.made ? `<button name="do" value="title"${live ? ` data-confirm="${esc(warn)} Başlık değişsin mi?" data-confirm-ok="Başlığı kaydet" data-confirm-tone="calm"` : ''}>Yalnızca başlığı kaydet</button>` : ''}<button class="primary" name="do" value="gen" ${r?.made ? `data-confirm="${esc(live ? `${warn} Yeniden üretilsin mi?` : 'Bu günün bulmacası yeniden üretilsin mi? Yenisi hazır olunca eskisinin yerine geçer.')}" data-confirm-ok="Yeniden üret" data-confirm-tone="calm"` : ''}>${r?.made ? 'Yeniden üret' : 'Bot ile üret'}</button></span>`}</div>
      </form>`;
    }
    body = `<div class="calgrid"><div class="panel"><div class="card-h"><h2>${MONTHS[mo - 1]} ${y}</h2><span class="row"><a class="btn" href="/daily?m=${prevM}" aria-label="Önceki ay">←</a><a class="btn" href="/daily">Bugün</a><a class="btn" href="/daily?m=${nextM}" aria-label="Sonraki ay">→</a></span></div>
        <div class="cal">${['PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT', 'PAZ'].map((d) => `<span class="hd">${d}</span>`).join('')}${cells.join('')}</div>
        <div class="legend">${badge('green', 'oyunda')} oyuncular alıyor ${badge('', 'hazır')} üretildi ${badge('yellow', 'sırada')} üretilecek ${badge('red', 'hedef dışı')} hakem hedefi tutmadı ${badge('', 'boş')} ${dl.auto.on ? '2 gün kala otomatik üretilir' : 'bulmaca olmayacak'} · geçmiş günlerde çözen oranı · gün, oyuncunun kendi yerel günü</div></div>
      ${dayForm}</div>`;
  } else if (tab === 'liste') {
    body = `<form id="liste" method="post" action="/daily/list" class="panel setcard"><div class="card-h"><h2>Üretim listesi</h2></div>
      <p class="lead">${esc(runOutNote)}</p>
      <p class="lead muted small">Her satır bir gün. Liste sıradaki boş günlere sırayla yerleşir ve üretim başlar (en çok ${LIST_MAX} satır, yaklaşık 3 ay). Otomatik üretimle yapılmış ileri günler boş sayılır. Geçmiş günler ve bulmacası olan bugün atlanır.</p>
      <div class="scroll flat cardable" style="padding:0 12px"><table class="list"><thead><tr><th>#</th><th>Zorluk</th><th>Hakem bot</th><th>Zorluk ayarı</th><th>Bölüm no</th><th>Hakem hedefi</th><th></th></tr></thead><tbody>${listRow(dl.auto)}</tbody></table></div>
      <div class="row" style="padding:12px 20px;align-items:flex-end"><label>Son satırı kopyala${numField({ name: 'addn', value: 1, unit: 'satır', min: 1, max: LIST_MAX })}</label><button type="button" data-add>+ Satır ekle</button>
        <label>Başlangıç (isteğe bağlı)<input type="date" name="start" min="${today}"></label>
        <label class="tick"><input type="checkbox" name="over" value="1"> Dolu günlerin üzerine yaz</label></div>
      <div class="setfoot"><span class="muted small"><b data-count>1</b> satır</span><button class="primary">Listeyi gönder</button></div></form>`;
  } else if (tab === 'ayarlar') {
    const defaults = { dailyOn: '1', reward: DAILY_DEFAULTS.reward, clean: DAILY_DEFAULTS.clean, from: DAILY_DEFAULTS.from, at: DAILY_DEFAULTS.at, a_on: '1', a_tier: DAILY_DEFAULTS.auto.tier, a_bot: DAILY_DEFAULTS.auto.bot, a_mult: DAILY_DEFAULTS.auto.mult, a_n: DAILY_DEFAULTS.auto.n };
    body = `<div class="settings-grid"><form method="post" action="/streak/save" id="dform" data-savebar>
      ${setCard('Günün bulmacası', `
        ${settingRow({ label: 'Durum', help: 'Kapalıyken oyunculara gönderilmez, otomatik üretim yapılmaz.', def: 'Varsayılan Açık', control: toggle('dailyOn', dl.on), changed: !dl.on })}
        ${settingRow({ label: 'Ödül', help: 'Bulmacayı ilk çözüşte verilen jeton.', def: defLine(DAILY_DEFAULTS.reward, ...LIM.reward, 'jeton'), control: numField({ name: 'reward', value: dl.reward, unit: 'jeton', min: LIM.reward[0], max: LIM.reward[1] }), changed: dl.reward !== DAILY_DEFAULTS.reward, dimWhen: 'dailyOn=0' })}
        ${settingRow({ label: 'Yardımsız çözünce', help: 'Joker ve devam kullanmadan çözünce ödül bu kadar katlanır.', def: `Varsayılan ×${DAILY_DEFAULTS.clean}`, control: `<select name="clean">${CLEAN_CHOICES.map((c) => `<option value="${c}" ${c === dl.clean ? 'selected' : ''}>×${String(c).replace('.', ',')}</option>`).join('')}</select>`, changed: dl.clean !== DAILY_DEFAULTS.clean, dimWhen: 'dailyOn=0' })}
        ${settingRow({ label: 'Açıldığı bölüm', help: 'Oyuncu bu bölümü kazandıktan sonra görür.', def: defLine(DAILY_DEFAULTS.from, ...LIM.from, 'bölüm'), control: numField({ name: 'from', value: dl.from, unit: 'bölüm', min: LIM.from[0], max: LIM.from[1] }), changed: dl.from !== DAILY_DEFAULTS.from, dimWhen: 'dailyOn=0' })}
        ${settingRow({ label: 'Yeni bulmaca saati', help: 'Oyuncunun kendi yerel saati.', def: 'Varsayılan 00:00', control: `<select name="at">${hourOptions(dl.at)}</select>`, changed: dl.at !== DAILY_DEFAULTS.at, dimWhen: 'dailyOn=0' })}`)}
      ${setCard('Otomatik üretim', `
        ${settingRow({ label: 'Durum', help: `Açıksa liste bitince boş günler bu ayarla üretilir, ama yalnızca ${AHEAD} gün kala (önden doldurmaz). Kapalıysa hiçbir gün kendiliğinden üretilmez.`, def: 'Varsayılan Açık', control: toggle('a_on', dl.auto.on), changed: !dl.auto.on })}
        ${settingRow({ label: 'Zorluk ve hakem', help: 'Duraklar sayfasındaki gibi: hakem bot bu aralıkta kazanana kadar yeni düzen denenir.', wide: true, dimWhen: 'a_on=0', control: `<div class="nctl">${pickers('a_', dl.auto)}</div>` })}
        ${settingRow({ label: 'Bölüm numarası', help: 'Bulmaca bu bölüm gibi üretilir: o bölüme kadar gelen bütün mekanikler olabilir.', def: defLine(DAILY_DEFAULTS.auto.n, ...LIM.n), control: numField({ name: 'a_n', value: dl.auto.n, unit: 'bölüm', min: LIM.n[0], max: LIM.n[1] }), changed: dl.auto.n !== DAILY_DEFAULTS.auto.n, dimWhen: 'a_on=0' })}`)}
      ${saveBar({ extra: resetButton(defaults) })}
    </form>
    ${helpBox(['Oyunda sabit değer yok; panel ulaşılamazsa yalnızca varsayılanlar kullanılır.', 'Günler oyuncunun kendi yerel gününe göredir: herkes kendi gününde aynı bulmacayı alır.', 'Takvimdeki tek bir günü değiştirmek için Takvim sekmesinde güne dokun.'])}</div>`;
  } else {
    body = `<p class="muted">Son 7 gün.</p>${await summary(db)}`;
  }
  return page('/daily', 'Günün bulmacası', CSS + head + body + BAND_SCRIPT + LIST_SCRIPT, flashOf(url));
}

/** GET /streak: the streak's settings (BulAyar): ticket strip, 7th-day chest, rescue, records. */
export async function streakPage(db, url) {
  const [st, rc] = await Promise.all([readSetting(db, 'streak', cleanStreak), readSetting(db, 'records', cleanRecords)]);
  const D = STREAK_DEFAULTS;
  const unitOf = (k) => (k === 'coins' ? 'jeton' : 'adet');
  const kindSel = (i, k) => `<select name="tk_${i}" data-unit-for="tn_${i}" aria-label="${i + 1}. gün ödülü">${ITEM_KINDS.map(([v, l]) => `<option value="${v}" ${v === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const weekSel = (i, w) => `<select name="cw_${i}" aria-label="${CHEST_NAMES[i]} sandık haftası">${Array.from({ length: 8 }, (_, k) => k + 1).map((x) => `<option value="${x}" ${x === w ? 'selected' : ''}>${x}. hafta${i === 2 ? ' ve sonrası' : ''}</option>`).join('')}</select>`;
  const defaults = { streakOn: '1', chestAd: '1', price: D.save.price, saveCoin: '1', saveAd: '1', rfrom: RECORDS_DEFAULTS.from,
    ...Object.fromEntries(D.tickets.flatMap((t, i) => [[`tk_${i}`, t.k], [`tn_${i}`, t.n]])),
    ...Object.fromEntries(D.chests.flatMap((c, i) => [[`cw_${i}`, c.from], ...['coins', 'crane', 'sorter', 'dock'].map((k) => [`c${k}_${i}`, c[k]])])) };
  const week = st.tickets.map((t, i) => `<div class="day"><span class="t">${i + 1}. gün</span>${kindSel(i, t.k)}${numField({ name: `tn_${i}`, value: t.n, unit: unitOf(t.k), min: 1, max: t.k === 'coins' ? LIM.coins[1] : LIM.item[1], sm: true, id: `tn_${i}` })}</div>`).join('')
    + '<div class="day chest"><span class="t">7. gün</span><span class="c">Sandık</span><a href="#sandik">Sandığa git ↓</a></div>';
  const body = `${CSS}${header('Günlük seri', 'Her gün en az bir bölüm kazanan oyuncunun serisi büyür: günlük ödül, 7. gün sandığı ve seriyi kurtarma. Bulmaca ayarları <a href="/daily?tab=ayarlar">Günün bulmacası</a> sayfasında.')}
    <form method="post" action="/streak/save" id="sform" data-savebar>
      ${setCard('Günlük seri', settingRow({ label: 'Seri özelliği', help: 'Kapalıyken oyunda seri, günlük ödül, sandık, kurtarma ve seri hatırlatması görünmez. Bir sorun çıkarsa güncelleme beklemeden kapatmak için.', def: 'Varsayılan Açık', control: toggle('streakOn', st.on), changed: !st.on }))}
      ${setCard('Günlük ödül', `<p class="lead">Oyuncu serinin her gününde bir ödül alır; 7. gün sandık gelir. 8. günden sonra şerit başa döner.</p><div class="week">${week}</div>
        ${settingRow({ label: 'Sandığı reklamla 2 katı al', help: 'Oyuncu reklam izleyerek sandığın içindekileri iki katı alabilir.', def: 'Varsayılan Açık', control: toggle('chestAd', st.chestAd), changed: !st.chestAd })}`)}
      ${setCard('7. gün sandığı', `<p class="lead">Oyuncu 1. hafta bronz, gümüşün haftasından itibaren gümüş, altının haftasından sonra hep altın sandık alır; altından sonra büyümez.</p>
        <div class="scroll flat cardable" style="padding:0 12px 12px"><table class="chest"><thead><tr><th>Kademe</th><th>Hangi haftadan itibaren</th><th>Jeton (adet)</th><th>Vinç (adet)</th><th>Ayırıcı (adet)</th><th>Rampa (adet)</th></tr></thead><tbody>${st.chests.map((c, i) => `<tr><td><b>${CHEST_NAMES[i]}</b></td><td data-label="Hangi haftadan itibaren">${i === 0 ? '<input type="hidden" name="cw_0" value="1">1. hafta' : weekSel(i, c.from)}</td>${['coins', 'crane', 'sorter', 'dock'].map((k) => `<td data-label="${KIND_TR[k]} (adet)">${numField({ name: `c${k}_${i}`, value: c[k], min: 0, max: k === 'coins' ? 100000 : 99, sm: true })}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, { id: 'sandik' })}
      ${setCard('Seriyi kurtarma', `<p class="lead">Oyuncu yalnızca 1 gün kaçırınca çıkar. İkisi de kapalıysa kurtarma sayfası çıkmaz, seri sıfırlanır.</p>
        ${settingRow({ label: 'Kurtarma fiyatı', help: 'Jetonla kurtarmanın bedeli.', def: defLine(D.save.price, ...LIM.price, 'jeton'), control: numField({ name: 'price', value: st.save.price, unit: 'jeton', min: LIM.price[0], max: LIM.price[1] }), changed: st.save.price !== D.save.price, dimWhen: 'saveCoin=0' })}
        ${settingRow({ label: 'Jetonla kurtarma', def: 'Varsayılan Açık', control: toggle('saveCoin', st.save.coin), changed: !st.save.coin })}
        ${settingRow({ label: 'Reklamla kurtarma', help: 'Biri kapalıyken kurtarma sayfasında yalnızca diğer düğme kalır.', def: 'Varsayılan Açık', control: toggle('saveAd', st.save.ad), changed: !st.save.ad })}`)}
      ${setCard('Kişisel rekorlar', settingRow({ label: 'Açıldığı bölüm', help: 'Rekor ekranı ve "Yeni rekor!" oyuncu bu bölümü kazandıktan sonra görünür.', def: defLine(RECORDS_DEFAULTS.from, ...LIM.from, 'bölüm'), control: numField({ name: 'rfrom', value: rc.from, unit: 'bölüm', min: LIM.from[0], max: LIM.from[1] }), changed: rc.from !== RECORDS_DEFAULTS.from }))}
      ${saveBar({ name: 'do', value: 'save', extra: resetButton(defaults) })}
    </form>
    <p class="muted small">Oyunda sabit değer yok; panel ulaşılamazsa yalnızca varsayılanlar kullanılır. Seri ve bulmaca sayıları <a href="/daily?tab=ozet">Günün bulmacası → Özet</a> sekmesinde.</p>
    <script>(function(){document.querySelectorAll('[data-unit-for]').forEach(function(s){function u(){var i=document.getElementById(s.getAttribute('data-unit-for'));if(!i)return;var em=i.parentNode.querySelector('em');if(em)em.textContent=s.value==='coins'?'jeton':'adet';i.max=s.value==='coins'?${LIM.coins[1]}:${LIM.item[1]}}s.addEventListener('change',u)})})();</script>`;
  return page('/streak', 'Günlük seri', body, flashOf(url));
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
    // One address, several forms: the streak page sends the streak and records, the puzzle's settings tab
    // sends the puzzle and its automatic setting (older pages sent streak, puzzle and records together).
    // Only what a form carries is checked and saved; the rest stays as stored.
    const hasStreak = form.has('streakOn'), hasDaily = form.has('dailyOn'), hasAuto = form.has('a_on'), hasRecords = form.has('rfrom');
    const at = hasDaily && !hasStreak ? '/daily?tab=ayarlar' : '/streak';
    const n = (k) => (form.get(k) === null || form.get(k) === '' ? undefined : Number(form.get(k)));
    const bad = [];
    const badNames = [];
    let st = null;
    if (hasStreak) {
      const raw = {
        on: form.get('streakOn') === '1',
        tickets: Array.from({ length: 6 }, (_, i) => ({ k: form.get(`tk_${i}`), n: n(`tn_${i}`) })),
        chestAd: form.get('chestAd') === '1',
        chests: Array.from({ length: 3 }, (_, i) => ({ from: n(`cw_${i}`), coins: n(`ccoins_${i}`), crane: n(`ccrane_${i}`), sorter: n(`csorter_${i}`), dock: n(`cdock_${i}`) })),
        save: { price: n('price'), coin: form.get('saveCoin') === '1', ad: form.get('saveAd') === '1' },
      };
      st = cleanStreak(raw);
      // Anything out of range would quietly become a default: say so instead of saving.
      raw.tickets.forEach((t, i) => { if (st.tickets[i].n !== t.n) { bad.push(`${i + 1}. gün miktarı`); badNames.push(`tn_${i}`); } });
      raw.chests.forEach((c, i) => ['coins', 'crane', 'sorter', 'dock'].forEach((k) => { if (st.chests[i][k] !== c[k]) { bad.push(`${CHEST_NAMES[i]} ${KIND_TR[k].toLowerCase()}`); badNames.push(`c${k}_${i}`); } }));
      if (st.chests.some((c, i) => c.from !== raw.chests[i].from)) { bad.push('sandık haftaları (artan sırada olmalı)'); badNames.push('cw_1', 'cw_2'); }
      if (st.save.price !== raw.save.price) { bad.push('kurtarma fiyatı'); badNames.push('price'); }
    }
    const prev = await readSetting(db, 'daily', cleanDaily);
    let dl = null;
    if (hasDaily || hasAuto) {
      let auto = prev.auto;
      if (hasAuto) {
        const p = pickOf(form, 'a_');
        const an = Number(form.get('a_n'));
        if (!p) { bad.push('otomatik üretim zorluğu'); badNames.push('a_tier', 'a_bot', 'a_mult'); }
        if (!Number.isInteger(an) || an < LIM.n[0] || an > LIM.n[1]) { bad.push('otomatik üretim bölüm numarası'); badNames.push('a_n'); }
        if (p) auto = { on: form.get('a_on') === '1', ...p, n: an };
      }
      const dRaw = hasDaily ? { on: form.get('dailyOn') === '1', reward: n('reward'), clean: n('clean'), from: n('from'), at: n('at'), auto } : { ...prev, auto };
      dl = cleanDaily(dRaw);
      if (hasDaily) for (const [k, l] of [['reward', 'bulmaca ödülü'], ['from', 'açıldığı bölüm'], ['at', 'bulmaca saati'], ['clean', 'yardımsız çarpanı']]) if (dl[k] !== dRaw[k]) { bad.push(l); badNames.push(k); }
    }
    let rc = null;
    if (hasRecords) {
      const rRaw = { from: n('rfrom') };
      rc = cleanRecords(rRaw);
      if (rc.from !== rRaw.from) { bad.push('rekorların açıldığı bölüm'); badNames.push('rfrom'); }
    }
    if (bad.length) return `${at}${at.includes('?') ? '&' : '?'}bad=${badNames.join(',')}&kind=err&msg=${encodeURIComponent(`Kaydedilmedi, geçersiz değer: ${bad.join(', ')}.`)}`;
    if (st) await writeSetting(db, 'streak', st);
    if (dl) {
      const { updated: _u, ...dlv } = dl;
      await writeSetting(db, 'daily', dlv);
    }
    if (rc) await writeSetting(db, 'records', rc);
    clearDailyCache();
    if (dl && ((dl.on && !prev.on) || (dl.auto.on && !prev.auto.on))) void autoFillDaily(db);
    return back(at, 'Kaydedildi. Oyuncular bir sonraki açılışta alır.');
  }

  if (path === '/daily/auto') {
    const p = pickOf(form, 'a_');
    const n = Number(form.get('a_n'));
    if (!p || !Number.isInteger(n) || n < LIM.n[0] || n > LIM.n[1]) return back('/daily?tab=ayarlar', 'Otomatik üretim geçersiz, kaydedilmedi.');
    const dl = await readSetting(db, 'daily', cleanDaily);
    const { updated: _u, ...v } = dl;
    const on = form.get('a_on') === '1';
    await writeSetting(db, 'daily', { ...v, auto: { on, ...p, n } });
    if (on) void autoFillDaily(db);
    return back('/daily?tab=ayarlar', on ? `Otomatik üretim açık: boş günler ${AHEAD} gün kala ${TIER_NAMES[p.tier]} · hakem ${botName(p.bot)} · ${multWord(p.mult)} · bölüm ${n} ile üretilecek.` : 'Otomatik üretim kapalı: hiçbir gün kendiliğinden üretilmeyecek.');
  }

  if (path === '/daily/list') {
    const [tiers, bots, mults, ns] = ['l_tier', 'l_bot', 'l_mult', 'l_n'].map((k) => form.getAll(k));
    if (!tiers.length || tiers.length > LIST_MAX || [bots, mults, ns].some((a) => a.length !== tiers.length)) return back('/daily?tab=liste', `Liste gönderilmedi: 1–${LIST_MAX} satır olmalı.`);
    const list = [];
    for (let i = 0; i < tiers.length; i++) {
      const p = pickOf(new URLSearchParams({ tier: tiers[i], bot: bots[i], mult: mults[i] }));
      const n = Number(ns[i]);
      if (!p || !Number.isInteger(n) || n < LIM.n[0] || n > LIM.n[1]) return back('/daily?tab=liste', `Liste gönderilmedi: ${i + 1}. satır geçersiz.`);
      list.push({ ...p, n });
    }
    const start = form.get('start');
    const r = await placeList(db, list, isDay(start) ? start : null, form.get('over') === '1');
    return back(`/daily?m=${r.first.slice(0, 7)}`, `${r.placed} gün sıraya eklendi: ${fmt.day(r.first)} – ${fmt.day(r.last)}. Üretim arka planda sürüyor.`);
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
    if (!p || !Number.isInteger(n) || n < LIM.n[0] || n > LIM.n[1]) return back(at, 'Kaydedilmedi: zorluk ayarı geçersiz.');
    await queueDay(db, day, { ...p, n }, title);
    clearDailyCache();
    void runDaily(db);
    return back(at, `${dayTitle(day)} sıraya eklendi: ${TIER_NAMES[p.tier]} · hakem ${botName(p.bot)} · ${multWord(p.mult)} · bölüm ${n}. Üretim sürüyor.`);
  }
  return null;
}
