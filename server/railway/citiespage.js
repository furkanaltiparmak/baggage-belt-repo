// Cities: the plan of cities (each 10 to 100 levels; the last level of a city is its big
// departure) and, per group of ten levels, the bot that judges difficulty and the multiplier.
// The plan lives in city_plan; publishing a release copies it (level_releases.cities) so the game
// (1.1 and later) can draw cities from it. Levels open by number, as before.
import { BOTS, botById } from './core/bots.ts';
import { tierFor } from './core/tier.ts';
import { CITY_CODES, CITY_POOL, cityCodeFallback } from './citypool.js';
import { bandFor, MULT_FIT_SCRIPT, MULT_MAX, MULT_MIN, presetsFor, TIER_KEYS, TIER_NAMES } from './difficulty.js';
import { active, LANG_TR, LANGS, num, saveDraft, work } from './editor.js';
import { autoLangs, autoTag, keepAuto } from './autotr.js';
import { CARD_TOTAL, cardForName, cardName, cardOf, isCard, withRound } from './postcards.js';
import { CITIES } from './pages.js';
import { attention, badge, cards, dangerZone, esc, flashOf, fmt, header, numField, page, saveBar, setCard, settingRow, table, tabOf, tabs, toggle } from './ui.js';
import { botName, botShort, STATE } from './terms.js';

export const CITY_SCHEMA = `
CREATE TABLE IF NOT EXISTS city_plan (
  idx INTEGER PRIMARY KEY,      -- city number, 0-based, in play order
  len INTEGER NOT NULL,         -- levels in the city: 10, 20, … 100
  names TEXT,                   -- "tr|en|de|es|fr|it|pt|ru|ja|ko|zh"; null: the game's built-in name
  groups JSONB NOT NULL,        -- per ten levels: {"bot": "b3", "mult": {"easy": 1, …}}
  points BOOLEAN NOT NULL DEFAULT false,  -- Bagaj Puanı scaled by each group's multiplier
  updated BIGINT NOT NULL
);
ALTER TABLE level_releases ADD COLUMN IF NOT EXISTS cities JSONB;
-- Flight-board code per city ("IST 342"): 3 capital letters; null: from the city pool by name.
ALTER TABLE city_plan ADD COLUMN IF NOT EXISTS code TEXT;
-- Postcard the stop shows (0–299, the game's card list); null: the card drawn for its name, else the stop
-- number. Sent as the third item of a release's cities ([len, names, card]); 1.2.0 and older read two.
ALTER TABLE city_plan ADD COLUMN IF NOT EXISTS card INTEGER;
-- The codes a release sends, one per city of its plan ("cities"); null in older releases.
ALTER TABLE level_releases ADD COLUMN IF NOT EXISTS codes JSONB;
-- Levels waiting to be generated (Duraklar page): kept in the database so a restart resumes them.
-- Cities opened by the automatic opening (Uyarılar shows the last days).
CREATE TABLE IF NOT EXISTS auto_open_log (
  id SERIAL PRIMARY KEY,
  ts BIGINT NOT NULL,
  city TEXT NOT NULL,
  lo INTEGER NOT NULL,
  hi INTEGER NOT NULL,
  version INTEGER,
  reason TEXT
);
CREATE TABLE IF NOT EXISTS gen_queue (
  lv INTEGER PRIMARY KEY,
  label TEXT NOT NULL,
  added BIGINT NOT NULL,
  done BOOLEAN NOT NULL DEFAULT false,
  inband BOOLEAN
);`;

/** The first five cities ship in the app: 20 levels each, as in version 1.0. */
const SHIPPED_CITIES = 5;
export const LENGTHS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

/**
 * Bag reward (Tug & Tag, 1.3.0): coins for completing a stop's bag (its tag and its postcard). Stored in
 * app_settings 'bag' as {reward}; sent in /levels.json as `bagReward`. Older apps ignore it.
 * The game also reads `shop.bagReward`; the panel sends only the top-level field.
 */
export const BAG_REWARD_DEFAULT = 150; // lowered from 300 (user decision, 21 Dec 2026); the game's own fallback is src/services/panel.ts BAG_REWARD_DEFAULT
export const BAG_REWARD_LIMITS = [0, 100000]; // the range the game accepts
export async function bagSetting(db) {
  const r = (await db.query("SELECT value, updated FROM app_settings WHERE key = 'bag'")).rows[0];
  const v = r?.value?.reward;
  return { reward: Number.isInteger(v) && v >= BAG_REWARD_LIMITS[0] && v <= BAG_REWARD_LIMITS[1] ? v : BAG_REWARD_DEFAULT, updated: r ? Number(r.updated) : 0 };
}
/** What the game gets: the coins for a completed bag. */
export const bagRewardForGame = async (db) => (await bagSetting(db)).reward;
const BUNDLED = 100;
const now = () => Math.floor(Date.now() / 1000);
const defGroup = () => ({ bot: 'b0', mult: { easy: 1, normal: 1, hard: 1, super: 1 } });

/** Levels a release may rebuild although they are open (one-time exception, set in app_settings 'rebuild'). */
export async function rebuildRange(db) {
  const r = await db.query("SELECT value FROM app_settings WHERE key = 'rebuild'");
  const v = r.rows[0]?.value;
  return v && Number.isInteger(v.from) && Number.isInteger(v.to) ? [v.from, v.to] : null;
}

/** The plan with start and end levels worked out. Missing shipped cities are filled in. */
export async function loadPlan(db) {
  let rows = (await db.query('SELECT idx, len, names, groups, points, code, card FROM city_plan ORDER BY idx')).rows;
  if (rows.length < SHIPPED_CITIES) {
    for (let i = rows.length; i < SHIPPED_CITIES; i++) {
      await db.query('INSERT INTO city_plan (idx, len, names, groups, points, updated) VALUES ($1, 20, NULL, $2, false, $3) ON CONFLICT (idx) DO NOTHING', [i, JSON.stringify([defGroup(), defGroup()]), now()]);
    }
    rows = (await db.query('SELECT idx, len, names, groups, points, code, card FROM city_plan ORDER BY idx')).rows;
  }
  let start = 1;
  return rows.map((r) => {
    const c = { idx: r.idx, len: r.len, names: r.names, groups: r.groups, points: r.points, start, end: start + r.len - 1 };
    c.name = (r.names ?? '').split('|')[0] || CITIES[r.idx % 40] || `Durak ${r.idx + 1}`;
    // Set by hand on the city's page, or the pool's code for its name.
    c.codeSet = r.code ?? null;
    c.code = r.code ?? codeFor(r.names, r.idx);
    // Postcard: chosen on the city's page, or the one drawn for its name (cardOf).
    c.cardSet = isCard(r.card) ? r.card : null;
    c.card = cardOf({ idx: r.idx, names: r.names, card: r.card });
    start += r.len;
    return c;
  });
}

/** City and ten-level group of level n (null past the plan). */
export function placeOf(plan, n) {
  const c = plan.find((x) => n >= x.start && n <= x.end);
  if (!c) return null;
  const gi = Math.floor((n - c.start) / 10);
  return { city: c, gi, group: c.groups[gi] ?? defGroup() };
}

/** Judge and win-rate band for level n (tier from the rhythm unless given). */
export function targetOf(plan, n, tier = tierFor(n)) {
  const p = placeOf(plan, n);
  const g = p?.group ?? defGroup();
  return { bot: g.bot, target: bandFor(tier, g.mult[tier] ?? 1), mult: g.mult[tier] ?? 1 };
}

/** What a release stores: [[len, names|null], …]. */
export const planSnapshot = (plan) => plan.map((c) => [c.len, c.names ?? null, c.card]);

// ---------------------------------------------------------------- flight-board codes

export const CODE_RE = /^[A-Z]{3}$/;
/** English name of a pool city by its Turkish name (for the fallback code). */
const poolEn = (tr) => CITY_POOL.find((n) => n.split('|')[0] === tr)?.split('|')[1];
/**
 * The code of a city from its names ("tr|en|…", or null for the game's built-in name of city idx):
 * the pool's IATA code for its Turkish name ("Londra 2" counts as Londra), else the first three
 * letters of its English name (cityCodeFallback, the same rule as the game).
 */
export function codeFor(names, idx) {
  const parts = String(names ?? '').split('|');
  const tr = (parts[0] || CITIES[idx % 40] || '').replace(/ \d+$/, '');
  return CITY_CODES[tr] ?? cityCodeFallback((parts[1] || poolEn(tr) || tr).replace(/ \d+$/, ''));
}
/** What a release stores in `codes` and the game gets: one code per city, in plan order. */
export const planCodes = (plan) => plan.map((c) => c.code);
/** The codes a release sends: its own list, or (older releases) worked out from its city names. */
export const releaseCodes = (a) => (a.cities ? (Array.isArray(a.codes) && a.codes.length === a.cities.length ? a.codes : a.cities.map(([, names], i) => codeFor(names, i))) : null);
/** Has the plan changed since the release (names, lengths or codes)? */
export const planUnpublished = (a, plan) => !!a.cities && (JSON.stringify(a.cities) !== JSON.stringify(planSnapshot(plan)) || JSON.stringify(releaseCodes(a)) !== JSON.stringify(planCodes(plan)));
/** A code typed on the panel: 3 letters A–Z (lower case accepted), '' for automatic, null when not valid. */
const cleanCode = (v) => {
  const x = String(v ?? '').trim().toUpperCase();
  return x === '' ? '' : CODE_RE.test(x) ? x : null;
};

/** City names keyed by group of 20 levels, for the 1.0 app (it counts cities as 20 levels each). */
export function legacyNames(plan) {
  const out = {};
  for (const c of plan) if (c.len === 20 && (c.start - 1) % 20 === 0 && c.names) out[String((c.start - 1) / 20)] = c.names;
  return out;
}

