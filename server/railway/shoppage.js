// Cosmetics shop ("Mağaza"): apron themes and driving trails the game sells for coins (1.1 on).
// Here: which items are on sale and their prices, and campaigns (a date range with lower prices
// or free items and a banner). Sent with /levels.json as {shop: {items, sale}}; the game reports
// "cosm" events ({id, act: "buy" | "claim" | "use", price}). A free item claimed during a campaign
// stays the player's for good.
import { LANG_TR, LANGS } from './editor.js';
import { esc, page } from './ui.js';

export const CATALOG = [
  { id: 'theme:apron', kind: 'Tema', name: 'Gece Apronu', base: 0, fixed: true },
  { id: 'theme:sunrise', kind: 'Tema', name: 'Gün Doğumu', base: 1500 },
  { id: 'theme:tropic', kind: 'Tema', name: 'Tropik', base: 2000 },
  { id: 'theme:snow', kind: 'Tema', name: 'Karlı Apron', base: 2000 },
  { id: 'theme:xmas', kind: 'Tema', name: 'Yeni Yıl', base: 2500 },
  { id: 'theme:retro', kind: 'Tema', name: 'Retro', base: 2500 },
  { id: 'theme:neon', kind: 'Tema', name: 'Neon Şehir', base: 3000 },
  { id: 'trail:none', kind: 'Sürüş izi', name: 'Standart', base: 0, fixed: true },
  { id: 'trail:confetti', kind: 'Sürüş izi', name: 'Konfeti', base: 800 },
  { id: 'trail:stars', kind: 'Sürüş izi', name: 'Yıldız yağmuru', base: 1000 },
  { id: 'trail:contrail', kind: 'Sürüş izi', name: 'Uçak izi', base: 1200 },
  { id: 'trail:fireworks', kind: 'Sürüş izi', name: 'Havai fişek', base: 1500 },
  // Second set, shipped ahead of time: off until switched on here (seasonal ones when their time comes).
  { id: 'theme:lunar', kind: 'Tema', name: 'Ay Yeni Yılı', base: 2500, off: true },
  { id: 'theme:valentine', kind: 'Tema', name: 'Sevgililer Günü', base: 2000, off: true },
  { id: 'theme:ramadan', kind: 'Tema', name: 'Ramazan Gecesi', base: 2500, off: true },
  { id: 'theme:sakura', kind: 'Tema', name: 'Sakura', base: 2000, off: true },
  { id: 'theme:spring', kind: 'Tema', name: 'Bahar Şenliği', base: 2000, off: true },
  { id: 'theme:beach', kind: 'Tema', name: 'Plaj', base: 2000, off: true },
  { id: 'theme:autumn', kind: 'Tema', name: 'Sonbahar', base: 2000, off: true },
  { id: 'theme:halloween', kind: 'Tema', name: 'Cadılar Bayramı', base: 2500, off: true },
  { id: 'theme:aurora', kind: 'Tema', name: 'Kuzey Işıkları', base: 3000, off: true },
  { id: 'theme:space', kind: 'Tema', name: 'Uzay İstasyonu', base: 3000, off: true },
  { id: 'trail:hearts', kind: 'Sürüş izi', name: 'Kalpler', base: 1000, off: true },
  { id: 'trail:sakura', kind: 'Sürüş izi', name: 'Sakura yaprakları', base: 1000, off: true },
  { id: 'trail:leaves', kind: 'Sürüş izi', name: 'Sonbahar yaprakları', base: 1000, off: true },
  { id: 'trail:snow', kind: 'Sürüş izi', name: 'Kar taneleri', base: 1200, off: true },
  { id: 'trail:bubbles', kind: 'Sürüş izi', name: 'Baloncuklar', base: 1200, off: true },
  { id: 'trail:rainbow', kind: 'Sürüş izi', name: 'Gökkuşağı', base: 1500, off: true },
  { id: 'tap:none', kind: 'Dokunma efekti', name: 'Standart', base: 0, fixed: true },
  { id: 'tap:sparkle', kind: 'Dokunma efekti', name: 'Parıltı', base: 800, off: true },
  { id: 'tap:ripple', kind: 'Dokunma efekti', name: 'Halka', base: 800, off: true },
  { id: 'win:confetti', kind: 'Kutlama', name: 'Konfeti (standart)', base: 0, fixed: true },
  { id: 'win:balloons', kind: 'Kutlama', name: 'Balonlar', base: 1500, off: true },
  { id: 'win:lanterns', kind: 'Kutlama', name: 'Uçan fenerler', base: 1500, off: true },
  // 1.2.0 set (docs/design/kozmetik-seti.md): off until switched on here; `new` drives the game's YENİ dot and tag.
  { id: 'theme:vip', kind: 'Tema', name: 'VIP Salon', base: 2000, off: true, new: true },
  { id: 'theme:istanbul', kind: 'Tema', name: 'İstanbul: Boğaz Gecesi', base: 2500, off: true, new: true },
  { id: 'theme:cappadocia', kind: 'Tema', name: 'Kapadokya Şafağı', base: 2500, off: true, new: true },
  { id: 'theme:paris', kind: 'Tema', name: 'Paris: Bulvar Gecesi', base: 2500, off: true, new: true },
  { id: 'theme:amsterdam', kind: 'Tema', name: 'Amsterdam: Kanal Boyu', base: 2000, off: true, new: true },
  { id: 'trail:flaps', kind: 'Sürüş izi', name: 'Pano Harfleri', base: 1500, off: true, new: true },
  { id: 'trail:tags', kind: 'Sürüş izi', name: 'Bagaj Etiketleri', base: 1200, off: true, new: true },
  { id: 'trail:runway', kind: 'Sürüş izi', name: 'Pist Işıkları', base: 1500, off: true, new: true },
  { id: 'tap:stamp', kind: 'Dokunma efekti', name: 'Pasaport Damgası', base: 800, off: true, new: true },
  { id: 'tap:focus', kind: 'Dokunma efekti', name: 'Hedef Köşeleri', base: 600, off: true, new: true },
  { id: 'win:fireworks', kind: 'Kutlama', name: 'Şehir Üstünde Havai Fişek', base: 2000, off: true, new: true },
  { id: 'win:boarding', kind: 'Kutlama', name: 'Biniş Kartı', base: 1800, off: true, new: true },
  { id: 'win:tags', kind: 'Kutlama', name: 'Etiket Yağmuru', base: 1500, off: true, new: true },
];
const BY_ID = new Map(CATALOG.map((c) => [c.id, c]));

