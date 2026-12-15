// Daily streak and the daily puzzle (1.2.0): settings ("Seri ve bulmaca" page) and the puzzle calendar
// ("Günün bulmacası" page). Contract with the game: docs/SERI-BULMACA.md.
//   - Settings live in app_settings ('streak', 'daily'); every number the game uses comes from here.
//   - One puzzle per calendar day (daily_puzzles), made in the background by the level worker with a
//     tier, a judge bot and a multiplier, like the city levels. Players never wait for generation.
//   - /levels.json carries {streak, daily}: kept for a minute, cleared by any change here.
//   - A day is locked once it may have reached a device (inside the window and made) or is past.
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
  packed JSONB,                  -- null: waiting to be made
  info JSONB,                    -- generation result: wr, band, inBand, bots, counts, salt
  title JSONB,                   -- optional {"tr": "Kış sabahı", "en": "Winter morning", ...}
  auto BOOLEAN NOT NULL DEFAULT false, -- filled in by itself (an empty day)
  ver INTEGER NOT NULL DEFAULT 1,      -- bumped by every change: a generation for an older ver is dropped
  updated BIGINT NOT NULL
);`;

const now = () => Math.floor(Date.now() / 1000);
const ITEM_KINDS = [['coins', 'Jeton'], ['crane', 'Vinç'], ['sorter', 'Ayırıcı'], ['dock', 'Rampa']];
const KIND_TR = Object.fromEntries(ITEM_KINDS);
const CHEST_NAMES = ['Bronz', 'Gümüş', 'Altın'];
const CLEAN_CHOICES = [1, 1.5, 2, 2.5, 3];
/** Level number a puzzle is made as: past every mechanic's introduction (the challenge uses 201 on). */
export const DAILY_N = 250;
/** Days sent to the game: UTC yesterday … UTC today + AHEAD (covers every time zone, and AHEAD days offline). */
export const AHEAD = 2;
/** Empty days from UTC yesterday up to this many days ahead are filled in by themselves. */
const AUTO_DAYS = 14;

// ---------------------------------------------------------------- settings

/** The design's first values (BulAyar); the game has the same built in. */
export const STREAK_DEFAULTS = {
  tickets: [{ k: 'coins', n: 30 }, { k: 'coins', n: 40 }, { k: 'coins', n: 60 }, { k: 'crane', n: 1 }, { k: 'coins', n: 80 }, { k: 'sorter', n: 1 }],
  ticketAd: true,
  chestAd: true,
  chests: [
    { from: 1, coins: 150, crane: 1, sorter: 0, dock: 0 },
    { from: 2, coins: 250, crane: 1, sorter: 1, dock: 0 },
    { from: 3, coins: 400, crane: 1, sorter: 1, dock: 1 },
  ],
  save: { price: 400, coin: true, ad: true },
};
export const DAILY_DEFAULTS = { on: true, from: 10, at: 0, reward: 200, clean: 2, auto: { tier: 'normal', bot: 'b3', mult: 1 } };
const LIM = { coins: [1, 100_000], item: [1, 99], chestCoins: [0, 100_000], chestItem: [0, 99], week: [1, 52], price: [0, 100_000], from: [1, 5000], reward: [0, 100_000] };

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
  return { tickets, ticketAd: bool(o.ticketAd, D.ticketAd), chestAd: bool(o.chestAd, D.chestAd), chests, save: { price: intIn(s.price, LIM.price, D.save.price), coin: bool(s.coin, D.save.coin), ad: bool(s.ad, D.save.ad) } };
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
    auto: { tier, bot, mult: Number.isFinite(a.mult) && a.mult >= MULT_MIN && a.mult <= MULT_MAX ? a.mult : D.auto.mult },
  };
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
/**
 * Can this day still be changed? Not when it is past the window's start (players may have played it),
 * nor once it is made and inside the window (it may be on devices already).
 */
function lockedDay(day, made) {
  const [first, last] = windowNow();
  return day < first || (made && day <= last);
}
const label = (r) => `${TIER_NAMES[r.tier] ?? r.tier} · ${({ b0: 'B0', b3: 'B3', h10: 'H10' })[r.bot] ?? r.bot} ×${Number(r.mult)}`;

// ---------------------------------------------------------------- for the game (/levels.json)

let gameCache = null; // {streak, daily, until, day}
export function clearDailyCache() {
  gameCache = null;
}

async function gameData(db) {
  const t = now();
  const today = utcDay();
  if (gameCache && gameCache.until > t && gameCache.day === today) return gameCache;
  const [st, dl] = await Promise.all([readSetting(db, 'streak', cleanStreak), readSetting(db, 'daily', cleanDaily)]);
  const { updated: _u, ...streak } = st;
  let days = [];
  if (dl.on) {
    const [first, last] = windowNow();
    const rows = (await db.query('SELECT day, n, packed, title FROM daily_puzzles WHERE day BETWEEN $1 AND $2 AND packed IS NOT NULL ORDER BY day', [first, last])).rows;
    days = rows.map((r) => ({ id: dayId(r.day), date: r.day, n: r.n, level: r.packed, ...(r.title && Object.keys(r.title).length ? { title: r.title } : {}) }));
  }
  const daily = { on: dl.on, from: dl.from, at: dl.at, reward: dl.reward, clean: dl.clean };
  // Kept a minute, and never past UTC midnight (the window moves then).
  const midnight = Math.floor(Date.parse(`${utcDay(1)}T00:00:00Z`) / 1000);
  gameCache = { streak, daily, days, day: today, until: Math.min(t + 60, midnight) };
  return gameCache;
}

/** {streak, daily} for /levels.json; `dpf` (first day the device lacks) leaves out the days it has. */
export async function dailyForGame(db, url) {
  const g = await gameData(db);
  const dpf = url.searchParams.get('dpf');
  const days = isDay(dpf) ? g.days.filter((d) => d.date >= dpf) : g.days;
  return { streak: g.streak, daily: g.daily.on ? { ...g.daily, days } : { on: false } };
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
      const next = (await db.query('SELECT day, tier, bot, mult, n, ver FROM daily_puzzles WHERE packed IS NULL AND day >= $1 ORDER BY day LIMIT 1', [utcDay(-1)])).rows[0];
      if (!next) break;
      current = next.day;
      const mult = Number(next.mult);
      const salt = dayId(next.day) % 1_000_000 + Math.floor(Math.random() * 1e6);
      const r = await work('generate', { n: next.n, salt, bot: next.bot, tier: next.tier, target: bandFor(next.tier, mult) });
      const { packed, ...info } = r;
      // Changed while it was being made: that newer request gets its own turn.
      const done = await db.query('UPDATE daily_puzzles SET packed = $1, info = $2, updated = $3 WHERE day = $4 AND ver = $5 AND packed IS NULL', [JSON.stringify(packed), JSON.stringify({ ...info, salt, at: now() }), now(), next.day, next.ver]);
      if (done.rowCount) clearDailyCache();
    }
  } catch (e) {
    lastError = String(e?.message ?? e);
  } finally {
    running = false;
    current = null;
  }
}

/** Fills empty days (UTC yesterday … +AUTO_DAYS) with the automatic setting, then makes them. */
export async function autoFillDaily(db) {
  const dl = await readSetting(db, 'daily', cleanDaily);
  if (dl.on) {
    const days = Array.from({ length: AUTO_DAYS + 2 }, (_, k) => utcDay(k - 1));
    await db.query(`INSERT INTO daily_puzzles (day, tier, bot, mult, n, auto, updated)
      SELECT d, $2, $3, $4, $5, true, $6 FROM unnest($1::text[]) AS d ON CONFLICT (day) DO NOTHING`, [days, dl.auto.tier, dl.auto.bot, dl.auto.mult, DAILY_N, now()]);
  }
  void runDaily(db);
}

/** Puts days in the queue with these settings; locked days are left alone. Returns {queued, kept}. */
async function queueDays(db, days, { tier, bot, mult, title }, overwrite) {
  const have = new Map((await db.query('SELECT day, packed IS NOT NULL AS made, auto FROM daily_puzzles WHERE day = ANY($1::text[])', [days])).rows.map((r) => [r.day, r]));
  let queued = 0, kept = 0;
  for (const day of days) {
    const h = have.get(day);
    if (lockedDay(day, !!h?.made) || (h && !h.auto && !overwrite)) { kept++; continue; }
    await db.query(`INSERT INTO daily_puzzles (day, tier, bot, mult, n, title, auto, updated) VALUES ($1, $2, $3, $4, $5, $6, false, $7)
      ON CONFLICT (day) DO UPDATE SET tier = EXCLUDED.tier, bot = EXCLUDED.bot, mult = EXCLUDED.mult, n = EXCLUDED.n,
        title = COALESCE(EXCLUDED.title, daily_puzzles.title), auto = false, packed = NULL, info = NULL, ver = daily_puzzles.ver + 1, updated = EXCLUDED.updated`,
    [day, tier, bot, mult, DAILY_N, title ? JSON.stringify(title) : null, now()]);
    queued++;
  }
  clearDailyCache();
  void runDaily(db);
  return { queued, kept };
}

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
      COUNT(*) FILTER (WHERE name = 'dp' AND data->>'act' = 'win' AND data->>'clean' IN ('1', 'true')) AS dp_clean,
      COUNT(*) FILTER (WHERE name = 'record') AS records
    FROM events WHERE name IN ('streak', 'dp', 'record') AND ts > $1`, [now() - WEEK])).rows[0];
  const n = (k) => Number(r[k] ?? 0);
  const pctOf = (a, b) => (b ? `%${Math.round((100 * a) / b)}` : '–');
  return `<h2>Son 7 gün</h2><div class="cards">${[
    ['Seriye sayılan oyuncu', n('counted')], ['En uzun seri', r.top ?? '–'], ['Alınan bilet / sandık', `${n('claims')} (${n('claims2')} reklamla 2 kat)`],
    ['Kurtarma: reklam / jeton', `${n('save_ad')} / ${n('save_coin')}`], ['Bozulan seri', n('breaks')],
    ['Bulmacayı açan oyuncu', n('dp_start')], ['Çözen oyuncu', `${n('dp_win')} (${pctOf(n('dp_win'), n('dp_start'))})`], ['Yardımsız çözüm', n('dp_clean')], ['Yeni rekor', n('records')],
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

/** GET /daily: the puzzle calendar (?m=YYYY-MM), a day's form (?d=YYYY-MM-DD), bulk fill. */
export async function dailyPage(db, url) {
  const today = utcDay();
  const [first, last] = windowNow();
  const sel = isDay(url.searchParams.get('d')) ? url.searchParams.get('d') : null;
  const m = /^\d{4}-\d{2}$/.test(url.searchParams.get('m') ?? '') ? url.searchParams.get('m') : (sel ?? today).slice(0, 7);
  const mStart = `${m}-01`;
  const mEnd = addDays(addDays(mStart, 32).slice(0, 7) + '-01', -1);
  const [rows, dl, rate, sum, waiting] = await Promise.all([
    db.query('SELECT day, tier, bot, mult, n, packed IS NOT NULL AS made, info, title, auto FROM daily_puzzles WHERE day BETWEEN $1 AND $2 ORDER BY day', [mStart, mEnd]),
    readSetting(db, 'daily', cleanDaily),
    solvedBetween(db, mStart, mEnd < today ? mEnd : today),
    summary(db),
    db.query('SELECT COUNT(*) AS n FROM daily_puzzles WHERE packed IS NULL AND day >= $1', [first]),
  ]);
  const byDay = new Map(rows.rows.map((r) => [r.day, r]));
  const pad = (new Date(`${mStart}T00:00:00Z`).getUTCDay() + 6) % 7;
  const cells = [];
  for (let k = 0; k < pad; k++) cells.push('<span class="c out"></span>');
  for (let day = mStart; day <= mEnd; day = addDays(day, 1)) {
    const r = byDay.get(day);
    const st = rate.get(String(dayId(day)));
    const solved = st && st.s ? `%${Math.round((100 * st.w) / st.s)} çözdü` : '';
    let cls = 'c', txt;
    if (day < today) { cls += ' past'; txt = r ? `${solved || '–'}<em>${esc(label(r))}</em>` : '<em>bulmaca yoktu</em>'; }
    else if (!r) { cls += ' empty'; txt = 'boş'; }
    else if (!r.made) { cls += ' wait'; txt = `${running && current === day ? 'üretiliyor…' : 'sırada'}<em>${esc(label(r))}</em>`; }
    else { cls += r.info?.inBand === false ? ' miss' : ' made'; txt = `${day === today ? `yayında${solved ? ` · ${solved.replace(' çözdü', '')}` : ''}` : `${r.info?.inBand === false ? '✗' : '✓'} ${esc(label(r))}`}${r.auto ? '<em>otomatik</em>' : ''}`; }
    if (day === today) cls += ' today';
    if (day === sel) cls += ' sel';
    cells.push(`<a class="${cls}" href="/daily?m=${m}&d=${day}#gun"><b>${Number(day.slice(8))}</b>${txt}</a>`);
  }
  const prevM = addDays(mStart, -1).slice(0, 7), nextM = addDays(mEnd, 1).slice(0, 7);
  const [y, mo] = m.split('-').map(Number);
  const busy = running || Number(waiting.rows[0].n) > 0;

  // The selected day's form.
  let dayForm = '';
  if (sel) {
    const r = byDay.get(sel) ?? (await db.query('SELECT day, tier, bot, mult, n, packed IS NOT NULL AS made, info, title, auto FROM daily_puzzles WHERE day = $1', [sel])).rows[0];
    const locked = lockedDay(sel, !!r?.made);
    const cur = r ? { tier: r.tier, bot: r.bot, mult: Number(r.mult) } : dl.auto;
    const st = rate.get(String(dayId(sel)));
    const state = !r ? '<span class="tag">boş</span>' : !r.made ? '<span class="tag yellow">sırada</span>' : locked ? '<span class="tag green">yayında</span>' : '<span class="tag">hazır</span>';
    dayForm = `<form id="gun" method="post" action="/daily/day" class="panel setcard"><input type="hidden" name="d" value="${sel}">
      <div class="card-h"><h2>${esc(dayTitle(sel))} ${state}${r?.auto ? ' <span class="tag">otomatik</span>' : ''}</h2>${r?.made ? `<a class="btn" href="/play/play.html?lv=${r.n}&src=${encodeURIComponent(`dp:${sel}`)}">▶ Önizle</a>` : ''}</div>
      ${locked ? `<p class="muted small" style="padding:0 20px">${sel < first ? 'Geçmiş gün: değişmez.' : 'Bu gün oyunculara gönderiliyor (pencere: dün – 2 gün sonrası); değişmez.'}${st && st.s ? ` ${st.s} oyuncu açtı, ${st.w} çözdü.` : ''}</p>` : ''}
      <div class="setrow"><div><b>Zorluk ve hakem</b><span>Şehirler sayfasındaki gibi: hakem bot bu aralıkta kazanana kadar yeni düzen denenir.</span></div>
        <div class="nctl"${locked ? ' style="pointer-events:none;opacity:.55"' : ''}>${pickers('', cur)}</div></div>
      ${r?.info ? `<div class="setrow"><div><b>Son üretim</b><span>${resultText(r.info, r.bot)} · ${r.info.carts} araç, ${r.info.bags} valiz, ${r.info.colors} renk</span></div></div>` : ''}
      <div class="setrow"><div><b>Başlık (11 dil, isteğe bağlı)</b><span>Çoğu gün boş kalır. Boş diller İngilizceyi kullanır.</span>
        <details><summary class="small">Başlığı ${r?.title && Object.keys(r.title).length ? 'düzenle' : 'ekle'}</summary><div class="langgrid">${LANGS.map((l) => `<label>${LANG_TR[l]}<input name="t_${l}" value="${esc(r?.title?.[l] ?? '')}" maxlength="40" ${locked ? 'disabled' : ''}></label>`).join('')}</div></details></div></div>
      <div class="setfoot"><span class="muted small">Ödül ayarlardan: ${dl.reward} jeton, yardımsız ×${dl.clean}.</span>
        ${locked ? '' : `<span>${r?.made ? '<button name="do" value="title">Yalnızca başlığı kaydet</button> ' : ''}<button class="primary" name="do" value="gen" ${r?.made ? 'data-confirm="Bu günün bulmacası yeniden üretilsin mi? Şimdiki düzen silinir."' : ''}>${r?.made ? 'YENİDEN ÜRET' : 'BOT İLE ÜRET'}</button></span>`}</div>
    </form>`;
  }

  const body = `${CSS}<div class="top"><div><h1>Günün bulmacası</h1><p class="muted" style="margin:0">Herkes aynı gün aynı bulmacayı oynar (kendi yerel gününde). Üretim arka planda yapılır; oyuncu hiçbir zaman beklemez. Bugün (UTC) ${today}; oyunlara giden pencere ${first} – ${last}.</p></div>
      <a class="btn" href="/streak">Seri ve bulmaca ayarları</a></div>
    ${dl.on ? '' : '<p class="flash">Günün bulmacası ayarlardan kapalı: oyunculara gönderilmiyor, boş günler doldurulmuyor.</p>'}
    ${busy ? `<p class="flash" data-dprogress>Bulmaca üretimi sürüyor: ${waiting.rows[0].n} gün sırada${current ? ` (şu an ${current})` : ''}. Sayfa kendiliğinden yenilenir.${lastError ? ` Son hata: ${esc(lastError)}` : ''}</p>` : lastError ? `<p class="flash">Son üretim hatası: ${esc(lastError)}</p>` : ''}
    <div class="panel"><div class="card-h"><h2>${MONTHS[mo - 1]} ${y}</h2><span class="row"><a class="btn" href="/daily?m=${prevM}">←</a><a class="btn" href="/daily">Bugün</a><a class="btn" href="/daily?m=${nextM}">→</a></span></div>
      <div class="legend"><span><i></i>bugün</span><span>✓ hazır (zorluk · bot ×çarpan)</span><span>sırada: üretilecek</span><span>boş: otomatik doldurulur</span><span>geçmiş günlerde: çözen oyuncu oranı</span></div>
      <div class="cal">${['PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT', 'PAZ'].map((d) => `<span class="hd">${d}</span>`).join('')}${cells.join('')}</div></div>
    ${dayForm}
    <div class="grid2" style="margin-top:12px">
      <form method="post" action="/daily/bulk" class="panel"><h2>Toplu doldur</h2><p class="muted small">Şehirler sayfasındaki gibi: aralık, zorluk, hakem bot, çarpan. Yayındaki ve geçmiş günler değişmez.</p>
        <div class="row"><label>İlk gün<input type="date" name="from" value="${addDays(last, 1)}" min="${first}" required></label><label>Son gün<input type="date" name="to" value="${addDays(last, 7)}" min="${first}" required></label></div>
        <div class="row" style="margin-top:10px">${pickers('b_', dl.auto)}</div>
        <label class="row" style="margin-top:10px;align-items:center;flex-direction:row;gap:8px"><input type="checkbox" name="over" value="1" style="width:auto;min-height:0"> Dolu günlerin üzerine yaz</label>
        <div class="row" style="margin-top:12px"><button class="primary">SIRAYA EKLE</button></div></form>
      <form method="post" action="/daily/auto" class="panel"><h2>Boş günler</h2><p class="muted small">Elle doldurulmamış günler bu ayarla, ${AUTO_DAYS} gün ilerisine kadar kendiliğinden üretilir. Değiştirmek yalnızca bundan sonra doldurulacak günleri etkiler.</p>
        <div class="row">${pickers('a_', dl.auto)}</div>
        <div class="row" style="margin-top:12px"><button>Kaydet</button></div></form>
    </div>
    ${sum}`;
  return page('/daily', 'Günün bulmacası', body + BAND_SCRIPT, { flash: url.searchParams.get('msg') ?? '' });
}

/** GET /streak: every number of the streak and the puzzle (BulAyar). */
export async function streakPage(db, url) {
  const [st, dl, sum] = await Promise.all([readSetting(db, 'streak', cleanStreak), readSetting(db, 'daily', cleanDaily), summary(db)]);
  const seg = (name, on, aria) => `<div class="seg" role="radiogroup" aria-label="${aria}"><label><input type="radio" name="${name}" value="1" ${on ? 'checked' : ''}><span>Açık</span></label><label><input type="radio" name="${name}" value="0" ${on ? '' : 'checked'}><span>Kapalı</span></label></div>`;
  const kindSel = (i, k) => `<select name="tk_${i}">${ITEM_KINDS.map(([v, l]) => `<option value="${v}" ${v === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const weekSel = (i, w) => `<select name="cw_${i}">${Array.from({ length: 8 }, (_, k) => k + 1).map((x) => `<option value="${x}" ${x === w ? 'selected' : ''}>${x}. hafta${i === 2 ? ' +' : ''}</option>`).join('')}</select>`;
  const hours = Array.from({ length: 24 }, (_, h) => `<option value="${h * 60}" ${h * 60 === dl.at ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('');
  const body = `${CSS}<div class="top"><div><h1>Seri ve bulmaca ayarları</h1><p class="muted" style="margin:0">Günlük ödül, sandık, kurtarma, günün bulmacası. Oyuncuya bir sonraki açılışta ulaşır. Oyunda sabit değer yok; panel ulaşılamazsa yalnızca varsayılanlar (bu ekrandaki ilk değerler) kullanılır.</p></div>
      <a class="btn" href="/daily">Günün bulmacası takvimi</a></div>
    <form method="post" action="/streak/save" class="panel setcard">
      <div class="card-h"><h2>Günlük ödül biletleri</h2></div>
      <div class="setrow" style="display:block"><div class="tix">${st.tickets.map((t, i) => `<label>${i + 1}. gün<span class="row" style="gap:6px">${kindSel(i, t.k)}<input type="number" name="tn_${i}" value="${t.n}" min="1" max="100000" style="width:90px"></span></label>`).join('')}</div></div>
      <div class="setrow"><div><b>Bileti reklamla 2 katı al</b></div>${seg('ticketAd', st.ticketAd, 'Bilet reklamla 2 kat')}</div>
      <div class="setrow"><div><b>Sandığı reklamla 2 katı al</b></div>${seg('chestAd', st.chestAd, 'Sandık reklamla 2 kat')}</div>
      <div class="card-h" style="padding-top:22px"><h2>7. gün sandığı</h2><span class="muted small">Seri haftası floor((gün−1)/7)+1. Altından sonra hep altın: büyümez.</span></div>
      <div class="setrow" style="display:block"><div class="scroll flat"><table class="chest"><thead><tr><th>Kademe</th><th>Hangi hafta</th><th>Jeton</th><th>Vinç</th><th>Ayırıcı</th><th>Rampa</th></tr></thead><tbody>${st.chests.map((c, i) => `<tr><td><b>${CHEST_NAMES[i]}</b></td><td>${i === 0 ? '<input type="hidden" name="cw_0" value="1">1. hafta' : weekSel(i, c.from)}</td>${['coins', 'crane', 'sorter', 'dock'].map((k) => `<td><input type="number" name="c${k}_${i}" value="${c[k]}" min="0" max="${k === 'coins' ? 100000 : 99}"></td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
      <div class="card-h" style="padding-top:22px"><h2>Seriyi kurtarma</h2><span class="muted small">Kurtarma yalnızca 1 gün kaçırınca çıkar.</span></div>
      <div class="setrow"><div><b>Kurtarma fiyatı</b><span>Jetonla kurtarmanın bedeli.</span></div><div class="unit"><input type="number" name="price" value="${st.save.price}" min="0" max="100000"><em>jeton</em></div></div>
      <div class="setrow"><div><b>Jetonla kurtarma</b></div>${seg('saveCoin', st.save.coin, 'Jetonla kurtarma')}</div>
      <div class="setrow"><div><b>Reklamla kurtarma</b><span>Biri kapalıyken sayfada yalnızca diğer düğme kalır; ikisi de kapalıysa sayfa çıkmaz, seri sıfırlanır.</span></div>${seg('saveAd', st.save.ad, 'Reklamla kurtarma')}</div>
      <div class="card-h" style="padding-top:22px"><h2>Günün bulmacası</h2></div>
      <div class="setrow"><div><b>Günün bulmacası</b><span>Kapalıyken oyunculara gönderilmez, boş günler doldurulmaz.</span></div>${seg('dailyOn', dl.on, 'Günün bulmacası')}</div>
      <div class="setrow"><div><b>Ödül</b></div><div class="unit"><input type="number" name="reward" value="${dl.reward}" min="0" max="100000"><em>jeton</em></div></div>
      <div class="setrow"><div><b>Yardımsız çarpanı</b><span>Joker ve devam kullanmadan çözünce ödül bu kadar katlanır.</span></div><select name="clean">${CLEAN_CHOICES.map((c) => `<option value="${c}" ${c === dl.clean ? 'selected' : ''}>×${c}</option>`).join('')}</select></div>
      <div class="setrow"><div><b>Açıldığı bölüm</b><span>Oyuncu bu bölümü kazandıktan sonra görür.</span></div><div class="unit"><input type="number" name="from" value="${dl.from}" min="1" max="5000"><em>'dan sonra</em></div></div>
      <div class="setrow"><div><b>Yeni bulmaca saati</b><span>Oyuncunun yerel saati.</span></div><select name="at">${hours}</select></div>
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
      clearDailyCache();
      return back('/streak', 'Varsayılan değerlere dönüldü.');
    }
    const n = (k) => (form.get(k) === null || form.get(k) === '' ? undefined : Number(form.get(k)));
    const raw = {
      tickets: Array.from({ length: 6 }, (_, i) => ({ k: form.get(`tk_${i}`), n: n(`tn_${i}`) })),
      ticketAd: form.get('ticketAd') === '1',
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
    if (bad.length) return back('/streak', `Kaydedilmedi, geçersiz değer: ${bad.join(', ')}.`);
    await writeSetting(db, 'streak', st);
    const { updated: _u, ...dlv } = dl;
    await writeSetting(db, 'daily', dlv);
    clearDailyCache();
    if (dl.on && !prev.on) void autoFillDaily(db);
    return back('/streak', 'Kaydedildi. Oyuncular bir sonraki açılışta görür.');
  }

  if (path === '/daily/auto') {
    const p = pickOf(form, 'a_');
    if (!p) return back('/daily', 'Ayar geçersiz.');
    const dl = await readSetting(db, 'daily', cleanDaily);
    const { updated: _u, ...v } = dl;
    await writeSetting(db, 'daily', { ...v, auto: p });
    return back('/daily', `Boş günler artık ${TIER_NAMES[p.tier]} · ${botById(p.bot).name} ×${p.mult} ile doldurulacak.`);
  }

  if (path === '/daily/bulk') {
    const p = pickOf(form, 'b_');
    const from = form.get('from'), to = form.get('to');
    if (!p || !isDay(from) || !isDay(to) || to < from) return back('/daily', 'Tarih aralığı ya da ayar geçersiz.');
    const days = [];
    for (let d = from; d <= to && days.length < 92; d = addDays(d, 1)) days.push(d);
    const r = await queueDays(db, days, p, form.get('over') === '1');
    return back(`/daily?m=${from.slice(0, 7)}`, `${r.queued} gün sıraya eklendi${r.kept ? `, ${r.kept} gün atlandı (yayında, geçmiş ya da dolu)` : ''}.`);
  }

  if (path === '/daily/day') {
    const day = form.get('d');
    if (!isDay(day)) return '/daily';
    const at = `/daily?m=${day.slice(0, 7)}&d=${day}`;
    const r = (await db.query('SELECT packed IS NOT NULL AS made FROM daily_puzzles WHERE day = $1', [day])).rows[0];
    if (lockedDay(day, !!r?.made)) return back(at, 'Bu gün değişmez (yayında ya da geçmiş).');
    const title = titleOf(form);
    if (form.get('do') === 'title') {
      await db.query('UPDATE daily_puzzles SET title = $1, updated = $2 WHERE day = $3', [title ? JSON.stringify(title) : null, now(), day]);
      clearDailyCache();
      return back(at, 'Başlık kaydedildi.');
    }
    const p = pickOf(form);
    if (!p) return back(at, 'Ayar geçersiz.');
    await queueDays(db, [day], { ...p, title }, true);
    if (!title) await db.query('UPDATE daily_puzzles SET title = NULL WHERE day = $1', [day]);
    return back(at, `${dayTitle(day)} sıraya eklendi: ${TIER_NAMES[p.tier]} · ${botById(p.bot).name} ×${p.mult}.`);
  }
  return null;
}
