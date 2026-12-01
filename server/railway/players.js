// Players page of the admin panel: every random player ID (save.pid, build 5 on) with its
// progress, and one player's full history. The ID ties events together and nothing else.
import { esc, cards, page, table } from './ui.js';

const PID = /^[0-9a-f-]{36}$/;
const PAGE = 50;
const when = (ts) => (ts ? new Date(Number(ts) * 1000).toISOString().replace('T', ' ').slice(0, 16) : '–');
const ago = (ts) => {
  const s = Math.floor(Date.now() / 1000) - Number(ts);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} sa önce`;
  return `${Math.floor(s / 86400)} gün önce`;
};
const short = (pid) => `${pid.slice(0, 8)}…`;
const mins = (sec) => (Number(sec) ? `${Math.round(Number(sec) / 60)} dk` : '–');

const SORTS = {
  last: 'last DESC',
  first: 'first DESC',
  level: 'max_lv DESC NULLS LAST, last DESC',
  time: 'play_sec DESC NULLS LAST',
  buys: 'buys DESC, last DESC',
};

export async function players(db, url) {
  const id = (url.searchParams.get('id') ?? '').trim().toLowerCase();
  if (PID.test(id)) return player(db, id, url);
  const q = (url.searchParams.get('q') ?? '').trim().toLowerCase().replace(/[^0-9a-f-]/g, '');
  const sort = SORTS[url.searchParams.get('sort') ?? ''] ? url.searchParams.get('sort') : 'last';
  const pg = Math.max(0, Number(url.searchParams.get('p')) || 0);
  const p = [];
  let where = 'pid IS NOT NULL';
  if (q) {
    p.push(`${q}%`);
    where += ` AND pid LIKE $${p.length}`;
  }
  const [list, tot] = await Promise.all([
    db.query(`SELECT pid, MIN(ts) AS first, MAX(ts) AS last, COUNT(DISTINCT ts / 86400) AS days,
        COUNT(*) FILTER (WHERE name = 'session') AS sessions,
        SUM((data->>'sec')::int) FILTER (WHERE name = 'session') AS play_sec,
        MAX(lv) FILTER (WHERE name = 'level_start') AS max_lv,
        COUNT(*) FILTER (WHERE name = 'level_end' AND res = 'win') AS wins,
        COUNT(*) FILTER (WHERE name = 'level_fail') AS fails,
        COUNT(*) FILTER (WHERE name = 'ad_reward' AND (data->>'ok')::boolean) AS ads,
        COUNT(*) FILTER (WHERE name = 'shop' AND data->>'act' = 'buy' AND data->>'r' = 'ok') AS buys,
        (ARRAY_AGG(v ORDER BY ts DESC))[1] AS v, (ARRAY_AGG(lang ORDER BY ts DESC))[1] AS lang
      FROM events WHERE ${where} GROUP BY pid ORDER BY ${SORTS[sort]} LIMIT ${PAGE} OFFSET ${pg * PAGE}`, p),
    db.query(`SELECT COUNT(DISTINCT pid) AS n FROM events WHERE ${where}`, p),
  ]);
  const n = Number(tot.rows[0].n);
  const link = (o) => {
    const s = new URLSearchParams({ ...(q ? { q } : {}), sort, ...o });
    return `/players?${s}`;
  };
  const sortSel = [['last', 'Son görülen'], ['first', 'Yeni gelen'], ['level', 'En ileri bölüm'], ['time', 'En çok oynayan'], ['buys', 'Satın alan']]
    .map(([k, l]) => `<option value="${k}" ${k === sort ? 'selected' : ''}>${l}</option>`).join('');
  const nav = n > PAGE ? `<p class="row small">${pg > 0 ? `<a href="${link({ p: pg - 1 })}">← Önceki</a>` : ''}<span class="muted">${pg * PAGE + 1}–${Math.min(n, (pg + 1) * PAGE)} / ${n}</span>${(pg + 1) * PAGE < n ? `<a href="${link({ p: pg + 1 })}">Sonraki →</a>` : ''}</p>` : '';
  const body = `<div class="top"><div><h1>Oyuncular</h1><p class="muted" style="margin:0">Cihazda üretilen rastgele oyuncu kimliğiyle (build 5 ve sonrası). İsim, e-posta, IP ya da reklam kimliği yok.</p></div>
    <form method="get" class="row"><label>Kimlik ara<input name="q" value="${esc(q)}" placeholder="ilk birkaç hane" size="16"></label>
    <label>Sırala<select name="sort" onchange="this.form.submit()">${sortSel}</select></label><button>Ara</button></form></div>
    <p class="muted small">Oyuncu kendi kimliğini oyunda Ayarlar ekranında görür; destek için yazarsa buradan bulabilirsin. ${n} oyuncu.</p>
    ${table(list.rows, [
      ['pid', 'Oyuncu', (v) => `<a href="/players?id=${esc(v)}"><code>${esc(short(v))}</code></a>`],
      ['last', 'Son görülme', (v) => `<span title="${esc(when(v))}">${esc(ago(v))}</span>`], ['first', 'İlk görülme', (v) => esc(when(v).slice(0, 10))],
      ['days', 'Aktif gün'], ['sessions', 'Oturum'], ['play_sec', 'Toplam süre', (v) => mins(v)], ['max_lv', 'En ileri bölüm'],
      ['wins', 'Kazanma'], ['fails', 'Kayıp'], ['ads', 'Reklam'], ['buys', 'Satın alma', (v) => (Number(v) ? `<span class="tag yellow">${esc(v)}</span>` : '0')],
      ['v', 'Sürüm'], ['lang', 'Dil'],
    ], { empty: q ? 'Bu kimlikle başlayan oyuncu yok.' : 'Henüz kimlikli olay yok (build 5 ile başlar).' })}${nav}`;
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
    case 'booster': return `${lv} joker: ${esc(d.id)} (${esc(d.src)})`;
    case 'ad_reward': return `Reklam (${esc(d.place)}) · ${d.ok ? 'izledi' : 'izlemedi'}`;
    case 'build': return `Kartpostal ${Number(d.city) + 1}: parça eklendi${d.done ? ' · <span class="good">tamamlandı</span>' : ''} (${d.cost} yıldız)`;
    case 'share': return `Kartpostal ${Number(d.city) + 1} paylaştı`;
    case 'help_pack': return `Yardım paketi, aşama ${esc(d.stage)}`;
    case 'tutorial': return `Anlatım adımı ${esc(d.step)} · ${d.sec ?? '?'} sn`;
    case 'screen': return `Ekran: ${esc(d.s)}`;
    case 'tip': return `İpucu: ${esc(d.k)} (${esc(d.how ?? '')})`;
    case 'shop': return d.act === 'buy' ? `Mağaza: ${esc(d.id)} · ${d.r === 'ok' ? '<span class="tag yellow">satın aldı</span>' : esc(d.r)}` : 'Mağazayı açtı';
    case 'session': return `Oturum bitti · ${mins(d.sec)} · ${d.levels ?? 0} bölüm, ${d.wins ?? 0} kazanma`;
    default: return esc(r.name);
  }
}

async function player(db, pid, url) {
  const [sum, lvls, tl] = await Promise.all([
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
  ]);
  const s = sum.rows[0];
  if (!Number(s.events)) return page('/players', 'Oyuncu', `<h1>Oyuncu</h1><p class="muted">Bu kimlikle olay yok (hiç gelmedi ya da silindi). <a href="/players">Bütün oyuncular</a></p>`);
  const TIER = { easy: 'kolay', normal: 'normal', hard: 'zor', super: 'çok zor' };
  const body = `<p class="small"><a href="/players">← Bütün oyuncular</a></p>
    <div class="top"><div><h1>Oyuncu</h1><p class="muted" style="margin:0"><code>${esc(pid)}</code></p></div></div>
    ${cards([['İlk görülme', when(s.first)], ['Son görülme', ago(s.last)], ['Aktif gün', s.days], ['Oturum', s.sessions], ['Toplam süre', mins(s.play_sec)],
      ['En ileri bölüm', s.max_lv ?? '–'], ['Geçilen bölüm', s.won], ['Kayıp', s.fails], ['Joker', s.boosters], ['İzlenen reklam', s.ads], ['Satın alma', s.buys], ['Kartpostal parçası', s.pieces]])}
    <p class="muted small">Sürüm ${esc(s.v ?? '–')} · dil ${esc(s.lang ?? '–')} · ${esc(s.os ?? '–')} · ${esc(s.events)} olay</p>
    <h2>Bölümler</h2>${table(lvls.rows, [
      ['lv', 'Bölüm', (v) => `<a href="/editor?lv=${esc(v)}">${esc(v)}</a>`], ['tier', 'Zorluk', (v) => esc(TIER[v] ?? v ?? '–')],
      ['starts', 'Deneme'], ['fails', 'Kayıp'], ['won', 'Durum', (v) => (v ? '<span class="good">geçti</span>' : '<span class="muted">geçemedi</span>')],
      ['stars', 'Yıldız', (v) => (v ? '★'.repeat(Number(v)) : '–')], ['win_try', 'Kaçıncı denemede'], ['sec', 'Toplam sn'], ['boosters', 'Joker'], ['ads', 'Reklam'],
    ])}
    <h2>Son 300 olay</h2>${table(tl.rows, [['ts', 'Zaman (UTC)', (v) => esc(when(v))], ['name', 'Ne oldu', (v, r) => describe(r)]])}
    <h2>Veri silme</h2><div class="panel"><form method="post" action="/privacy/delete" class="row" onsubmit="return confirm('Bu oyuncunun bütün olayları kalıcı olarak silinecek. Emin misin?')">
      <input type="hidden" name="pid" value="${esc(pid)}"><span class="muted small" style="flex:1">Oyuncu verilerinin silinmesini isterse bu kimlikle gelen bütün olaylar kalıcı olarak silinir.</span><button class="danger">Bu oyuncunun verisini sil</button></form></div>`;
  return page('/players', `Oyuncu ${short(pid)}`, body);
}