/** SQL factor for Bagaj Puanı: a group's multiplier for its tiers when the city's points tick is on. */
export function pointsFactorSql(plan) {
  const parts = [];
  for (const c of plan) {
    if (!c.points) continue;
    c.groups.forEach((g, gi) => {
      const a = c.start + gi * 10, b = Math.min(c.end, a + 9);
      for (const t of TIER_KEYS) {
        const m = Number(g.mult?.[t] ?? 1);
        if (m !== 1) parts.push(`WHEN lv BETWEEN ${a} AND ${b} AND tier = '${t}' THEN ${m}`);
      }
    });
  }
  return parts.length ? `(CASE ${parts.join(' ')} ELSE 1 END)` : '1';
}

/**
 * A free city name: the next one in CITY_POOL (most famous first, at most two in a row from one
 * country; see scripts/build-city-pool.mjs) that the plan does not use yet, or a second round
 * ("Londra 2") once every name is used.
 */
function autoName(plan) {
  const base = (x) => String(x ?? '').split('|')[0].replace(/ \d+$/, '').toLocaleLowerCase('tr-TR');
  const used = new Set(plan.map((c) => base(c.names ?? c.name)));
  const free = CITY_POOL.find((n) => !used.has(base(n)));
  if (free) return free;
  const k = plan.length;
  return CITY_POOL[k % CITY_POOL.length].split('|').map((x) => `${x} ${Math.floor(k / CITY_POOL.length) + 2}`).join('|');
}

// ---------------------------------------------------------------- background generation

let running = false;
/** "Durdur" was pressed: the level being made when it was pressed is not kept. */
let stopped = false;
let lastError = '';

/**
 * Progress of the generation queue, or null when nothing was queued:
 * {label, total, done, miss, lo, hi, running, pending, stopping, stopped, error, eta}.
 */
export async function queueState(db) {
  const r = (await db.query(`SELECT MIN(label) AS label, COUNT(*) AS total, COUNT(*) FILTER (WHERE done) AS done,
      COUNT(*) FILTER (WHERE done AND inband = false) AS miss, MIN(added) AS started, MIN(lv) AS lo, MAX(lv) AS hi FROM gen_queue`)).rows[0];
  if (!Number(r.total) && !running) return null;
  const q = { label: r.label ?? '', total: Number(r.total), done: Number(r.done), miss: Number(r.miss), started: Number(r.started) * 1000, lo: Number(r.lo), hi: Number(r.hi), running, stopped, error: lastError };
  q.pending = q.done < q.total;
  // Stopped while a level is still being made: the loop ends when that level is finished.
  q.stopping = running && !q.pending;
  q.eta = q.pending && q.done ? Math.ceil((((Date.now() - q.started) / q.done) * (q.total - q.done)) / 60000) : null;
  return q;
}
/** Synchronous view for other pages (is something being generated right now?). */
export const cityJob = () => ({ running });

/**
 * Works through the queue one level at a time, with each level's judge and band from the plan
 * as it is when the level's turn comes. Safe to call again: only one loop runs.
 */
export async function runQueue(db) {
  if (running) return;
  running = true;
  lastError = '';
  try {
    for (;;) {
      const next = (await db.query('SELECT lv, label FROM gen_queue WHERE NOT done ORDER BY lv LIMIT 1')).rows[0];
      if (!next) break;
      const plan = await loadPlan(db);
      const { bot, target, mult } = targetOf(plan, next.lv);
      const r = await work('generate', { n: next.lv, salt: 1 + Math.floor(Math.random() * 1e6), bot, target });
      // "Durdur" while this level was being made takes it off the queue: then it is not kept either.
      const still = (await db.query('SELECT 1 FROM gen_queue WHERE lv = $1 AND NOT done', [next.lv])).rows.length;
      if (!still) continue;
      if (r.solvable) await saveDraft(db, next.lv, r, `${next.label} · ${botName(bot)} ×${mult}`);
      await db.query('UPDATE gen_queue SET done = true, inband = $2 WHERE lv = $1', [next.lv, r.solvable ? r.inBand !== false : false]);
    }
  } catch (e) {
    lastError = String(e?.message ?? e);
  } finally {
    running = false;
  }
}

/** Replaces the queue with these levels and starts working on them. */
async function startLevels(db, label, levels) {
  await db.query('DELETE FROM gen_queue');
  stopped = false;
  const t = now();
  for (const n of levels) await db.query('INSERT INTO gen_queue (lv, label, added) VALUES ($1, $2, $3)', [n, label, t]);
  void runQueue(db);
}

// ---------------------------------------------------------------- page

/**
 * The generation box: progress, and its own Durdur / Devam et forms. It must never sit inside
 * another form (a form inside a form is dropped by the browser and its button sends the outer one).
 */
function progressBox(j, link = '', ci = null) {
  const hid = ci === null ? '' : `<input type="hidden" name="c" value="${ci}">`;
  const pct = j.total ? Math.round((100 * j.done) / j.total) : 100;
  const live = j.running ? 1 : 0;
  const head = j.label ? `<b>${esc(j.label)}</b> · ` : '';
  let text, btns = '', cls = '';
  if (j.stopping) {
    text = `${head}Durduruluyor: üzerinde çalışılan bölüm bitince duracak (en çok birkaç dakika). O bölüm de taslağa konmaz.`;
  } else if (j.pending && j.running) {
    text = `${head}Üretiliyor: <b data-count>${j.done} / ${j.total}</b> bölüm<span data-eta>${j.eta ? ` · kalan yaklaşık ${j.eta} dk` : ''}</span>`;
    btns = '<form method="post" action="/cities/stop" class="inline">${hid}<button>Durdur</button></form>';
  } else if (j.pending) {
    text = `${head}Yarıda kaldı: <b>${j.done} / ${j.total}</b> bölüm${j.error ? ` (${esc(j.error)})` : ''}`;
    btns = '<form method="post" action="/cities/resume" class="inline">${hid}<button class="primary">Kaldığı yerden devam et</button></form><form method="post" action="/cities/stop" class="inline">${hid}<button>Vazgeç</button></form>';
  } else {
    cls = 'done';
    text = `${head}${j.stopped ? 'Durduruldu' : 'Bitti'}: <b>${j.done} bölüm taslakta</b>${j.miss ? ` · ${j.miss} tanesi hedefin dışında (en yakını alındı)` : ''}. Sıradaki adım: yayınla.`;
    btns = `${j.done ? '<a class="btn primary" href="/releases">Yayınlar\'a git</a>' : ''}<form method="post" action="/cities/clear" class="inline">${hid}<button>Kapat</button></form>`;
  }
  return `<div class="gprog ${cls}" data-progress data-live="${live}" data-stopping="${j.stopping ? 1 : 0}"><div class="gbar"><i style="width:${pct}%"></i></div><div class="gtext"><span data-ptext>${text}</span>${link}${btns}</div></div>`;
}

const multLabel = (g) => {
  const v = TIER_KEYS.map((t) => g.mult?.[t] ?? 1);
  return v.every((x) => x === v[0]) ? `×${v[0]}` : `×${Math.min(...v)}–${Math.max(...v)}`;
};
const groupLabel = (g) => `${botShort(g.bot)} ${multLabel(g)}`;
const sameGroup = (x, y) => x.bot === y.bot && TIER_KEYS.every((t) => (x.mult?.[t] ?? 1) === (y.mult?.[t] ?? 1));
const uniform = (g) => TIER_KEYS.every((t) => (g.mult?.[t] ?? 1) === (g.mult?.easy ?? 1));

/** Can this ten-level group still be changed? Not once a level of it is open (unless rebuild covers it). */
const groupEditable = (c, gi, open, rb) => {
  const a = c.start + gi * 10, b = Math.min(c.end, a + 9);
  if (a > open) return true;
  return !!rb && a >= rb[0] && b <= rb[1];
};

const multOptions = (one, bot) => [...new Set([...presetsFor(bot), one])].sort((x, y) => x - y).map((p) => `<option value="${p}" ${p === one ? 'selected' : ''}>×${p}${p === 1 ? ' (normal)' : p < 1 ? ' (daha kolay)' : ' (daha zor)'}</option>`).join('');
const botOptions = (id) => /* judge list */ BOTS.map((x) => `<option value="${x.id}" ${x.id === id ? 'selected' : ''}>${esc(botName(x.id))}</option>`).join('');
const preview = (multOf) => TIER_KEYS.map((t) => {
  const [lo, hi] = bandFor(t, multOf(t));
  return `<span data-t="${t}">${TIER_NAMES[t]} <b>%${Math.round(lo * 100)}–${Math.round(hi * 100)}</b></span>`;
}).join('');

function groupRow(c, gi, g, editable, busy) {
  const a = c.start + gi * 10, b = Math.min(c.end, a + 9);
  const one = uniform(g) ? g.mult?.easy ?? 1 : 1;
  if (!editable) return `<div class="grow locked"><div class="ghead"><b>Bölüm ${a}–${b}</b><span class="tag green">açık · değişmez</span><span class="muted small">${esc(botName(g.bot))} ${multLabel(g)}</span></div></div>`;
  return `<div class="grow" data-g="${gi}">
    <div class="ghead"><b>Bölüm ${a}–${b}</b></div>
    <div class="gctl">
      <label>Hakem bot<select name="bot_${gi}" data-bot-for="mult_${gi}">${botOptions(g.bot)}</select></label>
      <label>Çarpan<select name="mult_${gi}">${multOptions(one, g.bot)}</select></label>
      <button name="do" value="gen_${gi}" class="gen" ${busy ? 'disabled' : ''} data-gen="${a}-${b}">Yalnız bu 10'u üret</button>
    </div>
    <details ${uniform(g) ? '' : 'open'}><summary class="small">Her zorluk türüne ayrı çarpan</summary>
      <input type="hidden" name="detail_${gi}" value="${uniform(g) ? '0' : '1'}">
      <div class="row" style="margin-top:8px">${TIER_KEYS.map((t) => `<label>${TIER_NAMES[t]}<input type="number" name="m_${gi}_${t}" step="0.05" min="${MULT_MIN}" max="${MULT_MAX}" value="${g.mult?.[t] ?? 1}" inputmode="decimal"></label>`).join('')}</div></details>
    <p class="gprev"><span class="muted">Hakem botun kazanma hedefi:</span> ${preview((t) => g.mult?.[t] ?? 1)}</p>
  </div>`;
}

