// Revenue and install source (1.2.0, docs/GELIR-OLCUM.md sections 3, 4, 5 and 8).
//
// The game sends three new events to /e: `attr` (once per install: Apple Search Ads fields or the
// Play install referrer), `ad_rev` (estimated revenue of one ad impression) and `err` (uncaught
// script errors). Their fields are cleaned here before they are stored (cleanEvent).
//
// The panel pages never scan the events table. When a batch of events arrives, small tables are
// updated next to it (summarize), and the pages read only those, by date range on their keys:
//   active_days    one row per player per day played (DAU, D1/D7 of each install source)
//   money_daily    per day, platform, network or product: impressions/purchases and amount
//   attr_installs  one row per install that reported its source, with its revenue so far
//   err_daily      per day, version, platform and message: how many times
// They start empty: days before this code went live have no rows.
import { esc, filterBar, fmt, header, page, table, tabOf, tabs } from './ui.js';
import { productName } from './terms.js';

export const REVENUE_SCHEMA = `
CREATE TABLE IF NOT EXISTS active_days (
  day DATE NOT NULL,           -- the player's own calendar day (install day + days since install)
  pid TEXT NOT NULL,
  plat TEXT,
  PRIMARY KEY (day, pid)
);
CREATE TABLE IF NOT EXISTS money_daily (
  day DATE NOT NULL,
  plat TEXT NOT NULL,
  kind TEXT NOT NULL,          -- ad (key: network|format) or buy (key: product)
  key TEXT NOT NULL,
  cur TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  micros BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (day, plat, kind, key, cur)
);
CREATE TABLE IF NOT EXISTS buy_place_daily (
  day DATE NOT NULL,
  v TEXT NOT NULL,
  plat TEXT NOT NULL,
  key TEXT NOT NULL,           -- product (productKey)
  place TEXT NOT NULL,         -- where it was bought: card, showcase, fail; '' when the event has none
  tapped INTEGER NOT NULL DEFAULT 0,
  ok INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, v, plat, key, place)
);
CREATE TABLE IF NOT EXISTS attr_installs (
  pid TEXT PRIMARY KEY,
  plat TEXT,
  kind TEXT NOT NULL,          -- asa, ref (Play referrer with a campaign), organic, none (not found)
  campaign TEXT, adgroup TEXT, keyword TEXT, source TEXT, country TEXT,
  inst DATE NOT NULL,
  received BIGINT NOT NULL,
  ad_micros BIGINT NOT NULL DEFAULT 0,   -- USD only (AdMob reports in USD unless set otherwise)
  buys INTEGER NOT NULL DEFAULT 0,
  buy_micros BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS attr_installs_inst ON attr_installs (inst);
CREATE TABLE IF NOT EXISTS err_daily (
  day DATE NOT NULL,
  v TEXT NOT NULL,
  plat TEXT NOT NULL,
  msg TEXT NOT NULL,
  src TEXT NOT NULL,
  loc TEXT,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, v, plat, msg, src)
);`;

// ---------------------------------------------------------------- cleaning the new events

const s = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined);
const i = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);
const idv = (v) => i(v, 0, 1e15) ?? (typeof v === 'string' && /^\d{1,15}$/.test(v) ? Number(v) : undefined);
const drop = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

