// Weekly challenge ("Meydan okuma"): a pack of special levels (1–30) open for a date range.
// Each level pays its normal reward (twice as much won without help: no boosters, no continues);
// finishing the whole pack pays a bonus. Levels are generated here, judged by a bot (core/bots.ts),
// and sent with /levels.json as {challenge: {...}} while the pack is live (game 1.1 on). The game
// reports "chal" events ({cid, k, act: "start" | "win" | "done", clean}).
import { BOTS, botById } from './core/bots.ts';
import { tierFor } from './core/tier.ts';
import { bandFor, MULT_FIT_SCRIPT, MULT_MAX, MULT_MIN, presetsFor, TIER_KEYS, TIER_NAMES } from './difficulty.js';
import { LANG_TR, LANGS, work } from './editor.js';
import { esc, page, flashOf } from './ui.js';
import { botName } from './terms.js';

export const CHALLENGE_SCHEMA = `
CREATE TABLE IF NOT EXISTS challenges (
  id SERIAL PRIMARY KEY,
  title JSONB NOT NULL,        -- {"tr": "Kış maratonu", "en": "Winter marathon", ...}
  starts BIGINT NOT NULL,
  ends BIGINT NOT NULL,
  len INTEGER NOT NULL,        -- levels in the pack
  bot TEXT NOT NULL,
  mult JSONB NOT NULL,         -- per tier, as on the Şehirler page
  bonus INTEGER NOT NULL,      -- coins for finishing the pack
  created BIGINT NOT NULL
);
CREATE TABLE IF NOT EXISTS challenge_levels (
  cid INTEGER NOT NULL,
  k INTEGER NOT NULL,          -- 1-based place in the pack
  packed JSONB NOT NULL,
  info JSONB,
  PRIMARY KEY (cid, k)
);
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS from_level INTEGER NOT NULL DEFAULT 21; -- card shows from this road level on`;

/** Level number the generator works with: well past the tutorials, so every mechanic can turn up. */
export const genLevel = (k) => 200 + k;
const now = () => Math.floor(Date.now() / 1000);
const parseTime = (v) => (v ? Math.floor(Date.parse(`${v}:00+03:00`) / 1000) || null : null);
const toInput = (ts) => (ts ? new Date((Number(ts) + 3 * 3600) * 1000).toISOString().slice(0, 16) : '');
const fmt = (ts) => (ts ? new Date(Number(ts) * 1000).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' }) : '–');
const stateOf = (c, t = now()) => (t < c.starts ? 'zamanlandı' : t >= c.ends ? 'bitti' : 'yayında');
/** Next Monday 00:00 Istanbul time (UTC+3), as unix seconds. */
function nextMonday() {
  const d = new Date(Date.now() + 3 * 3600 * 1000);
  const add = ((8 - d.getUTCDay()) % 7) || 7;
  return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + add) / 1000) - 3 * 3600;
}

let running = null; // {cid, done, total}

/** Generates the pack's missing levels, one after another, in the background. */
async function fill(db, cid) {
  if (running) return;
  const c = (await db.query('SELECT * FROM challenges WHERE id = $1', [cid])).rows[0];
  if (!c) return;
  const have = new Set((await db.query('SELECT k FROM challenge_levels WHERE cid = $1', [cid])).rows.map((r) => r.k));
  const todo = Array.from({ length: c.len }, (_, i) => i + 1).filter((k) => !have.has(k));
  running = { cid, done: 0, total: todo.length };
  try {
    for (const k of todo) {
      const n = genLevel(k);
      const tier = tierFor(n);
      const r = await work('generate', { n, salt: cid * 1000 + k, bot: c.bot, target: bandFor(tier, c.mult[tier] ?? 1) });
      if (r.solvable) await db.query('INSERT INTO challenge_levels (cid, k, packed, info) VALUES ($1, $2, $3, $4) ON CONFLICT (cid, k) DO UPDATE SET packed = EXCLUDED.packed, info = EXCLUDED.info', [cid, k, JSON.stringify(r.packed), JSON.stringify({ ...r, packed: undefined })]);
      running.done++;
    }
  } finally {
    running = null;
  }
}