/**
 * Discovery (1.2.0, docs/KOZMETIK-PANEL.md): how players find themes and effects. Each part is switched
 * on and off on its own here; all start off. Sent as shop.discover, every field always filled.
 */
export const DISCOVER_DEFAULTS = {
  shopShowcase: { on: false, featured: '', video: true },
  introGift: { on: false, level: 12, theme: 'theme:sunrise', fallback: 'theme:tropic' },
  tryIt: { on: false, perDay: 1, effects: true },
  buyHint: { on: false, everyDays: 3, minLevel: 10 },
  newDot: { on: false, newDays: 7 },
};
/** Number fields: [part, key, lowest, highest, label]. */
const DISCOVER_NUMS = [
  ['introGift', 'level', 1, 5000, 'Hediye tema: bölüm'],
  ['tryIt', 'perDay', 0, 10, 'Bir bölüm dene: günlük hak'],
  ['buyHint', 'everyDays', 1, 30, 'Hatırlatma: kaç günde bir'],
  ['buyHint', 'minLevel', 1, 5000, 'Hatırlatma: en düşük bölüm'],
  ['newDot', 'newDays', 1, 60, 'YENİ etiketi: gün'],
];
const isTheme = (id) => BY_ID.get(id)?.kind === 'Tema' && !BY_ID.get(id).fixed;
const isItem = (id) => BY_ID.has(id) && !BY_ID.get(id).fixed;

