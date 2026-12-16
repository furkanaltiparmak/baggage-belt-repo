// Data pages of the admin panel. Every page can be narrowed to one app version (?v=1.0.4) and to
// one platform (?os=ios / android; server.js keeps that choice in a cookie).
import { readFileSync } from 'node:fs';
import { bars, cards, esc, page, pct, table } from './ui.js';
import { buyPlaceLabel } from './revenue.js';

const REPORT = readFileSync(new URL('./report.sql', import.meta.url), 'utf8');
/** Bot win-rate bands per tier (src/core/generator.ts), in %; real players are compared to them loosely. */
export const BANDS = { easy: [65, 80], normal: [45, 60], hard: [25, 38], super: [10, 18] };
const TIER_TR = { easy: 'kolay', normal: 'normal', hard: 'zor', super: 'çok zor' };

export const OS_CHOICES = ['ios', 'android'];
export const OS_NAME = { ios: 'iOS', android: 'Android', web: 'Web (deneme)', '–': 'Bilinmiyor' };
/** The platform chosen on the panel ('' for all). */
export const osOf = (url) => (OS_CHOICES.includes(url.searchParams.get('os')) ? url.searchParams.get('os') : '');

/** Version and platform filter: SQL conditions on columns v and os, their parameters appended to `params`. */
function vf(url, params) {
  let sql = '';
  const v = url.searchParams.get('v');
  if (v) {
    params.push(v);
    sql += ` AND v = $${params.length}`;
  }
  const os = osOf(url);
  if (os) {
    params.push(os);
    sql += ` AND os = $${params.length}`;
  }
  return sql;
}

/** Tümü / iOS / Android: links that keep the rest of the page's query. */
export function osSwitch(url) {
  const cur = osOf(url);
  const link = (os) => {
    const q = new URLSearchParams(url.searchParams);
    q.set('os', os);
    q.delete('p');
    return `${url.pathname}?${q}`;
  };
  return `<nav class="ossw" aria-label="Platform">${[['', 'Tümü'], ['ios', 'iOS'], ['android', 'Android']]
    .map(([k, l]) => `<a href="${esc(link(k))}" class="${k === cur ? 'on' : ''}" ${k === cur ? 'aria-current="true"' : ''}>${esc(l)}</a>`).join('')}</nav>`;
}

async function versions(db) {
  const r = await db.query(`SELECT v, COUNT(*) AS n FROM events WHERE v IS NOT NULL GROUP BY v ORDER BY v DESC LIMIT 20`);
  return r.rows;
}

async function head(db, url, title, sub) {
  const vs = await versions(db);
  const cur = url.searchParams.get('v') ?? '';
  const opts = [`<option value="">Tüm sürümler</option>`, ...vs.map((r) => `<option value="${esc(r.v)}" ${r.v === cur ? 'selected' : ''}>${esc(r.v)} (${r.n} olay)</option>`)].join('');
  return `<div class="top"><div><h1>${esc(title)}</h1>${sub ? `<p class="muted" style="margin:0">${esc(sub)}</p>` : ''}</div>
    <div class="row">${osSwitch(url)}<form method="get" class="row">${osOf(url) ? `<input type="hidden" name="os" value="${osOf(url)}">` : ''}<label>Sürüm<select name="v" onchange="this.form.submit()">${opts}</select></label></form></div></div>`;
}

const day = (ts) => new Date(ts * 1000).toISOString().slice(5, 10);

