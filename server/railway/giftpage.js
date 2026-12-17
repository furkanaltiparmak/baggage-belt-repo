// Gifts ("Hediye gönder"): coins and boosters sent from the panel to one player, found by the random
// player ID the game shows in Settings (save.pid). Version 1.1 and later ask GET /gifts.json?pid=…
// when they open, show what is waiting, and report what was taken with POST /gifts/claim
// {pid, ids}. Each gift is taken once. Nothing here is tied to a person: only the random ID.
import { esc, page, flashOf } from './ui.js';

export const GIFTS_SCHEMA = `
CREATE TABLE IF NOT EXISTS gifts (
  id SERIAL PRIMARY KEY,
  pid TEXT NOT NULL,              -- the player's random ID (save.pid)
  coins INTEGER NOT NULL DEFAULT 0,
  crane INTEGER NOT NULL DEFAULT 0,
  sorter INTEGER NOT NULL DEFAULT 0,
  dock INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',  -- shown to the player as written (their language)
  label TEXT NOT NULL DEFAULT '', -- for the panel only ("support mail 12 Dec")
  created BIGINT NOT NULL,
  claimed BIGINT                  -- when the game reported it taken; null: waiting
);
CREATE INDEX IF NOT EXISTS gifts_pid ON gifts (pid);`;

