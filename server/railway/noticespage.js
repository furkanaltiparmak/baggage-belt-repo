// Announcements ("Duyurular"): a message the game shows once, in the player's language, the next
// time it opens (version 1.1 and later). At most one is live at a time. Sent with /levels.json as
// {notice: {id, title, body, button, url, minV, maxV}}; the game reports "notice" events
// ({id, act: "show" | "tap"}) so the panel can count views and button taps.
import { LANG_TR, LANGS } from './editor.js';
import { autoLangs, autoTag, dropAuto, keepAuto } from './autotr.js';
import { badge, empty, esc, flashOf, header, page, settingRow, toggle } from './ui.js';
import { cmpVersion } from './versionpage.js';

export const NOTICES_SCHEMA = `
CREATE TABLE IF NOT EXISTS notices (
  id SERIAL PRIMARY KEY,
  texts JSONB NOT NULL,        -- {"tr": {"t": title, "b": body, "k": button}, "en": {...}, ...}
  url TEXT,                    -- button opens this link; null: the button just closes
  starts BIGINT,               -- unix seconds; null: from when it is switched on
  ends BIGINT,                 -- unix seconds; null: until it is switched off
  min_v TEXT, max_v TEXT,      -- show only to app versions in this range (x.y.z); null: any
  active BOOLEAN NOT NULL DEFAULT false,
  created BIGINT NOT NULL,
  updated BIGINT NOT NULL
);`;