/** One status tag for the list of cities. */
function statusTag(s, len, generating) {
  if (generating) return badge('yellow', 'üretiliyor');
  if (s.openN === len) return badge('green', 'oyunda');
  const parts = [];
  if (s.openN) parts.push(`${s.openN}/${len} oyunda`);
  if (s.dr) parts.push(`${s.dr} taslak`);
  if (parts.length) return badge('yellow', parts.join(' · '));
  if (s.pub === len) return badge('info', 'hazır', 'Yayınlandı; oyunculara henüz açılmadı');
  if (s.pub) return badge('yellow', `${s.pub}/${len} hazır`);
  return badge('red', 'üretilmedi');
}

/** One badge for a city's difficulty: normal, easier, harder or mixed (the detail in its title). */
function diffBadge(groups) {
  const ms = groups.flatMap((g) => TIER_KEYS.map((t) => g.mult?.[t] ?? 1));
  const kind = ms.every((m) => m === 1) ? ['', 'normal'] : ms.every((m) => m <= 1) ? ['info', 'daha kolay'] : ms.every((m) => m >= 1) ? ['yellow', 'daha zor'] : ['', 'karışık'];
  const detail = [...new Set(groups.map((g) => `${botName(g.bot)} ${multLabel(g)}`))].join(' · ');
  return badge(kind[0], kind[1], detail);
}

/** Status as a filter key (same order of checks as statusTag). */
function stateKey(s, len, generating) {
  if (generating) return 'gen';
  if (s.openN === len) return 'open';
  if (s.dr) return 'draft';
  if (s.pub === len) return 'pub';
  if (s.pub || s.openN) return 'partial';
  return 'none';
}

/** Steps of a city as small dots: produced, published, open (each done, partly done or not yet). */
function stepper(s, len) {
  const made = Math.min(len, s.pub + s.dr);
  const step = (label, n) => `<span class="cstep ${n >= len ? 'on' : n > 0 ? 'half' : ''}" title="${label}: ${n}/${len}"><i></i>${label}</span>`;
  return `<span class="csteps">${step('Üretildi', made)}${step('Hazır', s.pub)}${step('Oyunda', s.openN)}</span>`;
}

/**
 * Live progress, live target previews, the city-wide difficulty, the confirmation before making
 * published levels again, and no second submit (a double click must not start twice).
 */
const SCRIPT = `<script>(function(){
var box=document.querySelector('[data-progress][data-live="1"]');
if(box){var t=setInterval(function(){fetch('/cities/progress',{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(q){
  if(!q||!q.running||(q.stopping?'1':'0')!==box.dataset.stopping){clearInterval(t);location.reload();return}
  box.querySelector('.gbar i').style.width=(q.total?Math.round(100*q.done/q.total):100)+'%';
  var s=box.querySelector('[data-count]');if(s)s.textContent=q.done+' / '+q.total;
  var e=box.querySelector('[data-eta]');if(e)e.textContent=q.eta?' · kalan yaklaşık '+q.eta+' dk':'';
}).catch(function(){})},4000)}
var B={easy:.275,normal:.475,hard:.685,super:.86},H={easy:.075,normal:.075,hard:.065,super:.04},K=['easy','normal','hard','super'];
function band(t,m){var l=Math.min(.98,B[t]*m),w=1-l,h=Math.min(H[t],Math.max(.01,w*.5));return '%'+Math.round(Math.max(0,w-h)*100)+'–'+Math.round(Math.min(1,w+h)*100)}
document.querySelectorAll('.grow[data-g]').forEach(function(row){var gi=row.dataset.g,f=row.closest('form'),det=row.querySelector('details'),flag=row.querySelector('input[name=detail_'+gi+']'),sel=f.querySelector('[name=mult_'+gi+']');
  function m(t){if(flag.value==='1'){var v=parseFloat(f.querySelector('[name=m_'+gi+'_'+t+']').value);return isFinite(v)?v:1}return parseFloat(sel.value)||1}
  function upd(){K.forEach(function(t){row.querySelector('.gprev [data-t='+t+'] b').textContent=band(t,m(t))})}
  row.upd=upd;
  det.addEventListener('toggle',function(){flag.value=det.open?'1':'0';if(!det.open)K.forEach(function(t){f.querySelector('[name=m_'+gi+'_'+t+']').value=sel.value});upd()});
  sel.addEventListener('change',function(){K.forEach(function(t){f.querySelector('[name=m_'+gi+'_'+t+']').value=sel.value});upd()});
  row.querySelectorAll('input[type=number]').forEach(function(i){i.addEventListener('input',upd)});});
document.querySelectorAll('[data-all]').forEach(function(all){var f=all.closest('form'),bot=all.querySelector('[name=all_bot]'),mult=all.querySelector('[name=all_mult]'),split=f.querySelector('details[data-split]'),flag=f.querySelector('input[name=split]');
  function upd(){K.forEach(function(t){var e=all.querySelector('[data-t='+t+'] b');if(e)e.textContent=band(t,parseFloat(mult.value)||1)})}
  function push(){f.querySelectorAll('.grow[data-g]').forEach(function(row){var gi=row.dataset.g;var gb=f.querySelector('[name=bot_'+gi+']'),gm=f.querySelector('[name=mult_'+gi+']');gb.value=bot.value;if(window.bbFitMult)window.bbFitMult(gb,gm);gm.value=mult.value;
    K.forEach(function(t){f.querySelector('[name=m_'+gi+'_'+t+']').value=mult.value});var d=row.querySelector('details');d.open=false;row.querySelector('input[name=detail_'+gi+']').value='0';row.upd()});upd()}
  bot.addEventListener('change',push);mult.addEventListener('change',push);
  if(split)split.addEventListener('toggle',function(){flag.value=split.open?'1':'0';all.classList.toggle('off',split.open);if(!split.open)push()});
  upd();});
document.querySelectorAll('form').forEach(function(f){f.addEventListener('submit',function(ev){var b=ev.submitter;
  if(f.dataset.sent){ev.preventDefault();return}
  var msg=b&&b.dataset.confirm;
  if(msg){var c=f.querySelector('input[name=confirm]');if(c)c.value='1'}
  if(f.dataset.once!==undefined||b&&b.dataset.gen!==undefined||b&&b.value==='gen'){f.dataset.sent='1';setTimeout(function(){f.querySelectorAll('button').forEach(function(x){x.disabled=true})},0)}
})});
var fl=document.querySelector('[data-cfilter]');
if(fl){var F=function(k){return fl.querySelector('[data-f='+k+']')},rows=[].slice.call(document.querySelectorAll('table.clist tbody tr[data-name]')),none=document.querySelector('table.clist tr.noresult'),cnt=fl.querySelector('[data-fcount]');
  var KEY='bbCityFilter';try{var sv=JSON.parse(sessionStorage.getItem(KEY)||'{}');['q','state','bot','mult'].forEach(function(k){if(sv[k])F(k).value=sv[k]})}catch(e){}
  function run(){var q=F('q').value.trim().toLocaleLowerCase('tr-TR'),st=F('state').value,bot=F('bot').value,mu=F('mult').value,num=/^[0-9]+$/.test(q)?Number(q):null,shown=0;
    rows.forEach(function(r){var ok=true;
      if(num!==null)ok=num>=+r.dataset.start&&num<=+r.dataset.end;else if(q)ok=r.dataset.name.indexOf(q)>=0;
      if(ok&&st)ok=r.dataset.state.split(' ').indexOf(st)>=0;if(ok&&bot)ok=r.dataset.bot.split(' ').indexOf(bot)>=0;if(ok&&mu)ok=r.dataset.mult.split(' ').indexOf(mu)>=0;
      r.hidden=!ok;if(ok)shown++;
      var j=r.querySelector('.lvjump');if(num!==null&&ok){j.hidden=false;j.href='/editor?lv='+num;j.textContent='Bölüm '+num+' →'}else j.hidden=true});
    none.hidden=shown>0;cnt.textContent=shown===rows.length?rows.length+' durak':rows.length+' duraktan '+shown+' tanesi';
    try{sessionStorage.setItem(KEY,JSON.stringify({q:F('q').value,state:st,bot:bot,mult:mu}))}catch(e){}}
  fl.addEventListener('input',run);fl.addEventListener('change',run);run();}
document.querySelectorAll('[data-showbots]').forEach(function(c){c.addEventListener('change',function(){document.querySelector('.lvtable').classList.toggle('showbots',c.checked)})});
})();</script>${MULT_FIT_SCRIPT}`;

function codeForm(c) {
  return `<form method="post" action="/cities/code" class="row" style="align-items:flex-end"><input type="hidden" name="c" value="${c.idx}">
    <label>Uçuş kodu<input name="code" value="${esc(c.codeSet ?? '')}" placeholder="${esc(codeFor(c.names, c.idx))}" maxlength="3" size="5" pattern="[A-Za-z]{3}" autocomplete="off" style="text-transform:uppercase"></label>
    <button>Kodu kaydet</button><span class="muted small">Boş bırakılırsa addan otomatik: <b>${esc(codeFor(c.names, c.idx))}</b>.</span></form>`;
}

// The card picker: every postcard by number and name; the pictures load only when the list is opened.
let cardOptions = null;
const cardOpts = () => (cardOptions ??= Array.from({ length: CARD_TOTAL }, (_, i) => `<option value="${i}">${i + 1}. ${esc(cardName(i))}</option>`).join(''));
const cardImg = (i, w) => `<img src="/cards/svg/${i}.svg" width="${w}" height="${Math.round((w * 200) / 320)}" alt="" loading="lazy" style="border-radius:6px;background:#F4F1E8;padding:3px">`;
const CARD_PICK_JS = `<script>(function(){document.querySelectorAll('[data-cardpick]').forEach(function(f){var s=f.querySelector('select[name=card]'),pv=f.querySelector('[data-cardpv]'),nm=f.querySelector('[data-cardname]');
function show(){pv.src='/cards/svg/'+s.value+'.svg';nm.textContent=s.options[s.selectedIndex].text}
s.addEventListener('change',show);f.querySelectorAll('[data-card]').forEach(function(b){b.addEventListener('click',function(){s.value=b.getAttribute('data-card');show();f.querySelector('details.cardall').open=false})})})})();</script>`;