export async function overview(db, url) {
  const p = [Math.floor(Date.now() / 1000) - 86400];
  const f = vf(url, p);
  // The same filter for the queries that have no time parameter.
  const p0 = [];
  const f0 = vf(url, p0);
  // Players per platform (each player's latest one): the version filter only.
  const pp = [p[0]];
  const vOnly = new URL(url);
  vOnly.searchParams.delete('os');
  const fv = vf(vOnly, pp);
  const [t, daily, cohorts, ret, plat] = await Promise.all([
    db.query(`SELECT
        COUNT(*) FILTER (WHERE received > $1) AS events_24h,
        COUNT(*) FILTER (WHERE name = 'app_open' AND ts > $1) AS opens_24h,
        COUNT(*) FILTER (WHERE name = 'app_open' AND day = 0 AND ts > $1) AS new_24h,
        COUNT(*) FILTER (WHERE name = 'level_start' AND ts > $1) AS starts_24h,
        COUNT(*) FILTER (WHERE name = 'level_end' AND res = 'win' AND ts > $1) AS wins_24h,
        COUNT(*) FILTER (WHERE name = 'level_fail' AND ts > $1) AS fails_24h,
        ROUND(AVG((data->>'sec')::numeric) FILTER (WHERE name = 'session' AND ts > $1) / 60, 1) AS session_min,
        MAX(lv) FILTER (WHERE name = 'level_start') AS max_lv,
        COUNT(DISTINCT pid) FILTER (WHERE ts > $1) AS players_24h,
        COUNT(DISTINCT pid) FILTER (WHERE ts > $1 - 6 * 86400) AS players_7d,
        COUNT(DISTINCT pid) AS players_total,
        COUNT(*) AS events_total
      FROM events WHERE true${f}`, p),
    db.query(`SELECT (ts / 86400) * 86400 AS d,
        COUNT(*) FILTER (WHERE name = 'app_open') AS opens,
        COUNT(*) FILTER (WHERE name = 'level_start') AS starts,
        COUNT(*) FILTER (WHERE name = 'level_end' AND res = 'win') AS wins
      FROM events WHERE ts > $1 - 13 * 86400${f} GROUP BY 1 ORDER BY 1`, p),
    db.query(`SELECT inst,
        COUNT(*) FILTER (WHERE day = 0) AS d0, COUNT(*) FILTER (WHERE day = 1) AS d1,
        COUNT(*) FILTER (WHERE day BETWEEN 2 AND 6) AS d2_6, COUNT(*) FILTER (WHERE day >= 7) AS d7,
        MAX(lv) AS max_lv
      FROM events WHERE name = 'app_open' AND inst IS NOT NULL${f0} GROUP BY inst ORDER BY inst DESC LIMIT 30`, p0),
    // Real retention, by player ID: of the players first seen on a day, how many came back
    // the next day, 3 days and 7 days later (only for events that carry an ID, build 5 on).
    db.query(`WITH first AS (SELECT pid, MIN(ts / 86400) AS d0 FROM events WHERE pid IS NOT NULL${f0} GROUP BY pid),
        act AS (SELECT DISTINCT pid, ts / 86400 AS d FROM events WHERE pid IS NOT NULL)
      SELECT f.d0 * 86400 AS day, COUNT(DISTINCT f.pid) AS n,
        COUNT(DISTINCT a1.pid) AS d1, COUNT(DISTINCT a3.pid) AS d3, COUNT(DISTINCT a7.pid) AS d7
      FROM first f LEFT JOIN act a1 ON a1.pid = f.pid AND a1.d = f.d0 + 1
        LEFT JOIN act a3 ON a3.pid = f.pid AND a3.d = f.d0 + 3
        LEFT JOIN act a7 ON a7.pid = f.pid AND a7.d = f.d0 + 7
      GROUP BY f.d0 ORDER BY f.d0 DESC LIMIT 30`, p0),
    db.query(`WITH s AS (SELECT pid, (ARRAY_AGG(os ORDER BY ts DESC))[1] AS os, MAX(ts) AS last FROM events WHERE pid IS NOT NULL${fv} GROUP BY pid)
      SELECT COALESCE(os, '–') AS os, COUNT(*) FILTER (WHERE last > $1) AS d1, COUNT(*) FILTER (WHERE last > $1 - 6 * 86400) AS d7, COUNT(*) AS total
      FROM s GROUP BY 1 ORDER BY total DESC`, pp),
  ]);
  const r = t.rows[0];
  const ratio = (a, b) => (Number(b) ? `${Math.round((100 * Number(a)) / Number(b))}%` : '–');
  return page('/overview', 'Genel bakış', `${await head(db, url, 'Genel bakış', 'Son 24 saat ve son 14 gün. Oyuncu sayıları rastgele oyuncu kimliğiyle (build 5 ve sonrası); diğerleri olay sayısıdır.')}
    ${cards([['Oyuncu, 24 saat', r.players_24h], ['Oyuncu, 7 gün', r.players_7d], ['Oyuncu, toplam', r.players_total], ['Açılış, 24 saat', r.opens_24h], ['İlk gün açılışı, 24 saat', r.new_24h], ['Bölüm başlangıcı, 24 saat', r.starts_24h], ['Kazanma, 24 saat', r.wins_24h], ['Kaybetme, 24 saat', r.fails_24h], ['Ort. oturum (dk)', r.session_min ?? '–'], ['Ulaşılan en ileri bölüm', r.max_lv ?? '–'], ['Toplam olay', r.events_total]])}
    <h2>Platformlar</h2><p class="muted small">Oyuncunun son kullandığı platforma göre, yukarıdaki platform seçiminden bağımsız. Büyük sayı son 24 saatte oynayanlar.</p>
    ${platformCards(plat.rows)}
    <h2>Son 14 gün: açılış</h2><div class="panel">${bars(daily.rows.map((d) => [day(d.d), d.opens]))}</div>
    <h2>Son 14 gün: bölüm başlangıcı ve kazanma</h2>${table(daily.rows, [['d', 'Gün', (v) => day(v)], ['opens', 'Açılış'], ['starts', 'Başlangıç'], ['wins', 'Kazanma'], ['wins', 'Kazanma / başlangıç', (v, row) => ratio(v, row.starts)]])}
    <h2>Geri dönüş (oyuncu kimliğiyle)</h2><p class="muted small">O gün ilk kez görülen oyunculardan kaçı 1, 3 ve 7 gün sonra yeniden oynadı. Kimlik build 5 ile geldi; öncekiler burada sayılmaz.</p>
    ${table(ret.rows, [['day', 'İlk gün', (v) => new Date(v * 1000).toISOString().slice(0, 10)], ['n', 'Yeni oyuncu'], ['d1', '1. gün', (v, row) => ratio(v, row.n)], ['d3', '3. gün', (v, row) => ratio(v, row.n)], ['d7', '7. gün', (v, row) => ratio(v, row.n)]])}
    <h2>Kurulum gününe göre açılışlar</h2><p class="muted small">Kimliksiz eski yöntem: aynı gün kuranların sonraki günlerdeki açılışları.</p>
    ${table(cohorts.rows, [['inst', 'Kurulum günü'], ['d0', '0. gün'], ['d1', '1. gün'], ['d1', '1. gün / 0. gün', (v, row) => ratio(v, row.d0)], ['d2_6', '2–6. gün'], ['d7', '7. gün +'], ['max_lv', 'En ileri bölüm']])}`);
}

