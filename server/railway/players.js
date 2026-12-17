// Players page of the admin panel: every random player ID (save.pid, build 5 on) with its
// progress, and one player's full history. The ID ties events together and nothing else.
import { esc, cards, page, table } from './ui.js';
import { OS_NAME, osOf, osSwitch } from './pages.js';
import { loadPlan, pointsFactorSql } from './citiespage.js';
import { playerGifts, what } from './giftpage.js';
import { buyPlaceLabel } from './revenue.js';

const PID = /^[0-9a-f-]{36}$/;
const PAGE = 50;
const when = (ts) => (ts ? new Date(Number(ts) * 1000).toISOString().replace('T', ' ').slice(0, 16) : '–');
const ago = (ts) => {
  const s = Math.floor(Date.now() / 1000) - Number(ts);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} sa önce`;
  return `${Math.floor(s / 86400)} gün önce`;
};
/** iOS / Android as a small tag. */
const osTag = (os) => (os ? `<span class="tag os-${esc(os)}">${esc(OS_NAME[os] ?? os)}</span>` : '–');
const short = (pid) => `${pid.slice(0, 8)}…`;
const mins = (sec) => (Number(sec) ? `${Math.round(Number(sec) / 60)} dk` : '–');

/** Columns the list can be sorted by (click a header): key → SQL over the per-player summary. */
const SORTS = {
  score: 'score', last: 'last', first: 'first', days: 'days', sessions: 'sessions', play_sec: 'play_sec', max_lv: 'max_lv',
  wins: 'wins', fails: 'fails', rate: 'rate', ads: 'ads', buys: 'buys', v: 'v', lang: 'lang', os: 'os',
};
const DAY = 86400;
/** "Son görülme" and "İlk görülme" choices: key → [label, SQL with :now]. */
const SEEN = {
  '1d': ['Son 24 saatte', 'last >= :now - 86400'], '7d': ['Son 7 günde', 'last >= :now - 7 * 86400'], '30d': ['Son 30 günde', 'last >= :now - 30 * 86400'],
  gone3: ['3+ gündür yok', 'last < :now - 3 * 86400'], gone7: ['7+ gündür yok', 'last < :now - 7 * 86400'], gone30: ['30+ gündür yok', 'last < :now - 30 * 86400'],
};
const FIRST = {
  '1d': ['Son 24 saatte geldi', 'first >= :now - 86400'], '7d': ['Son 7 günde geldi', 'first >= :now - 7 * 86400'],
  '30d': ['Son 30 günde geldi', 'first >= :now - 30 * 86400'], old30: ['30 günden eski', 'first < :now - 30 * 86400'],
};
const LEVELS_PER_CITY = 20;

/**
 * Bagaj Puanı (leaderboard score). A won level is worth its tier's points, scaled down for each
 * failed try before the win and for each kind of help in the winning attempt, with a bonus for a
 * clean win (first try, no help). Only the best result of each level counts, so replays can raise
 * the total but never farm it. The numbers live here so they can be tuned in one place.
 */
export const SCORE = {
  base: { easy: 100, normal: 200, hard: 350, super: 600 },
  tries: [1, 1, 0.85, 0.75, 0.65, 0.55], // index = try (1..), last value for 5+
  joker: 0.15, cont: 0.2, pack: 0.1, helpFloor: 0.4, clean: 1.2,
};
const n0 = (k) => `COALESCE((data->>'${k}')::int, 0)`;
const HELPS = `(${n0('crane')} + ${n0('sorter')} + ${n0('dock')})`;
const CONTS = n0('cont');
const PACK = `(${n0('help')} > 0)`;
const TRY = 'GREATEST(COALESCE(try, 1), 1)';
/** SQL for the score of one winning level_end row. */
/** SQL for the score of one winning level_end row; `factor` scales cities whose points tick is on. */
export const scoreSql = (factor = '1') => `ROUND(
  ${factor} *
  (CASE tier ${Object.entries(SCORE.base).map(([k, v]) => `WHEN '${k}' THEN ${v}`).join(' ')} ELSE ${SCORE.base.normal} END)
  * (CASE ${SCORE.tries.slice(2, -1).map((v, i) => `WHEN ${TRY} = ${i + 2} THEN ${v}`).join(' ')} WHEN ${TRY} <= 1 THEN 1 ELSE ${SCORE.tries.at(-1)} END)
  * GREATEST(${SCORE.helpFloor}, 1 - ${SCORE.joker} * ${HELPS} - ${SCORE.cont} * ${CONTS} - CASE WHEN ${PACK} THEN ${SCORE.pack} ELSE 0 END)
  * (CASE WHEN ${TRY} <= 1 AND ${HELPS} = 0 AND ${CONTS} = 0 AND NOT ${PACK} THEN ${SCORE.clean} ELSE 1 END))::int`;
/** Per player: total of each level's best score, and how many levels were won cleanly. */
const scoresCte = (factor) => `best AS (
    SELECT pid, lv, MAX(${scoreSql(factor)}) AS pts, BOOL_OR(${TRY} <= 1 AND ${HELPS} = 0 AND ${CONTS} = 0 AND NOT ${PACK}) AS clean
    FROM events WHERE name = 'level_end' AND res = 'win' AND pid IS NOT NULL AND lv IS NOT NULL GROUP BY pid, lv),
  sc AS (SELECT pid, SUM(pts)::int AS score, COUNT(*) FILTER (WHERE clean) AS cleans, RANK() OVER (ORDER BY SUM(pts) DESC) AS rank FROM best GROUP BY pid)`;
const SCORE_HELP = `<details class="panel small" style="margin:10px 0"><summary><b>Bagaj Puanı nasıl hesaplanır?</b></summary>
  <p>Her geçilen bölüm bir kez sayılır; tekrar oynanırsa yalnızca daha iyi sonuç puanı artırır. Bölüm puanı = zorluk × deneme × yardım (× temiz geçiş).</p>
  <p><b>Zorluk:</b> kolay ${SCORE.base.easy}, normal ${SCORE.base.normal}, zor ${SCORE.base.hard}, süper ${SCORE.base.super}.
  <b>Deneme:</b> 1. ×1, 2. ×${SCORE.tries[2]}, 3. ×${SCORE.tries[3]}, 4. ×${SCORE.tries[4]}, 5+ ×${SCORE.tries[5]}.
  <b>Yardım</b> (kazandığı denemede): joker başına −%${SCORE.joker * 100}, devam başına −%${SCORE.cont * 100}, yardım paketi −%${SCORE.pack * 100}, en az ×${SCORE.helpFloor}.
  <b>Temiz geçiş</b> (ilk deneme, yardımsız): ×${SCORE.clean}.</p>
  <p><b>Zor şehirler:</b> Şehirler sayfasında "Bagaj Puanı çarpan kadar artsın" seçilen şehirlerde bölüm puanı o şehrin zorluk çarpanıyla çarpılır (×1.2 şehirde çok zor bölüm 600 yerine 720).</p></details>`;

export async function players(db, url) {
  const sp = url.searchParams;
  const id = (sp.get('id') ?? '').trim().toLowerCase();
  if (PID.test(id)) return player(db, id, url);
  const get = (k) => (sp.get(k) ?? '').trim();
  const num = (k) => (/^\d{1,6}$/.test(get(k)) ? Number(get(k)) : null);
  const f = {
    q: get('q').toLowerCase().replace(/[^0-9a-f-]/g, ''),
    seen: SEEN[get('seen')] ? get('seen') : '',
    first: FIRST[get('first')] ? get('first') : '',
    city: num('city'),
    lvmin: num('lvmin'), lvmax: num('lvmax'), daysmin: num('daysmin'), winsmin: num('winsmin'),
    buy: ['yes', 'no'].includes(get('buy')) ? get('buy') : '',
    ads: ['yes', 'no'].includes(get('ads')) ? get('ads') : '',
    v: get('v').slice(0, 24), lang: get('lang').slice(0, 8),
  };
  // Old links used sort=level / time: map them to the column keys.
  const oldSort = { level: 'max_lv', time: 'play_sec' }[get('sort')];
  const sort = SORTS[oldSort ?? get('sort')] ? (oldSort ?? get('sort')) : 'last';
  const dir = get('dir') === 'asc' ? 'asc' : 'desc';
  const pg = Math.max(0, num('p') ?? 0);
  const now = Math.floor(Date.now() / 1000);

  const p = [];
  const arg = (v) => (p.push(v), `$${p.length}`);
  const inner = ['pid IS NOT NULL'];
  if (f.q) inner.push(`pid LIKE ${arg(`${f.q}%`)}`);
  const outer = [];
  if (f.seen) outer.push(SEEN[f.seen][1].replaceAll(':now', String(now)));
  if (f.first) outer.push(FIRST[f.first][1].replaceAll(':now', String(now)));
  if (f.city !== null) outer.push(`max_lv BETWEEN ${f.city * LEVELS_PER_CITY + 1} AND ${(f.city + 1) * LEVELS_PER_CITY}`);
  if (f.lvmin !== null) outer.push(`max_lv >= ${f.lvmin}`);
  if (f.lvmax !== null) outer.push(`max_lv <= ${f.lvmax}`);
  if (f.daysmin !== null) outer.push(`days >= ${f.daysmin}`);
  if (f.winsmin !== null) outer.push(`wins >= ${f.winsmin}`);
  if (f.buy) outer.push(f.buy === 'yes' ? 'buys > 0' : 'buys = 0');
  if (f.ads) outer.push(f.ads === 'yes' ? 'ads > 0' : 'ads = 0');
  if (f.v) outer.push(`v = ${arg(f.v)}`);
  if (f.lang) outer.push(`lang = ${arg(f.lang)}`);
  // Platform (top switch): by the player's latest platform.
  const os = osOf(url);
  if (os) outer.push(`os = ${arg(os)}`);

  const factor = pointsFactorSql(await loadPlan(db));
  const [list, opts] = await Promise.all([
    db.query(`WITH ${scoresCte(factor)}, s AS (
        SELECT pid, MIN(ts) AS first, MAX(ts) AS last, COUNT(DISTINCT ts / ${DAY}) AS days,
          COUNT(*) FILTER (WHERE name = 'session') AS sessions,
          SUM((data->>'sec')::int) FILTER (WHERE name = 'session') AS play_sec,
          MAX(lv) FILTER (WHERE name = 'level_start') AS max_lv,
          COUNT(*) FILTER (WHERE name = 'level_end' AND res = 'win') AS wins,
          COUNT(*) FILTER (WHERE name = 'level_fail') AS fails,
          COUNT(*) FILTER (WHERE name = 'ad_reward' AND (data->>'ok')::boolean) AS ads,
          COUNT(*) FILTER (WHERE name = 'shop' AND data->>'act' = 'buy' AND data->>'r' = 'ok') AS buys,
          (ARRAY_AGG(v ORDER BY ts DESC))[1] AS v, (ARRAY_AGG(lang ORDER BY ts DESC))[1] AS lang, (ARRAY_AGG(os ORDER BY ts DESC))[1] AS os
        FROM events WHERE ${inner.join(' AND ')} GROUP BY pid),
      r AS (SELECT s.*, COALESCE(sc.score, 0) AS score, COALESCE(sc.cleans, 0) AS cleans,
          sc.rank,
          CASE WHEN wins + fails > 0 THEN ROUND(100.0 * wins / (wins + fails)) END AS rate
        FROM s LEFT JOIN sc USING (pid))
      SELECT *, COUNT(*) OVER () AS total FROM r ${outer.length ? `WHERE ${outer.join(' AND ')}` : ''}
      ORDER BY ${SORTS[sort]} ${dir} NULLS LAST, last DESC LIMIT ${PAGE} OFFSET ${pg * PAGE}`, p),
    db.query(`SELECT ARRAY_AGG(DISTINCT v) FILTER (WHERE v IS NOT NULL) AS vs, ARRAY_AGG(DISTINCT lang) FILTER (WHERE lang IS NOT NULL) AS langs,
        MAX(lv) FILTER (WHERE name = 'level_start') AS top FROM events WHERE pid IS NOT NULL`),
  ]);
  const n = Number(list.rows[0]?.total ?? 0);
  const o = opts.rows[0] ?? {};
  const state = { ...Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '' && v !== null)), sort, dir };
  const link = (extra) => `/players?${new URLSearchParams({ ...state, ...extra })}`;
  const sel = (name, choices, cur, any = 'Hepsi') => `<select name="${name}" onchange="this.form.submit()"><option value="">${any}</option>${choices
    .map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const cities = Array.from({ length: Math.max(1, Math.ceil((Number(o.top) || 20) / LEVELS_PER_CITY)) },
    (_, i) => [i, `Şehir ${i + 1} (${i * LEVELS_PER_CITY + 1}–${(i + 1) * LEVELS_PER_CITY})`]);
  const numIn = (name, ph) => `<input name="${name}" value="${esc(f[name] ?? '')}" placeholder="${ph}" inputmode="numeric" size="5">`;
  const active = Object.keys(state).filter((k) => !['sort', 'dir'].includes(k)).length;
  const filters = `<details class="panel filters" data-wide-open ${active ? 'open' : ''} style="margin:14px 0"><summary><b>Filtreler</b>${active ? `<span class="count">${active}</span>` : ''}</summary><form method="get" class="row">
    <input type="hidden" name="sort" value="${sort}"><input type="hidden" name="dir" value="${dir}">
    <label>Kimlik<input name="q" value="${esc(f.q)}" placeholder="ilk haneler" size="10"></label>
    <label>Son görülme${sel('seen', Object.entries(SEEN).map(([k, [l]]) => [k, l]), f.seen)}</label>
    <label>İlk görülme${sel('first', Object.entries(FIRST).map(([k, [l]]) => [k, l]), f.first)}</label>
    <label>Şehir (en ileri bölüm)${sel('city', cities, f.city ?? '')}</label>
    <label>Bölüm en az${numIn('lvmin', 'örn. 10')}</label><label>Bölüm en çok${numIn('lvmax', 'örn. 40')}</label>
    <label>Aktif gün en az${numIn('daysmin', 'örn. 3')}</label><label>Kazanma en az${numIn('winsmin', 'örn. 5')}</label>
    <label>Satın alma${sel('buy', [['yes', 'Aldı'], ['no', 'Almadı']], f.buy)}</label>
    <label>Reklam${sel('ads', [['yes', 'İzledi'], ['no', 'İzlemedi']], f.ads)}</label>
    <label>Sürüm${sel('v', (o.vs ?? []).sort().reverse().map((v) => [v, v]), f.v)}</label>
    <label>Dil${sel('lang', (o.langs ?? []).sort().map((v) => [v, v]), f.lang)}</label>
    <button class="primary">Uygula</button>${active ? `<a class="btn" href="/players?sort=${sort}&dir=${dir}">Temizle</a>` : ''}</form></details>`;
  const nav = n > PAGE ? `<p class="row small">${pg > 0 ? `<a href="${link({ p: pg - 1 })}">← Önceki</a>` : ''}<span class="muted">${pg * PAGE + 1}–${Math.min(n, (pg + 1) * PAGE)} / ${n}</span>${(pg + 1) * PAGE < n ? `<a href="${link({ p: pg + 1 })}">Sonraki →</a>` : ''}</p>` : '';
  const cols = [
    ['pid', 'Oyuncu', (v) => `<a href="/players?id=${esc(v)}"><code>${esc(short(v))}</code></a>`],
    ['score', 'Bagaj Puanı', (v, r) => `<b>${esc(Number(v).toLocaleString('tr-TR'))}</b> ${r.rank ? `<span class="muted small">#${esc(r.rank)}</span>` : ''}`],
    ['cleans', 'Temiz geçiş'],
    ['last', 'Son görülme', (v) => `<span title="${esc(when(v))}">${esc(ago(v))}</span>`], ['first', 'İlk görülme', (v) => esc(when(v).slice(0, 10))],
    ['days', 'Aktif gün'], ['sessions', 'Oturum'], ['play_sec', 'Toplam süre', (v) => mins(v)], ['max_lv', 'En ileri bölüm'],
    ['wins', 'Kazanma'], ['fails', 'Kayıp'], ['rate', 'Kazanma %', (v) => (v === null ? '–' : `${v}%`)], ['ads', 'Reklam'],
    ['buys', 'Satın alma', (v) => (Number(v) ? `<span class="tag yellow">${esc(v)}</span>` : '0')], ['v', 'Sürüm'], ['lang', 'Dil'],
    ['os', 'Platform', (v) => osTag(v)],
  ];
  // A header click sorts by that column; clicking the sorted one flips the direction.
  const head = cols.map(([k, l]) => {
    if (!SORTS[k]) return `<th>${esc(l)}</th>`;
    const on = k === sort;
    const nd = on ? (dir === 'desc' ? 'asc' : 'desc') : ['v', 'lang', 'os'].includes(k) ? 'asc' : 'desc';
    return `<th><a href="${link({ sort: k, dir: nd, p: 0 })}" style="color:inherit;text-decoration:none">${esc(l)}${on ? (dir === 'desc' ? ' ▼' : ' ▲') : ''}</a></th>`;
  }).join('');
  const rows = list.rows.map((r) => `<tr>${cols.map(([k, , fmt]) => `<td>${fmt ? fmt(r[k], r) : esc(r[k] ?? '–')}</td>`).join('')}</tr>`).join('');
  const tbl = list.rows.length
    ? `<div class="scroll"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`
    : `<p class="muted">${active ? 'Bu filtrelere uyan oyuncu yok.' : 'Henüz kimlikli olay yok (build 5 ile başlar).'}</p>`;
  const body = `<div class="top"><div><h1>Oyuncular</h1><p class="muted" style="margin:0">Cihazda üretilen rastgele oyuncu kimliğiyle (build 5 ve sonrası). İsim, e-posta, IP ya da reklam kimliği yok.</p></div>${osSwitch(url)}</div>
    ${filters}${SCORE_HELP}
    <p class="muted small">${n} oyuncu${active ? ' (filtreli)' : ''}. Sıralamak için sütun başlığına tıkla; tekrar tıklayınca yön değişir. Oyuncu kendi kimliğini oyunda Ayarlar ekranında görür.</p>
    ${tbl}${nav}`;
  return page('/players', 'Oyuncular', body);
}

/** One line of the timeline: what happened, in words. */
function describe(r) {
  const d = r.data ?? {};
  const lv = r.lv ? `Bölüm ${r.lv}` : '';
  switch (r.name) {
    case 'app_open': return `Uygulamayı açtı${r.lv ? ` (sıradaki bölüm ${r.lv})` : ''}`;
    case 'level_start': return `${lv} başladı · ${r.try}. deneme`;
    case 'level_end': return r.res === 'win'
      ? `<span class="good">${lv} kazandı</span> · ${'★'.repeat(Number(d.stars) || 0)} · ${d.sec ?? '?'} sn${d.cont ? ` · ${d.cont} devam` : ''}`
      : `${lv} bitti (${esc(r.res ?? '?')})`;
    case 'level_fail': return `<span class="bad">${lv} kaybetti</span> · ${d.sec ?? '?'} sn · ${esc(d.help ?? '')}`;
    case 'booster': return `${lv} joker: ${esc(d.id)} (${esc(d.src)})${d.place ? ` <span class="tag">${esc(d.place === 'fail' ? 'Kaybedince' : d.place)}</span>` : ''}`;
    case 'ad_reward': return `Reklam (${esc(d.place)}) · ${d.ok ? 'izledi' : 'izlemedi'}`;
    case 'gift': return `<span class="good">Hediye aldı</span>: ${esc(what(d) || '?')}${Number(d.n) > 1 ? ` (${Number(d.n)} hediye)` : ''}`;
    case 'build': return `Kartpostal ${Number(d.city) + 1}: parça eklendi${d.done ? ' · <span class="good">tamamlandı</span>' : ''} (${d.cost} yıldız)`;
    case 'share': return `Kartpostal ${Number(d.city) + 1} paylaştı`;
    case 'help_pack': return `Yardım paketi, aşama ${esc(d.stage)}`;
    case 'tutorial': return `Anlatım adımı ${esc(d.step)} · ${d.sec ?? '?'} sn`;
    case 'screen': return `Ekran: ${esc(d.s)}`;
    case 'tip': return `İpucu: ${esc(d.k)} (${esc(d.how ?? '')})`;
    case 'shop': return d.act === 'buy' ? `Mağaza: ${esc(d.id)}${d.place ? ` <span class="tag">${esc(buyPlaceLabel(d.place))}</span>` : ''} · ${d.r === 'ok' ? '<span class="tag yellow">satın aldı</span>' : esc(d.r)}` : 'Mağazayı açtı';
    case 'session': return `Oturum bitti · ${mins(d.sec)} · ${d.levels ?? 0} bölüm, ${d.wins ?? 0} kazanma`;
    default: return esc(r.name);
  }
}

async function player(db, pid, url) {
  const factor = pointsFactorSql(await loadPlan(db));
  const [sum, lvls, tl, scr] = await Promise.all([
    db.query(`SELECT MIN(ts) AS first, MAX(ts) AS last, COUNT(*) AS events, COUNT(DISTINCT ts / 86400) AS days,
        COUNT(*) FILTER (WHERE name = 'session') AS sessions,
        SUM((data->>'sec')::int) FILTER (WHERE name = 'session') AS play_sec,
        MAX(lv) FILTER (WHERE name = 'level_start') AS max_lv,
        COUNT(DISTINCT lv) FILTER (WHERE name = 'level_end' AND res = 'win') AS won,
        COUNT(*) FILTER (WHERE name = 'level_fail') AS fails,
        COUNT(*) FILTER (WHERE name = 'ad_reward' AND (data->>'ok')::boolean) AS ads,
        COUNT(*) FILTER (WHERE name = 'booster') AS boosters,
        COUNT(*) FILTER (WHERE name = 'shop' AND data->>'act' = 'buy' AND data->>'r' = 'ok') AS buys,
        COUNT(*) FILTER (WHERE name = 'build') AS pieces,
        (ARRAY_AGG(v ORDER BY ts DESC))[1] AS v, (ARRAY_AGG(lang ORDER BY ts DESC))[1] AS lang, (ARRAY_AGG(os ORDER BY ts DESC))[1] AS os
      FROM events WHERE pid = $1`, [pid]),
    db.query(`SELECT lv, MAX(tier) AS tier,
        COUNT(*) FILTER (WHERE name = 'level_start') AS starts,
        COUNT(*) FILTER (WHERE name = 'level_fail') AS fails,
        BOOL_OR(name = 'level_end' AND res = 'win') AS won,
        MAX((data->>'stars')::int) FILTER (WHERE name = 'level_end' AND res = 'win') AS stars,
        MIN(try) FILTER (WHERE name = 'level_end' AND res = 'win') AS win_try,
        SUM((data->>'sec')::int) FILTER (WHERE name IN ('level_end', 'level_fail')) AS sec,
        COUNT(*) FILTER (WHERE name = 'booster') AS boosters,
        COUNT(*) FILTER (WHERE name = 'ad_reward' AND (data->>'ok')::boolean) AS ads
      FROM events WHERE pid = $1 AND lv IS NOT NULL AND name IN ('level_start', 'level_end', 'level_fail', 'booster', 'ad_reward')
      GROUP BY lv ORDER BY lv DESC LIMIT 300`, [pid]),
    db.query(`SELECT ts, name, lv, try, res, data FROM events WHERE pid = $1 ORDER BY ts DESC, id DESC LIMIT 300`, [pid]),
    db.query(`WITH ${scoresCte(factor)}
      SELECT (SELECT json_object_agg(lv, json_build_array(pts, clean)) FROM best WHERE pid = $1) AS lv,
        sc.score, sc.cleans, sc.rank, (SELECT COUNT(*) FROM sc) AS ranked FROM sc WHERE pid = $1`, [pid]),
  ]);
  const sr = scr.rows[0] ?? {};
  const lvPts = sr.lv ?? {};
  for (const r of lvls.rows) [r.pts, r.clean] = lvPts[r.lv] ?? [null, false];
  const s = sum.rows[0];
  const gifts = await playerGifts(db, pid);
  const giftSection = `<h2>Hediyeler${gifts.count ? ` <span class="muted small">(${gifts.count})</span>` : ''}</h2>${gifts.html}`;
  // A player with statistics off sends no events, but can still have been sent gifts.
  if (!Number(s.events)) return page('/players', 'Oyuncu', `<p class="small"><a href="/players">← Bütün oyuncular</a></p>
    <div class="top"><div><h1>Oyuncu</h1><p class="muted" style="margin:0"><code>${esc(pid)}</code></p></div><a class="btn primary" href="/gifts?pid=${encodeURIComponent(pid)}" style="text-decoration:none">Hediye gönder</a></div>
    <p class="muted">Bu kimlikle olay yok: istatistik paylaşımı kapalı olabilir, ya da veriler silinmiş olabilir.</p>${giftSection}`);
  const TIER = { easy: 'kolay', normal: 'normal', hard: 'zor', super: 'çok zor' };
  const body = `<p class="small"><a href="/players">← Bütün oyuncular</a></p>
    <div class="top"><div><h1>Oyuncu</h1><p class="muted" style="margin:0"><code>${esc(pid)}</code></p></div><a class="btn primary" href="/gifts?pid=${encodeURIComponent(pid)}" style="text-decoration:none">Hediye gönder</a></div>
    ${cards([['Bagaj Puanı', sr.score ? Number(sr.score).toLocaleString('tr-TR') : '0'], ['Sıra', sr.rank ? `${sr.rank} / ${sr.ranked}` : '–'], ['Temiz geçiş', sr.cleans ?? 0],
      ['İlk görülme', when(s.first)], ['Son görülme', ago(s.last)], ['Aktif gün', s.days], ['Oturum', s.sessions], ['Toplam süre', mins(s.play_sec)],
      ['En ileri bölüm', s.max_lv ?? '–'], ['Geçilen bölüm', s.won], ['Kayıp', s.fails], ['Joker', s.boosters], ['İzlenen reklam', s.ads], ['Satın alma', s.buys], ['Kartpostal parçası', s.pieces]])}
    <p class="muted small">Sürüm ${esc(s.v ?? '–')} · dil ${esc(s.lang ?? '–')} · ${osTag(s.os)} · ${esc(s.events)} olay</p>
    ${SCORE_HELP}<h2>Bölümler</h2>${table(lvls.rows, [
      ['lv', 'Bölüm', (v) => `<a href="/editor?lv=${esc(v)}">${esc(v)}</a>`], ['tier', 'Zorluk', (v) => esc(TIER[v] ?? v ?? '–')],
      ['starts', 'Deneme'], ['fails', 'Kayıp'], ['won', 'Durum', (v) => (v ? '<span class="good">geçti</span>' : '<span class="muted">geçemedi</span>')],
      ['stars', 'Yıldız', (v) => (v ? '★'.repeat(Number(v)) : '–')],
      ['pts', 'Puan', (v, r) => (v === null ? '–' : `<b>${esc(v)}</b>${r.clean ? ' <span class="tag yellow">temiz</span>' : ''}`)], ['win_try', 'Kaçıncı denemede'], ['sec', 'Toplam sn'], ['boosters', 'Joker'], ['ads', 'Reklam'],
    ])}
    ${giftSection}
    <h2>Son 300 olay</h2>${table(tl.rows, [['ts', 'Zaman (UTC)', (v) => esc(when(v))], ['name', 'Ne oldu', (v, r) => describe(r)]])}
    <h2>Veri silme</h2><div class="panel"><form method="post" action="/privacy/delete" class="row" data-confirm="Bu oyuncunun bütün olayları kalıcı olarak silinecek. Geri alınamaz." data-confirm-word="SİL" data-confirm-ok="Kalıcı olarak sil" data-confirm-title="Oyuncu verisini sil">
      <input type="hidden" name="pid" value="${esc(pid)}"><span class="muted small" style="flex:1">Oyuncu verilerinin silinmesini isterse bu kimlikle gelen bütün olaylar kalıcı olarak silinir.</span><button class="danger">Bu oyuncunun verisini sil</button></form></div>`;
  return page('/players', `Oyuncu ${short(pid)}`, body);
}