function nameForm(c, auto, plan = []) {
  const parts = (c.names ?? '').split('|');
  const also = plan.filter((x) => x.idx !== c.idx && x.card === c.card).map((x) => `${x.idx + 1}. durak (${x.name})`);
  const byName = c.names ? cardForName(parts[0]) : null;
  const note = byName !== null && c.card === byName ? 'Adın kendi çizimi (otomatik).' : c.cardSet !== null ? 'Elle seçildi.' : byName !== null ? 'Adın kendi çizimi (otomatik).' : c.names ? 'Bu ad için çizim yok: durak numarasının kartpostalı gösteriliyor, uygun olanı seç.' : 'Oyunun kendi adı ve çizimi.';
  const grid = Array.from({ length: CARD_TOTAL }, (_, i) => `<button type="button" class="cpick" data-card="${i}" title="${i + 1}. ${esc(cardName(i))}">${cardImg(i, 120)}<span class="small">${i + 1}. ${esc(cardName(i))}</span></button>`).join('');
  return `<form method="post" action="/cities/name" data-cardpick><input type="hidden" name="c" value="${c.idx}"><input type="hidden" name="card0" value="${c.card}">
    <div class="row">${LANGS.map((l, i) => `<label>${LANG_TR[l]}${autoTag(auto, l)}<input name="${l}" value="${esc(parts[i] ?? '')}" maxlength="40" dir="auto" ${i < 2 ? 'required' : ''}></label>`).join('')}</div>
    <div class="row" style="align-items:flex-start;gap:16px;margin-top:14px"><div>${cardImg(c.card, 200).replace('<img', '<img data-cardpv')}</div>
      <div style="flex:1;min-width:240px"><label>Kartpostal<select name="card" data-plain>${cardOpts().replace(`value="${c.card}"`, `value="${c.card}" selected`)}</select></label>
        <p class="muted small" style="margin:6px 0 0"><b data-cardname>${c.card + 1}. ${esc(cardName(c.card))}</b> · ${esc(note)}${also.length ? ` Bu çizim ${esc(also.join(', '))} için de kullanılıyor.` : ''}</p>
        <p class="muted small" style="margin:6px 0 0">Havuzdaki bir şehrin adını yazınca çizimi kendiliğinden gelir. Başka bir durağın çizimi seçilirse ada "2" eklenir.</p></div></div>
    <details class="cardall" style="margin-top:10px"><summary class="small">Bütün kartpostallar (resimli)</summary><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;margin-top:8px;max-height:420px;overflow:auto">${grid}</div></details>
    <style>.cpick{display:flex;flex-direction:column;gap:4px;align-items:flex-start;text-align:left;padding:6px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}.cpick:hover{border-color:var(--line2)}</style>
    <div class="row" style="margin-top:12px"><button class="primary">İsmi ve kartpostalı kaydet</button></div></form>${CARD_PICK_JS}`;
}

/** Everything a page needs about the cities: plan, release, drafts, players, queue. */
async function loadAll(db) {
  const [a, plan, rb] = await Promise.all([active(db), loadPlan(db), rebuildRange(db)]);
  const [drafts, reach, meta, j, auto, lastAuto] = await Promise.all([
    db.query('SELECT lv, info, note FROM level_drafts'),
    db.query(`SELECT lv, COUNT(DISTINCT pid) AS players FROM events WHERE name = 'level_start' AND lv IS NOT NULL GROUP BY lv`),
    db.query('SELECT lv, bot, bots FROM level_meta'),
    queueState(db),
    db.query("SELECT value FROM app_settings WHERE key = 'autoopen'"),
    db.query('SELECT * FROM auto_open_log ORDER BY ts DESC LIMIT 1'),
  ]);
  const draft = new Map(drafts.rows.map((r) => [r.lv, r]));
  const players = new Map(reach.rows.map((r) => [r.lv, Number(r.players)]));
  const published = (n) => !!a.levels[String(n)];
  const status = (c) => {
    const openN = Math.max(0, Math.min(c.len, a.open - c.start + 1));
    let dr = 0, pub = 0;
    for (let n = c.start; n <= c.end; n++) {
      if (draft.has(n)) dr++;
      if (published(n) || n <= BUNDLED) pub++;
    }
    return { openN, dr, pub };
  };
  const jobIn = (c) => !!j && (j.pending || j.running) && j.lo >= c.start && j.lo <= c.end;
  return { a, plan, rb, draft, players, published, status, j, jobIn, metaOf: new Map(meta.rows.map((r) => [r.lv, r])), autoOn: auto.rows[0]?.value?.on === true, lastAuto: lastAuto.rows[0] ?? null };
}

/**
 * What to do next for a city, as {text, html}: a button or link for the step that comes next
 * (make the levels, publish them, open them to players), or why nothing can be done yet.
 */
function nextStep(c, s, ctx, here = false) {
  const { a, j } = ctx;
  const cityLink = (label, cls = '') => `<a class="btn ${cls}" href="/groups?c=${c.idx}">${label}</a>`;
  if (ctx.jobIn(c)) return { key: 'gen', text: j.stopping ? 'Üretim duruyor…' : 'Bölümler üretiliyor…', html: here ? '' : cityLink('Göster') };
  if (s.openN === c.len) return { key: 'open', text: 'Oyunculara açık. Yapılacak bir şey yok.', html: '' };
  if (s.dr) return { key: 'publish', text: `${s.dr} bölüm taslakta, yayınlanmayı bekliyor.`, html: '<a class="btn primary" href="/releases">Yayınlar\'a git</a>' };
  if (s.pub < c.len) {
    const busy = j && (j.pending || j.running);
    return { key: 'make', text: `${c.len - s.pub} bölüm henüz üretilmedi.`, html: here ? '' : cityLink(busy ? 'Ayarla' : 'Üret', busy ? '' : 'primary') };
  }
  if (a.open < c.start - 1) return { key: 'wait', text: 'Hazır. Önceki durak açılınca açılabilir.', html: '' };
  return { key: 'ready', text: 'Bütün bölümler hazır. Oyunculara açılabilir.', html: `<form method="post" action="/groups/open" class="inline" data-once><input type="hidden" name="open" value="${c.end}"><input type="hidden" name="c" value="${c.idx}"><input type="hidden" name="note" value="${esc(c.name)} açıldı"><button class="primary" data-confirm="${esc(c.name)} oyunculara açılacak (${c.end}. bölüme kadar). Açılan bölümler bir daha kapanmaz. Devam edilsin mi?">Oyunculara aç</button></form>` };
}

export async function citiesPage(db, url) {
  const ctx = await loadAll(db);
  if (url.searchParams.get('new')) return newCityPage(ctx, url);
  const ci = url.searchParams.get('c');
  const c = ci !== null ? ctx.plan.find((x) => x.idx === Number(ci)) : null;
  if (c) return cityPage(db, { ...ctx, autoName: await autoLangs(db, `city:${c.idx}`) }, c, url);
  return listPage(ctx, url, await bagSetting(db));
}