/** Clean discovery settings from any stored value: unknown or bad fields fall back to the defaults. */
export function cleanDiscover(v) {
  const o = v && typeof v === 'object' ? v : {};
  const out = {};
  for (const [part, d] of Object.entries(DISCOVER_DEFAULTS)) {
    const x = o[part] && typeof o[part] === 'object' ? o[part] : {};
    out[part] = Object.fromEntries(Object.entries(d).map(([k, dv]) => [k, typeof dv === 'boolean' ? (typeof x[k] === 'boolean' ? x[k] : dv) : dv]));
  }
  for (const [part, k, lo, hi] of DISCOVER_NUMS) if (Number.isInteger(o[part]?.[k]) && o[part][k] >= lo && o[part][k] <= hi) out[part][k] = o[part][k];
  if (o.shopShowcase?.featured === '' || isItem(o.shopShowcase?.featured)) out.shopShowcase.featured = o.shopShowcase.featured;
  for (const k of ['theme', 'fallback']) if (isTheme(o.introGift?.[k])) out.introGift[k] = o.introGift[k];
  return out;
}

async function discover(db) {
  const r = (await db.query("SELECT value, updated FROM app_settings WHERE key = 'discover'")).rows[0];
  return { ...cleanDiscover(r?.value), updated: r ? Number(r.updated) : 0 };
}
const MAX_PRICE = 100000;
const now = () => Math.floor(Date.now() / 1000);
const parseTime = (v) => (v ? Math.floor(Date.parse(`${v}:00+03:00`) / 1000) || null : null);
const toInput = (ts) => (ts ? new Date((Number(ts) + 3 * 3600) * 1000).toISOString().slice(0, 16) : '');
const fmt = (ts) => (ts ? new Date(Number(ts) * 1000).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' }) : '–');

export const SHOP_SCHEMA = `
CREATE TABLE IF NOT EXISTS shop_campaigns (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  starts BIGINT NOT NULL,
  ends BIGINT NOT NULL,
  banner JSONB NOT NULL,     -- {"tr": "Kış kampanyası", "en": "Winter sale", ...}
  prices JSONB NOT NULL,     -- {"theme:snow": 0, "theme:neon": 1500}: 0 = free to claim
  created BIGINT NOT NULL
);`;

/** Catalog with saved overrides: {id: {on, price, new?}}. */
async function items(db) {
  const r = (await db.query("SELECT value FROM app_settings WHERE key = 'shop'")).rows[0]?.value ?? {};
  return Object.fromEntries(CATALOG.map((c) => {
    const o = r[c.id] ?? {};
    const price = c.fixed ? 0 : Number.isInteger(o.price) && o.price >= 1 && o.price <= MAX_PRICE ? o.price : c.base;
    // `new` is sent as true or false for every sold item, so the panel can also take the mark off
    // (without it the game would fall back to its own catalog's mark).
    const isNew = typeof o.new === 'boolean' ? o.new : !!c.new;
    return [c.id, { on: c.fixed ? true : typeof o.on === 'boolean' ? o.on : !c.off, price, ...(c.fixed ? {} : { new: isNew }) }];
  }));
}

const stateOf = (c, t = now()) => (t < c.starts ? 'zamanlandı' : t > c.ends ? 'bitti' : 'yayında');

/** What the game gets: prices and the campaign running now (one at a time; the latest wins). */
let cache = null;
/**
 * What the game gets in /levels.json: the catalog and the sale running now. Kept for a minute (it
 * rides along on every launch), until the next sale starts or ends, and cleared by any change here.
 */
export async function shopForGame(db) {
  const t = now();
  if (cache && cache.until > t) return cache.value;
  const it = await items(db);
  const c = (await db.query('SELECT * FROM shop_campaigns WHERE starts <= $1 AND ends > $1 ORDER BY id DESC LIMIT 1', [t])).rows[0];
  const next = Number((await db.query('SELECT MIN(starts) AS s FROM shop_campaigns WHERE starts > $1', [t])).rows[0]?.s) || Infinity;
  const { updated: _u, ...disc } = await discover(db);
  const value = { items: it, sale: c ? { id: c.id, ends: Number(c.ends), banner: c.banner, prices: c.prices } : undefined, discover: disc };
  cache = { value, until: Math.min(t + 60, next, c ? Number(c.ends) : Infinity) };
  return value;
}

export async function shopPage(db, url) {
  const it = await items(db);
  const [camps, stats] = await Promise.all([
    db.query('SELECT * FROM shop_campaigns ORDER BY starts DESC LIMIT 30'),
    db.query(`SELECT data->>'id' AS id, COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'buy') AS bought,
        COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'claim') AS claimed, COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'use') AS used,
        SUM((data->>'price')::int) FILTER (WHERE data->>'act' = 'buy') AS coins FROM events WHERE name = 'cosm' GROUP BY 1`),
  ]);
  const st = new Map(stats.rows.map((r) => [r.id, r]));
  const edit = url.searchParams.get('c') ? camps.rows.find((c) => c.id === Number(url.searchParams.get('c'))) : null;
  const live = camps.rows.find((c) => stateOf(c) === 'yayında');
  const rows = CATALOG.map((c) => {
    const s = st.get(c.id) ?? {};
    const sale = live?.prices?.[c.id];
    return `<tr><td><b>${esc(c.name)}</b> <span class="muted small">${esc(c.kind)}</span>${c.off ? ' <span class="tag" title="Oyunun bir sonraki sürümüyle gelir; eski sürümler göstermez.">yeni set</span>' : ''}</td>
      <td>${c.fixed ? '<span class="muted">her zaman</span>' : `<label class="tick" style="padding:0"><input type="checkbox" name="on_${c.id}" value="1" ${it[c.id].on ? 'checked' : ''}>satışta</label>`}</td>
      <td>${c.fixed ? '<span class="muted">ücretsiz</span>' : `<div class="unit"><input type="number" name="price_${c.id}" value="${it[c.id].price}" inputmode="numeric" min="1" max="${MAX_PRICE}" step="1" required style="width:90px"><em style="min-width:60px">jeton</em></div>`}</td>
      <td>${sale === undefined ? '<span class="muted">–</span>' : sale === 0 ? '<span class="tag green">ücretsiz</span>' : `<s class="muted">${it[c.id].price}</s> <b>${sale}</b>`}</td>
      <td>${c.fixed ? '' : `<label class="tick" style="padding:0" title="Oyunda YENİ noktası ve etiketi (YENİ noktası açıksa)"><input type="checkbox" name="new_${c.id}" value="1" ${it[c.id].new ? 'checked' : ''}>yeni</label>`}</td>
      <td>${s.bought ?? 0}</td><td>${s.claimed ?? 0}</td><td>${s.used ?? 0}</td><td>${Number(s.coins ?? 0).toLocaleString('tr-TR')}</td></tr>`;
  }).join('');
  const campRows = camps.rows.map((c) => {
    const s = stateOf(c);
    const n = Object.keys(c.prices ?? {}).length;
    return `<tr><td><a href="/shop?c=${c.id}#kampanya">${esc(c.name)}</a></td><td><span class="tag ${s === 'yayında' ? 'green' : s === 'zamanlandı' ? 'yellow' : ''}">${s}</span></td>
      <td>${esc(fmt(c.starts))} → ${esc(fmt(c.ends))}</td><td>${n} ürün</td>
      <td><form method="post" action="/shop/delete" class="inline" onsubmit="return confirm('Kampanya silinsin mi?')"><input type="hidden" name="id" value="${c.id}"><button class="danger">Sil</button></form></td></tr>`;
  }).join('');
  const pr = edit?.prices ?? {};
  const bn = edit?.banner ?? {};
  const campForm = `<form method="post" action="/shop/campaign" class="panel setcard" id="kampanya">
    <input type="hidden" name="id" value="${edit?.id ?? ''}">
    <div class="card-h"><h2>${edit ? `Kampanya: ${esc(edit.name)}` : 'Yeni kampanya'}</h2>${edit ? '<a class="btn" href="/shop#kampanya">+ Yeni</a>' : ''}</div>
    <div class="setrow"><div><b>Ad ve tarih</b><span>Ad sadece panelde görünür. Tarihler İstanbul saati; bitince fiyatlar kendiliğinden eskiye döner.</span></div>
      <div class="nctl"><label>Ad<input name="name" value="${esc(edit?.name ?? '')}" required placeholder="ör. Kış kampanyası" style="width:200px"></label>
      <label>Başlangıç<input type="datetime-local" name="starts" value="${toInput(edit?.starts)}" required></label><label>Bitiş<input type="datetime-local" name="ends" value="${toInput(edit?.ends)}" required></label></div></div>
    <div class="setrow notifrow"><div><b>Oyunda görünen bant yazısı</b><span>Mağazanın üstündeki kampanya bandı. Türkçe ve İngilizce zorunlu; boş diller İngilizceyi gösterir.</span>
      <details><summary class="small">Diğer diller</summary><div class="langgrid">${LANGS.slice(2).map((l) => `<label>${LANG_TR[l]}<input name="b_${l}" value="${esc(bn[l] ?? '')}" maxlength="40"></label>`).join('')}</div></details></div>
      <div class="nctl"><label>Türkçe<input name="b_tr" value="${esc(bn.tr ?? '')}" required maxlength="40" placeholder="Kış kampanyası"></label><label>İngilizce<input name="b_en" value="${esc(bn.en ?? '')}" required maxlength="40" placeholder="Winter sale"></label></div></div>
    <div class="setrow notifrow"><div><b>Ürünler</b><span>Boş: kampanyada değil. 0: ücretsiz (alan kalıcı sahip olur). Başka bir sayı: indirimli fiyat; oyunda eski fiyat üstü çizili görünür.</span></div>
      <div class="langgrid" style="flex:1;max-width:560px">${CATALOG.filter((c) => !c.fixed).map((c) => `<label>${esc(c.name)} <span class="muted">(${it[c.id].price})</span><input type="number" name="p_${c.id}" value="${pr[c.id] ?? ''}" inputmode="numeric" min="0" max="${MAX_PRICE}" step="1" placeholder="–"></label>`).join('')}</div></div>
    <div class="setfoot"><span class="muted small">Aynı anda tek kampanya geçerli olur; çakışırsa en son oluşturulan.</span><button class="primary">Kaydet</button></div>
  </form>`;
  const d = await discover(db);
  const seg = (name, on) => `<div class="seg"><label><input type="radio" name="${name}" value="1" ${on ? 'checked' : ''}><span>Açık</span></label><label><input type="radio" name="${name}" value="0" ${on ? '' : 'checked'}><span>Kapalı</span></label></div>`;
  const numIn = (part, k) => {
    const [, , lo, hi, label] = DISCOVER_NUMS.find((x) => x[0] === part && x[1] === k);
    return `<input type="number" name="${part}_${k}" value="${d[part][k]}" inputmode="numeric" min="${lo}" max="${hi}" step="1" required aria-label="${esc(label)}" style="width:80px">`;
  };
  const sel = (name, value, list, empty) => `<select name="${name}">${empty ? `<option value="" ${value === '' ? 'selected' : ''}>${esc(empty)}</option>` : ''}${list.map((c) => `<option value="${c.id}" ${c.id === value ? 'selected' : ''}>${esc(c.name)} (${esc(c.kind)})</option>`).join('')}</select>`;
  const themes = CATALOG.filter((c) => isTheme(c.id));
  const discForm = `<form method="post" action="/shop/discover" class="panel setcard" id="kesif">
    <div class="card-h"><h2>Keşif</h2><span class="tag">1.2</span></div>
    <p class="muted small" style="margin:0;padding:0 20px 16px">Oyuncuların temaları ve efektleri bulması. Her biri ayrı açılıp kapanır; kapalı olan bugünkü davranışa döner. 1.1.0 bunları yok sayar.</p>
    <div class="setrow notifrow" style="display:grid;grid-template-columns:1fr;gap:10px"><div><b>Vitrin</b><span>Mağaza "Vitrin" sekmesiyle açılır: öne çıkan kart, yeni temalar ve efektler. Öne çıkan boşsa en yeni setin en pahalı teması.</span></div>
      <div class="nctl" style="justify-content:flex-start;flex-wrap:wrap">${seg('shopShowcase_on', d.shopShowcase.on)}<label>Öne çıkan${sel('shopShowcase_featured', d.shopShowcase.featured, CATALOG.filter((c) => isItem(c.id)), 'Kendiliğinden')}</label><label class="tick"><input type="checkbox" name="shopShowcase_video" value="1" ${d.shopShowcase.video ? 'checked' : ''}>video</label></div></div>
    <div class="setrow notifrow" style="display:grid;grid-template-columns:1fr;gap:10px"><div><b>Hediye tema</b><span>Bu bölüm ilk kez kazanılınca bir tema hediye. Oyuncuda varsa yedeği; o da varsa çıkmaz.</span></div>
      <div class="nctl" style="justify-content:flex-start;flex-wrap:wrap">${seg('introGift_on', d.introGift.on)}<label>Bölüm${numIn('introGift', 'level')}</label><label>Tema${sel('introGift_theme', d.introGift.theme, themes)}</label><label>Yedek${sel('introGift_fallback', d.introGift.fallback, themes)}</label></div></div>
    <div class="setrow notifrow" style="display:grid;grid-template-columns:1fr;gap:10px"><div><b>Bir bölüm dene</b><span>Öğeyi satın almadan bir bölüm kullanma. Günlük hak bütün öğeler için toplam. Günlük bulmaca ve meydan okumada yok.</span></div>
      <div class="nctl" style="justify-content:flex-start;flex-wrap:wrap">${seg('tryIt_on', d.tryIt.on)}<label>Günlük hak${numIn('tryIt', 'perDay')}</label><label class="tick"><input type="checkbox" name="tryIt_effects" value="1" ${d.tryIt.effects ? 'checked' : ''}>efektlerde de</label></div></div>
    <div class="setrow notifrow" style="display:grid;grid-template-columns:1fr;gap:10px"><div><b>Hatırlatma</b><span>Jetonu bir temaya yetince kazanma ekranında tek satır. Rekor ya da başka satır varsa o kazanmada çıkmaz.</span></div>
      <div class="nctl" style="justify-content:flex-start;flex-wrap:wrap">${seg('buyHint_on', d.buyHint.on)}<label>Kaç günde bir${numIn('buyHint', 'everyDays')}</label><label>En düşük bölüm${numIn('buyHint', 'minLevel')}</label></div></div>
    <div class="setrow notifrow" style="display:grid;grid-template-columns:1fr;gap:10px"><div><b>YENİ noktası</b><span>Görülmemiş yeni öğe varsa Mağaza sekmesinde nokta. Yeni öğeler yukarıdaki tablodaki "yeni" işaretinden; kart etiketi bu kadar gün kalır.</span></div>
      <div class="nctl" style="justify-content:flex-start;flex-wrap:wrap">${seg('newDot_on', d.newDot.on)}<label>Etiket günü${numIn('newDot', 'newDays')}</label></div></div>
    <div class="setfoot"><span class="muted small">${d.updated ? `Son değişiklik: ${esc(fmt(d.updated))}` : 'Henüz kaydedilmedi; hepsi kapalı.'}</span><button class="primary">Kaydet</button></div>
  </form>`;
  const body = `<div class="top"><div><h1>Mağaza</h1><p class="muted" style="margin:0">Jetonla satılan temalar ve sürüş izleri: satış, fiyat ve kampanyalar. Oyunun 1.1.0 ve sonraki sürümleri.</p></div></div>
    ${live ? `<div class="flash">Şu an kampanya yayında: <b>${esc(live.name)}</b>, ${esc(fmt(live.ends))} tarihine kadar.</div>` : ''}
    <form method="post" action="/shop/items" class="panel" style="padding:0;overflow:hidden">
      <div class="scroll flat"><table><thead><tr><th>Ürün</th><th>Satış</th><th>Fiyat</th><th>Şu an kampanyada</th><th>YENİ</th><th>Satın alan</th><th>Ücretsiz alan</th><th>Kullanan</th><th>Harcanan jeton</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="setfoot"><span class="muted small">Fiyat 1–${MAX_PRICE.toLocaleString('tr-TR')} jeton. Satıştan kaldırılan ürünü daha önce alanlar kullanmaya devam eder.</span><button class="primary">Fiyatları kaydet</button></div>
    </form>
    <h2>Keşif</h2>
    ${discForm}
    <h2>Kampanyalar</h2>
    ${campForm}
    ${camps.rows.length ? `<div class="scroll" style="margin-top:12px"><table><thead><tr><th>Kampanya</th><th>Durum</th><th>Tarih</th><th>Ürün</th><th></th></tr></thead><tbody>${campRows}</tbody></table></div>` : ''}`;
  return page('/shop', 'Mağaza', body, { flash: url.searchParams.get('msg') ?? '' });
}

export async function shopAction(db, path, f) {
  const to = await shopChange(db, path, f);
  // Any shop action may change what the game gets: the next /levels.json reads it again.
  if (to) cache = null;
  return to;
}

async function shopChange(db, path, f) {
  if (!path.startsWith('/shop/')) return null;
  const back = (m, c, bad) => `/shop?${c ? `c=${c}&` : ''}${bad ? `bad=${bad}&` : ''}msg=${encodeURIComponent(m)}${c !== undefined ? '#kampanya' : ''}`;
  if (path === '/shop/items') {
    const out = {};
    for (const c of CATALOG) {
      if (c.fixed) continue;
      const p = Number(String(f.get(`price_${c.id}`) ?? '').trim());
      if (!Number.isInteger(p) || p < 1 || p > MAX_PRICE) return back(`${c.name}: fiyat 1–${MAX_PRICE} arası tam sayı olmalı; kaydedilmedi.`, undefined, `price_${c.id}`);
      out[c.id] = { on: f.get(`on_${c.id}`) === '1', price: p, new: f.get(`new_${c.id}`) === '1' };
    }
    await db.query("INSERT INTO app_settings (key, value, updated) VALUES ('shop', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated", [JSON.stringify(out), now()]);
    return back('Fiyatlar kaydedildi. Oyuncular bir sonraki açılışta görür.');
  }
  if (path === '/shop/discover') {
    const raw = {};
    const bad = [];
    for (const [part, dflt] of Object.entries(DISCOVER_DEFAULTS)) raw[part] = { ...dflt, on: f.get(`${part}_on`) === '1' };
    raw.shopShowcase.video = f.get('shopShowcase_video') === '1';
    raw.tryIt.effects = f.get('tryIt_effects') === '1';
    for (const [part, k, lo, hi, label] of DISCOVER_NUMS) {
      const v = String(f.get(`${part}_${k}`) ?? '').trim();
      if (/^\d{1,4}$/.test(v) && Number(v) >= lo && Number(v) <= hi) raw[part][k] = Number(v);
      else bad.push([`${part}_${k}`, `"${label}" ${lo}–${hi} arası olmalı`]);
    }
    const feat = String(f.get('shopShowcase_featured') ?? '');
    if (feat === '' || isItem(feat)) raw.shopShowcase.featured = feat; else bad.push(['shopShowcase_featured', 'öne çıkan öğe katalogda yok']);
    for (const [k, l] of [['theme', 'Hediye tema'], ['fallback', 'Yedek tema']]) {
      const v = String(f.get(`introGift_${k}`) ?? '');
      if (isTheme(v)) raw.introGift[k] = v; else bad.push([`introGift_${k}`, `${l} katalogdaki bir tema olmalı`]);
    }
    if (!bad.length && raw.introGift.theme === raw.introGift.fallback) bad.push(['introGift_fallback', 'yedek tema hediye temadan farklı olmalı']);
    if (bad.length) return `/shop?bad=${bad.map((b) => b[0]).join(',')}&msg=${encodeURIComponent(`Keşif kaydedilmedi: ${bad.map((b) => b[1]).join('; ')}.`)}#kesif`;
    await db.query("INSERT INTO app_settings (key, value, updated) VALUES ('discover', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated", [JSON.stringify(raw), now()]);
    const on = Object.entries(raw).filter(([, x]) => x.on).length;
    return `/shop?msg=${encodeURIComponent(`Keşif kaydedildi: ${on} / 5 özellik açık. Oyuncular bir sonraki açılışta alır.`)}#kesif`;
  }
  if (path === '/shop/delete') {
    await db.query('DELETE FROM shop_campaigns WHERE id = $1', [Number(f.get('id')) || 0]);
    return back('Kampanya silindi.');
  }
  if (path === '/shop/campaign') {
    const id = Number(f.get('id')) || null;
    const name = String(f.get('name') ?? '').trim().slice(0, 60);
    const starts = parseTime(f.get('starts')), ends = parseTime(f.get('ends'));
    const banner = {};
    for (const l of LANGS) { const v = String(f.get(`b_${l}`) ?? '').trim().slice(0, 40); if (v) banner[l] = v; }
    const prices = {};
    for (const c of CATALOG) {
      if (c.fixed) continue;
      const raw = String(f.get(`p_${c.id}`) ?? '').trim();
      if (raw === '') continue;
      const p = Number(raw);
      if (!Number.isInteger(p) || p < 0 || p > MAX_PRICE) return back(`${c.name}: kampanya fiyatı 0 ya da pozitif tam sayı olmalı; kaydedilmedi.`, id ?? undefined, `p_${c.id}`);
      prices[c.id] = p;
    }
    if (!name || !starts || !ends || ends <= starts) return back('Ad ve geçerli bir tarih aralığı gerekli; kaydedilmedi.', id ?? undefined, !name ? 'name' : 'starts,ends');
    if (!banner.tr || !banner.en) return back('Türkçe ve İngilizce bant yazısı gerekli; kaydedilmedi.', id ?? undefined, [!banner.tr && 'b_tr', !banner.en && 'b_en'].filter(Boolean).join(','));
    if (!Object.keys(prices).length) return back('Kampanyada en az bir ürün olmalı; kaydedilmedi.', id ?? undefined);
    const vals = [name, starts, ends, JSON.stringify(banner), JSON.stringify(prices)];
    let cid = id;
    if (id) await db.query('UPDATE shop_campaigns SET name = $1, starts = $2, ends = $3, banner = $4, prices = $5 WHERE id = $6', [...vals, id]);
    else cid = (await db.query('INSERT INTO shop_campaigns (name, starts, ends, banner, prices, created) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id', [...vals, now()])).rows[0].id;
    return back(`Kampanya kaydedildi (${fmt(starts)} → ${fmt(ends)}).`, cid);
  }
  return null;
}