/** The live pack for the game, if its levels are all made. */
let cache = null;
export async function challengeForGame(db) {
  const t = now();
  if (cache && cache.until > t) return cache.value;
  const c = (await db.query('SELECT * FROM challenges WHERE starts <= $1 AND ends > $1 ORDER BY id DESC LIMIT 1', [t])).rows[0];
  let value;
  if (c) {
    const lv = (await db.query('SELECT k, packed FROM challenge_levels WHERE cid = $1 ORDER BY k', [c.id])).rows;
    if (lv.length === c.len) value = { id: c.id, title: c.title, ends: Number(c.ends), bonus: c.bonus, from: c.from_level ?? 21, levels: lv.map((r) => r.packed), base: genLevel(0) };
  }
  cache = { value, until: t + 60 };
  return value;
}

/** Packed level for the play-test page (src=ch&c=<id>&lv=<generator number>). */
export async function challengeLevel(db, cid, n) {
  return (await db.query('SELECT packed FROM challenge_levels WHERE cid = $1 AND k = $2', [cid, n - genLevel(0)])).rows[0]?.packed ?? null;
}

function form(c) {
  const t = c?.title ?? {};
  const vals = TIER_KEYS.map((x) => c?.mult?.[x] ?? 1);
  const same = vals.every((v) => v === vals[0]);
  const one = same ? vals[0] : 1;
  const locked = c && stateOf(c) !== 'zamanlandı';
  const dis = locked ? 'disabled' : '';
  const start = c?.starts ?? nextMonday();
  return `<form method="post" action="/challenge/save" class="panel setcard">
    <input type="hidden" name="id" value="${c?.id ?? ''}">
    <div class="card-h"><h2>${c ? `Paket #${c.id}` : 'Yeni meydan okuma paketi'}</h2>${c ? '<a class="btn" href="/challenge">+ Yeni</a>' : ''}</div>
    <div class="setrow notifrow"><div><b>Başlık</b><span>Ana ekrandaki kartta görünür. Türkçe ve İngilizce zorunlu.</span>
      <details><summary class="small">Diğer diller</summary><div class="langgrid">${LANGS.slice(2).map((l) => `<label>${LANG_TR[l]}<input name="t_${l}" value="${esc(t[l] ?? '')}" maxlength="40"></label>`).join('')}</div></details></div>
      <div class="nctl"><label>Türkçe<input name="t_tr" value="${esc(t.tr ?? '')}" required maxlength="40" placeholder="Kış maratonu"></label><label>İngilizce<input name="t_en" value="${esc(t.en ?? '')}" required maxlength="40" placeholder="Winter marathon"></label></div></div>
    <div class="setrow"><div><b>Tarih</b><span>İstanbul saati. Varsayılan: önümüzdeki Pazartesi 00:00'dan bir hafta.</span></div>
      <div class="nctl"><label>Başlangıç<input type="datetime-local" name="starts" value="${toInput(start)}" required ${dis}></label><label>Bitiş<input type="datetime-local" name="ends" value="${toInput(c?.ends ?? start + 7 * 86400)}" required></label></div></div>
    <div class="setrow"><div><b>Paket</b><span>Bölüm sayısı, hakem bot ve çarpan (şehirlerdeki gibi). Paket başlayınca bölümler kilitlenir.</span></div>
      <div class="nctl"><label>Bölüm<input name="len" value="${c?.len ?? 10}" inputmode="numeric" style="width:80px" ${dis}></label>
        <label>Hakem bot<select name="bot" data-bot-for="mult" ${dis}>${BOTS.map((b) => `<option value="${b.id}" ${b.id === (c?.bot ?? 'b3') ? 'selected' : ''}>${esc(botName(b.id))}</option>`).join('')}</select></label>
        <label>Çarpan<select name="mult" data-plain ${dis}>${[...new Set([...presetsFor(c?.bot ?? 'b3'), one])].sort((a, b) => a - b).map((p) => `<option value="${p}" ${p === one ? 'selected' : ''}>×${p}</option>`).join('')}</select></label></div></div>
    <div class="setrow"><div><b>Ödül</b><span>Her bölüm normal ödülünü verir; jokersiz ve reklamsız geçilen bölüm 2 katını. Paketin hepsini bitirene ek bonus.</span></div>
      <div class="unit"><input name="bonus" value="${c?.bonus ?? 500}" inputmode="numeric"><em>jeton bonus</em></div></div>
    <div class="setrow"><div><b>Açılış bölümü</b><span>Kart, ana yolda bu bölüme gelmiş oyunculara görünür (21: ilk şehri bitirenler; 1: herkes). Paket yayındayken de değiştirilebilir; oyunlara en geç 1 dakikada ulaşır.</span></div>
      <div class="unit"><input name="from" value="${c?.from_level ?? 21}" inputmode="numeric"><em>. bölümden itibaren</em></div></div>
    <div class="setfoot"><span class="muted small">${locked ? 'Paket başladı: bölümler ve ayarları kilitli; başlık, bitiş, bonus ve açılış bölümü değişebilir.' : 'Kaydedince eksik bölümler arka planda üretilir.'}</span><button class="primary">Kaydet${locked ? '' : ' ve üret'}</button></div>
  </form>`;
}

export async function challengePage(db, url) {
  const [list, stats] = await Promise.all([
    db.query(`SELECT c.*, (SELECT COUNT(*) FROM challenge_levels l WHERE l.cid = c.id) AS made FROM challenges c ORDER BY starts DESC LIMIT 30`),
    db.query(`SELECT (data->>'cid')::int AS cid, (data->>'k')::int AS k,
        COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'start') AS players,
        COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'win') AS winners,
        COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'win' AND (data->>'clean')::boolean) AS clean,
        COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'done') AS done
      FROM events WHERE name = 'chal' GROUP BY 1, 2`),
  ]);
  const edit = url.searchParams.get('c') ? list.rows.find((c) => c.id === Number(url.searchParams.get('c'))) : null;
  const statOf = (cid, k) => stats.rows.find((r) => r.cid === cid && r.k === k) ?? {};
  let detail = '';
  if (edit) {
    const lv = (await db.query('SELECT k, info FROM challenge_levels WHERE cid = $1 ORDER BY k', [edit.id])).rows;
    const pct = (v) => (v === undefined || v === null ? '–' : `%${Math.round(Number(v))}`);
    const locked = stateOf(edit) !== 'zamanlandı';
    const rows = Array.from({ length: edit.len }, (_, i) => i + 1).map((k) => {
      const r = lv.find((x) => x.k === k);
      const s = statOf(edit.id, k);
      const n = genLevel(k);
      return `<tr><td>${k}</td><td>${esc(TIER_NAMES[r?.info?.tier ?? tierFor(n)])}</td>
        <td>${!r ? '<span class="muted">üretilmedi</span>' : r.info?.bot ? `${esc(botName(r.info.bot))} <b class="${r.info.inBand === false ? 'bad' : 'good'}">${pct(r.info.wr)}</b>` : '<span class="muted" title="Üretim bilgisi yok (ör. canlıdan kopyalanmış bölüm)">bilinmiyor</span>'}</td>
        <td><span class="bots3">${r?.info ? `${pct(r.info.bots?.b0)} · ${pct(r.info.bots?.b3)} · ${pct(r.info.bots?.h10)}` : '–'}</span></td>
        <td>${s.players ?? 0}</td><td>${s.winners ?? 0}</td><td>${s.clean ?? 0}</td>
        <td>${r ? `<a class="btn primary" href="/play/play.html?lv=${n}&src=ch&c=${edit.id}">▶</a>` : ''}${r && !locked ? ` <form method="post" action="/challenge/regen" class="inline"><input type="hidden" name="id" value="${edit.id}"><input type="hidden" name="k" value="${k}"><button>Yeniden üret</button></form>` : ''}</td></tr>`;
    }).join('');
    const done = stats.rows.filter((r) => r.cid === edit.id).reduce((t, r) => Math.max(t, Number(r.done ?? 0)), 0);
    detail = `<h2 id="paket">Bölümler</h2>
      ${running?.cid === edit.id ? `<div class="flash">Üretiliyor: ${running.done} / ${running.total}. Sayfayı yenileyince ilerleme görünür.</div>` : Number(edit.made) < edit.len ? `<div class="flash">${edit.made} / ${edit.len} bölüm hazır. <form method="post" action="/challenge/fill" class="inline"><input type="hidden" name="id" value="${edit.id}"><button class="primary">Eksikleri üret</button></form></div>` : ''}
      <div class="scroll"><table><thead><tr><th>#</th><th>Tür</th><th>Hakem</th><th>Acemi · Dikkatli · Usta</th><th>Deneyen</th><th>Geçen</th><th>Yardımsız geçen</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="muted small">Paketi bitiren oyuncu: <b>${done}</b>. Oyuncular paket tamamen hazır olmadan görmez.</p>`;
  }
  const rows = list.rows.map((c) => {
    const s = stateOf(c);
    return `<tr><td><a href="/challenge?c=${c.id}#paket">#${c.id} ${esc(c.title?.tr ?? '')}</a></td><td><span class="tag ${s === 'yayında' ? 'green' : s === 'zamanlandı' ? 'yellow' : ''}">${s}</span></td>
      <td>${esc(fmt(c.starts))} → ${esc(fmt(c.ends))}</td><td>${c.made} / ${c.len}</td><td>${esc(botName(c.bot))}</td><td>${c.bonus}</td><td>${c.from_level ?? 21}. bölüm</td>
      <td>${s === 'zamanlandı' ? `<form method="post" action="/challenge/delete" class="inline" data-confirm="Bu zamanlanmış paket silinsin mi? Henüz oyuncuya gitmedi; geri alınamaz." data-confirm-ok="Sil" data-confirm-title="Paketi sil"><input type="hidden" name="id" value="${c.id}"><button class="danger">Sil</button></form>` : ''}</td></tr>`;
  }).join('');
  const body = `<div class="top"><div><h1>Meydan okuma</h1><p class="muted" style="margin:0">Belirli tarihlerde açık özel bölüm paketleri. Ana ekranda bir kartla görünür (oyunun 1.1.0 ve sonraki sürümleri).</p></div></div>
    ${form(edit)}
    ${detail}
    <h2>Paketler</h2>${list.rows.length ? `<div class="scroll"><table><thead><tr><th>Paket</th><th>Durum</th><th>Tarih</th><th>Bölüm</th><th>Hakem</th><th>Bonus</th><th>Açılış</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="muted">Henüz paket yok.</p>'}`;
  return page('/challenge', 'Meydan okuma', body + MULT_FIT_SCRIPT, flashOf(url));
}