/** One card per platform: players active in 24 hours, 7 days and in all. */
function platformCards(rows) {
  if (!rows.length) return '<p class="muted">Henüz kimlikli olay yok.</p>';
  return `<div class="cards">${rows.map((r) => `<div class="card"><span>${esc(OS_NAME[r.os] ?? r.os)}</span><b>${esc(r.d1)}</b><small class="muted">7 gün ${esc(r.d7)} · toplam ${esc(r.total)}</small></div>`).join('')}</div>`;
}

export async function levels(db, url) {
  const p = [];
  const f = vf(url, p);
  // report.sql filters on name; add the version condition next to it.
  const sql = f ? REPORT.replace("WHERE lv IS NOT NULL", `WHERE lv IS NOT NULL${f}`) : REPORT;
  const [rep, extra, uniq] = await Promise.all([
    db.query(sql, p),
    db.query(`SELECT lv,
        ROUND(100.0 * SUM(COALESCE((data->>'blocked')::int, 0)) / NULLIF(SUM(COALESCE((data->>'taps')::int, 0)), 0), 1) AS blocked_pct,
        ROUND(AVG((data->>'first')::numeric) FILTER (WHERE (data->>'first')::numeric >= 0), 1) AS first_tap,
        MAX((data->>'lvv')::int) AS lvv
      FROM events WHERE name = 'level_end' AND lv IS NOT NULL${f} GROUP BY lv`, p),
    db.query(`SELECT lv, COUNT(DISTINCT pid) AS players,
        COUNT(DISTINCT pid) FILTER (WHERE name = 'level_end' AND res = 'win') AS winners
      FROM events WHERE name IN ('level_start', 'level_end') AND lv IS NOT NULL AND pid IS NOT NULL${f} GROUP BY lv`, p),
  ]);
  const ex = new Map(extra.rows.map((r) => [r.lv, r]));
  const un = new Map(uniq.rows.map((r) => [r.lv, r]));
  const rows = rep.rows.map((r) => ({ ...r, ...(ex.get(r.lv) ?? {}), ...(un.get(r.lv) ?? {}) }));
  const flag = (v, r) => {
    const b = BANDS[r.tier];
    if (v === null || v === undefined || !b) return '–';
    if (Number(r.reached) < 20) return `<span class="muted">${v}%</span>`;
    // Players are not the bot: allow 10 points either way before calling it off.
    if (Number(v) < b[0] - 10) return `<span class="bad" title="Hedef ${b[0]}–${b[1]}%">${v}% · zor</span>`;
    if (Number(v) > b[1] + 10) return `<span class="bad" title="Hedef ${b[0]}–${b[1]}%">${v}% · kolay</span>`;
    return `<span class="good">${v}%</span>`;
  };
  return page('/levels', 'Bölüm sağlığı', `${await head(db, url, 'Bölüm sağlığı', 'İlk denemede yardımsız kazanma oranı zorluk bandının çok dışındaysa kırmızı. En az 20 oyuncu ulaşan bölümler işaretlenir.')}
    <p class="muted small">Bant (bot): kolay ${BANDS.easy.join('–')}%, normal ${BANDS.normal.join('–')}%, zor ${BANDS.hard.join('–')}%, çok zor ${BANDS.super.join('–')}%. Bölüm numarasına tıklayınca düzenleyici açılır.</p>
    ${table(rows, [
      ['lv', 'Bölüm', (v) => `<a href="/editor?lv=${esc(v)}">${esc(v)}</a>`], ['tier', 'Zorluk', (v) => esc(TIER_TR[v] ?? v)], ['lvv', 'Yayın', (v) => (Number(v) ? `<span class="tag yellow">v${esc(v)}</span>` : '<span class="muted">paket</span>')],
      ['reached', 'Ulaşan'], ['players', 'Oyuncu'], ['winners', 'Geçen oyuncu'], ['win_first', 'İlk deneme %', flag], ['avg_tries_to_win', 'Kazanana kadar deneme'], ['quit_pct', 'Bırakma %', (v) => pct(v)],
      ['win_sec', 'Kazanma süresi (sn)'], ['first_tap', 'İlk dokunuş (sn)'], ['blocked_pct', 'Önü kapalı dokunuş %', (v) => pct(v)], ['fails', 'Kayıp'], ['ad_continues', 'Reklamla devam'],
    ])}`);
}