const now = () => Math.floor(Date.now() / 1000);
const SEMVER = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/;
/** datetime-local values are Istanbul time (UTC+3 all year). Seconds are kept when the stored time has them. */
const parseTime = (v) => (v ? Math.floor(Date.parse(`${v}${String(v).length === 16 ? ':00' : ''}+03:00`) / 1000) || null : null);
const toInput = (ts) => (ts ? new Date((Number(ts) + 3 * 3600) * 1000).toISOString().slice(0, Number(ts) % 60 ? 19 : 16) : '');
/** step="1" only when the time has seconds: a minute step would refuse such a value. */
const stepOf = (ts) => (ts && Number(ts) % 60 ? ' step="1"' : '');
const fmt = (ts) => (ts ? new Date(Number(ts) * 1000).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' }) : '');

function state(n, t = now()) {
  if (!n.active) return n.ends && n.ends < t ? 'bitti' : 'kapalı';
  if (n.ends && n.ends < t) return 'bitti';
  if (n.starts && n.starts > t) return 'zamanlandı';
  return 'yayında';
}
const TAG = { yayında: 'green', zamanlandı: 'yellow', bitti: '', kapalı: '' };

/** The live announcement for the game, or undefined. */
let cache = null;
export async function noticeForGame(db) {
  const t = now();
  if (cache && cache.until > t) return cache.value;
  const r = (await db.query('SELECT * FROM notices WHERE active ORDER BY id DESC LIMIT 1')).rows[0];
  let value;
  if (r && state(r, t) === 'yayında') {
    const pick = (k) => Object.fromEntries(Object.entries(r.texts).map(([l, x]) => [l, x?.[k] ?? '']).filter(([, v]) => v));
    value = { id: r.id, title: pick('t'), body: pick('b'), button: pick('k'), url: r.url ?? undefined, minV: r.min_v ?? undefined, maxV: r.max_v ?? undefined };
  }
  // Re-read at most once a minute, and as soon as a scheduled start or end passes.
  const next = [r?.starts, r?.ends].filter((x) => x && x > t).sort()[0];
  cache = { value, until: Math.min(t + 60, next ?? Infinity) };
  return value;
}

function form(n, others = [], auto = null) {
  const tx = n?.texts ?? {};
  const field = (l, req) => `<div class="langrow"><b>${LANG_TR[l]}${req ? ' *' : ''}${autoTag(auto, l)}</b>
    <input name="t_${l}" value="${esc(tx[l]?.t ?? '')}" maxlength="60" placeholder="Başlık" ${req ? 'required' : ''} data-l="${l}" data-k="t" dir="auto">
    <textarea name="b_${l}" maxlength="400" rows="3" placeholder="Metin" ${req ? 'required' : ''} data-l="${l}" data-k="b" dir="auto">${esc(tx[l]?.b ?? '')}</textarea>
    <input name="k_${l}" value="${esc(tx[l]?.k ?? '')}" maxlength="24" placeholder="Buton yazısı (boş: Tamam / OK)" data-l="${l}" data-k="k" dir="auto"></div>`;
  return `<form method="post" action="/notices/save" class="panel setcard noticeform" id="yeni">
    <input type="hidden" name="id" value="${n?.id ?? ''}">
    <div class="card-h"><h2>${n ? `Duyuru #${n.id}` : 'Yeni duyuru'}</h2>${n ? '<a class="btn" href="/notices#yeni">+ Yeni duyuru</a>' : ''}</div>
    ${settingRow({ label: 'Durum', help: 'Açık duyuru oyuna gider. Açınca diğer açık duyuru kapanır.', control: toggle('active', !!n?.active) })}
    <p class="muted small" style="padding:10px 20px 0;margin:0">* zorunlu; boş diller İngilizce metni gösterir.</p>
    <div class="nf-body"><div>${field('tr', true)}${field('en', true)}
      <details><summary class="small">Diğer diller (${LANGS.length - 2})</summary>${LANGS.slice(2).map((l) => field(l, false)).join('')}</details></div>
      <div class="nf-side">
        <label>Buton linki (boş: buton sadece kapatır)<input name="url" value="${esc(n?.url ?? '')}" placeholder="https://…" class="mono"></label>
        <div class="row"><label>Başlangıç (İstanbul saati)<input type="datetime-local" name="starts" value="${toInput(n?.starts)}"${stepOf(n?.starts)}></label><label>Bitiş<input type="datetime-local" name="ends" value="${toInput(n?.ends)}"${stepOf(n?.ends)}></label></div>
        <div><span class="small" style="display:block;margin-bottom:4px">Hangi sürümler görsün</span><div class="row" style="align-items:center;gap:6px;flex-wrap:nowrap"><input name="min_v" value="${esc(n?.min_v ?? '')}" placeholder="1.1.0" aria-label="En düşük sürüm" style="width:110px">–<input name="max_v" value="${esc(n?.max_v ?? '')}" placeholder="boş = hepsi" aria-label="En yüksek sürüm" style="width:130px"></div></div>
        <div class="phone" aria-label="Önizleme"><div class="phone-in"><div class="pv-card"><b data-pv="t">Başlık</b><p data-pv="b">Metin</p><span class="pv-btn" data-pv="k">Tamam</span></div></div>
          <div class="seg pv-lang"><label><input type="radio" name="pvl" value="tr" checked><span>TR</span></label><label><input type="radio" name="pvl" value="en"><span>EN</span></label></div></div>
      </div></div>
    <div class="setfoot"><span class="muted small">Oyuncu her duyuruyu bir kez görür. Oyunun ${'1.1.0'} ve sonraki sürümleri gösterir.</span><button class="primary" data-ask-others="${esc(others.length ? `Bu duyuru açık kaydedilirse ${others.map((o) => `“${o.texts?.tr?.t ?? `#${o.id}`}” (#${o.id})`).join(', ')} kapanacak. Devam edilsin mi?` : '')}" data-confirm-tone="calm" data-confirm-ok="Kaydet" data-confirm-title="Diğer duyuru kapanacak">Kaydet</button></div>
  </form>`;
}

const SCRIPT = `<script>(function(){var f=document.querySelector('.noticeform');if(!f)return;
function lang(){return f.querySelector('input[name=pvl]:checked').value}
function v(l,k){var e=f.querySelector('[data-l='+l+'][data-k='+k+']');return e?e.value.trim():''}
function draw(){var l=lang();['t','b','k'].forEach(function(k){var x=v(l,k)||(l!=='en'?v('en',k):'');f.querySelector('[data-pv='+k+']').textContent=x||({t:'Başlık',b:'Metin',k:l==='tr'?'Tamam':'OK'})[k]})}
f.addEventListener('input',draw);f.addEventListener('change',draw);draw();
// Saving as Açık closes the other open announcements: ask first (the confirm window reads data-confirm on submit).
var b=f.querySelector('[data-ask-others]');function ask(){var on=f.querySelector('input[name=active]:checked');if(b.dataset.askOthers&&on&&on.value==='1')b.setAttribute('data-confirm',b.dataset.askOthers);else b.removeAttribute('data-confirm')}
f.addEventListener('change',ask);ask()})();</script>`;

export async function noticesPage(db, url) {
  const [list, stats] = await Promise.all([
    db.query('SELECT * FROM notices ORDER BY id DESC LIMIT 50'),
    db.query(`SELECT (data->>'id')::int AS id, COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'show') AS shown,
        COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'tap') AS tapped FROM events WHERE name = 'notice' GROUP BY 1`),
  ]);
  const st = new Map(stats.rows.map((r) => [r.id, r]));
  const edit = url.searchParams.get('id') ? list.rows.find((n) => n.id === Number(url.searchParams.get('id'))) : null;
  const on = list.rows.find((n) => n.active);
  const others = list.rows.filter((n) => n.active && n.id !== edit?.id);
  const rows = list.rows.map((n) => {
    const s = state(n);
    const x = st.get(n.id);
    const title = n.texts?.tr?.t ?? '';
    const ask = n.active ? `“${title}” duyurusu oyundan kalkacak.` : `“${title}” duyurusu oyuna alınacak${on && on.id !== n.id ? `; açık olan “${on.texts?.tr?.t ?? `#${on.id}`}” duyurusu kapanacak` : ''}. Oyuncular bir sonraki açılışta görür.`;
    return `<tr${edit?.id === n.id ? ' class="sel"' : ''}><td data-label="Duyuru"><a href="/notices?id=${n.id}#yeni">#${n.id}</a> ${esc(title)}</td><td data-label="Durum">${badge(s === 'yayında' ? 'green' : s === 'zamanlandı' ? 'yellow' : '', s === 'yayında' ? 'oyunda' : s)}</td>
      <td data-label="Oyunda"><form method="post" action="/notices/toggle" class="inline" data-confirm="${esc(ask)}" data-confirm-tone="calm" data-confirm-ok="${n.active ? 'Kapat' : 'Oyuna al'}"><input type="hidden" name="id" value="${n.id}"><span class="seg sm"><label><input type="radio" ${n.active ? 'checked' : ''} onclick="${n.active ? 'return false' : 'event.preventDefault();this.form.requestSubmit()'}"><span>Açık</span></label><label><input type="radio" ${n.active ? '' : 'checked'} onclick="${n.active ? 'event.preventDefault();this.form.requestSubmit()' : 'return false'}"><span>Kapalı</span></label></span></form></td>
      <td data-label="Tarih">${n.starts ? esc(fmt(n.starts)) : '–'} → ${n.ends ? esc(fmt(n.ends)) : '–'}</td><td data-label="Sürüm">${esc([n.min_v, n.max_v].filter(Boolean).join(' – ') || 'hepsi')}</td>
      <td data-label="Gören">${x?.shown ?? 0}</td><td data-label="Butona basan">${n.url ? (x?.tapped ?? 0) : '<span class="muted">–</span>'}</td>
      <td><form method="post" action="/notices/delete" class="inline" data-confirm="Duyuru #${n.id} silinsin mi? Oyunda gösteriliyorsa bir sonraki açılışta kalkar. Geri alınamaz." data-confirm-ok="Sil" data-confirm-title="Duyuruyu sil"><input type="hidden" name="id" value="${n.id}"><button class="iconb red" aria-label="Duyuru #${n.id} sil">✕</button></form></td></tr>`;
  }).join('');
  const body = `${header('Duyurular', 'Oyuncular oyunu açınca bir kez gördüğü mesaj. Ayda birkaç kezden fazla kullanma; her açılışta pencere oyuncuyu bıktırır.', { actions: '<a class="btn primary" href="/notices#yeni">+ Yeni duyuru</a>' })}
    ${list.rows.length ? `<div class="panel" style="padding:0;overflow:hidden;margin-bottom:16px"><div class="scroll flat cardable"><table><thead><tr><th>Duyuru</th><th>Durum</th><th>Oyunda</th><th>Tarih (İstanbul)</th><th>Sürüm</th><th>Gören</th><th>Butona basan</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>` : `<div class="panel">${empty({ title: 'Henüz duyuru yok', why: 'Aşağıdan ilk duyuruyu yaz.' })}</div>`}
    ${form(edit, others, edit ? await autoLangs(db, `notice:${edit.id}`) : null)}`;
  return page('/notices', 'Duyurular', body + SCRIPT, flashOf(url));
}