const CLEAN = {
  attr(o) {
    const plat = s(o.plat, 8);
    if (o.none === true) return drop({ plat, none: true });
    const a = o.asa && typeof o.asa === 'object' ? o.asa : null;
    const asa = a ? drop({
      attribution: typeof a.attribution === 'boolean' ? a.attribution : undefined,
      campaignId: idv(a.campaignId), adGroupId: idv(a.adGroupId), keywordId: idv(a.keywordId), adId: idv(a.adId),
      countryOrRegion: typeof a.countryOrRegion === 'string' && /^[A-Za-z]{2,3}$/.test(a.countryOrRegion) ? a.countryOrRegion.toUpperCase() : undefined,
    }) : undefined;
    // it, ct: Play install referrer times in Unix seconds (Android only; not sent when 0).
    const out = drop({ plat, asa, ref: s(o.ref, 200), it: i(o.it, 1, 1e10), ct: i(o.ct, 1, 1e10) });
    return out.asa || out.ref ? out : null;
  },
  ad_rev(o) {
    const fmt = o.fmt === 'rew' || o.fmt === 'int' ? o.fmt : null;
    const micros = i(o.micros, 0, 1e9);
    if (!fmt || micros === undefined) return null;
    return drop({
      fmt, micros, place: s(o.place, 16),
      cur: typeof o.cur === 'string' && /^[A-Za-z]{3}$/.test(o.cur) ? o.cur.toUpperCase() : undefined,
      prec: i(o.prec, 0, 9) ?? s(o.prec, 16), net: s(o.net, 60),
    });
  },
  err(o) {
    const msg = s(o.msg, 200);
    if (!msg) return null;
    const src = s(String(o.src ?? '').split(/[?#]/)[0].split(/[\\/]/).pop(), 80);
    return drop({ msg, src, line: i(o.line, 0, 1e7), col: i(o.col, 0, 1e7) });
  },
};

/** The stored fields of a new event, or null to drop it; other events pass through unchanged. */
export function cleanEvent(name, rest) {
  return CLEAN[name] ? CLEAN[name](rest) : rest;
}

// ---------------------------------------------------------------- summaries, on every batch

/** Starter pack (com.sixfin.bagajbandi.starter) list price in USD: not set yet, so its revenue counts as 0 until filled in. */
export const STARTER_USD = 0;
/** List prices in USD (docs/GELIR-OLCUM.md, src/config.ts PRODUCTS): an estimate, before the store's cut. */
export const PRICES = { 'coins.small': 1.99, 'coins.medium': 4.99, 'coins.large': 9.99, rescue: 2.99, rescue2: 4.99, noads: 5.99, noadsplus: 8.99, starter: STARTER_USD };
/** Product key from the shop event's id ('rescue', 'coins.small', 'bagajbandi.noads', full ids). */
export const productKey = (id) => {
  const p = String(id ?? '').split('.');
  return p.at(-2) === 'coins' ? `coins.${p.at(-1)}` : p.at(-1);
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** The player's calendar day of an event: install day + days since install, else the UTC day. */
export function dayOf(e) {
  if (DATE.test(e.inst ?? '') && Number.isInteger(e.day) && e.day >= 0 && e.day < 4000) {
    const t = Date.parse(`${e.inst}T00:00:00Z`);
    if (Number.isFinite(t)) return new Date(t + e.day * 86400000).toISOString().slice(0, 10);
  }
  return new Date(e.ts * 1000).toISOString().slice(0, 10);
}

/** Source of an `attr` event, as stored in attr_installs. */
export function sourceOf(d) {
  if (d.asa) {
    if (d.asa.attribution !== true) return { kind: 'organic', country: d.asa.countryOrRegion ?? null };
    return { kind: 'asa', campaign: d.asa.campaignId != null ? String(d.asa.campaignId) : null, adgroup: d.asa.adGroupId != null ? String(d.asa.adGroupId) : null, keyword: d.asa.keywordId != null ? String(d.asa.keywordId) : null, country: d.asa.countryOrRegion ?? null };
  }
  if (d.ref) {
    const q = new URLSearchParams(d.ref);
    const src = q.get('utm_source')?.slice(0, 60) ?? null;
    const med = q.get('utm_medium')?.slice(0, 60) ?? null;
    const camp = q.get('utm_campaign')?.slice(0, 80) ?? null;
    if (q.get('gclid')) return { kind: 'ref', source: src ?? 'google', campaign: camp ?? 'Google Ads' };
    if (!camp && (med === 'organic' || !src || src === 'google-play')) return { kind: 'organic' };
    return { kind: 'ref', source: src, campaign: camp ?? med };
  }
  return { kind: 'none' };
}

const vals = (rows, width, from = 0) => rows.map((_, r) => `(${Array.from({ length: width }, (__, c) => `$${from + r * width + c + 1}`).join(',')})`).join(',');

/**
 * Updates the summary tables from one stored batch (each item: name, ts, v, os, inst, day, pid, data).
 * Called after the events are in; a failure here is logged and never loses the events.
 */
export async function summarize(db, evs) {
  // Players seen per day.
  const act = new Map();
  for (const e of evs) if (e.pid) act.set(`${dayOf(e)}|${e.pid}`, [dayOf(e), e.pid, e.os ?? null]);
  if (act.size) {
    const rows = [...act.values()];
    await db.query(`INSERT INTO active_days (day, pid, plat) VALUES ${vals(rows, 3)} ON CONFLICT DO NOTHING`, rows.flat());
  }

  // Ad revenue and purchases per day, and per install (USD).
  const money = new Map();
  const per = new Map();
  const add = (day, plat, kind, key, cur, micros) => {
    const k = [day, plat, kind, key, cur].join('|');
    const m = money.get(k) ?? [day, plat, kind, key, cur, 0, 0];
    m[5] += 1; m[6] += micros;
    money.set(k, m);
  };
  for (const e of evs) {
    const plat = e.os ?? e.data.plat ?? '?';
    if (e.name === 'ad_rev') {
      const cur = e.data.cur ?? '?';
      add(dayOf(e), plat, 'ad', `${e.data.net ?? '?'}|${e.data.fmt}`, cur, e.data.micros);
      if (e.pid && cur === 'USD') { const p = per.get(e.pid) ?? [e.pid, 0, 0, 0]; p[1] += e.data.micros; per.set(e.pid, p); }
    } else if (e.name === 'shop' && e.data.act === 'buy' && e.data.r === 'ok') {
      const key = productKey(e.data.id);
      const micros = Math.round((PRICES[key] ?? 0) * 1e6);
      add(dayOf(e), plat, 'buy', key, 'USD', micros);
      if (e.pid) { const p = per.get(e.pid) ?? [e.pid, 0, 0, 0]; p[2] += 1; p[3] += micros; per.set(e.pid, p); }
    }
  }
  if (money.size) {
    const rows = [...money.values()];
    await db.query(`INSERT INTO money_daily (day, plat, kind, key, cur, n, micros) VALUES ${vals(rows, 7)}
      ON CONFLICT (day, plat, kind, key, cur) DO UPDATE SET n = money_daily.n + EXCLUDED.n, micros = money_daily.micros + EXCLUDED.micros`, rows.flat());
  }
  // Purchase taps and purchases per product and place (Vitrin's share of sales).
  const bp = new Map();
  for (const e of evs) {
    if (e.name !== 'shop' || e.data.act !== 'buy') continue;
    const row = [dayOf(e), e.v ?? '?', e.os ?? e.data.plat ?? '?', productKey(e.data.id).slice(0, 40) || '?', typeof e.data.place === 'string' ? e.data.place.slice(0, 16) : ''];
    const k = row.join('\u0001');
    const m = bp.get(k) ?? [...row, 0, 0];
    m[5] += 1;
    if (e.data.r === 'ok') m[6] += 1;
    bp.set(k, m);
  }
  if (bp.size) {
    const rows = [...bp.values()];
    await db.query(`INSERT INTO buy_place_daily (day, v, plat, key, place, tapped, ok) VALUES ${vals(rows, 7)}
      ON CONFLICT (day, v, plat, key, place) DO UPDATE SET tapped = buy_place_daily.tapped + EXCLUDED.tapped, ok = buy_place_daily.ok + EXCLUDED.ok`, rows.flat());
  }

  // Before new installs are added: their revenue is read back from the events below, this batch included.
  if (per.size) {
    const rows = [...per.values()];
    await db.query(`UPDATE attr_installs a SET ad_micros = a.ad_micros + v.ad::bigint, buys = a.buys + v.b::int, buy_micros = a.buy_micros + v.bm::bigint
      FROM (VALUES ${vals(rows, 4)}) AS v(pid, ad, b, bm) WHERE a.pid = v.pid::text`, rows.flat());
  }

  // Install source: the first report per player counts.
  const now = Math.floor(Date.now() / 1000);
  for (const e of evs) {
    if (e.name !== 'attr' || !e.pid) continue;
    const src = sourceOf(e.data);
    const inst = DATE.test(e.inst ?? '') ? e.inst : dayOf(e);
    const r = await db.query(`INSERT INTO attr_installs (pid, plat, kind, campaign, adgroup, keyword, source, country, inst, received)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (pid) DO NOTHING RETURNING pid`,
    [e.pid, e.data.plat ?? e.os ?? null, src.kind, src.campaign ?? null, src.adgroup ?? null, src.keyword ?? null, src.source ?? null, src.country ?? null, inst, now]);
    if (!r.rowCount) continue;
    // The source can come a day late (Apple's answer); revenue that came before it is counted from the events.
    const back = (await db.query(`SELECT name, data FROM events WHERE pid = $1 AND (name = 'ad_rev' OR (name = 'shop' AND data->>'act' = 'buy' AND data->>'r' = 'ok'))`, [e.pid])).rows;
    let ad = 0, b = 0, bm = 0;
    for (const x of back) {
      if (x.name === 'ad_rev') { if (x.data?.cur === 'USD' && Number.isInteger(x.data?.micros)) ad += x.data.micros; } else { b += 1; bm += Math.round((PRICES[productKey(x.data?.id)] ?? 0) * 1e6); }
    }
    if (ad || b) await db.query('UPDATE attr_installs SET ad_micros = $2, buys = $3, buy_micros = $4 WHERE pid = $1', [e.pid, ad, b, bm]);
  }

  // Errors.
  const errs = new Map();
  for (const e of evs) {
    if (e.name !== 'err') continue;
    const row = [dayOf(e), e.v ?? '?', e.os ?? '?', e.data.msg, e.data.src ?? '', e.data.line != null ? `${e.data.line}:${e.data.col ?? 0}` : null];
    const k = row.slice(0, 5).join('\u0001');
    const m = errs.get(k) ?? [...row, 0];
    m[6] += 1;
    errs.set(k, m);
  }
  if (errs.size) {
    const rows = [...errs.values()];
    await db.query(`INSERT INTO err_daily (day, v, plat, msg, src, loc, n) VALUES ${vals(rows, 7)}
      ON CONFLICT (day, v, plat, msg, src) DO UPDATE SET n = err_daily.n + EXCLUDED.n, loc = COALESCE(EXCLUDED.loc, err_daily.loc)`, rows.flat());
  }
}

/** Daily clean-up, with the events: rows older than the events kept. */
export async function pruneSummaries(run, before) {
  const day = new Date(before * 1000).toISOString().slice(0, 10);
  for (const t of ['active_days', 'money_daily', 'err_daily', 'buy_place_daily']) await run(`DELETE FROM ${t} WHERE day < $1`, [day]);
  await run('DELETE FROM attr_installs WHERE received < $1', [before]);
}

// ---------------------------------------------------------------- pages

const MAX_DAYS = 92;
/** Where a purchase was made (shop event `place`, docs/GELIR-OLCUM.md). */
export const BUY_PLACE = { card: 'Jeton kartı', showcase: 'Vitrin', fail: 'Kaybedince', '': 'belirtilmemiş' };
export const buyPlaceLabel = (v) => BUY_PLACE[v ?? ''] ?? v;
const PLAT = { ios: 'iOS', android: 'Android', web: 'Web', '?': '?' };
const iso = (d) => d.toISOString().slice(0, 10);

/** Date range from ?from=&to= (default the last 14 days, at most MAX_DAYS). */
function range(url) {
  const today = new Date();
  const ok = (v) => (DATE.test(v ?? '') && Number.isFinite(Date.parse(v)) ? v : null);
  let to = ok(url.searchParams.get('to')) ?? iso(today);
  let from = ok(url.searchParams.get('from')) ?? iso(new Date(Date.parse(to) - 13 * 86400000));
  if (from > to) [from, to] = [to, from];
  if ((Date.parse(to) - Date.parse(from)) / 86400000 >= MAX_DAYS) from = iso(new Date(Date.parse(to) - (MAX_DAYS - 1) * 86400000));
  return { from, to };
}

const money = (micros, cur = 'USD') => {
  const v = Number(micros ?? 0) / 1e6;
  const t = v.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: v !== 0 && Math.abs(v) < 1 ? 4 : 2 });
  return cur === 'USD' ? `$${t}` : `${t} ${esc(cur)}`;
};
const num = (v) => Number(v ?? 0).toLocaleString('tr-TR');
const rate = (n, d) => (Number(d) > 0 ? `%${Math.round((Number(n) / Number(d)) * 100)}` : '–');

/** Amount per currency, for sums that may mix them ("$12,30 · 4,10 EUR"). */
function byCur(rows, field = 'micros') {
  const m = new Map();
  for (const r of rows) m.set(r.cur, (m.get(r.cur) ?? 0) + Number(r[field] ?? 0));
  if (!m.size) return money(0);
  return [...m.entries()].sort((a, b) => (a[0] === 'USD' ? -1 : b[0] === 'USD' ? 1 : 0)).map(([c, v]) => money(v, c)).join(' · ');
}

/** A campaign number shortened ("Kampanya 1734…"); its full value in the title. Names are not known here. */
const camp = (v) => (v ? `<span class="muted" title="${esc(v)}">Kampanya ${esc(String(v).slice(0, 4))}${String(v).length > 4 ? '…' : ''}</span>` : '<span class="muted">kampanya –</span>');
function sourceLabel(r) {
  if (r.kind === 'asa') return `<b>Apple Search Ads</b><br><span class="small">${camp(r.campaign)}${r.keyword ? ` · <span class="muted">kelime ${esc(r.keyword)}</span>` : ''}</span>`;
  if (r.kind === 'ref') return `<b>Google Play: ${esc(r.source ?? '?')}</b><br><span class="small">${camp(r.campaign)}</span>`;
  if (r.kind === 'organic') return `Reklamsız gelen <span class="small muted">(${esc(PLAT[r.plat] ?? r.plat ?? '?')})</span>`;
  return `Bilinmiyor <span class="small muted">(${esc(PLAT[r.plat] ?? r.plat ?? '?')})</span>`;
}

export async function revenuePage(db, url) {
  const rg = range(url);
  const p = [rg.from, rg.to];
  const [dau, mon, src, net, bpl] = await Promise.all([
    db.query('SELECT day::text AS day, COALESCE(plat, \'?\') AS plat, COUNT(*) AS n FROM active_days WHERE day BETWEEN $1 AND $2 GROUP BY 1, 2', p),
    db.query('SELECT day::text AS day, plat, kind, cur, SUM(n) AS n, SUM(micros) AS micros FROM money_daily WHERE day BETWEEN $1 AND $2 GROUP BY 1, 2, 3, 4', p),
    db.query(`SELECT kind, campaign, adgroup, keyword, source, CASE WHEN kind IN ('organic', 'none') THEN plat END AS plat,
        COUNT(*) AS installs,
        COUNT(*) FILTER (WHERE a.inst + 1 < CURRENT_DATE) AS d1n,
        COUNT(*) FILTER (WHERE a.inst + 1 < CURRENT_DATE AND EXISTS (SELECT 1 FROM active_days d WHERE d.day = a.inst + 1 AND d.pid = a.pid)) AS d1,
        COUNT(*) FILTER (WHERE a.inst + 7 < CURRENT_DATE) AS d7n,
        COUNT(*) FILTER (WHERE a.inst + 7 < CURRENT_DATE AND EXISTS (SELECT 1 FROM active_days d WHERE d.day = a.inst + 7 AND d.pid = a.pid)) AS d7,
        SUM(ad_micros) AS ad, SUM(buys) AS buys, SUM(buy_micros) AS buym
      FROM attr_installs a WHERE inst BETWEEN $1 AND $2 GROUP BY 1, 2, 3, 4, 5, 6 ORDER BY installs DESC LIMIT 200`, p),
    db.query(`SELECT split_part(key, '|', 1) AS net, split_part(key, '|', 2) AS fmt, cur, SUM(n) AS n, SUM(micros) AS micros
      FROM money_daily WHERE kind = 'ad' AND day BETWEEN $1 AND $2 GROUP BY 1, 2, 3 ORDER BY micros DESC`, p),
    db.query(`SELECT key, place, SUM(tapped) AS tapped, SUM(ok) AS ok FROM buy_place_daily WHERE day BETWEEN $1 AND $2 GROUP BY 1, 2 ORDER BY 1, 4 DESC`, p),
  ]);
  const bplRows = bpl.rows.map((r) => ({ ...r, usd: Number(r.ok) * (PRICES[r.key] ?? 0) * 1e6 }));

  // Day × platform.
  const grid = new Map();
  const cell = (day, plat) => {
    const k = `${day}|${plat}`;
    if (!grid.has(k)) grid.set(k, { day, plat, dau: 0, ad: [], buyN: 0, buy: [] });
    return grid.get(k);
  };
  for (const r of dau.rows) cell(r.day, r.plat).dau = Number(r.n);
  for (const r of mon.rows) {
    const c = cell(r.day, r.plat);
    if (r.kind === 'ad') c.ad.push(r); else { c.buyN += Number(r.n); c.buy.push(r); }
  }
  const usd = (rows) => rows.filter((r) => r.cur === 'USD').reduce((t, r) => t + Number(r.micros), 0);
  const days = [...grid.values()].sort((a, b) => (a.day === b.day ? a.plat.localeCompare(b.plat) : b.day.localeCompare(a.day)));
  const dayRows = days.map((c) => ({ ...c, arpdau: c.dau ? (usd(c.ad) + usd(c.buy)) / c.dau : null }));

  const allAd = mon.rows.filter((r) => r.kind === 'ad');
  const allBuy = mon.rows.filter((r) => r.kind === 'buy');
  const dauSum = dau.rows.reduce((t, r) => t + Number(r.n), 0);
  const dayCount = new Set(dau.rows.map((r) => r.day)).size;
  const totalUsd = usd(allAd) + usd(allBuy);
  const card = (label, v, hint = '') => `<div class="card"><span>${esc(label)}</span><b>${v}</b>${hint ? `<small class="muted">${esc(hint)}</small>` : ''}</div>`;

  const tab = tabOf(url, ['', 'kaynak', 'satin', 'aglar']);
  const keepRange = { from: rg.from, to: rg.to };
  // Daily bars, one colour per platform: USD revenue of each day.
  const byDay = new Map();
  for (const c of dayRows) { const d = byDay.get(c.day) ?? {}; d[c.plat] = (d[c.plat] ?? 0) + usd(c.ad) + usd(c.buy); byDay.set(c.day, d); }
  const dayList = [...byDay.keys()].sort();
  const maxDay = Math.max(1, ...[...byDay.values()].map((d) => Object.values(d).reduce((t, v) => t + v, 0)));
  const PCOL = { ios: 'var(--yellow)', android: 'var(--green)', web: 'var(--muted)', '?': 'var(--line2)' };
  const chart = dayList.length ? `<div class="panel"><div class="rc">${dayList.map((d) => { const v = byDay.get(d); const tot = Object.values(v).reduce((t, x) => t + x, 0); return `<div class="rcol" title="${esc(fmt.day(d))}: ${money(tot)}"><span class="stack" style="height:${Math.round((100 * tot) / maxDay)}%">${Object.entries(v).filter(([, x]) => x > 0).map(([p, x]) => `<i style="flex:${x};background:${PCOL[p] ?? 'var(--line2)'}"></i>`).join('')}</span><em>${esc(fmt.day(d))}</em></div>`; }).join('')}</div>
    <p class="legend small">${Object.entries({ ios: 'iOS', android: 'Android' }).map(([k, l]) => `<span><i style="background:${PCOL[k]}"></i>${l}</span>`).join('')}<span class="muted">Günlük gelir (USD, reklam + satın alma)</span></p></div>` : '';
  const head = `<style>.rc{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;align-items:end;height:170px}.rcol{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;gap:4px;min-width:0}
.rcol .stack{display:flex;flex-direction:column-reverse;width:100%;min-height:2px;border-radius:5px 5px 2px 2px;overflow:hidden}.rcol .stack i{display:block;min-height:1px}.rcol em{font-style:normal;font-size:10px;color:var(--muted);white-space:nowrap}
.legend{display:flex;gap:14px;flex-wrap:wrap;margin:10px 0 0}.legend span{display:inline-flex;align-items:center;gap:6px}.legend i{display:inline-block;width:10px;height:10px;border-radius:3px}
@media (max-width:720px){.rcol em{display:none}}</style>
    ${header('Gelir', '1.2.0 ve sonrası. Reklam geliri AdMob\'un gösterim başına tahmini; satın almalar liste fiyatıyla (mağaza payı düşülmeden). Günler oyuncunun kendi takvim günü.', { tabs: tabs('/revenue', [['', 'Özet'], ['kaynak', 'Kaynak'], ['satin', 'Satın almalar'], ['aglar', 'Reklam ağları']], tab, keepRange) })}
    ${filterBar(url, { date: rg })}`;
  let body;
  if (tab === 'kaynak') {
    body = `${head}<p class="muted small">Kurulum günü bu aralıkta olan ve kaynağını bildiren oyuncular (1.2.0). 1. ve 7. gün dönen: kurulumdan 1 ve 7 gün sonra oynayanlar; payda yalnızca o günü geçmiş kurulumlar. Gelir: bu oyuncuların bugüne kadarki toplamı (USD).</p>
    ${table(src.rows, [
      ['kind', 'Kaynak', (v, r) => sourceLabel(r)], ['installs', 'Kurulum', num],
      ['d1', '1. gün dönen', (v, r) => `${rate(v, r.d1n)} <span class="small muted">${num(v)}/${num(r.d1n)}</span>`],
      ['d7', '7. gün dönen', (v, r) => `${rate(v, r.d7n)} <span class="small muted">${num(v)}/${num(r.d7n)}</span>`],
      ['ad', 'Reklam geliri', (v) => money(v)], ['buys', 'Satın alma', (v, r) => (Number(v) ? `${num(v)} · ${money(r.buym)}` : '–')],
      ['installs', 'Kurulum başına', (v, r) => money((Number(r.ad) + Number(r.buym)) / Math.max(1, Number(v)))],
    ], { empty: 'Bu aralıkta kaynağını bildiren kurulum yok.' })}`;
  } else if (tab === 'satin') {
    body = `${head}<p class="muted small">Her ürün nereden alındı: Jeton kartı (mağazanın Jeton sekmesi), Vitrin, Kaybedince. Gelir liste fiyatıyla (USD). Yeri bildirmeyen ürünler "belirtilmemiş".</p>
    ${table(bplRows, [
      ['key', 'Ürün', (v) => `<span title="${esc(v)}">${esc(productName(v))}</span>`], ['place', 'Yer', (v) => esc(buyPlaceLabel(v))], ['tapped', 'Dokunuldu', num], ['ok', 'Satın alındı', num],
      ['ok', 'Dönüşüm', (v, r) => rate(v, r.tapped)], ['usd', 'Gelir', (v) => (v ? money(v) : '–')],
    ], { empty: 'Bu aralıkta satın alma dokunuşu yok.' })}`;
  } else if (tab === 'aglar') {
    body = `${head}${table(net.rows, [
      ['net', 'Ağ', (v) => esc(v === '?' ? 'bilinmiyor' : v)], ['fmt', 'Tür', (v) => (v === 'rew' ? 'Ödüllü' : v === 'int' ? 'Geçiş' : esc(v))],
      ['n', 'Gösterim', num], ['micros', 'Gelir', (v, r) => money(v, r.cur)],
      ['micros', '1000 gösterim başına gelir', (v, r) => (Number(r.n) ? money((Number(v) / Number(r.n)) * 1000, r.cur) : '–')],
    ], { empty: 'Bu aralıkta reklam geliri kaydı yok.' })}`;
  } else {
    body = `${head}
    <div class="cards">
      ${card('Reklam geliri', byCur(allAd), `${num(allAd.reduce((t, r) => t + Number(r.n), 0))} gösterim`)}
      ${card('Satın alma', byCur(allBuy), `${num(allBuy.reduce((t, r) => t + Number(r.n), 0))} adet`)}
      ${card('Günlük oyuncu (ortalama)', dayCount ? num(Math.round(dauSum / dayCount)) : '–', `${dayCount} gün`)}
      ${card('Oyuncu başına günlük gelir', dauSum ? money(totalUsd / dauSum, 'USD') : '–', 'USD, reklam + satın alma')}
    </div>
    ${chart}
    <h2>Gün ve platform</h2>
    ${table(dayRows, [
      ['day', 'Gün', (v) => esc(fmt.day(v))], ['plat', 'Platform', (v) => esc(PLAT[v] ?? v)], ['dau', 'Günlük oyuncu', num],
      ['ad', 'Reklam geliri', (v) => (v.length ? byCur(v) : '–')], ['buyN', 'Satın alma', (v, r) => (v ? `${num(v)} · ${byCur(r.buy)}` : '–')],
      ['arpdau', 'Oyuncu başına gelir', (v) => (v === null ? '–' : money(v))],
    ], { empty: 'Bu aralıkta veri yok. Yeni tablolar bu sürümle başladı; 1.2.0 oyuncuları geldikçe dolar.' })}`;
  }
  return page('/revenue', 'Gelir', body);
}

export async function errorsPage(db, url) {
  const rg = range(url);
  const p = [rg.from, rg.to];
  const [top, grid] = await Promise.all([
    db.query(`SELECT msg, src, MAX(loc) AS loc, SUM(n) AS n, COUNT(DISTINCT day) AS days,
        string_agg(DISTINCT v, ', ' ORDER BY v) AS vs, string_agg(DISTINCT plat, ', ' ORDER BY plat) AS plats, MAX(day)::text AS last
      FROM err_daily WHERE day BETWEEN $1 AND $2 GROUP BY 1, 2 ORDER BY n DESC LIMIT 50`, p),
    db.query('SELECT v, plat, SUM(n) AS n, COUNT(DISTINCT msg) AS kinds FROM err_daily WHERE day BETWEEN $1 AND $2 GROUP BY 1, 2 ORDER BY v DESC, 2', p),
  ]);
  const body = `${header('Hatalar', 'Oyunda yakalanmamış betik hataları (1.2.0 ve sonrası). Oyuncu başına oturumda en fazla 5, aynı mesaj bir kez gelir; sayılar oyuncu-oturum sayısına yakındır.')}
    ${filterBar(url, { date: rg })}
    <h2>Sürüm ve platform</h2>
    ${table(grid.rows, [['v', 'Sürüm'], ['plat', 'Platform', (v) => esc(PLAT[v] ?? v)], ['n', 'Hata', num], ['kinds', 'Farklı mesaj', num]], { empty: 'Bu aralıkta hata kaydı yok.' })}
    <h2>En sık hatalar</h2><p class="muted small">Satıra tıklayınca tam metin açılır.</p>
    ${top.rows.length ? `<div class="panel errlist">${top.rows.map((r) => `<details><summary><span class="em">${esc(String(r.msg).slice(0, 110))}${String(r.msg).length > 110 ? '…' : ''}</span><span class="muted small">${num(r.n)} kez · son ${esc(fmt.day(r.last))}</span></summary>
      <pre>${esc(r.msg)}</pre><p class="muted small">Yer: ${esc(r.src ? `${r.src}${r.loc ? `:${r.loc}` : ''}` : '–')} · Sürümler: ${esc(r.vs ?? '–')} · Platform: ${esc(String(r.plats ?? '').split(', ').map((x) => PLAT[x] ?? x).join(', '))} · ${num(r.days)} gün</p></details>`).join('')}</div>
      <style>.errlist{padding:0}.errlist details{border-top:1px solid var(--line);padding:12px 18px}.errlist details:first-child{border-top:0}.errlist summary{display:flex;justify-content:space-between;gap:12px;cursor:pointer}.errlist .em{font-family:ui-monospace,monospace;font-size:12.5px;overflow:hidden;text-overflow:ellipsis}.errlist pre{white-space:pre-wrap;word-break:break-word;font-size:12px;background:#0B0F16;padding:10px;border-radius:8px;margin:10px 0 6px}</style>` : '<p class="muted">Bu aralıkta hata kaydı yok.</p>'}`;
  return page('/errors', 'Hatalar', body);
}
