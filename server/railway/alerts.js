// Notification centre of the panel (the bell at the top right of every page): things that need
// doing soon, each with a link to the page where it is done. Worked out from the data on demand
// (GET /alerts, cached for a minute), nothing is stored.
//   - players close to the last open city, or the last open postcard
//   - levels waiting in drafts, a generation left halfway
//   - the challenge: ending with nothing after it, or a coming pack whose levels are not made
//   - city plan changes (names, lengths) not published yet
import { active, openLevels } from './editor.js';
import { loadPlan, planSnapshot, queueState } from './citiespage.js';

const now = () => Math.floor(Date.now() / 1000);
const RANK = { red: 0, yellow: 1, done: 2, info: 3 };
let cache = null;
const when = (ts) => new Date(ts * 1000).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/**
 * The furthest player and what is open in front of them: {lv, city, after, near, ready} or null.
 * after: cities past theirs with at least one open level; near: players with at most one such city;
 * ready: the city that starts right after the open limit, if all of it is published (only to open).
 * A city open only in part counts as open; its rest is "ready" once published.
 */
export async function runway(db, a, plan) {
  const cityOf = (n) => plan.find((c) => n >= c.start && n <= c.end);
  const openAfter = (c) => plan.filter((x) => x.idx > c.idx && x.start <= a.open);
  const reach = (await db.query(`SELECT pid, MAX(lv) AS m FROM events
      WHERE name IN ('level_start', 'level_end') AND lv > 0 AND pid IS NOT NULL GROUP BY pid`)).rows;
  if (!reach.length) return null;
  const lv = Math.max(...reach.map((r) => Number(r.m)));
  const city = cityOf(lv);
  if (!city) return null;
  const near = reach.filter((r) => { const rc = cityOf(Number(r.m)); return rc && openAfter(rc).length <= 1; }).length;
  const nc = cityOf(a.open + 1);
  let ready = null;
  if (nc) {
    const levels = Array.from({ length: nc.end - a.open }, (_, k) => a.open + 1 + k);
    const drafts = (await db.query('SELECT 1 FROM level_drafts WHERE lv BETWEEN $1 AND $2 LIMIT 1', [a.open + 1, nc.end])).rows.length;
    if (!drafts && levels.every((n) => a.levels[String(n)])) ready = nc;
  }
  return { lv, city, after: openAfter(city), near, ready };
}

export async function autoOpenOn(db) {
  const r = await db.query("SELECT value FROM app_settings WHERE key = 'autoopen'");
  return r.rows[0]?.value?.on === true;
}

/**
 * Automatic opening (Şehirler page setting): when the furthest player has at most one open city
 * left after theirs and the next city is published but closed, open it and note it for Uyarılar.
 * Runs every few minutes from server.js; does nothing while the setting is off.
 */
export async function autoOpen(db) {
  if (!(await autoOpenOn(db))) return null;
  const [a, plan] = await Promise.all([active(db), loadPlan(db)]);
  const rw = await runway(db, a, plan);
  if (!rw || rw.after.length > 1 || !rw.ready) return null;
  const c = rw.ready;
  const lo = a.open + 1;
  const reason = `en ileri oyuncu ${rw.lv}. bölümde (${rw.city.name}), önünde ${rw.after.length ? '1 açık şehir' : 'açık şehir'} ${rw.after.length ? 'kalmıştı' : 'yoktu'}.`;
  const r = await openLevels(db, c.end, `Otomatik açıldı: ${c.name}`);
  if (!r.ok) return null;
  await db.query('INSERT INTO auto_open_log (ts, city, lo, hi, version, reason) VALUES ($1, $2, $3, $4, $5, $6)', [now(), c.name, lo, c.end, r.v, reason]);
  cache = null;
  return r;
}

const plural = (n, word) => `${n} ${word}`;
const dayText = (s) => {
  const h = Math.round(s / 3600);
  return h < 48 ? `${Math.max(1, h)} saat` : `${Math.round(h / 24)} gün`;
};