export async function funnels(db, url) {
  const p = [];
  const f = vf(url, p);
  const [tut, reach, shop] = await Promise.all([
    db.query(`SELECT (data->>'step')::int AS step, COUNT(*) AS n, ROUND(AVG((data->>'sec')::numeric), 1) AS sec
      FROM events WHERE name = 'tutorial'${f} GROUP BY 1 ORDER BY 1`, p),
    db.query(`SELECT lv, COUNT(*) AS n FROM events WHERE name = 'level_start' AND try = 1 AND lv <= 30${f} GROUP BY lv ORDER BY lv`, p),
    db.query(`SELECT data->>'act' AS act, data->>'r' AS r, COUNT(*) AS n FROM events WHERE name = 'shop'${f} GROUP BY 1, 2 ORDER BY 1, 2`, p),
  ]);
  const first = Number(reach.rows[0]?.n ?? 0);
  return page('/funnels', 'Huniler', `${await head(db, url, 'Huniler', 'Oyuncuların nerede kaldığı.')}
    <h2>İlk bölüm anlatımı</h2><p class="muted small">Adım 1: hedef araca dokun · 2: valizler biner · 3: dolan araç gider · 4: rampaları boş tut. Süre, bölüm başından itibaren.</p>
    ${table(tut.rows, [['step', 'Adım'], ['n', 'Gösterilen'], ['sec', 'Ortalama saniye']])}
    <h2>İlk 30 bölüme ulaşma</h2><div class="panel">${bars(reach.rows.map((r) => [r.lv, r.n]))}</div>
    ${table(reach.rows, [['lv', 'Bölüm'], ['n', 'İlk kez başlayan'], ['n', '1. bölüme göre', (v) => (first ? `${Math.round((100 * Number(v)) / first)}%` : '–')]])}
    <h2>Mağaza</h2><p class="muted small">open: mağaza açıldı · buy: ürüne dokunuldu (r: ok = satın alındı, cancel = vazgeçildi, error = hata).</p>
    ${table(shop.rows, [['act', 'Olay'], ['r', 'Sonuç'], ['n', 'Sayı']])}`);
}