function listPage(ctx, url, bag) {
  const { a, plan, rb, players, status, j } = ctx;
  const last = plan.at(-1);
  const pubCities = a.cities ?? null;
  const jc = j ? plan.find((x) => j.lo >= x.start && j.lo <= x.end) : null;
  const rows = plan.map((c) => {
    const s = status(c);
    const reached = Math.max(0, ...Array.from({ length: c.len }, (_, k) => players.get(c.start + k) ?? 0));
    return { ...c, s, reached, next: nextStep(c, s, ctx) };
  });
  const tab = tabOf(url, ['', 'ayarlar']);
  const cnt = (k) => rows.filter((r) => r.next.key === k).length;
  const head = header('Duraklar', 'Her durak üç adımdan geçer: üret → yayınla → oyunculara aç. Her satırın sonunda sıradaki adımın düğmesi var.', {
    actions: '<a class="btn primary" href="/groups?new=1">+ Yeni durak</a>', tabs: tabs('/groups', [['', 'Liste'], ['ayarlar', 'Ayarlar']], tab),
  });
  const statCards = cards([['Oyunculara açık son bölüm', fmt.num(a.open)], ['Plandaki son bölüm', fmt.num(last.end)], ['Bölüm yayını', a.v ? `v${a.v}` : 'yok']]);
  const lastAuto = ctx.lastAuto ? ` Son otomatik açma: ${esc(ctx.lastAuto.city)} (${ctx.lastAuto.lo}–${ctx.lastAuto.hi}), ${fmt.dateTime(Number(ctx.lastAuto.ts))}.` : '';
  let body;
  if (tab === 'ayarlar') {
    body = `${head}
    <form method="post" action="/cities/bag" data-savebar>${setCard('Çanta ödülü', settingRow({ label: 'Jeton', help: `Bir durağın çantası tamamlanınca (etiket ve kartpostal) verilen jeton. Tug & Tag (1.3.0) ve sonrası okur; eski sürümler yok sayar. ${bag.updated ? `Son değişiklik: ${fmt.dateTime(bag.updated)}.` : 'Henüz kaydedilmedi.'}`,
      def: `Varsayılan ${BAG_REWARD_DEFAULT}`, changed: bag.reward !== BAG_REWARD_DEFAULT,
      control: numField({ name: 'bagReward', value: bag.reward, unit: 'jeton', min: BAG_REWARD_LIMITS[0], max: BAG_REWARD_LIMITS[1], step: 1, required: true }) }))}
      ${saveBar({ note: 'Oyuncular bir sonraki açılışta alır.' })}<input type="hidden" name="tab" value="ayarlar"></form>
    <div class="panel setcard"><div class="card-h"><h2>Otomatik açma</h2>${ctx.autoOn ? badge('green', 'açık') : badge('', 'kapalı')}</div>
      ${settingRow({ label: 'Durum', help: `En ileri oyuncunun önünde yalnızca bir açık durak kaldığında, yayınlanmış ama kapalı sıradaki durak kendiliğinden oyunculara açılır ve Uyarılar'a yazılır. Kapalıyken yalnızca uyarı verilir. Henüz yayınlanmamış durak hiçbir zaman açılmaz.${lastAuto}`,
        control: `<form method="post" action="/cities/autoopen" class="inline"><input type="hidden" name="on" value="${ctx.autoOn ? '0' : '1'}"><span class="seg"><label><input type="radio" ${ctx.autoOn ? 'checked' : ''} onclick="event.preventDefault();${ctx.autoOn ? '' : 'this.form.lastElementChild.click()'}"><span>Açık</span></label><label><input type="radio" ${ctx.autoOn ? '' : 'checked'} onclick="event.preventDefault();${ctx.autoOn ? 'this.form.lastElementChild.click()' : ''}"><span>Kapalı</span></label></span>
          <button hidden ${ctx.autoOn ? 'data-confirm="Otomatik açma kapanacak: sıradaki durağı elle açman gerekecek." data-confirm-tone="calm" data-confirm-ok="Kapat"' : 'data-confirm="Koşul sağlanınca yayınlanmış sıradaki durak sen onaylamadan oyunculara açılır; açılan bölümler bir daha kapanmaz." data-confirm-word="AÇ" data-confirm-ok="Otomatik açmayı aç" data-confirm-title="Otomatik açma"'}>Kaydet</button></form>` })}
    </div>
    ${dangerZone(`<div style="padding:0 20px 18px">
      <b>Açık bölüm sınırı</b>
      <p class="muted small" style="margin:4px 0 10px">Normalde her durağın satırındaki "Oyunculara aç" düğmesi yeterli. 100. bölümden sonrası açılmadan önce panelde üretilip yayınlanmış olmalı. Oyunun 1.0 sürümü durakları 20'şer sayar; 1.1 yaygınlaşana kadar 100'den sonraki durakları 20 bölüm tutmak en sorunsuzu.</p>
      <form method="post" action="/groups/open" class="row" style="align-items:flex-end" data-once data-confirm="Açık bölüm sınırı {v}. bölüme çıkacak. Açılan bölümler bir daha kapanmaz." data-confirm-if="open" data-confirm-word="{v}" data-confirm-ok="Sınırı yükselt" data-confirm-title="Açık bölüm sınırı"><input type="hidden" name="tab" value="ayarlar"><label>Açık bölüm sınırı (yalnızca artar)${numField({ name: 'open', value: a.open, unit: 'bölüm', min: a.open + 1, max: last.end })}</label><label style="flex:1">Not<input name="note" placeholder="ör. Paris açıldı"></label><button class="danger">Uygula</button></form>
      <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
      <b>Yeniden yapılandırma izni (tek seferlik)</b>
      <p class="muted small" style="margin:4px 0 12px">Açık bölümler normalde değişmez. Bu izinle verilen aralıktaki açık bölümler yeniden üretilebilir; taslaklar Yayınlar'da ayrıca işaretlenmeden oyunculara gitmez.</p>
      ${rb ? `<div class="row" style="align-items:center"><span>Şu an izinli: <b>${rb[0]}–${rb[1]}</b></span><form method="post" action="/cities/rebuild-clear" class="inline"><button>İzni kaldır</button></form></div>`
        : `<form method="post" action="/cities/rebuild" class="row" style="align-items:flex-end"><label>İlk bölüm${numField({ name: 'from', value: '', unit: 'bölüm', min: 2, max: a.open, required: true })}</label><label>Son bölüm${numField({ name: 'to', value: '', unit: 'bölüm', min: 2, max: a.open, required: true })}</label><label>Onay için <b>İZİN</b> yaz<input name="confirm" required autocomplete="off" size="6"></label><button class="danger">İzin ver</button></form>`}
    </div>`)}`;
  } else {
    const steps = [['step-make', '① Üret', cnt('make'), 'üretilmeyi bekliyor'], ['step-publish', '② Yayınla', cnt('publish'), 'yayınlanmayı bekliyor'], ['step-ready', '③ Oyunculara aç', cnt('ready'), 'açılmayı bekliyor']];
    body = `${head}
    ${statCards}
    ${j ? progressBox(j, jc ? `<a href="/groups?c=${jc.idx}">Durağa git</a>` : '') : ''}
    ${pubCities && planUnpublished(a, plan) ? attention([{ title: 'Durak planında yayınlanmamış değişiklik var', text: 'İsim, uzunluk ya da uçuş kodu. Yayınlar sayfasından yayınlayınca oyuna gider.', href: '/releases', link: 'Yayınlar', level: 'yellow' }]) : ''}
    <div class="steps3">${steps.map(([k, l, n, t]) => `<button type="button" data-step="${k}" class="${n ? 'has' : ''}"><b>${l}</b><span>${n ? `${n} durak ${t}` : 'bekleyen yok'}</span></button>`).join('')}</div>
    <div class="fbar cfilter" data-cfilter>
      <label style="flex:2 1 220px">Ara<input type="search" data-f="q" placeholder="Durak adı ya da bölüm numarası (ör. Paris, 145)" autocomplete="off"></label>
      <label>Durum<select data-f="state"><option value="">Hepsi</option><option value="step-make">① Üretilecek</option><option value="step-publish">② Yayınlanacak</option><option value="step-ready">③ Açılacak</option><option value="open">Oyunda</option><option value="draft">Taslak bekliyor</option><option value="pub">Hazır, kapalı</option><option value="partial">Kısmen hazır</option><option value="none">Üretilmedi</option><option value="gen">Üretiliyor</option></select></label>
      <label>Hakem bot<select data-f="bot"><option value="">Hepsi</option>${BOTS.map((b) => `<option value="${b.id}">${esc(botName(b.id))}</option>`).join('')}</select></label>
      <label>Zorluk<select data-f="mult"><option value="">Hepsi</option><option value="eq">Normal (×1)</option><option value="lt">Daha kolay</option><option value="gt">Daha zor</option></select></label>
      <span class="muted small" data-fcount></span>
    </div>
    <div class="panel" style="padding:0;overflow:hidden"><div class="scroll flat cardable"><table class="clist"><thead><tr><th>Durak</th><th>Bölümler</th><th>Zorluk</th><th>Durum</th><th>Ulaşan</th><th>Sıradaki adım</th></tr></thead><tbody>${rows.map((r) => {
      const gen = ctx.jobIn(r);
      const mults = new Set(r.groups.flatMap((g) => TIER_KEYS.map((t) => { const m = g.mult?.[t] ?? 1; return m === 1 ? 'eq' : m < 1 ? 'lt' : 'gt'; })));
      return `<tr data-name="${esc([r.name, ...(r.names ?? '').split('|')].join(' ').toLocaleLowerCase('tr-TR'))}" data-start="${r.start}" data-end="${r.end}" data-state="${stateKey(r.s, r.len, gen)} step-${r.next.key}" data-bot="${[...new Set(r.groups.map((g) => g.bot))].join(' ')}" data-mult="${[...mults].join(' ')}">
        <td data-label="Durak"><span class="muted">${r.idx + 1}.</span> <a href="/groups?c=${r.idx}"><b>${esc(r.name)}</b></a> <span class="tag" title="Uçuş kodu">${esc(r.code)}</span> <a class="tag yellow lvjump" hidden></a></td>
        <td data-label="Bölümler">${r.start}–${r.end} <span class="muted small">(${r.len})</span></td>
        <td data-label="Zorluk">${diffBadge(r.groups)}</td>
        <td data-label="Durum">${statusTag(r.s, r.len, gen)}</td>
        <td data-label="Ulaşan">${fmt.num(r.reached)}</td>
        <td data-label="Sıradaki adım">${r.next.html ? `<div class="nextcell">${r.next.html}</div>` : `<span class="muted small nexttext">${r.next.key === 'open' ? '–' : esc(r.next.text)}</span>`}</td></tr>`;
    }).join('')}<tr class="noresult" hidden><td colspan="6" class="muted">Süzgece uyan durak yok.</td></tr></tbody></table></div></div>
    <script>(function(){var sel=document.querySelector('[data-f=state]');document.querySelectorAll('[data-step]').forEach(function(b){b.addEventListener('click',function(){sel.value=sel.value===b.dataset.step?'':b.dataset.step;sel.dispatchEvent(new Event('change',{bubbles:true}));sel.dispatchEvent(new Event('input',{bubbles:true}))})})})();</script>`;
  }
  return page('/groups', 'Duraklar', body + SCRIPT, flashOf(url));
}

function newCityPage(ctx, url) {
  const { plan, j } = ctx;
  const last = plan.at(-1);
  const g = last.groups.at(-1) ?? defGroup();
  const one = uniform(g) ? g.mult?.easy ?? 1 : 1;
  const names = autoName(plan).split('|');
  const busy = !!j && (j.pending || j.running);
  const body = `<p style="margin:0 0 6px"><a href="/groups">← Tüm duraklar</a></p>
    <div class="top"><div><h1>Yeni durak</h1><p class="muted" style="margin:0">${last.end + 1}. bölümden başlar. Oluşturunca bölümler arka planda üretilir; bitince yayınlayıp oyunculara açarsın.</p></div></div>
    <form method="post" action="/cities/add" class="panel setcard newcity" data-once>
      <div class="setrow"><div><b>Uzunluk</b><span>Son bölümü büyük kalkıştır. 1.0 sürümündeki oyuncular için 20 bölüm en sorunsuzu.</span></div>
        <div class="nctl"><label>Bölüm sayısı<select name="len">${LENGTHS.map((l) => `<option value="${l}" ${l === 20 ? 'selected' : ''}>${l} bölüm (${last.end + 1}–${last.end + l})</option>`).join('')}</select></label></div></div>
      <div class="setrow"><div><b>Adı</b><span>Kartpostal duraklarından boş olan önerildi; değiştirebilirsin.</span>
        <details><summary class="small">Diğer diller</summary><div class="langgrid">${LANGS.slice(2).map((l, i) => `<label>${LANG_TR[l]}<input name="${l}" value="${esc(names[i + 2] ?? '')}" maxlength="40" dir="auto"></label>`).join('')}</div></details></div>
        <div class="nctl"><label>Türkçe<input name="tr" value="${esc(names[0] ?? '')}" maxlength="40" required></label><label>İngilizce<input name="en" value="${esc(names[1] ?? '')}" maxlength="40" required></label>
          <label>Uçuş kodu<input name="code" value="${esc(codeFor(names.join('|'), plan.length))}" maxlength="3" size="5" pattern="[A-Za-z]{3}" autocomplete="off" style="text-transform:uppercase" title="3 harf: durağın IATA kodu (bölümdeki uçuş tablosunda görünür)"></label>
          <input type="hidden" name="code_auto" value="${esc(codeFor(names.join('|'), plan.length))}"></div></div>
      <div class="setrow" data-all><div><b>Zorluk</b><span>Bütün durak için. Varsayılan: bir önceki durağın ayarı. Sonradan durak sayfasında her 10 bölüme ayrı ayar verebilirsin.</span></div>
        <div class="nctl"><label>Hakem bot<select name="all_bot" data-bot-for="all_mult">${botOptions(g.bot)}</select></label><label>Çarpan<select name="all_mult">${multOptions(one, g.bot)}</select></label>
          <p class="gprev" style="flex-basis:100%"><span class="muted">Hakem botun kazanma hedefi:</span> ${preview(() => one)}</p></div></div>
      <div class="setfoot"><span class="muted small">${busy ? 'Şu an başka bir üretim sürüyor: durağı şimdi oluşturup üretimi o bitince başlatabilirsin.' : 'Dikkatli bot ile 20 bölüm yaklaşık 20–30 dakika sürer.'}</span>
        <button name="do" value="save">Sadece oluştur</button><button name="do" value="gen" class="primary" ${busy ? 'disabled' : ''}>Oluştur ve üret</button></div>
    </form>`;
  return page('/groups', 'Yeni durak', body + SCRIPT, flashOf(url));
}

function cityPage(db, ctx, c, url) {
  const { a, plan, rb, draft, metaOf, published, status, j } = ctx;
  const s = status(c);
  const lockedCity = s.openN > 0;
  const later = plan.filter((x) => x.idx > c.idx);
  const laterBusy = later.some((x) => { for (let n = x.start; n <= x.end; n++) if (draft.has(n) || (published(n) && n > BUNDLED)) return true; return false; });
  const canLen = !lockedCity && !laterBusy;
  const editable = c.groups.map((_, gi) => groupEditable(c, gi, a.open, rb));
  const anyEditable = editable.some(Boolean);
  const busy = !!j && (j.pending || j.running);
  const eg = c.groups.filter((_, gi) => editable[gi]);
  const split = eg.length > 1 && !eg.every((g) => sameGroup(g, eg[0]) && uniform(g)) || (eg.length === 1 && !uniform(eg[0]));
  const g0 = eg[0] ?? defGroup();
  const one = uniform(g0) ? g0.mult?.easy ?? 1 : 1;
  // Published but still closed levels in the part that can be made again: making them again needs a yes.
  const pubClosed = [];
  c.groups.forEach((_, gi) => {
    if (!editable[gi]) return;
    const st = c.start + gi * 10;
    for (let n = st; n <= Math.min(c.end, st + 9); n++) if (published(n) && n > BUNDLED) pubClosed.push(n);
  });
  const confirmAll = pubClosed.length ? `data-confirm="${pubClosed[0]}–${pubClosed.at(-1)} arası zaten yayınlandı. Yeniden üretirsen yeni hallerini tekrar yayınlaman gerekir; o zamana kadar durak açılamaz. Devam edilsin mi?"` : '';
  const next = nextStep(c, s, ctx, true);
  const lvRows = Array.from({ length: c.len }, (_, k) => {
    const n = c.start + k;
    return { n, tier: draft.get(n)?.info?.tier ?? tierFor(n), open: n <= a.open, pub: published(n) || n <= BUNDLED, d: draft.get(n), m: metaOf.get(n), finale: n === c.end };
  });
  const pct = (v) => (v === undefined || v === null ? '–' : `%${Math.round(Number(v))}`);
  const bots3 = (b) => (b ? `<span class="bots3">${pct(b.b0)} · ${pct(b.b3)} · ${pct(b.h10)}</span>` : '<span class="muted">–</span>');
  const lvState = (r) => r.open ? badge('green', STATE.live) : r.d ? badge('yellow', 'taslak') : r.pub ? badge('info', STATE.ready) : badge('red', 'yok');

  const stepMake = anyEditable ? `<form method="post" action="/cities/save" class="panel setcard cityform">
      <input type="hidden" name="c" value="${c.idx}"><input type="hidden" name="confirm" value="">
      <div class="setrow"><div><b>Uzunluk</b><span>${canLen ? 'Son bölümü büyük kalkıştır.' : lockedCity ? 'Durak açık: uzunluğu değişmez.' : 'Sonraki duraklarda bölüm var: uzunluk değişirse onlar kayar, bu yüzden kilitli.'}</span></div>
        <div class="nctl">${canLen ? `<label>Bölüm sayısı<select name="len">${LENGTHS.map((l) => `<option value="${l}" ${l === c.len ? 'selected' : ''}>${l} bölüm</option>`).join('')}</select></label>` : `<label>Bölüm sayısı<input value="${c.len} bölüm" disabled></label>`}</div></div>
      <div class="setrow"><div><b>Her 10 bölüme ayrı ayar ver</b><span>Açıkken aşağıda her 10 bölümün hakem botunu ve zorluk ayarını ayrı seçersin.</span></div>
        ${toggle('split_ui', split, { cls: 'splitsw' })}</div>
      <div class="setrow${split ? ' off' : ''}" data-all><div><b>Zorluk</b><span>Bütün durak için hakem bot ve zorluk ayarı. Ayar 1'den küçükse bölümler kolaylaşır, büyükse zorlaşır.</span></div>
        <div class="nctl"><label>Hakem bot<select name="all_bot" data-bot-for="all_mult">${botOptions(g0.bot)}</select></label><label>Çarpan<select name="all_mult">${multOptions(one, g0.bot)}</select></label>
          <p class="gprev" style="flex-basis:100%"><span class="muted">Hakem botun kazanma hedefi:</span> ${preview(() => one)}</p></div></div>
      <details data-split class="nosum" ${split ? 'open' : ''}><summary>Her 10 bölüme ayrı ayar</summary>
        <input type="hidden" name="split" value="${split ? '1' : '0'}">
        <div class="groups">${c.groups.map((g, gi) => groupRow(c, gi, g, editable[gi], busy)).join('')}</div>
        ${c.groups.length > 1 ? `<label class="tick"><input type="checkbox" name="points" value="1" ${c.points ? 'checked' : ''}>Bagaj Puanı, grubun çarpanı kadar artsın</label>` : ''}
      </details>
      ${rb && c.start <= rb[1] && c.end >= rb[0] ? `<p class="muted small">Yeniden yapılandırma izni: ${rb[0]}–${rb[1]} arası açık olsa da yeniden üretilebilir (tek seferlik).</p>` : ''}
      <div class="setfoot"><span class="muted small">${busy ? 'Bir üretim sürüyor; bitince ya da durdurunca üretebilirsin.' : `${botName('b0')} ile bölüm başına birkaç saniye, ${botName('b3')} ile yarım–iki dakika.`}</span>
        <button name="do" value="save">Sadece kaydet</button><button name="do" value="gen" class="primary" ${busy ? 'disabled' : ''} ${confirmAll}>${s.pub + s.dr >= c.len ? 'Kaydet ve yeniden üret' : 'Kaydet ve üret'}</button></div>
    </form>` : `<div class="panel"><p class="muted" style="margin:0">Durağın bütün bölümleri açık; ayarları ve bölümleri artık değişmez.</p></div>`;

  const stepPublish = `<div class="panel row" style="justify-content:space-between;align-items:center"><span>${s.dr ? `<b>${s.dr} bölüm taslakta</b>, yayınlanmayı bekliyor. Yayınlanınca oyunun sunucudaki bölümleri güncellenir; durak kapalıysa oyuncular henüz görmez.` : s.pub >= c.len ? `Bütün bölümler hazır (${c.len}/${c.len}).` : `Hazır: ${s.pub}/${c.len}. Önce bölümleri üret.`}</span>${s.dr ? '<a class="btn primary" href="/releases">Yayınlar\'a git</a>' : ''}</div>`;
  const stepOpen = `<div class="panel row" style="justify-content:space-between;align-items:center"><span>${s.openN === c.len ? `Durak oyunda (${c.end}. bölüme kadar).` : next.key === 'ready' ? next.text : next.key === 'wait' ? next.text : s.dr ? 'Önce taslakları yayınla.' : `Önce bütün bölümleri üretip yayınla (${s.pub}/${c.len} hazır).`}${s.openN > 0 && s.openN < c.len ? ` Şu an ${s.openN}/${c.len} bölüm oyunda.` : ''}</span>${next.key === 'ready' ? next.html : ''}</div>`;

  const madeDone = s.pub + s.dr >= c.len, pubDone = s.pub >= c.len && !s.dr, openDone = s.openN === c.len;
  const cstep = (n, title, done, line, inner, open) => `<details class="citystep${done ? ' done' : ''}"${open ? ' open' : ''}><summary><span class="stepno">${done ? '✓' : n}</span><b>${esc(title)}</b><span class="muted small">${esc(line)}</span></summary>${inner}</details>`;
  const body = `<style>.citystep{margin:14px 0}.citystep>summary{display:flex;align-items:center;gap:10px;cursor:pointer;list-style:none;padding:10px 0;font-size:17px}.citystep>summary::-webkit-details-marker{display:none}.citystep.done .stepno{background:var(--green);color:#06170F}.citystep>summary .muted{margin-left:auto}.citystep>summary .stepno{margin-right:0}
.cityform [data-all].off{display:none}details.nosum>summary{display:none}</style>
    <script>document.addEventListener('change',function(e){var t=e.target;if(t.name==='split_ui'){var d=t.form.querySelector('details[data-split]');if(d)d.open=t.value==='1'}});</script>
    <p style="margin:0 0 6px"><a href="/groups">← Tüm duraklar</a></p>
    <div class="top"><div><h1>${esc(c.name)}</h1><p class="muted" style="margin:0">Bölüm ${c.start}–${c.end} · ${c.len} bölüm · ${stepper(s, c.len)}</p></div></div>
    ${j && (ctx.jobIn(c) || (!j.pending && !j.running && j.lo >= c.start && j.lo <= c.end)) ? progressBox(j, '', c.idx) : j && busy ? `<p class="flash">Başka bir durakta üretim sürüyor. <a href="/groups">Göster</a></p>` : ''}
    ${next.key !== 'gen' ? `<div class="nextbox"><span class="muted small">Sıradaki adım</span><b>${esc(next.text)}</b></div>` : ''}
    ${cstep(1, 'Üret', madeDone, madeDone ? `✓ ${c.len} bölüm üretildi` : `${s.pub + s.dr}/${c.len} bölüm üretildi`, stepMake, !madeDone || anyEditable && !pubDone)}
    ${cstep(2, 'Yayınla', pubDone, pubDone ? `✓ ${c.len} bölüm hazır` : s.dr ? `${s.dr} taslak bekliyor` : `${s.pub}/${c.len} hazır`, stepPublish, madeDone && !pubDone)}
    ${cstep(3, 'Oyunculara aç', openDone, openDone ? `✓ ${c.end}. bölüme kadar oyunda` : s.openN ? `${s.openN}/${c.len} oyunda` : 'henüz oyunda değil', stepOpen, pubDone && !openDone)}
    <details class="panel"><summary><b>Durağın adı ve kodu</b><span class="muted small">${esc((c.names ?? '').split('|')[0] || c.name)} · ${LANGS.length} dil · kod ${esc(c.code)}</span></summary><p class="muted small" style="margin:0 0 12px">Boş diller İngilizce adı kullanır. Yayınlanınca oyunda görünür.${c.names ? '' : ' Şu an oyunun kendi adı kullanılıyor.'}</p>${nameForm(c, ctx.autoName, ctx.plan)}
      <h3 style="margin:18px 0 6px;font-size:15px">Uçuş kodu</h3><p class="muted small" style="margin:0 0 10px">Bölümdeki uçuş tablosunda görünür ("${esc(c.code)} 342"). 3 harfli IATA kodu: durağın kodu, yoksa ana havalimanı. Yayınlanınca oyuna gider.</p>${codeForm(c)}</details>
    <details class="panel" ${s.dr ? 'open' : ''}><summary><b>Bölümler</b><span class="muted small">${s.dr ? `${s.dr} taslak` : `${c.len} bölüm`}</span></summary>
      <label class="tick" style="margin-bottom:10px"><input type="checkbox" data-showbots>Bot sonuçlarını göster (Acemi · Dikkatli · Usta)</label>
      <div class="lvtable">${table(lvRows, [
        ['n', 'Bölüm', (v, r) => `<a href="/editor?lv=${v}">${v}</a>${r.finale ? ' <span class="tag yellow">büyük kalkış</span>' : ''}`],
        ['tier', 'Tür', (v) => esc(TIER_NAMES[v] ?? v)],
        ['open', 'Durum', (v, r) => lvState(r)],
        ['d', 'Taslağın hakem sonucu', (v) => (v?.info ? `${esc(botName(v.info.bot ?? 'b0'))} ${v.info.bot ? `<b class="${v.info.inBand === false ? 'bad' : 'good'}">%${Math.round(v.info.wr)}</b> <span class="muted small">(hedef ${v.info.band?.[0]}–${v.info.band?.[1]})</span>` : ''}` : v ? '<span class="tag red">pakete dön</span>' : '–')],
        ['d', 'Taslak: Acemi · Dikkatli · Usta', (v) => `<span class="botcol">${bots3(v?.info?.bots)}</span>`],
        ['m', 'Hazır hali: Acemi · Dikkatli · Usta', (v) => `<span class="botcol">${bots3(v?.bots)}</span>`],
        ['n', '', (v, r) => `${r.pub ? `<a class="btn" href="/play/play.html?lv=${v}&src=live" title="Sunucudaki hali">▶</a>` : '<button class="btn" disabled title="Henüz sunucuda düzeni yok">▶</button>'}${r.d?.info ? ` <a class="btn primary" href="/play/play.html?lv=${v}&src=draft">▶ Taslak</a>` : ''}`],
      ])}</div></details>
    ${c.idx === plan.at(-1).idx && c.idx >= SHIPPED_CITIES && !lockedCity && !s.dr && !Array.from({ length: c.len }, (_, k) => c.start + k).some(published) && !ctx.jobIn(c) ? `${dangerZone(`<div class="setrow"><div><b>Durağı plandan sil</b><span>Henüz yayınlanmış bölümü olmayan son durak plandan çıkarılabilir. Geri alınamaz.</span></div><form method="post" action="/cities/remove" data-confirm="${esc(c.name)} plandan silinecek. Henüz yayınlanmış bölümü yok; geri alınamaz." data-confirm-word="${esc(c.name)}" data-confirm-ok="Durağı sil" data-confirm-title="Durağı plandan sil"><input type="hidden" name="c" value="${c.idx}"><button class="danger">Durağı plandan sil…</button></form></div>`)}` : ''}`;
  return page('/groups', c.name, body + SCRIPT, flashOf(url));
}

// ---------------------------------------------------------------- actions

/** GET /cities/progress: the generation queue as JSON, for the live progress box. */
export async function citiesProgress(db, res) {
  const q = await queueState(db);
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(q));
}

const clampM = (x) => { const v = Number(x); return Number.isFinite(v) ? Math.round(Math.min(MULT_MAX, Math.max(MULT_MIN, v)) * 100) / 100 : 1; };

export async function citiesAction(db, path, form) {
  if (!path.startsWith('/cities/')) return null;
  const plan = await loadPlan(db);
  const a = await active(db);
  const rb = await rebuildRange(db);
  const idx = num(form.get('c'), 0, 100000);
  const c = idx === undefined ? null : plan.find((x) => x.idx === idx);
  const back = (msg, ci = c?.idx) => {
    const q = [];
    if (ci !== undefined && ci !== null) q.push(`c=${ci}`);
    if (msg) q.push(`msg=${encodeURIComponent(msg)}`);
    return `/groups${q.length ? `?${q.join('&')}` : ''}`;
  };
  /** The Ayarlar tab's actions come back to that tab; bad names the refused fields (red toast). */
  const settingsBack = (msg, bad) => `/groups?tab=ayarlar&msg=${encodeURIComponent(msg)}${bad ? `&bad=${bad}` : ''}`;
  const busyNow = async () => { const q = await queueState(db); return !!q && (q.pending || q.running); };
  /** Levels of these groups that can be made now (not open, or covered by the rebuild permission). */
  const levelsOf = (city, gis) => {
    const out = [];
    for (const gi of gis) {
      if (!groupEditable(city, gi, a.open, rb)) continue;
      const s = city.start + gi * 10;
      for (let n = s; n <= Math.min(city.end, s + 9); n++) out.push(n);
    }
    return out;
  };

  if (path === '/cities/add') {
    const len = LENGTHS.includes(Number(form.get('len'))) ? Number(form.get('len')) : 20;
    const last = plan.at(-1);
    const nidx = last.idx + 1;
    const base = last.groups.at(-1) ?? defGroup();
    const bot = BOTS.some((b) => b.id === form.get('all_bot')) ? form.get('all_bot') : base.bot;
    const group = form.has('all_mult') ? { bot, mult: Object.fromEntries(TIER_KEYS.map((t) => [t, clampM(form.get('all_mult'))])) } : structuredClone(base);
    const groups = Array.from({ length: len / 10 }, () => structuredClone(group));
    const auto = autoName(plan).split('|');
    const parts = LANGS.map((l, i) => String(form.get(l) ?? '').replace(/[|<>]/g, '').trim().slice(0, 40) || (form.has(l) ? '' : auto[i] ?? ''));
    if (!parts[0]) parts[0] = auto[0];
    if (!parts[1]) parts[1] = auto[1];
    // The code shown was the pool's for the suggested name: left as it was, it follows the name typed.
    const typed = cleanCode(form.get('code'));
    if (typed === null) return `/groups?new=1&msg=${encodeURIComponent('Uçuş kodu 3 harf olmalı (A–Z). Durak eklenmedi.')}`;
    const code = !typed || typed === String(form.get('code_auto') ?? '') ? codeFor(parts.join('|'), nidx) : typed;
    // Its own postcard when the game has one for the name (the pool only has such cities); a card another
    // stop already shows puts " 2" on the name.
    const first = cardForName(parts[0]);
    const named = first === null ? parts : withRound(parts, plan.filter((x) => x.card === first).length);
    // "Londra 2": the second Londra card when the game has one.
    const card = named[0] !== parts[0] ? cardForName(named[0]) ?? first : first;
    await db.query('INSERT INTO city_plan (idx, len, names, groups, points, updated, code, card) VALUES ($1, $2, $3, $4, false, $5, $6, $7)', [nidx, len, named.join('|'), JSON.stringify(groups), now(), code, card]);
    parts.splice(0, parts.length, ...named);
    if (form.get('do') !== 'gen') return back(`${parts[0]} eklendi: bölüm ${last.end + 1}–${last.end + len}. Hazır olunca "Kaydet ve üret".`, nidx);
    if (await busyNow()) return back(`${parts[0]} eklendi ama başka bir üretim sürdüğü için üretim başlamadı. O bitince "Kaydet ve üret".`, nidx);
    await startLevels(db, `${parts[0]} ${last.end + 1}–${last.end + len}`, Array.from({ length: len }, (_, k) => last.end + 1 + k));
    return back('', nidx);
  }
  if (path === '/cities/bag') {
    const v = String(form.get('bagReward') ?? '').trim();
    const n = /^\d{1,6}$/.test(v) ? Number(v) : NaN;
    if (!(n >= BAG_REWARD_LIMITS[0] && n <= BAG_REWARD_LIMITS[1])) return settingsBack(`Kaydedilmedi: çanta ödülü ${BAG_REWARD_LIMITS[0]}–${BAG_REWARD_LIMITS[1]} jeton arası tam sayı olmalı.`, 'bagReward');
    await db.query("INSERT INTO app_settings (key, value, updated) VALUES ('bag', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated", [JSON.stringify({ reward: n }), now()]);
    return settingsBack(`Çanta ödülü ${n} jeton olarak kaydedildi. Oyuncular bir sonraki açılışta alır.`);
  }
  if (path === '/cities/autoopen') {
    const on = form.get('on') === '1';
    await db.query("INSERT INTO app_settings (key, value, updated) VALUES ('autoopen', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated", [JSON.stringify({ on }), now()]);
    return settingsBack(on ? 'Otomatik açma açıldı. Koşul sağlanınca sıradaki hazır durak kendiliğinden açılır.' : 'Otomatik açma kapatıldı. Yalnızca uyarı verilecek.');
  }
  if (path === '/cities/rebuild') {
    const from = num(form.get('from'), 2, a.open), to = num(form.get('to'), 2, a.open);
    if (String(form.get('confirm') ?? '').trim().toLocaleUpperCase('tr-TR') !== 'İZİN') return settingsBack('Onay için İZİN yazılmadı.', 'confirm');
    if (!from || !to || to < from) return settingsBack('Aralık geçersiz.', 'from,to');
    await db.query("INSERT INTO app_settings (key, value, updated) VALUES ('rebuild', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated", [JSON.stringify({ from, to }), now()]);
    return settingsBack(`Yeniden yapılandırma izni: ${from}–${to}.`);
  }
  if (path === '/cities/rebuild-clear') {
    await db.query("DELETE FROM app_settings WHERE key = 'rebuild'");
    return settingsBack('Yeniden yapılandırma izni kaldırıldı.');
  }
  const from = form.get('c') ? c?.idx : null;
  if (path === '/cities/stop') {
    // Waiting levels go at once; the one being made is dropped when it finishes (runQueue).
    await db.query('DELETE FROM gen_queue WHERE NOT done');
    stopped = true;
    return back('', from);
  }
  if (path === '/cities/resume') {
    stopped = false;
    void runQueue(db);
    return back('', from);
  }
  if (path === '/cities/clear') {
    if (await busyNow()) return back('Üretim sürerken kapatılamaz; önce durdur.', from);
    await db.query('DELETE FROM gen_queue');
    stopped = false;
    lastError = '';
    return back('', from);
  }
  if (!c) return '/groups';
  const openN = Math.max(0, a.open - c.start + 1);

  if (path === '/cities/code') {
    const code = cleanCode(form.get('code'));
    if (code === null) return back('Uçuş kodu 3 harf olmalı (A–Z). Kaydedilmedi.');
    await db.query('UPDATE city_plan SET code = $1, updated = $2 WHERE idx = $3', [code || null, now(), c.idx]);
    return back(`Uçuş kodu ${code || `otomatik (${codeFor(c.names, c.idx)})`}. Yayınlar sayfasından yayınlayınca oyunda görünür.`);
  }
  if (path === '/cities/name') {
    const parts = LANGS.map((l) => String(form.get(l) ?? '').replace(/[|<>]/g, '').trim().slice(0, 40));
    if (!parts[0] || !parts[1]) return back('Türkçe ve İngilizce isim gerekli.');
    // Postcard: the one picked here; else, when the Turkish name changed, the one drawn for the new name.
    const picked = Number(form.get('card')), was = Number(form.get('card0'));
    let card = c.cardSet;
    const byHand = isCard(picked) && picked !== was;
    if (byHand) card = picked;
    else if (parts[0] !== c.name) card = cardForName(parts[0]) ?? c.cardSet;
    let shown = cardOf({ idx: c.idx, names: parts.join('|'), card });
    const named = withRound(parts, plan.filter((x) => x.idx !== c.idx && x.card === shown).length);
    // Took a number for sharing a picture: "Londra 2" gets the second Londra card when the game has one.
    if (!byHand && named[0] !== parts[0]) { card = cardForName(named[0]) ?? card; shown = cardOf({ idx: c.idx, names: named.join('|'), card }); }
    const byLang = (s) => Object.fromEntries(String(s ?? '').split('|').map((x, i) => [LANGS[i], x]));
    await keepAuto(db, `city:${c.idx}`, byLang(c.names), byLang(named.join('|')));
    await db.query('UPDATE city_plan SET names = $1, card = $2, updated = $3 WHERE idx = $4', [named.join('|'), card, now(), c.idx]);
    return back(`İsim${shown !== c.card ? ` ve kartpostal (${shown + 1}. ${cardName(shown)})` : ''} kaydedildi.${named[0] !== parts[0] ? ` Bu çizim başka bir durakta da olduğu için ad "${named[0]}" oldu.` : ''} Yayınlar sayfasından yayınlayınca oyunda görünür.`);
  }
  if (path === '/cities/remove') {
    if (c.idx !== plan.at(-1).idx || c.idx < SHIPPED_CITIES || openN > 0) return back('Bu durak silinemez.');
    if (await busyNow()) return back('Üretim sürerken durak silinemez; önce durdur.');
    const busy = (await db.query('SELECT 1 FROM level_drafts WHERE lv BETWEEN $1 AND $2 LIMIT 1', [c.start, c.end])).rows.length;
    if (busy || Array.from({ length: c.len }, (_, k) => c.start + k).some((n) => a.levels[String(n)])) return back('Durağın taslak ya da yayınlanmış bölümü var; silinemez.');
    await db.query('DELETE FROM city_plan WHERE idx = $1', [c.idx]);
    return back('Durak plandan silindi.', null);
  }
  if (path === '/cities/save') {
    // Length: only while the city is closed and nothing comes after it.
    let len = c.len;
    const want = Number(form.get('len'));
    if (form.has('len') && LENGTHS.includes(want) && want !== c.len) {
      const later = plan.filter((x) => x.idx > c.idx);
      const laterBusy = later.length && (await db.query('SELECT 1 FROM level_drafts WHERE lv > $1 LIMIT 1', [c.end])).rows.length;
      if (openN > 0 || laterBusy || later.some((x) => Array.from({ length: x.len }, (_, k) => x.start + k).some((n) => n > BUNDLED && a.levels[String(n)]))) return back('Uzunluk değiştirilemez (durak açık ya da sonraki duraklarda bölüm var).');
      len = want;
    }
    // One setting for the whole city unless "her 10 bölüme ayrı ayar" is open.
    const split = form.get('split') === '1';
    const allBot = BOTS.some((b) => b.id === form.get('all_bot')) ? form.get('all_bot') : null;
    const groups = Array.from({ length: len / 10 }, (_, gi) => {
      const old = c.groups[gi] ?? structuredClone(c.groups.at(-1) ?? defGroup());
      if (!groupEditable({ ...c, len, end: c.start + len - 1 }, gi, a.open, rb)) return old;
      if (!split && allBot && form.has('all_mult')) {
        const m = clampM(form.get('all_mult'));
        return { bot: allBot, mult: Object.fromEntries(TIER_KEYS.map((t) => [t, m])) };
      }
      if (!form.has(`bot_${gi}`)) return old;
      const bot = BOTS.some((b) => b.id === form.get(`bot_${gi}`)) ? form.get(`bot_${gi}`) : old.bot;
      const one = clampM(form.get(`mult_${gi}`) ?? 1);
      const per = form.get(`detail_${gi}`) === '1';
      return { bot, mult: Object.fromEntries(TIER_KEYS.map((t) => [t, per ? clampM(form.get(`m_${gi}_${t}`) ?? one) : one])) };
    });
    const points = split ? form.get('points') === '1' : c.points;
    const doIt = String(form.get('do') ?? 'save');
    const fc = { ...c, len, end: c.start + len - 1, groups };
    const gis = doIt.startsWith('gen_') ? [Number(doIt.slice(4))] : groups.map((_, gi) => gi);
    const levels = doIt === 'save' ? [] : levelsOf(fc, gis);
    // Checks before anything is written, so a refused "üret" leaves the plan as it was.
    if (doIt !== 'save') {
      if (await busyNow()) return back('Bir üretim sürüyor ya da yarıda kaldı; önce bitmesini bekle ya da durdur. Ayarlar kaydedilmedi.');
      if (!levels.length) return back('Üretilecek bölüm yok (hepsi açık ve kilitli).');
      const pub = levels.filter((n) => n > BUNDLED && a.levels[String(n)]);
      if (pub.length && form.get('confirm') !== '1') return back(`${pub[0]}–${pub.at(-1)} arası zaten yayınlandı. Yeniden üretmek için düğmeye tekrar basıp onay ver. Ayarlar kaydedilmedi.`);
    }
    await db.query('UPDATE city_plan SET len = $1, groups = $2, points = $3, updated = $4 WHERE idx = $5', [len, JSON.stringify(groups), points, now(), c.idx]);
    if (doIt === 'save') return back('Kaydedildi. Bölümler değişmedi; değiştirmek için "Kaydet ve üret".');
    await startLevels(db, `${c.name} ${levels[0]}–${levels.at(-1)}`, levels);
    return back('');
  }
  return null;
}