export const GIFT_LIMITS = { coins: 100_000, booster: 99, note: 160, label: 60 };
const PID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const now = () => Math.floor(Date.now() / 1000);
const fmt = (ts) => (ts ? new Date(Number(ts) * 1000).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' }) : '');
const NO_STORE = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' };

/** GET /gifts.json?pid=…: the gifts still waiting for this player (oldest first). */
export async function giftsJson(db, url, res) {
  const pid = String(url.searchParams.get('pid') ?? '').toLowerCase();
  let gifts = [];
  if (PID.test(pid)) {
    const r = await db.query('SELECT id, coins, crane, sorter, dock, note FROM gifts WHERE pid = $1 AND claimed IS NULL ORDER BY id LIMIT 20', [pid]);
    gifts = r.rows;
  }
  res.writeHead(200, NO_STORE);
  res.end(JSON.stringify({ gifts }));
}

/** POST /gifts/claim {"pid", "ids": [..]}: marks those gifts taken (only this player's, only once). */
export async function claimGifts(db, body, res) {
  let n = 0;
  try {
    const o = JSON.parse(body);
    const pid = String(o?.pid ?? '').toLowerCase();
    const ids = Array.isArray(o?.ids) ? o.ids.filter((x) => Number.isInteger(x) && x > 0).slice(0, 50) : [];
    if (PID.test(pid) && ids.length) {
      const r = await db.query('UPDATE gifts SET claimed = $3 WHERE pid = $1 AND id = ANY($2::int[]) AND claimed IS NULL', [pid, ids, now()]);
      n = r.rowCount;
    }
  } catch {
    // A broken body changes nothing.
  }
  res.writeHead(200, NO_STORE);
  res.end(JSON.stringify({ ok: true, n }));
}

export const what = (g) => [
  g.coins ? `${Number(g.coins).toLocaleString('tr-TR')} jeton` : '',
  g.crane ? `${g.crane} vinç` : '',
  g.sorter ? `${g.sorter} sırala` : '',
  g.dock ? `${g.dock} rampa` : '',
].filter(Boolean).join(', ');

/** The gifts table for one player's page in "Oyuncular" (sent, what, note, taken or waiting). */
export async function playerGifts(db, pid) {
  const r = await db.query('SELECT * FROM gifts WHERE pid = $1 ORDER BY id DESC', [pid]);
  if (!r.rows.length) return { count: 0, html: '<p class="muted">Bu oyuncuya hediye gönderilmedi.</p>' };
  const rows = r.rows.map((g) => `<tr><td>${esc(fmt(g.created))}</td><td>${esc(what(g))}</td>
    <td>${g.note ? `“${esc(g.note)}”` : '<span class="muted">not yok</span>'}${g.label ? `<br><span class="muted small">${esc(g.label)}</span>` : ''}</td>
    <td>${g.claimed ? `<span class="tag green">alındı</span> <span class="muted small">${esc(fmt(g.claimed))}</span>` : '<span class="tag yellow">bekliyor</span>'}</td></tr>`).join('');
  return { count: r.rows.length, html: `<div class="scroll"><table><thead><tr><th>Gönderildi</th><th>Hediye</th><th>Not</th><th>Durum</th></tr></thead><tbody>${rows}</tbody></table></div>` };
}

export async function giftPage(db, url) {
  const pre = String(url.searchParams.get('pid') ?? '').trim().toLowerCase();
  const q = String(url.searchParams.get('q') ?? '').trim().toLowerCase().replace(/[^0-9a-f-]/g, '').slice(0, 36);
  const list = await db.query(`SELECT g.*, (SELECT MAX(ts) FROM events e WHERE e.pid = g.pid) AS seen FROM gifts g ${q ? 'WHERE g.pid LIKE $1' : ''} ORDER BY g.id DESC LIMIT 200`, q ? [`${q}%`] : []);
  const waiting = list.rows.filter((g) => !g.claimed).length;
  const num = (k, title, max, unit) => `<div class="setrow"><div><b>${title}</b><span>0–${max.toLocaleString('tr-TR')}</span></div>
    <div class="unit"><input name="${k}" value="0" inputmode="numeric" pattern="\\d*" aria-label="${title}"><em>${unit}</em></div></div>`;
  const rows = list.rows.map((g) => `<tr>
      <td>${esc(fmt(g.created))}</td>
      <td><a href="/players?id=${esc(g.pid)}"><code>${esc(g.pid.slice(0, 8))}…</code></a>${g.seen ? '' : ' <span class="tag" title="Bu kimlikten hiç olay gelmedi (istatistik paylaşımı kapalı olabilir ya da kimlik yanlış yazılmış olabilir)">görülmedi</span>'}</td>
      <td>${esc(what(g))}</td>
      <td>${g.note ? `“${esc(g.note)}”` : '<span class="muted">not yok</span>'}${g.label ? `<br><span class="muted small">${esc(g.label)}</span>` : ''}</td>
      <td>${g.claimed ? `<span class="tag green">alındı</span> <span class="muted small">${esc(fmt(g.claimed))}</span>` : '<span class="tag yellow">bekliyor</span>'}</td>
      <td>${g.claimed ? '' : `<form method="post" action="/gifts/cancel" data-confirm="Bu hediye iptal edilsin mi? Oyuncu henüz almadı; iptal edilince hiç görmez." data-confirm-ok="Hediyeyi iptal et" data-confirm-title="Hediyeyi iptal et"><input type="hidden" name="id" value="${g.id}"><button class="link">İptal et</button></form>`}</td>
    </tr>`).join('');
  const body = `<div class="top"><div><h1>Hediye gönder</h1><p class="muted" style="margin:0">Bir oyuncuya jeton ve güçlendirici gönder. Oyuncu oyunu bir sonraki açışında görür (1.1 ve sonrası). Hediye kayıtları gönderildikten 24 ay sonra kendiliğinden silinir.</p></div></div>
    <div class="settings-grid">
      <form method="post" action="/gifts/send" class="panel setcard">
        <div class="card-h"><h2>Yeni hediye</h2><span class="muted small">Her hediye bir kez alınır</span></div>
        <div class="setrow"><div><b>Oyuncu kimliği</b><span>Oyuncu oyunda Ayarlar → Oyuncu kimliği → Kopyala ile gönderir.</span></div>
          <div class="unit" style="min-width:min(340px,100%)"><input name="pid" value="${esc(PID.test(pre) ? pre : '')}" required placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" aria-label="Oyuncu kimliği" style="width:100%;text-align:left;font-family:ui-monospace,monospace;font-size:13px"></div></div>
        ${num('coins', 'Jeton', GIFT_LIMITS.coins, 'jeton')}
        ${num('crane', 'Vinç', GIFT_LIMITS.booster, 'adet')}
        ${num('sorter', 'Sırala', GIFT_LIMITS.booster, 'adet')}
        ${num('dock', 'Rampa', GIFT_LIMITS.booster, 'adet')}
        <div class="setrow" style="align-items:flex-start"><div><b>Oyuncuya not</b><span>İsteğe bağlı, en çok ${GIFT_LIMITS.note} karakter. Oyuncunun dilinde yaz; oyunda "Baggage Belt ekibi" imzasıyla görünür.</span></div>
          <textarea name="note" maxlength="${GIFT_LIMITS.note}" rows="3" style="width:min(340px,100%);resize:vertical" aria-label="Oyuncuya not"></textarea></div>
        <div class="setrow"><div><b>Kendine not</b><span>Yalnız panelde görünür (örneğin "destek maili, 12 Ara").</span></div>
          <div class="unit" style="min-width:min(340px,100%)"><input name="label" maxlength="${GIFT_LIMITS.label}" aria-label="Kendine not" style="width:100%;text-align:left"></div></div>
        <div class="setfoot"><span class="muted small">En az bir ödül seçilmeli.</span><button class="primary">Gönder</button></div>
      </form>
      <div class="side-stack">
        <div class="panel"><div class="card-h"><h2>Durum</h2></div>
          <p class="big"><b>${waiting}</b> hediye oyuncunun açmasını bekliyor.</p>
          <p class="muted small" style="margin:0">Birden fazla hediye bekleyen oyuncu hepsini tek ekranda, tek tek ya da "Tümünü al" ile alır.</p></div>
        <div class="panel"><div class="card-h"><h2>Bilmen gerekenler</h2></div><ul class="notes">
          <li>Ücretsiz hediye serbest (özür, telafi, çekiliş ödülü). App Store dışında para alıp karşılığında jeton gönderme: Apple kuralına aykırı (3.1.1).</li>
          <li>Oyunu silip yeniden yükleyen oyuncunun kimliği değişir; yeni kimliğini iste.</li>
          <li>"Görülmedi": bu kimlikten hiç olay gelmemiş. İstatistik paylaşımını kapatan oyuncularda normaldir; yine de kimliği kontrol et.</li>
          <li>Oyuncunun verisi "Veri silme"den silinince bekleyen hediyeleri de silinir.</li></ul></div>
      </div>
    </div>
    <div class="card-h" style="margin-top:28px"><h2 style="margin:0">Gönderilenler</h2>
      <form method="get" action="/gifts" class="row" style="gap:8px"><input name="q" value="${esc(q)}" placeholder="Oyuncu kimliğiyle ara" aria-label="Oyuncu kimliğiyle ara" style="width:260px">${q ? '<a href="/gifts" class="btn">Temizle</a>' : ''}<button class="btn">Ara</button></form></div>
    ${q ? `<p class="muted small">${list.rows.length} hediye, kimliği <code>${esc(q)}</code> ile başlayan oyunculara.</p>` : ''}
    ${list.rows.length ? `<div class="scroll"><table><thead><tr><th>Tarih</th><th>Oyuncu</th><th>Hediye</th><th>Not</th><th>Durum</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : (q ? '<p class="muted">Bu aramayla hediye yok.</p>' : '<p class="muted">Henüz hediye gönderilmedi.</p>')}`;
  return page('/gifts', 'Hediye gönder', body, flashOf(url));
}

export async function giftAction(db, path, form) {
  if (!path.startsWith('/gifts/')) return null;
  const back = (m, pid = '') => `/gifts?${pid ? `pid=${encodeURIComponent(pid)}&` : ''}msg=${encodeURIComponent(m)}`;
  if (path === '/gifts/cancel') {
    const r = await db.query('DELETE FROM gifts WHERE id = $1 AND claimed IS NULL', [Number(form.get('id')) || 0]);
    return back(r.rowCount ? 'Hediye iptal edildi.' : 'Bu hediye zaten alınmış; iptal edilemez.');
  }
  if (path === '/gifts/send') {
    const pid = String(form.get('pid') ?? '').trim().toLowerCase();
    if (!PID.test(pid)) return back('Bu bir oyuncu kimliği değil. Oyundaki Ayarlar → Oyuncu kimliği satırından kopyalanmalı.');
    const n = (k, max) => {
      const s = String(form.get(k) ?? '').trim() || '0';
      return /^\d{1,6}$/.test(s) && Number(s) <= max ? Number(s) : null;
    };
    const g = { coins: n('coins', GIFT_LIMITS.coins), crane: n('crane', GIFT_LIMITS.booster), sorter: n('sorter', GIFT_LIMITS.booster), dock: n('dock', GIFT_LIMITS.booster) };
    if (Object.values(g).some((v) => v === null)) return back(`Miktarlar sınırın dışında (jeton en çok ${GIFT_LIMITS.coins.toLocaleString('tr-TR')}, güçlendirici en çok ${GIFT_LIMITS.booster}); gönderilmedi.`, pid);
    if (!g.coins && !g.crane && !g.sorter && !g.dock) return back('En az bir ödül seç; gönderilmedi.', pid);
    const note = String(form.get('note') ?? '').replace(/\s+/g, ' ').trim().slice(0, GIFT_LIMITS.note);
    const label = String(form.get('label') ?? '').trim().slice(0, GIFT_LIMITS.label);
    await db.query('INSERT INTO gifts (pid, coins, crane, sorter, dock, note, label, created) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)', [pid, g.coins, g.crane, g.sorter, g.dock, note, label, now()]);
    const seen = (await db.query('SELECT 1 FROM events WHERE pid = $1 LIMIT 1', [pid])).rowCount > 0;
    return back(`Gönderildi: ${what(g)}. Oyuncu oyunu bir sonraki açışında görür.${seen ? '' : ' Not: bu kimlikten hiç olay gelmemiş; kimliği kontrol et.'}`);
  }
  return null;
}