export async function sessions(db, url) {
  const p = [];
  const f = vf(url, p);
  const [len, screens, tips] = await Promise.all([
    db.query(`SELECT CASE WHEN (data->>'sec')::int < 60 THEN '0–1 dk' WHEN (data->>'sec')::int < 180 THEN '1–3 dk' WHEN (data->>'sec')::int < 600 THEN '3–10 dk'
        WHEN (data->>'sec')::int < 1800 THEN '10–30 dk' ELSE '30 dk +' END AS b, COUNT(*) AS n, ROUND(AVG((data->>'levels')::numeric), 1) AS levels, ROUND(AVG((data->>'wins')::numeric), 1) AS wins,
        MIN((data->>'sec')::int) AS o
      FROM events WHERE name = 'session'${f} GROUP BY 1 ORDER BY o`, p),
    db.query(`SELECT data->>'s' AS s, COUNT(*) AS n FROM events WHERE name = 'screen'${f} GROUP BY 1 ORDER BY 2 DESC`, p),
    db.query(`SELECT data->>'k' AS k, COUNT(*) AS n, COUNT(*) FILTER (WHERE data->>'how' = 'tap') AS tapped, ROUND(AVG((data->>'sec')::numeric), 1) AS sec
      FROM events WHERE name = 'tip'${f} GROUP BY 1 ORDER BY 2 DESC`, p),
  ]);
  const SCREEN = { home: 'Ana ekran', cards: 'Kartpostal', levels: 'Bölümler', game: 'Oyun' };
  return page('/sessions', 'Oturumlar', `${await head(db, url, 'Oturumlar', 'Uygulama açıkken geçen süre ve gezilen ekranlar.')}
    <h2>Oturum süresi</h2><div class="panel">${bars(len.rows.map((r) => [r.b, r.n]))}</div>
    ${table(len.rows, [['b', 'Süre'], ['n', 'Oturum'], ['levels', 'Ort. oynanan bölüm'], ['wins', 'Ort. kazanılan']])}
    <h2>Ekranlar</h2>${table(screens.rows, [['s', 'Ekran', (v) => esc(SCREEN[v] ?? v)], ['n', 'Açılma']])}
    <h2>Yeni mekanik ipuçları</h2><p class="muted small">Dokunarak kapatılan ipucu okunmuş sayılabilir; araç çıkınca kendiliğinden kapananlar belki okunmadı.</p>
    ${table(tips.rows, [['k', 'İpucu'], ['n', 'Gösterilen'], ['tapped', 'Dokunarak kapatılan'], ['sec', 'Açık kaldığı sn']])}`);
}

export async function economy(db, url) {
  const p = [];
  const f = vf(url, p);
  // Purchase place: the summary table, last 30 days (no scan of the events).
  const bp = [];
  let bf = '';
  if (url.searchParams.get('v')) { bp.push(url.searchParams.get('v')); bf += ` AND v = $${bp.length}`; }
  if (osOf(url)) { bp.push(osOf(url)); bf += ` AND plat = $${bp.length}`; }
  const [ads, boosters, packs, buys, fails, places] = await Promise.all([
    db.query(`SELECT data->>'place' AS place, COUNT(*) AS shown, COUNT(*) FILTER (WHERE (data->>'ok')::boolean) AS watched FROM events WHERE name = 'ad_reward'${f} GROUP BY 1 ORDER BY 2 DESC`, p),
    db.query(`SELECT data->>'id' AS id, data->>'src' AS src, COALESCE(data->>'place', '') AS place, COUNT(*) AS n FROM events WHERE name = 'booster'${f} GROUP BY 1, 2, 3 ORDER BY 1, 4 DESC`, p),
    db.query(`SELECT (data->>'stage')::int AS stage, COUNT(*) AS n FROM events WHERE name = 'help_pack'${f} GROUP BY 1 ORDER BY 1`, p),
    db.query(`SELECT data->>'id' AS id, COUNT(*) FILTER (WHERE data->>'r' = 'ok') AS ok, COUNT(*) AS tapped FROM events WHERE name = 'shop' AND data->>'act' = 'buy'${f} GROUP BY 1 ORDER BY 2 DESC`, p),
    db.query(`SELECT data->>'help' AS help, COUNT(*) AS n FROM events WHERE name = 'level_fail'${f} GROUP BY 1 ORDER BY 2 DESC`, p),
    db.query(`SELECT key, place, SUM(tapped) AS tapped, SUM(ok) AS ok FROM buy_place_daily WHERE day >= CURRENT_DATE - 29${bf} GROUP BY 1, 2 ORDER BY 1, 4 DESC`, bp),
  ]);
  const PLACE = { continue: 'Kaybedince devam', double: 'Ödülü 2 katı', booster: 'Joker' };
  const BOOST_PLACE = { fail: 'Kaybedince', '': 'belirtilmemiş' };
  const SRC = { stock: 'stoktan', coins: 'jetonla', ad: 'reklamla', help: 'yardım paketinden' };
  const HELP = { dock: '+1 rampa işe yarar', sort: 'bant düzenleme işe yarar', crane: 'vinç işe yarar (garaj tıkalı)', none: 'kurtarılamaz' };
  return page('/economy', 'Ekonomi', `${await head(db, url, 'Ekonomi', 'Reklamlar, jokerler, satın almalar.')}
    <h2>Ödüllü reklamlar</h2>${table(ads.rows, [['place', 'Yer', (v) => esc(PLACE[v] ?? v)], ['shown', 'Gösterildi'], ['watched', 'İzlendi']])}
    <h2>Joker kullanımı</h2><p class="muted small">Yer: Kaybedince = kayıp ekranındaki "Güçlendiricini kullan" düğmesi; bölüm içinden kullanılanlar "belirtilmemiş".</p>
    ${table(boosters.rows, [['id', 'Joker'], ['src', 'Kaynak', (v) => esc(SRC[v] ?? v)], ['place', 'Yer', (v) => esc(BOOST_PLACE[v] ?? v)], ['n', 'Kullanım']])}
    <h2>Satın almalar</h2>${table(buys.rows, [['id', 'Ürün'], ['tapped', 'Dokunuldu'], ['ok', 'Satın alındı']])}
    <h2>Satın alma yeri</h2><p class="muted small">Son 30 gün, ürün ve yere göre: Jeton kartı (mağazanın Jeton sekmesi), Vitrin, Kaybedince. Yeri bildirmeyen ürünler "belirtilmemiş". Tarih seçmek ve gelir için Gelir ve kaynak sayfası.</p>
    ${table(places.rows, [['key', 'Ürün'], ['place', 'Yer', (v) => esc(buyPlaceLabel(v))], ['tapped', 'Dokunuldu'], ['ok', 'Satın alındı'], ['ok', 'Dönüşüm', (v, r) => (Number(r.tapped) ? `%${Math.round((100 * Number(v)) / Number(r.tapped))}` : '–')]], { empty: 'Son 30 günde satın alma dokunuşu yok. Bu tablo 1.2 panel sürümüyle başladı.' })}
    <h2>Yardım paketi</h2>${table(packs.rows, [['stage', 'Aşama'], ['n', 'Gösterildi']])}
    <h2>Kaybedince ne işe yarardı</h2>${table(fails.rows, [['help', 'Durum', (v) => esc(HELP[v] ?? v ?? '–')], ['n', 'Kayıp']])}`);
}