export async function alerts(db) {
  if (cache && cache.until > Date.now()) return cache.items;
  const items = [];
  const [a, plan, q] = await Promise.all([active(db), loadPlan(db), queueState(db)]);
  const t = now();

  // ---- cities: automatic openings of the last days, then the furthest player's runway
  const auto = (await db.query('SELECT * FROM auto_open_log WHERE ts > $1 ORDER BY ts DESC', [t - 3 * 86400])).rows;
  for (const r of auto) {
    items.push({ level: 'done', title: 'Şehir otomatik açıldı', text: `${r.city} (${r.lo}–${r.hi}) ${when(Number(r.ts))} oyunculara açıldı (yayın v${r.version}). Sebep: ${r.reason}`, href: '/groups', link: 'Şehirler' });
  }
  const rw = await runway(db, a, plan);
  if (rw && rw.after.length <= 1) {
    const { lv, city: c, after, near, ready } = rw;
    const on = await autoOpenOn(db);
    const left = after.length ? `Ondan sonra yalnızca 1 açık şehir var: ${after[0].name} (${after[0].start}–${Math.min(after[0].end, a.open)} açık). Önünde ${a.open - lv} bölüm kaldı.` : `Bulunduğu şehirden sonra açık şehir yok; ${a.open}. bölümde oyun bitiyor (önünde ${a.open - lv} bölüm).`;
    const next = ready ? (on ? `${ready.name} hazır; otomatik açma açık, birkaç dakika içinde açılacak.` : `${ready.name} hazır, yalnızca açılmayı bekliyor (otomatik açma kapalı).`) : 'Yeni şehir üretip yayınlama ve açma zamanı.';
    items.push({
      level: after.length ? 'yellow' : 'red',
      title: after.length ? 'Oyuncular son açık şehre yaklaşıyor' : 'Bir oyuncu son açık şehirde',
      text: `En ileri oyuncu ${lv}. bölümde (${c.name}). ${left}${near > 1 ? ` ${plural(near, 'oyuncu')} bu durumda.` : ''} ${next}`,
      href: ready ? `/groups?c=${ready.idx}` : '/groups',
      link: ready ? `${ready.name} şehrine git` : 'Şehirler',
    });
  }

  // ---- postcards: the furthest card a player is building, against the open ones
  const cards = (await db.query(`SELECT pid, MAX((data->>'city')::int) AS c FROM events
      WHERE name = 'build' AND data ? 'city' AND pid IS NOT NULL GROUP BY pid`)).rows;
  if (cards.length) {
    const top = Math.max(...cards.map((r) => Number(r.c)));
    const left = a.cards - (top + 1);
    if (left <= 1) {
      const near = cards.filter((r) => a.cards - (Number(r.c) + 1) <= 1).length;
      items.push({
        level: left <= 0 ? 'red' : 'yellow',
        title: left <= 0 ? 'Bir oyuncu son açık kartpostalda' : 'Oyuncular son açık kartpostala yaklaşıyor',
        text: `En ileri oyuncu ${top + 1}. kartpostalda; ${a.cards} kart açık${left > 0 ? `, ondan sonra 1 kart kaldı` : ', sonrası kilitli'}.${near > 1 ? ` ${plural(near, 'oyuncu')} bu durumda.` : ''} Yeni kartpostal açma zamanı.`,
        href: '/cards',
        link: 'Kartpostallar',
      });
    }
  }

  // ---- generation and drafts
  if (q && q.pending && !q.running) {
    const c = cityOf(q.lo);
    items.push({ level: 'yellow', title: 'Bölüm üretimi yarıda kaldı', text: `${q.label}: ${q.done} / ${q.total} bölüm${q.error ? ` (${q.error})` : ''}. Kaldığı yerden devam ettir ya da vazgeç.`, href: c ? `/groups?c=${c.idx}` : '/groups', link: 'Şehre git' });
  }
  const drafts = Number((await db.query('SELECT COUNT(*) AS n FROM level_drafts')).rows[0].n);
  if (drafts && !(q && q.running)) {
    items.push({ level: 'info', title: 'Yayınlanmayı bekleyen taslaklar', text: `${plural(drafts, 'bölüm')} taslakta. Yayınlanmadıkça oyunculara gitmez ve şehir açılamaz.`, href: '/releases', link: 'Yayınlar' });
  }
  if (a.cities && JSON.stringify(a.cities) !== JSON.stringify(planSnapshot(plan))) {
    items.push({ level: 'info', title: 'Şehir planında yayınlanmamış değişiklik', text: 'Bir şehrin adı ya da uzunluğu değişti; yayınlanınca oyuna gider.', href: '/releases', link: 'Yayınlar' });
  }

  // ---- challenge
  const ch = await db.query(`SELECT c.*, (SELECT COUNT(*) FROM challenge_levels l WHERE l.cid = c.id) AS made FROM challenges c WHERE ends > $1 ORDER BY starts`, [t]).catch(() => ({ rows: [] }));
  const live = ch.rows.find((c) => Number(c.starts) <= t);
  const next = ch.rows.find((c) => Number(c.starts) > t);
  const title = (c) => c.title?.tr ?? `Paket #${c.id}`;
  if (live && Number(live.ends) - t < 72 * 3600 && (!next || Number(next.starts) > Number(live.ends) + 3600)) {
    items.push({ level: 'yellow', title: 'Meydan okuma bitiyor, sonrası yok', text: `"${title(live)}" ${dayText(Number(live.ends) - t)} sonra bitiyor; arkasından başlayacak paket yok.`, href: '/challenge', link: 'Meydan okuma' });
  }
  if (next && Number(next.made) < next.len && Number(next.starts) - t < 48 * 3600) {
    items.push({ level: 'yellow', title: 'Sıradaki meydan okuma hazır değil', text: `"${title(next)}" ${dayText(Number(next.starts) - t)} sonra başlıyor ama bölümleri tam değil (${next.made} / ${next.len}). Hazır olmayan paket oyunculara görünmez.`, href: `/challenge?c=${next.id}#paket`, link: 'Pakete git' });
  }
  if (!live && !next) {
    items.push({ level: 'info', title: 'Meydan okuma yok', text: 'Şu an yayında ya da zamanlanmış meydan okuma paketi yok.', href: '/challenge', link: 'Meydan okuma' });
  }

  items.sort((x, y) => RANK[x.level] - RANK[y.level]);
  cache = { items, until: Date.now() + 60_000 };
  return items;
}

/** GET /alerts: the list as JSON for the bell. */
export async function alertsJson(db, res) {
  const items = await alerts(db);
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify({ items }));
}