export async function noticesAction(db, path, f) {
  if (!path.startsWith('/notices/')) return null;
  const back = (m, id) => `/notices?${id ? `id=${id}&` : ''}msg=${encodeURIComponent(m)}`;
  const id = Number(f.get('id')) || null;
  if (path === '/notices/toggle' && id) {
    const r = (await db.query('UPDATE notices SET active = NOT active, updated = $2 WHERE id = $1 RETURNING active', [id, now()])).rows[0];
    if (r?.active) await db.query('UPDATE notices SET active = false WHERE id <> $1 AND active', [id]);
    cache = null;
    return back(r?.active ? `#${id} yayında; diğer duyuru kapandı.` : `#${id} kapatıldı.`);
  }
  if (path === '/notices/delete' && id) {
    await db.query('DELETE FROM notices WHERE id = $1', [id]);
    await dropAuto(db, `notice:${id}`);
    cache = null;
    return back(`#${id} silindi.`);
  }
  if (path !== '/notices/save') return null;
  const texts = {};
  for (const l of LANGS) {
    const t = String(f.get(`t_${l}`) ?? '').trim().slice(0, 60), b = String(f.get(`b_${l}`) ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 400), k = String(f.get(`k_${l}`) ?? '').trim().slice(0, 24);
    if (t || b || k) texts[l] = { t, b, k };
  }
  if (!texts.tr?.t || !texts.tr?.b || !texts.en?.t || !texts.en?.b) return back('Türkçe ve İngilizce başlık ve metin gerekli; kaydedilmedi.', id);
  const link = String(f.get('url') ?? '').trim();
  if (link && !/^https:\/\//.test(link)) return back('Link https:// ile başlamalı; kaydedilmedi.', id);
  const minV = String(f.get('min_v') ?? '').trim(), maxV = String(f.get('max_v') ?? '').trim();
  if ((minV && !SEMVER.test(minV)) || (maxV && !SEMVER.test(maxV)) || (minV && maxV && cmpVersion(minV, maxV) > 0)) return back('Sürümler 1.2.3 biçiminde ve sıralı olmalı; kaydedilmedi.', id);
  const starts = parseTime(f.get('starts')), ends = parseTime(f.get('ends'));
  if (starts && ends && ends <= starts) return back('Bitiş, başlangıçtan sonra olmalı; kaydedilmedi.', id);
  const active = f.get('active') === '1';
  const vals = [JSON.stringify(texts), link || null, starts, ends, minV || null, maxV || null, active, now()];
  let nid = id;
  if (id) await keepAuto(db, `notice:${id}`, (await db.query('SELECT texts FROM notices WHERE id = $1', [id])).rows[0]?.texts, texts);
  if (id) await db.query('UPDATE notices SET texts = $1, url = $2, starts = $3, ends = $4, min_v = $5, max_v = $6, active = $7, updated = $8 WHERE id = $9', [...vals, id]);
  else nid = (await db.query('INSERT INTO notices (texts, url, starts, ends, min_v, max_v, active, created, updated) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8) RETURNING id', vals)).rows[0].id;
  if (active) await db.query('UPDATE notices SET active = false WHERE id <> $1 AND active', [nid]);
  cache = null;
  const s = state({ active, starts, ends });
  return back(!active ? `Kaydedildi (#${nid}); yayında değil.` : s === 'zamanlandı' ? `Kaydedildi (#${nid}); ${fmt(starts)} tarihinde yayına girecek. Diğer duyurular kapandı.` : s === 'bitti' ? `Kaydedildi (#${nid}), ama bitiş tarihi geçmiş: gösterilmeyecek.` : `Kaydedildi ve yayında (#${nid}).`, nid);
}