/** Who builds which postcard: a table for the panel's postcards page. */
export async function postcardStats(db, url) {
  const p = [];
  const f = vf(url, p);
  const [pieces, shares] = await Promise.all([
    db.query(`SELECT (data->>'city')::int AS city, COUNT(*) AS pieces, COUNT(*) FILTER (WHERE (data->>'done')::boolean) AS done
      FROM events WHERE name = 'build' AND data ? 'city'${f} GROUP BY 1 ORDER BY 1`, p),
    db.query(`SELECT (data->>'city')::int AS city, COUNT(*) AS n FROM events WHERE name = 'share'${f} GROUP BY 1 ORDER BY 1`, p),
  ]);
  const sh = new Map(shares.rows.map((r) => [r.city, r.n]));
  return table(pieces.rows.map((r) => ({ ...r, share: sh.get(r.city) ?? 0 })), [['city', 'Kartpostal', (v) => esc(`${v + 1}. kart`)], ['pieces', 'Eklenen parça'], ['done', 'Tamamlanan'], ['share', 'Paylaşım']]);
}

/** City names of the game (Turkish, src/ui/locales/tr.ts); after 40 they repeat as "İstanbul 2". */
export const CITIES = ['İstanbul', 'Paris', 'Tokyo', 'New York', 'Rio', 'Kahire', 'Sidney', 'Reykjavik', 'Dubai', 'Roma', 'Seul', 'Lima', 'Londra', 'Berlin', 'Madrid', 'Amsterdam', 'Bangkok', 'Singapur', 'Mumbai', 'Pekin', 'Toronto', 'Meksiko', 'Buenos Aires', 'Cape Town', 'Nairobi', 'Marakeş', 'Atina', 'Viyana', 'Prag', 'Stockholm', 'Los Angeles', 'San Francisco', 'Miami', 'Vancouver', 'Hanoi', 'Doha', 'Antalya', 'İzmir', 'Bali', 'Barselona'];
export const cityName = (i) => CITIES[i % 40] + (i >= 40 ? ` ${Math.floor(i / 40) + 1}` : '');
