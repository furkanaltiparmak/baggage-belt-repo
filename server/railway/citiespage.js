// Cities: the plan of cities (each 10 to 100 levels; the last level of a city is its big
// departure) and, per group of ten levels, the bot that judges difficulty and the multiplier.
// The plan lives in city_plan; publishing a release copies it (level_releases.cities) so the game
// (1.1 and later) can draw cities from it. Levels open by number, as before.
import { BOTS, botById } from './core/bots.ts';
import { tierFor } from './core/tier.ts';
import { SPECS } from './postcard/specs.ts';
import { bandFor, MULT_MAX, MULT_MIN, PRESETS, TIER_KEYS, TIER_NAMES } from './difficulty.js';
import { active, LANG_TR, LANGS, num, saveDraft, work } from './editor.js';
import { CITIES } from './pages.js';
import { esc, page, table } from './ui.js';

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
-- Levels waiting to be generated (Şehirler page): kept in the database so a restart resumes them.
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
  let rows = (await db.query('SELECT idx, len, names, groups, points FROM city_plan ORDER BY idx')).rows;
  if (rows.length < SHIPPED_CITIES) {
    for (let i = rows.length; i < SHIPPED_CITIES; i++) {
      await db.query('INSERT INTO city_plan (idx, len, names, groups, points, updated) VALUES ($1, 20, NULL, $2, false, $3) ON CONFLICT (idx) DO NOTHING', [i, JSON.stringify([defGroup(), defGroup()]), now()]);
    }
    rows = (await db.query('SELECT idx, len, names, groups, points FROM city_plan ORDER BY idx')).rows;
  }
  let start = 1;
  return rows.map((r) => {
    const c = { idx: r.idx, len: r.len, names: r.names, groups: r.groups, points: r.points, start, end: start + r.len - 1 };
    c.name = (r.names ?? '').split('|')[0] || CITIES[r.idx % 40] || `Şehir ${r.idx + 1}`;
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
export const planSnapshot = (plan) => plan.map((c) => [c.len, c.names ?? null]);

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

/** A free city name: the first postcard city not used yet, or a second round ("Kapadokya 2"). */
function autoName(plan) {
  const used = new Set([...CITIES, ...plan.map((c) => c.names ?? '')].map((s) => String(s).split('|')[0].replace(/ \d+$/, '')));
  const pool = SPECS.map((s) => s.n).filter((n) => !/ \d+$/.test(n.split('|')[0]));
  const fill = (n) => n.split('|').map((x, i, all) => x || all[1]);
  const free = pool.find((n) => !used.has(n.split('|')[0]));
  if (free) return fill(free).join('|');
  const k = plan.length;
  return fill(pool[k % pool.length]).map((x) => `${x} ${Math.floor(k / pool.length) + 2}`).join('|');
}

// ---------------------------------------------------------------- background generation

let running = false;
let lastError = '';

/** Progress of the generation queue: {label, total, done, miss, running, error, started} or null. */
export async function queueState(db) {
  const r = (await db.query(`SELECT MIN(label) AS label, COUNT(*) AS total, COUNT(*) FILTER (WHERE done) AS done,
      COUNT(*) FILTER (WHERE done AND inband = false) AS miss, MIN(added) AS started, MIN(lv) AS lo, MAX(lv) AS hi FROM gen_queue`)).rows[0];
  if (!Number(r.total)) return null;
  const q = { label: r.label, total: Number(r.total), done: Number(r.done), miss: Number(r.miss), started: Number(r.started) * 1000, lo: Number(r.lo), hi: Number(r.hi), running, error: lastError };
  q.pending = q.done < q.total;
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
      if (r.solvable) await saveDraft(db, next.lv, r, `${next.label} · ${botById(bot).name} ×${mult}`);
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
  const t = now();
  for (const n of levels) await db.query('INSERT INTO gen_queue (lv, label, added) VALUES ($1, $2, $3)', [n, label, t]);
  void runQueue(db);
}

// ---------------------------------------------------------------- page

/** Progress box shown under the button that started the generation; kept up to date by SCRIPT. */
function progressBox(j) {
  const pct = Math.round((100 * j.done) / j.total);
  const text = j.pending && j.running ? `Üretiliyor: <b>${j.done} / ${j.total}</b> bölüm${j.eta ? ` · kalan yaklaşık ${j.eta} dk` : ''}`
    : j.pending ? `Yarıda kaldı: <b>${j.done} / ${j.total}</b>${j.error ? ` (${esc(j.error)})` : ''}`
    : `Hazır: <b>${j.done} bölüm taslakta</b>${j.miss ? ` · ${j.miss} tanesi hedefin dışında (en yakını alındı)` : ''} · <a href="/releases">Yayınlar</a>`;
  const btns = j.pending ? `${j.running ? '' : '<form method="post" action="/cities/resume" class="inline"><button class="primary">Kaldığı yerden devam et</button></form>'}<form method="post" action="/cities/stop" class="inline"><button>Durdur</button></form>` : '';
  return `<div class="gprog ${j.pending ? '' : 'done'}" data-progress data-pending="${j.pending ? 1 : 0}"><div class="gbar"><i style="width:${pct}%"></i></div><div class="gtext"><span data-ptext>${text}</span>${btns}</div></div>`;
}

const BOT_SHORT = { b0: 'B0', b3: 'B3', h10: 'H10' };
const groupLabel = (g) => {
  const v = TIER_KEYS.map((t) => g.mult?.[t] ?? 1);
  const m = v.every((x) => x === v[0]) ? `×${v[0]}` : `×${Math.min(...v)}–${Math.max(...v)}`;
  return `${BOT_SHORT[g.bot] ?? g.bot} ${m}`;
};

/** Can this ten-level group still be changed? Not once a level of it is open (unless rebuild covers it). */
const groupEditable = (c, gi, open, rb) => {
  const a = c.start + gi * 10, b = Math.min(c.end, a + 9);
  if (a > open) return true;
  return !!rb && a >= rb[0] && b <= rb[1];
};

function groupRow(c, gi, g, editable, prog = '', busy = false) {
  const a = c.start + gi * 10, b = Math.min(c.end, a + 9);
  const vals = TIER_KEYS.map((t) => g.mult?.[t] ?? 1);
  const same = vals.every((x) => x === vals[0]);
  const one = same ? vals[0] : 1;
  const dis = editable ? '' : 'disabled';
  const opts = [...new Set([...PRESETS, one])].sort((x, y) => x - y).map((p) => `<option value="${p}" ${p === one ? 'selected' : ''}>×${p}</option>`).join('');
  const preview = TIER_KEYS.map((t) => {
    const [lo, hi] = bandFor(t, g.mult?.[t] ?? 1);
    return `<span data-t="${t}">${TIER_NAMES[t]} <b>%${Math.round(lo * 100)}–${Math.round(hi * 100)}</b></span>`;
  }).join('');
  return `<div class="grow ${editable ? '' : 'locked'}" data-g="${gi}">
    <div class="ghead"><b>Bölüm ${a}–${b}</b>${editable ? '' : '<span class="tag green">açık · kilitli</span>'}</div>
    <div class="gctl">
      <label>Hakem bot<select name="bot_${gi}" ${dis}>${BOTS.map((x) => `<option value="${x.id}" ${x.id === g.bot ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <label>Çarpan<select name="mult_${gi}" ${dis}>${opts}</select></label>
      ${editable ? `<button name="do" value="gen_${gi}" class="gen" ${prog || busy ? 'disabled' : ''}>Bu 10'u üret</button>` : ''}
    </div>
    <details ${same ? '' : 'open'}><summary class="small">Ayrıntılı: her türe ayrı çarpan</summary>
      <input type="hidden" name="detail_${gi}" value="${same ? '0' : '1'}">
      <div class="row" style="margin-top:8px">${TIER_KEYS.map((t) => `<label>${TIER_NAMES[t]}<input type="number" name="m_${gi}_${t}" step="0.05" min="${MULT_MIN}" max="${MULT_MAX}" value="${g.mult?.[t] ?? 1}" ${dis} inputmode="decimal"></label>`).join('')}</div></details>
    <p class="gprev"><span class="muted">Hakem kazanma hedefi:</span> ${preview}</p>${prog}
  </div>`;
}

/** Live preview of the targets (same formula as difficulty.js bandFor), and live progress. */
const SCRIPT = `<script>(function(){
var box=document.querySelector('[data-progress][data-pending="1"]');
if(box||document.querySelector('.flash [data-ptext]')){var t=setInterval(function(){fetch('/cities/progress',{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(q){
  if(!q||!q.pending){clearInterval(t);location.reload();return}
  document.querySelectorAll('[data-progress] .gbar i').forEach(function(i){i.style.width=Math.round(100*q.done/q.total)+'%'});
  document.querySelectorAll('[data-progress] [data-ptext]').forEach(function(e){e.innerHTML=(q.running?'Üretiliyor: ':'Yarıda kaldı: ')+'<b>'+q.done+' / '+q.total+'</b> bölüm'+(q.eta?' · kalan yaklaşık '+q.eta+' dk':'')});
  document.querySelectorAll('.flash [data-ptext]').forEach(function(e){e.textContent=q.done+' / '+q.total});
}).catch(function(){})},4000)}
var B={easy:.275,normal:.475,hard:.685,super:.86},H={easy:.075,normal:.075,hard:.065,super:.04},K=['easy','normal','hard','super'];
document.querySelectorAll('.grow').forEach(function(row){var gi=row.dataset.g,f=row.closest('form'),det=row.querySelector('details'),flag=row.querySelector('input[name=detail_'+gi+']'),sel=f.querySelector('[name=mult_'+gi+']');
  function m(t){if(flag.value==='1'){var v=parseFloat(f.querySelector('[name=m_'+gi+'_'+t+']').value);return isFinite(v)?v:1}return parseFloat(sel.value)||1}
  function upd(){K.forEach(function(t){var l=Math.min(.98,B[t]*m(t)),w=1-l,h=Math.min(H[t],Math.max(.01,w*.5));row.querySelector('.gprev [data-t='+t+'] b').textContent='%'+Math.round(Math.max(0,w-h)*100)+'–'+Math.round(Math.min(1,w+h)*100)})}
  det.addEventListener('toggle',function(){flag.value=det.open?'1':'0';if(!det.open)K.forEach(function(t){f.querySelector('[name=m_'+gi+'_'+t+']').value=sel.value});upd()});
  sel.addEventListener('change',function(){K.forEach(function(t){f.querySelector('[name=m_'+gi+'_'+t+']').value=sel.value});upd()});
  row.querySelectorAll('input[type=number]').forEach(function(i){i.addEventListener('input',upd)});});
document.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){var f=b.closest('form');var rows=f.querySelectorAll('.grow:not(.locked)');if(!rows.length)return;var r0=rows[0],g0=r0.dataset.g;
  rows.forEach(function(r){var gi=r.dataset.g;if(gi===g0)return;f.querySelector('[name=bot_'+gi+']').value=f.querySelector('[name=bot_'+g0+']').value;f.querySelector('[name=mult_'+gi+']').value=f.querySelector('[name=mult_'+g0+']').value;
  K.forEach(function(t){f.querySelector('[name=m_'+gi+'_'+t+']').value=f.querySelector('[name=m_'+g0+'_'+t+']').value});var d=r.querySelector('details');d.open=r0.querySelector('details').open;r.querySelector('input[name=detail_'+gi+']').value=r0.querySelector('input[name=detail_'+g0+']').value;r.querySelector('input[type=number]').dispatchEvent(new Event('input'))})}});
})();</script>`;

function nameForm(c) {
  const parts = (c.names ?? '').split('|');
  return `<form method="post" action="/cities/name" class="row"><input type="hidden" name="c" value="${c.idx}">${LANGS.map((l, i) => `<label>${LANG_TR[l]}<input name="${l}" value="${esc(parts[i] ?? '')}" maxlength="40" ${i < 2 ? 'required' : ''}></label>`).join('')}<button class="primary">İsmi kaydet</button></form>`;
}

export async function citiesPage(db, url) {
  const [a, plan, rb] = await Promise.all([active(db), loadPlan(db), rebuildRange(db)]);
  const [drafts, reach, meta] = await Promise.all([
    db.query('SELECT lv, info, note FROM level_drafts'),
    db.query(`SELECT lv, COUNT(DISTINCT pid) AS players FROM events WHERE name = 'level_start' AND lv IS NOT NULL GROUP BY lv`),
    db.query('SELECT lv, bot, bots FROM level_meta'),
  ]);
  const draft = new Map(drafts.rows.map((r) => [r.lv, r]));
  const metaOf = new Map(meta.rows.map((r) => [r.lv, r]));
  const players = new Map(reach.rows.map((r) => [r.lv, Number(r.players)]));
  const published = (n) => !!a.levels[String(n)];
  const pubCities = a.cities ?? null;
  const ci = url.searchParams.get('c');
  const j = await queueState(db);
  const pending = !!j && j.done < j.total;

  const status = (c) => {
    const openN = Math.max(0, Math.min(c.len, a.open - c.start + 1));
    let dr = 0, pub = 0;
    for (let n = c.start; n <= c.end; n++) {
      if (draft.has(n)) dr++;
      if (published(n) || n <= BUNDLED) pub++;
    }
    if (openN === c.len) return { openN, dr, pub, html: '<span class="tag green">açık</span>' };
    if (openN) return { openN, dr, pub, html: `<span class="tag yellow">${openN}/${c.len} açık</span>` };
    if (pub === c.len) return { openN, dr, pub, html: '<span class="tag">hazır, kapalı</span>' };
    if (dr) return { openN, dr, pub, html: `<span class="tag yellow">${dr}/${c.len} taslakta</span>` };
    return { openN, dr, pub, html: '<span class="tag red">bölümler yok</span>' };
  };
  const openForm = (to, label, cls = '') => `<form method="post" action="/groups/open" class="inline"><input type="hidden" name="open" value="${to}"><button class="${cls}">${esc(label)}</button></form>`;
  const rows = plan.map((c) => {
    const s = status(c);
    const reached = Math.max(0, ...Array.from({ length: c.len }, (_, k) => players.get(c.start + k) ?? 0));
    return { ...c, s, reached };
  });

  let detail = '';
  const c = ci !== null ? plan.find((x) => x.idx === Number(ci)) : null;
  if (c) {
    const s = status(c);
    const lockedCity = s.openN > 0;
    const later = plan.filter((x) => x.idx > c.idx);
    const laterBusy = later.some((x) => { for (let n = x.start; n <= x.end; n++) if (draft.has(n) || (published(n) && n > BUNDLED)) return true; return false; });
    const canLen = !lockedCity && !laterBusy;
    const lenCtl = canLen
      ? `<label>Uzunluk<select name="len">${LENGTHS.map((l) => `<option value="${l}" ${l === c.len ? 'selected' : ''}>${l} bölüm</option>`).join('')}</select></label>`
      : `<label>Uzunluk<input value="${c.len} bölüm" disabled></label>`;
    const editable = c.groups.map((_, gi) => groupEditable(c, gi, a.open, rb));
    const anyEditable = editable.some(Boolean);
    const lvRows = Array.from({ length: c.len }, (_, k) => {
      const n = c.start + k;
      const d = draft.get(n);
      const m = metaOf.get(n);
      return { n, tier: d?.info?.tier ?? tierFor(n), open: n <= a.open, d, m, finale: n === c.end };
    });
    const pct = (v) => (v === undefined || v === null ? '–' : `%${Math.round(Number(v))}`);
    const bots3 = (b) => (b ? `<span class="bots3">${pct(b.b0)} · ${pct(b.b3)} · ${pct(b.h10)}</span>` : '<span class="muted">–</span>');
    detail = `<h2 id="detay">${esc(c.name)} · bölüm ${c.start}–${c.end}</h2>
      <div class="panel"><form method="post" action="/cities/save" class="cityform">
        <input type="hidden" name="c" value="${c.idx}">
        <div class="row" style="align-items:flex-end;justify-content:space-between">${lenCtl}
          <label class="tick"><input type="checkbox" name="points" value="1" ${c.points ? 'checked' : ''} ${anyEditable ? '' : 'disabled'}>Bagaj Puanı çarpan kadar artsın</label>
          ${c.groups.length > 1 && anyEditable ? '<button type="button" class="link" data-copy>İlk 10\'un ayarını hepsine kopyala</button>' : ''}</div>
        ${canLen ? '' : `<p class="muted small" style="margin:6px 0 0">${lockedCity ? 'Şehir açık: uzunluğu değişmez.' : 'Sonraki şehirlerde bölüm var: uzunluk değişirse onlar kayar, bu yüzden kilitli.'}</p>`}
        <div class="groups">${c.groups.map((g, gi) => groupRow(c, gi, g, editable[gi], j && j.lo === c.start + gi * 10 && j.hi === Math.min(c.end, c.start + gi * 10 + 9) ? progressBox(j) : '', pending)).join('')}</div>
        ${rb && c.start <= rb[1] && c.end >= rb[0] ? `<p class="muted small">Yeniden yapılandırma izni: ${rb[0]}–${rb[1]} arası açık olsa da yeniden üretilebilir (tek seferlik).</p>` : ''}
        ${anyEditable ? `<div class="row"><button name="do" value="save">Kaydet</button><button name="do" value="gen" class="primary" ${pending ? 'disabled' : ''}>Kaydet ve şehrin tamamını üret</button>
          <span class="muted small">Bakış 0 ile bölüm başına birkaç saniye, Bakış 3 ve Hesap 10 ile yaklaşık yarım-bir dakika sürer. Bitince "Yayınlar"dan yayınla.</span></div>` : ''}
        ${j && j.lo >= c.start && j.hi <= c.end && !c.groups.some((_, gi) => j.lo === c.start + gi * 10 && j.hi === Math.min(c.end, c.start + gi * 10 + 9)) ? progressBox(j) : ''}
      </form></div>
      <div class="panel"><b>Şehrin adı</b><p class="muted small" style="margin:4px 0 12px">11 dilde. Boş diller İngilizce adı kullanır. Yayınlanınca oyunda görünür.${c.names ? '' : ' Şu an oyunun kendi adı kullanılıyor.'}</p>${nameForm(c)}</div>
      ${table(lvRows, [
        ['n', 'Bölüm', (v, r) => `<a href="/editor?lv=${v}">${v}</a>${r.finale ? ' <span class="tag yellow">büyük kalkış</span>' : ''}`],
        ['tier', 'Tür', (v) => esc(TIER_NAMES[v] ?? v)],
        ['open', 'Durum', (v) => (v ? '<span class="tag green">açık</span>' : '<span class="tag">kapalı</span>')],
        ['d', 'Taslak', (v) => (v?.info ? `${esc(botById(v.info.bot ?? 'b0').name)} ${v.info.bot ? `<b class="${v.info.inBand === false ? 'bad' : 'good'}">%${Math.round(v.info.wr)}</b> <span class="muted small">(${v.info.band?.[0]}–${v.info.band?.[1]})</span>` : ''}` : v ? '<span class="tag red">pakete dön</span>' : '–')],
        ['d', 'Taslak: B0 · B3 · H10', (v) => bots3(v?.info?.bots)],
        ['m', 'Yayındaki: B0 · B3 · H10', (v) => bots3(v?.bots)],
        ['n', '', (v, r) => `<a class="btn" href="/play/play.html?lv=${v}&src=live">▶</a>${r.d?.info ? ` <a class="btn primary" href="/play/play.html?lv=${v}&src=draft">▶ Taslak</a>` : ''}`],
      ])}
      ${!lockedCity && s.pub === c.len && a.open === c.start - 1 ? `<div class="panel row" style="justify-content:space-between"><span>Bütün bölümler yayında. Şehri oyunculara açmak için:</span>${openForm(c.end, `${esc(c.name)} şehrini aç (${c.end}. bölüme kadar)`, 'primary')}</div>` : ''}
      ${c.idx === plan.at(-1).idx && c.idx >= SHIPPED_CITIES && !lockedCity && !s.dr && !Array.from({ length: c.len }, (_, k) => c.start + k).some(published) ? `<form method="post" action="/cities/remove" onsubmit="return confirm('Bu şehir plandan silinecek. Emin misin?')"><input type="hidden" name="c" value="${c.idx}"><button class="danger">Şehri plandan sil</button></form>` : ''}`;
  }

  const shownHere = j && c && j.lo >= c.start && j.hi <= c.end;
  const jc = j ? plan.find((x) => j.lo >= x.start && j.lo <= x.end) : null;
  const jobHtml = j && !shownHere && (j.pending || ci === null) ? `<div class="flash"><span>${esc(j.label)}: ${j.pending ? `${j.running ? 'üretiliyor' : 'yarıda kaldı'} <b data-ptext>${j.done} / ${j.total}</b>` : `hazır, ${j.done} bölüm taslakta`}</span>${jc ? ` <a href="/groups?c=${jc.idx}#detay">Göster</a>` : ''}</div>` : '';
  const last = plan.at(-1);
  const body = `${jobHtml}<div class="top"><div><h1>Şehirler</h1><p class="muted" style="margin:0">Şehirler 10–100 bölüm olabilir; son bölümü büyük kalkıştır. Her 10 bölüm için hakem botu ve çarpanı seçersin. Açılan bölümler bir daha kapanmaz ve değişmez.</p></div></div>
    <div class="cards">${[['Açık son bölüm', a.open], ['Planlı şehir', plan.length], ['Plandaki son bölüm', last.end], ['Yayın', a.v ? `v${a.v}` : 'yok']].map(([l, v]) => `<div class="card"><span>${l}</span><b>${esc(v)}</b></div>`).join('')}</div>
    ${pubCities && JSON.stringify(pubCities) !== JSON.stringify(planSnapshot(plan)) ? '<p class="flash">Şehir planında yayınlanmamış değişiklik var (isim ya da uzunluk). "Yayınlar"dan yayınlayınca oyuna gider.</p>' : ''}
    ${detail}
    <h2>Tüm şehirler</h2>${table(rows, [
      ['name', 'Şehir', (v, r) => `<span class="muted">${r.idx + 1}.</span> <a href="/groups?c=${r.idx}#detay">${esc(v)}</a>`],
      ['start', 'Bölümler', (v, r) => `${v}–${r.end}`],
      ['len', 'Uzunluk'],
      ['groups', 'Zorluk (10\'luk gruplar)', (v) => v.map((g) => `<span class="tag">${esc(groupLabel(g))}</span>`).join(' ')],
      ['s', 'Durum', (v) => v.html],
      ['reached', 'Ulaşan oyuncu'],
    ])}
    <div class="panel"><form method="post" action="/cities/add" class="row"><label>Yeni şehrin uzunluğu<select name="len">${LENGTHS.map((l) => `<option value="${l}" ${l === 20 ? 'selected' : ''}>${l} bölüm</option>`).join('')}</select></label>
      <button class="primary">Yeni şehir ekle (${last.end + 1}. bölümden)</button><span class="muted small">Plana eklenir, isim otomatik verilir; ayarlayıp sonra üretirsin.</span></form></div>
    <div class="panel"><b>Yeniden yapılandırma izni (tek seferlik)</b>
      <p class="muted small" style="margin:4px 0 12px">Açık bölümler normalde değişmez. Bu izinle verilen aralıktaki açık bölümler yeniden üretilebilir; taslaklar "Yayınlar"da ayrıca işaretlenmeden oyunculara gitmez.</p>
      ${rb ? `<div class="row" style="align-items:center"><span>Şu an izinli: <b>${rb[0]}–${rb[1]}</b></span><form method="post" action="/cities/rebuild-clear" class="inline"><button>İzni kaldır</button></form></div>`
        : `<form method="post" action="/cities/rebuild" class="row"><label>İlk bölüm<input type="number" name="from" min="2" max="${a.open}" required></label><label>Son bölüm<input type="number" name="to" min="2" max="${a.open}" required></label><label>Onay için <b>İZİN</b> yaz<input name="confirm" required autocomplete="off" size="6"></label><button class="danger">İzin ver</button></form>`}</div>
    <div class="panel"><form method="post" action="/groups/open" class="row"><label>Açık bölüm sınırı (yalnızca artar)<input type="number" name="open" min="${a.open + 1}" max="${last.end}" value="${a.open}"></label><label style="flex:1">Not<input name="note" placeholder="ör. Paris açıldı"></label><button class="primary">Uygula</button></form>
      <p class="muted small" style="margin:8px 0 0">100. bölümden sonrası açılmadan önce panelde üretilip yayınlanmış olmalı. Oyunun 1.0 sürümü şehirleri 20'şer sayar; 1.1 yaygınlaşana kadar 100'den sonraki şehirleri 20 bölüm tutmak en sorunsuzu.</p></div>`;
  return page('/groups', 'Şehirler', body + SCRIPT, { flash: url.searchParams.get('msg') ?? '' });
}

// ---------------------------------------------------------------- actions

/** GET /cities/progress: the generation queue as JSON, for the live progress box. */
export async function citiesProgress(db, res) {
  const q = await queueState(db);
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(q));
}

export async function citiesAction(db, path, form) {
  if (!path.startsWith('/cities/')) return null;
  const plan = await loadPlan(db);
  const a = await active(db);
  const rb = await rebuildRange(db);
  const idx = num(form.get('c'), 0, 100000);
  const c = idx === undefined ? null : plan.find((x) => x.idx === idx);
  // With no message: the generation banner on the page already says what is going on.
  const back = (msg, ci = c?.idx) => `/groups?${ci !== undefined && ci !== null ? `c=${ci}` : ''}${msg ? `${ci !== undefined && ci !== null ? '&' : ''}msg=${encodeURIComponent(msg)}` : ''}#detay`;

  if (path === '/cities/add') {
    const len = LENGTHS.includes(Number(form.get('len'))) ? Number(form.get('len')) : 20;
    const last = plan.at(-1);
    const nidx = last.idx + 1;
    const groups = Array.from({ length: len / 10 }, () => structuredClone(last.groups.at(-1) ?? defGroup()));
    await db.query('INSERT INTO city_plan (idx, len, names, groups, points, updated) VALUES ($1, $2, $3, $4, false, $5)', [nidx, len, autoName(plan), JSON.stringify(groups), now()]);
    return back(`Şehir eklendi: bölüm ${last.end + 1}–${last.end + len}.`, nidx);
  }
  if (path === '/cities/rebuild') {
    const from = num(form.get('from'), 2, a.open), to = num(form.get('to'), 2, a.open);
    if (String(form.get('confirm') ?? '').trim().toLocaleUpperCase('tr-TR') !== 'İZİN') return back('Onay için İZİN yazılmadı.', null);
    if (!from || !to || to < from) return back('Aralık geçersiz.', null);
    await db.query("INSERT INTO app_settings (key, value, updated) VALUES ('rebuild', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated", [JSON.stringify({ from, to }), now()]);
    return back(`Yeniden yapılandırma izni: ${from}–${to}.`, null);
  }
  if (path === '/cities/rebuild-clear') {
    await db.query("DELETE FROM app_settings WHERE key = 'rebuild'");
    return back('Yeniden yapılandırma izni kaldırıldı.', null);
  }
  if (path === '/cities/stop') {
    await db.query('DELETE FROM gen_queue WHERE NOT done');
    return back('Üretim durduruldu; bitmiş bölümler taslakta kaldı.', null);
  }
  if (path === '/cities/resume') {
    void runQueue(db);
    return back('', null);
  }
  if (!c) return '/groups';
  const openN = Math.max(0, a.open - c.start + 1);

  if (path === '/cities/name') {
    const parts = LANGS.map((l) => String(form.get(l) ?? '').replace(/[|<>]/g, '').trim().slice(0, 40));
    if (!parts[0] || !parts[1]) return back('Türkçe ve İngilizce isim gerekli.');
    await db.query('UPDATE city_plan SET names = $1, updated = $2 WHERE idx = $3', [parts.join('|'), now(), c.idx]);
    return back('İsim kaydedildi. "Yayınlar"dan yayınlayınca oyunda görünür.');
  }
  if (path === '/cities/remove') {
    if (c.idx !== plan.at(-1).idx || c.idx < SHIPPED_CITIES || openN > 0) return back('Bu şehir silinemez.');
    const busy = (await db.query('SELECT 1 FROM level_drafts WHERE lv BETWEEN $1 AND $2 LIMIT 1', [c.start, c.end])).rows.length;
    if (busy || Array.from({ length: c.len }, (_, k) => c.start + k).some((n) => a.levels[String(n)])) return back('Şehrin taslak ya da yayında bölümü var; silinemez.');
    await db.query('DELETE FROM city_plan WHERE idx = $1', [c.idx]);
    return back('Şehir plandan silindi.', null);
  }
  if (path === '/cities/save') {
    // Length: only while the city is closed and nothing comes after it.
    let len = c.len;
    const want = Number(form.get('len'));
    if (form.has('len') && LENGTHS.includes(want) && want !== c.len) {
      const later = plan.filter((x) => x.idx > c.idx);
      const laterBusy = later.length && (await db.query('SELECT 1 FROM level_drafts WHERE lv > $1 LIMIT 1', [c.end])).rows.length;
      if (openN > 0 || laterBusy || later.some((x) => Array.from({ length: x.len }, (_, k) => x.start + k).some((n) => n > BUNDLED && a.levels[String(n)]))) return back('Uzunluk değiştirilemez (şehir açık ya da sonraki şehirlerde bölüm var).');
      len = want;
    }
    const groups = Array.from({ length: len / 10 }, (_, gi) => {
      const old = c.groups[gi] ?? structuredClone(c.groups.at(-1) ?? defGroup());
      if (!groupEditable({ ...c, len, end: c.start + len - 1 }, gi, a.open, rb)) return old;
      const bot = BOTS.some((b) => b.id === form.get(`bot_${gi}`)) ? form.get(`bot_${gi}`) : old.bot;
      const clampM = (x) => { const v = Number(x); return Number.isFinite(v) ? Math.round(Math.min(MULT_MAX, Math.max(MULT_MIN, v)) * 100) / 100 : 1; };
      const one = clampM(form.get(`mult_${gi}`) ?? 1);
      const per = form.get(`detail_${gi}`) === '1';
      const mult = Object.fromEntries(TIER_KEYS.map((t) => [t, per ? clampM(form.get(`m_${gi}_${t}`) ?? one) : one]));
      return form.has(`bot_${gi}`) ? { bot, mult } : old;
    });
    const points = form.get('points') === '1';
    await db.query('UPDATE city_plan SET len = $1, groups = $2, points = $3, updated = $4 WHERE idx = $5', [len, JSON.stringify(groups), points, now(), c.idx]);
    const doIt = String(form.get('do') ?? 'save');
    if (doIt === 'save') return back('Kaydedildi. Bölümler değişmedi; değiştirmek için "üret".');
    const q = await queueState(db);
    if (q && q.done < q.total) return back('Bir üretim sürüyor ya da yarıda kaldı; önce bitir ya da durdur.');
    const fresh = await loadPlan(db);
    const fc = fresh.find((x) => x.idx === c.idx);
    const gis = doIt.startsWith('gen_') ? [Number(doIt.slice(4))] : fc.groups.map((_, gi) => gi);
    const levels = [];
    for (const gi of gis) {
      if (!groupEditable(fc, gi, a.open, rb)) continue;
      const s = fc.start + gi * 10;
      for (let n = s; n <= Math.min(fc.end, s + 9); n++) levels.push(n);
    }
    if (!levels.length) return back('Üretilecek bölüm yok (hepsi açık ve kilitli).');
    await startLevels(db, `${fc.name} ${levels[0]}–${levels.at(-1)}`, levels);
    return back('');
  }
  return null;
}