export async function challengeAction(db, path, f) {
  if (!path.startsWith('/challenge/')) return null;
  const id = Number(f.get('id')) || null;
  const back = (m, c = id) => `/challenge?${c ? `c=${c}&` : ''}msg=${encodeURIComponent(m)}${c ? '#paket' : ''}`;
  const c = id ? (await db.query('SELECT * FROM challenges WHERE id = $1', [id])).rows[0] : null;
  if (path === '/challenge/delete') {
    if (!c || stateOf(c) !== 'zamanlandı') return back('Başlamış ya da bitmiş paket silinemez.', null);
    await db.query('DELETE FROM challenge_levels WHERE cid = $1', [id]);
    await db.query('DELETE FROM challenges WHERE id = $1', [id]);
    return back('Paket silindi.', null);
  }
  if (path === '/challenge/fill') {
    if (!c) return back('Paket yok.', null);
    void fill(db, id);
    return back('Eksik bölümler üretiliyor.');
  }
  if (path === '/challenge/regen') {
    const k = Number(f.get('k'));
    if (!c || stateOf(c) !== 'zamanlandı') return back('Paket başladı; bölümler kilitli.');
    if (running) return back('Bir üretim sürüyor; bitince tekrar dene.');
    await db.query('DELETE FROM challenge_levels WHERE cid = $1 AND k = $2', [id, k]);
    void fill(db, id);
    cache = null;
    return back(`${k}. bölüm yeniden üretiliyor.`);
  }
  if (path !== '/challenge/save') return null;
  const title = {};
  for (const l of LANGS) { const v = String(f.get(`t_${l}`) ?? '').trim().slice(0, 40); if (v) title[l] = v; }
  if (!title.tr || !title.en) return back('Türkçe ve İngilizce başlık gerekli; kaydedilmedi.');
  const ends = parseTime(f.get('ends'));
  const bonus = Number(f.get('bonus'));
  if (!Number.isInteger(bonus) || bonus < 0 || bonus > 100000) return back('Bonus 0–100000 jeton olmalı; kaydedilmedi.');
  const from = Number(f.get('from') ?? 21);
  if (!Number.isInteger(from) || from < 1 || from > 10000) return back('Açılış bölümü 1–10000 olmalı; kaydedilmedi.');
  if (c && stateOf(c) !== 'zamanlandı') {
    if (!ends || ends <= Number(c.starts)) return back('Bitiş, başlangıçtan sonra olmalı; kaydedilmedi.');
    await db.query('UPDATE challenges SET title = $1, ends = $2, bonus = $3, from_level = $4 WHERE id = $5', [JSON.stringify(title), ends, bonus, from, id]);
    cache = null;
    return back('Kaydedildi (paket başladığı için yalnızca başlık, bitiş, bonus ve açılış bölümü).');
  }
  const starts = parseTime(f.get('starts'));
  const len = Number(f.get('len'));
  const bot = BOTS.some((b) => b.id === f.get('bot')) ? f.get('bot') : 'b3';
  const m = Math.round(Math.min(MULT_MAX, Math.max(MULT_MIN, Number(f.get('mult')) || 1)) * 100) / 100;
  const mult = Object.fromEntries(TIER_KEYS.map((t) => [t, m]));
  if (!starts || !ends || ends <= starts) return back('Geçerli bir tarih aralığı gerekli; kaydedilmedi.');
  if (!Number.isInteger(len) || len < 1 || len > 30) return back('Bölüm sayısı 1–30 olmalı; kaydedilmedi.');
  const vals = [JSON.stringify(title), starts, ends, len, bot, JSON.stringify(mult), bonus];
  let cid = id;
  if (c) {
    const changed = c.len !== len || c.bot !== bot || JSON.stringify(c.mult) !== JSON.stringify(mult);
    await db.query('UPDATE challenges SET title = $1, starts = $2, ends = $3, len = $4, bot = $5, mult = $6, bonus = $7, from_level = $8 WHERE id = $9', [...vals, from, id]);
    // New judge or multiplier: the old levels no longer fit, make them again.
    if (changed) await db.query('DELETE FROM challenge_levels WHERE cid = $1', [id]);
    else await db.query('DELETE FROM challenge_levels WHERE cid = $1 AND k > $2', [id, len]);
  } else cid = (await db.query('INSERT INTO challenges (title, starts, ends, len, bot, mult, bonus, created, from_level) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id', [...vals, now(), from])).rows[0].id;
  void fill(db, cid);
  cache = null;
  return back(`Kaydedildi; ${len} bölüm arka planda üretiliyor (${botName(bot)} ×${m}).`, cid);
}
