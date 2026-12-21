// Cosmetics shop ("Mağaza"): looks (vehicle, suitcase, belt, sets; 1.3.0) and effects the game sells for coins.
// Apron themes were sold from 1.1 to 1.2.0 and are gone in Tug & Tag (see LEGACY_THEMES).
// Here: which items are on sale and their prices, and campaigns (a date range with lower prices
// or free items and a banner). Sent with /levels.json as {shop: {items, sale}}; the game reports
// "cosm" events ({id, act: "buy" | "claim" | "use", price}). A free item claimed during a campaign
// stays the player's for good.
import { LANG_TR, LANGS } from './editor.js';
import { badge, empty, esc, flashOf, header, helpBox, numField, page, saveBar, setCard, settingRow, since, tabOf, tabs, toggle } from './ui.js';

// Tug & Tag (1.3.0): themes are gone from the game, so they left the catalog (LEGACY_THEMES, below,
// keeps them only for older apps). Effects stay. New cosmetics: vehicle skins, suitcase patterns,
// belt styles and sets of three; ids, parts and default prices as the game's src/core/cosmetics.ts
// (LOOK_PRICES, SET_PARTS). `off` keeps an item out of the shop
// until it is switched on here, as with the 1.2.0 set; `new` drives the game's NEW dot and tag.
export const CATALOG = [
  { id: 'set-retro', kind: 'Set', name: 'Retro', base: 4200, parts: ['car-old', 'bag-leather', 'belt-wood'], new: true, v: '1.3' },
  { id: 'set-cargo', kind: 'Set', name: 'Kargo', base: 5200, parts: ['car-cargo', 'bag-metal', 'belt-roller'], new: true, v: '1.3' },
  { id: 'set-toy', kind: 'Set', name: 'Oyuncak', base: 3700, parts: ['car-toy', 'bag-dots', 'belt-rubber'], new: true, v: '1.3' },
  { id: 'set-night', kind: 'Set', name: 'Gece yarışı', base: 6100, parts: ['car-race', 'bag-sticker', 'belt-neon'], new: true, v: '1.3' },
  { id: 'car-old', kind: 'Araç', name: 'Eski model', base: 2000, new: true, v: '1.3' },
  { id: 'car-toy', kind: 'Araç', name: 'Oyuncak araba', base: 2000, new: true, v: '1.3' },
  { id: 'car-van', kind: 'Araç', name: 'Retro minibüs', base: 2500, new: true, v: '1.3' },
  { id: 'car-vip', kind: 'Araç', name: 'Altın VIP', base: 4000, new: true, v: '1.3' },
  { id: 'car-cargo', kind: 'Araç', name: 'Kargo kamyoneti', base: 2500, new: true, v: '1.3' },
  { id: 'car-race', kind: 'Araç', name: 'Yarış arabası', base: 3000, new: true, v: '1.3' },
  { id: 'car-offroad', kind: 'Araç', name: 'Arazi aracı', base: 3000, new: true, v: '1.3' },
  { id: 'bag-leather', kind: 'Valiz', name: 'Deri', base: 1500, new: true, v: '1.3' },
  { id: 'bag-plaid', kind: 'Valiz', name: 'Ekose', base: 1500, new: true, v: '1.3' },
  { id: 'bag-sticker', kind: 'Valiz', name: 'Çıkartmalı', base: 1800, new: true, v: '1.3' },
  { id: 'bag-metal', kind: 'Valiz', name: 'Metal', base: 1800, new: true, v: '1.3' },
  { id: 'bag-straw', kind: 'Valiz', name: 'Hasır', base: 1200, new: true, v: '1.3' },
  { id: 'bag-dots', kind: 'Valiz', name: 'Puantiye', base: 1200, new: true, v: '1.3' },
  { id: 'belt-rubber', kind: 'Bant', name: 'Kauçuk', base: 1000, new: true, v: '1.3' },
  { id: 'belt-wood', kind: 'Bant', name: 'Ahşap', base: 1200, new: true, v: '1.3' },
  { id: 'belt-roller', kind: 'Bant', name: 'Makaralı', base: 1500, new: true, v: '1.3' },
  { id: 'belt-rail', kind: 'Bant', name: 'Ray', base: 2000, new: true, v: '1.3' },
  { id: 'belt-neon', kind: 'Bant', name: 'Neon', base: 2000, new: true, v: '1.3' },
  // Effects: as before (the second set and the 1.2.0 set start off; switched on here).
  { id: 'trail:none', kind: 'Sürüş izi', name: 'Standart', base: 0, fixed: true },
  { id: 'trail:confetti', kind: 'Sürüş izi', name: 'Konfeti', base: 800 },
  { id: 'trail:stars', kind: 'Sürüş izi', name: 'Yıldız yağmuru', base: 1000 },
  { id: 'trail:contrail', kind: 'Sürüş izi', name: 'Uçak izi', base: 1200 },
  { id: 'trail:fireworks', kind: 'Sürüş izi', name: 'Havai fişek', base: 1500 },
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
  { id: 'trail:flaps', kind: 'Sürüş izi', name: 'Pano Harfleri', base: 1500, off: true, new: true, v: '1.2' },
  { id: 'trail:tags', kind: 'Sürüş izi', name: 'Bagaj Etiketleri', base: 1200, off: true, new: true, v: '1.2' },
  { id: 'trail:runway', kind: 'Sürüş izi', name: 'Pist Işıkları', base: 1500, off: true, new: true, v: '1.2' },
  { id: 'tap:stamp', kind: 'Dokunma efekti', name: 'Pasaport Damgası', base: 800, off: true, new: true, v: '1.2' },
  { id: 'tap:focus', kind: 'Dokunma efekti', name: 'Hedef Köşeleri', base: 600, off: true, new: true, v: '1.2' },
  { id: 'win:fireworks', kind: 'Kutlama', name: 'Şehir Üstünde Havai Fişek', base: 2000, off: true, new: true, v: '1.2' },
  { id: 'win:boarding', kind: 'Kutlama', name: 'Biniş Kartı', base: 1800, off: true, new: true, v: '1.2' },
  { id: 'win:tags', kind: 'Kutlama', name: 'Etiket Yağmuru', base: 1500, off: true, new: true, v: '1.2' },
];
/**
 * Themes, for apps up to 1.2.0 only. Those apps fall back to their own catalog for any id missing
 * here, which would put the first set back on sale, so each is still sent, always off (owned ones
 * keep working there). Not shown for sale in the panel; their sales stay visible for the refund.
 */
export const LEGACY_THEMES = [
  { id: 'theme:apron', kind: 'Tema', name: 'Gece Apronu', base: 0, fixed: true },
  { id: 'theme:sunrise', kind: 'Tema', name: 'Gün Doğumu', base: 1500 },
  { id: 'theme:tropic', kind: 'Tema', name: 'Tropik', base: 2000 },
  { id: 'theme:snow', kind: 'Tema', name: 'Karlı Apron', base: 2000 },
  { id: 'theme:xmas', kind: 'Tema', name: 'Yeni Yıl', base: 2500 },
  { id: 'theme:retro', kind: 'Tema', name: 'Retro', base: 2500 },
  { id: 'theme:neon', kind: 'Tema', name: 'Neon Şehir', base: 3000 },
  { id: 'theme:lunar', kind: 'Tema', name: 'Ay Yeni Yılı', base: 2500 },
  { id: 'theme:valentine', kind: 'Tema', name: 'Sevgililer Günü', base: 2000 },
  { id: 'theme:ramadan', kind: 'Tema', name: 'Ramazan Gecesi', base: 2500 },
  { id: 'theme:sakura', kind: 'Tema', name: 'Sakura', base: 2000 },
  { id: 'theme:spring', kind: 'Tema', name: 'Bahar Şenliği', base: 2000 },
  { id: 'theme:beach', kind: 'Tema', name: 'Plaj', base: 2000 },
  { id: 'theme:autumn', kind: 'Tema', name: 'Sonbahar', base: 2000 },
  { id: 'theme:halloween', kind: 'Tema', name: 'Cadılar Bayramı', base: 2500 },
  { id: 'theme:aurora', kind: 'Tema', name: 'Kuzey Işıkları', base: 3000 },
  { id: 'theme:space', kind: 'Tema', name: 'Uzay İstasyonu', base: 3000 },
  { id: 'theme:vip', kind: 'Tema', name: 'VIP Salon', base: 2000 },
  { id: 'theme:istanbul', kind: 'Tema', name: 'İstanbul: Boğaz Gecesi', base: 2500 },
  { id: 'theme:cappadocia', kind: 'Tema', name: 'Kapadokya Şafağı', base: 2500 },
  { id: 'theme:paris', kind: 'Tema', name: 'Paris: Bulvar Gecesi', base: 2500 },
  { id: 'theme:amsterdam', kind: 'Tema', name: 'Amsterdam: Kanal Boyu', base: 2000 },
];
const BY_ID = new Map(CATALOG.map((c) => [c.id, c]));

/**
 * Discovery (1.2.0, docs/KOZMETIK-PANEL.md): how players find themes and effects. Each part is switched
 * on and off on its own here; all start on (user decision 2026-12-16). Sent as shop.discover, every field always filled.
 */
export const DISCOVER_DEFAULTS = {
  shopShowcase: { on: true, featured: '', video: true },
  introGift: { on: true, level: 12, theme: 'theme:sunrise', fallback: 'theme:tropic' },
  tryIt: { on: true, effects: true },
  buyHint: { on: true, everyDays: 3, minLevel: 10 },
  newDot: { on: true, newDays: 7 },
};
/** Number fields: [part, key, lowest, highest, label]. */
const DISCOVER_NUMS = [
  ['introGift', 'level', 1, 5000, 'Hediye tema: bölüm'],
  ['buyHint', 'everyDays', 1, 30, 'Hatırlatma: kaç günde bir'],
  ['buyHint', 'minLevel', 1, 5000, 'Hatırlatma: en düşük bölüm'],
  ['newDot', 'newDays', 1, 60, 'YENİ etiketi: gün'],
];
const THEME_IDS = new Set(LEGACY_THEMES.filter((c) => !c.fixed).map((c) => c.id));
/** Gift themes (Keşif) are for apps up to 1.2.0, which still have themes. */
const isTheme = (id) => THEME_IDS.has(id);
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

/**
 * Set discount (Tug & Tag, 1.3.0): a set costs its parts less this many percent, rounded down to a
 * hundred. Stored in app_settings 'setdisc' as {pct}; sent in /levels.json as top-level `setDiscount`.
 * The game works out the same price itself (src/core/cosmetics.ts setPrice), also for the parts a
 * player still misses, so the panel's set price is only shown, never entered.
 */
export const SET_DISCOUNT_DEFAULT = 10; // the game's own default (SET_DISCOUNT_DEFAULT)
export const SET_DISCOUNT_LIMITS = [0, 90]; // the range the game accepts
async function discountSetting(db) {
  const r = (await db.query("SELECT value, updated FROM app_settings WHERE key = 'setdisc'")).rows[0];
  const v = r?.value?.pct;
  return { pct: Number.isInteger(v) && v >= SET_DISCOUNT_LIMITS[0] && v <= SET_DISCOUNT_LIMITS[1] ? v : SET_DISCOUNT_DEFAULT, updated: r ? Number(r.updated) : 0 };
}
/** What the game gets: the set discount in percent. */
export const setDiscountForGame = async (db) => (await discountSetting(db)).pct;
/** A set's price from its parts' total, as the game's setPrice: less `pct` percent, down to a hundred (never 0). */
export function setPriceOf(full, pct) {
  const cut = Math.floor((full * (100 - pct)) / 10_000) * 100;
  return cut > 0 ? cut : full;
}
const now = () => Math.floor(Date.now() / 1000);
const parseTime = (v) => (v ? Math.floor(Date.parse(`${v}:00+03:00`) / 1000) || null : null);
const toInput = (ts) => (ts ? new Date((Number(ts) + 3 * 3600) * 1000).toISOString().slice(0, 16) : '');
const when = (ts) => (ts ? new Date(Number(ts) * 1000).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' }) : '–');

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

/**
 * Catalog with saved overrides: {id: {on, price, new?, parts?}}. Themes follow, always off (fixed
 * Gece Apronu on), so apps up to 1.2.0 stop selling them instead of falling back to their own catalog.
 */
async function items(db, pct) {
  const r = (await db.query("SELECT value FROM app_settings WHERE key = 'shop'")).rows[0]?.value ?? {};
  if (pct === undefined) pct = (await discountSetting(db)).pct;
  const legacy = LEGACY_THEMES.map((c) => [c.id, c.fixed ? { on: true, price: 0 } : { on: false, price: c.base, new: false }]);
  const out = Object.fromEntries([...CATALOG.map((c) => {
    const o = r[c.id] ?? {};
    const price = c.fixed ? 0 : Number.isInteger(o.price) && o.price >= 1 && o.price <= MAX_PRICE ? o.price : c.base;
    // `new` is sent as true or false for every sold item, so the panel can also take the mark off
    // (without it the game would fall back to its own catalog's mark).
    const isNew = typeof o.new === 'boolean' ? o.new : !!c.new;
    return [c.id, { on: c.fixed ? true : typeof o.on === 'boolean' ? o.on : !c.off, price, ...(c.fixed ? {} : { new: isNew }), ...(c.parts ? { parts: c.parts } : {}) }];
  }), ...legacy]);
  // A set's price is worked out from its parts (the saved price, if any, is not used).
  for (const c of CATALOG.filter((x) => x.parts)) {
    const full = c.parts.reduce((t, p) => t + (out[p]?.price ?? 0), 0);
    out[c.id].price = setPriceOf(full, pct);
  }
  return out;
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

const SHOP_TABS = [['', 'Ürünler'], ['kesif', 'Keşif'], ['kampanyalar', 'Kampanyalar']];
const KIND_ORDER = ['Set', 'Araç', 'Valiz', 'Bant', 'Sürüş izi', 'Dokunma efekti', 'Kutlama'];
const KIND_PLURAL = { Set: 'Setler', Araç: 'Araç kılıkları', Valiz: 'Valiz desenleri', Bant: 'Bant ve rampa', 'Sürüş izi': 'Sürüş izleri', 'Dokunma efekti': 'Dokunma efektleri', Kutlama: 'Kutlamalar' };
const NAME_OF = new Map(CATALOG.map((c) => [c.id, c.name]));
const SHOP_CSS = `<style>
.fbar .seg{flex-wrap:wrap}
.shopt td.n{text-align:right;font-variant-numeric:tabular-nums}
.shopt tr.off td:not(:first-child):not(:nth-child(2)){opacity:.55}
.shopt .unit input{width:90px}
.cprices{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px 14px}
.cprices label{display:flex;flex-direction:column;gap:4px;font-size:12.5px}
.cprices h3{grid-column:1/-1;margin:10px 0 0;font-size:12px;letter-spacing:.08em;color:var(--muted);text-transform:uppercase}
</style>`;
const SHOP_FILTER = `<script>(function(){var t=document.querySelector('.shopt');if(!t)return;
function run(){var v=(document.querySelector('[name=sf]:checked')||{}).value||'all',q=(document.getElementById('sq').value||'').toLocaleLowerCase('tr');
  t.querySelectorAll('tbody tr').forEach(function(r){if(r.classList.contains('grp'))return;var on=r.querySelector('[name^=on_]'),nw=r.querySelector('[name^=new_]');
    var ok=v==='all'||(v==='on'&&(!on||on.checked))||(v==='off'&&on&&!on.checked)||(v==='new'&&nw&&nw.checked);
    if(q&&r.textContent.toLocaleLowerCase('tr').indexOf(q)<0)ok=false;r.hidden=!ok;r.classList.toggle('off',!!on&&!on.checked)});
  t.querySelectorAll('tbody tr.grp').forEach(function(g){var n=g.nextElementSibling,any=false;while(n&&!n.classList.contains('grp')){if(!n.hidden)any=true;n=n.nextElementSibling}g.hidden=!any})}
document.querySelectorAll('[name=sf]').forEach(function(r){r.addEventListener('change',run)});document.getElementById('sq').addEventListener('input',run);t.addEventListener('change',run);run()})();</script>`;

export async function shopPage(db, url) {
  const tab = tabOf(url, SHOP_TABS.map(([k]) => k));
  const disc = await discountSetting(db);
  const it = await items(db, disc.pct);
  const [camps, stats, legacy] = await Promise.all([
    db.query('SELECT * FROM shop_campaigns ORDER BY starts DESC LIMIT 30'),
    db.query(`SELECT data->>'id' AS id, COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'buy') AS bought,
        COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'claim') AS claimed, COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'use') AS used, COUNT(DISTINCT pid) FILTER (WHERE data->>'act' = 'gift') AS gifted,
        SUM((data->>'price')::int) FILTER (WHERE data->>'act' = 'buy') AS coins FROM events WHERE name = 'cosm' GROUP BY 1`),
    db.query(`SELECT COUNT(DISTINCT pid) AS p, COALESCE(SUM((data->>'price')::int), 0) AS coins FROM events WHERE name = 'cosm' AND data->>'act' = 'buy' AND data->>'id' LIKE 'theme:%'`),
  ]);
  const legacyBought = Number(legacy.rows[0]?.p ?? 0), legacyCoins = Number(legacy.rows[0]?.coins ?? 0);
  const st = new Map(stats.rows.map((r) => [r.id, r]));
  const cid = Number(url.searchParams.get('c')) || null;
  const edit = cid ? camps.rows.find((c) => c.id === cid) : null;
  const live = camps.rows.find((c) => stateOf(c) === 'yayında');
  const sold = CATALOG.filter((c) => !c.fixed);
  const onCount = sold.filter((c) => it[c.id].on).length;
  const d = await discover(db);
  const dOn = Object.values(d).filter((x) => x && typeof x === 'object' && x.on).length;
  const head = header('Mağaza', 'Jetonla satılan görünümler (setler, araç, valiz, bant) ve efektler: satış, fiyat, keşif ve kampanyalar.', {
    tabs: tabs('/shop', [['', 'Ürünler', `${onCount}/${sold.length}`], ['kesif', 'Keşif', `${dOn}/5`], ['kampanyalar', 'Kampanyalar', camps.rows.length || undefined]], tab),
  }) + (live ? `<p class="lead" style="padding:0;margin:0 0 14px">${badge('green', 'oyunda')} Kampanya: <b>${esc(live.name)}</b>, ${esc(when(live.ends))} tarihine kadar.</p>` : '');

  let body = '';
  if (tab === '') {
    // A set's price is not entered: parts total → full set price, worked out with the set discount.
    const setCell = (c) => {
      const full = c.parts.reduce((t, p) => t + it[p].price, 0);
      return `<span class="setp" title="Parça fiyatları toplamı, %${disc.pct} indirimle, 100'ün katına aşağı yuvarlanır. Parçalardan bazılarına sahip oyuncu yalnızca eksik parçaları için aynı hesapla öder."><s class="muted">${full.toLocaleString('tr-TR')}</s> → <b>${it[c.id].price.toLocaleString('tr-TR')}</b> jeton</span><div class="muted small">parçalardan hesaplanır</div>`;
    };
    const row = (c) => {
      const s = st.get(c.id) ?? {};
      const sale = live?.prices?.[c.id];
      const cur = it[c.id];
      return `<tr${!c.fixed && !cur.on ? ' class="off"' : ''}><td data-label="Ürün"><b>${esc(c.name)}</b>${c.v ? ` ${badge('info', `${c.v} seti`, `Oyunun ${c.v} sürümüyle gelir; eski sürümler göstermez.`)}` : c.off ? ` ${badge('', 'sonraki set', 'Oyunun sonraki sürümleriyle gelen set; eski sürümler göstermez.')}` : ''}${c.parts ? `<div class="muted small">${c.parts.map((p) => esc(NAME_OF.get(p) ?? p)).join(' + ')}</div>` : ''}</td>
        <td data-label="Satışta">${c.fixed ? '<span class="muted">her zaman</span>' : `<label class="tick" style="padding:0"><input type="checkbox" name="on_${c.id}" value="1" ${cur.on ? 'checked' : ''}>satışta</label>`}</td>
        <td data-label="Fiyat">${c.fixed ? '<span class="muted">ücretsiz</span>' : c.parts ? setCell(c) : numField({ name: `price_${c.id}`, value: cur.price, unit: 'jeton', min: 1, max: MAX_PRICE, step: 1, required: true, sm: true })}</td>
        <td data-label="Kampanyada">${sale === undefined ? '<span class="muted">–</span>' : sale === 0 ? badge('green', 'ücretsiz') : `<s class="muted">${cur.price}</s> <b>${sale}</b>`}</td>
        <td data-label="YENİ etiketi">${c.fixed ? '' : `<label class="tick" style="padding:0" title="Oyunda YENİ noktası ve etiketi (Keşif sekmesinde YENİ noktası açıksa)"><input type="checkbox" name="new_${c.id}" value="1" ${cur.new ? 'checked' : ''}>yeni</label>`}</td>
        <td class="n" data-label="Satın alan">${Number(s.bought ?? 0).toLocaleString('tr-TR')}</td><td class="n" data-label="Ücretsiz alan">${Number(s.claimed ?? 0).toLocaleString('tr-TR')}</td><td class="n" data-label="Kullanan">${Number(s.used ?? 0).toLocaleString('tr-TR')}</td><td class="n" data-label="Harcanan jeton">${Number(s.coins ?? 0).toLocaleString('tr-TR')}</td></tr>`;
    };
    const groups = KIND_ORDER.map((k) => {
      const list = CATALOG.filter((c) => c.kind === k);
      return `<tr class="grp"><td colspan="9">${esc(KIND_PLURAL[k])} <span class="muted small">${list.filter((c) => !c.fixed && it[c.id].on).length} satışta / ${list.filter((c) => !c.fixed).length}</span></td></tr>${list.map(row).join('')}`;
    }).join('');
    body = `${SHOP_CSS}<form method="post" action="/shop/setdiscount" data-savebar style="margin-bottom:16px">${setCard('Set indirimi', settingRow({ label: 'İndirim', help: `Set fiyatı = parça fiyatları toplamı × (1 − indirim/100), 100'ün katına aşağı yuvarlanır. Parçalardan bazılarına sahip oyuncu yalnızca eksik parçalar için aynı hesapla öder. Tug &amp; Tag (1.3.0) ve sonrası okur. ${disc.updated ? `Son değişiklik: ${esc(when(disc.updated))}.` : 'Henüz kaydedilmedi.'}`,
        def: `Varsayılan %${SET_DISCOUNT_DEFAULT} · ${SET_DISCOUNT_LIMITS[0]}–${SET_DISCOUNT_LIMITS[1]}`, changed: disc.pct !== SET_DISCOUNT_DEFAULT,
        control: numField({ name: 'setDiscount', value: disc.pct, unit: '%', min: SET_DISCOUNT_LIMITS[0], max: SET_DISCOUNT_LIMITS[1], step: 1, required: true }) }))}
      ${saveBar({ note: 'Oyuncular bir sonraki açılışta alır.', button: 'İndirimi kaydet' })}</form>
      <form method="post" action="/shop/items" id="itemsform" data-savebar>
      <div class="fbar"><span class="seg sm" role="radiogroup" aria-label="Göster">${[['all', 'Hepsi'], ['on', 'Satışta'], ['off', 'Satışta değil'], ['new', 'YENİ işaretli']].map(([v, l], i) => `<label><input type="radio" name="sf" value="${v}" form="nofilter" ${i === 0 ? 'checked' : ''}><span>${l}</span></label>`).join('')}</span>
        <input type="search" id="sq" form="nofilter" placeholder="Ürün ara" aria-label="Ürün ara" style="max-width:220px"></div>
      <div class="panel" style="padding:0;overflow:hidden"><div class="scroll flat cardable"><table class="shopt"><thead><tr><th>Ürün</th><th>Satış</th><th>Fiyat</th><th>Şu an kampanyada</th><th>YENİ</th><th class="n">Satın alan</th><th class="n">Ücretsiz alan</th><th class="n">Kullanan</th><th class="n">Harcanan jeton</th></tr></thead><tbody>${groups}</tbody></table></div></div>
      ${saveBar({ note: `Fiyat 1–${MAX_PRICE.toLocaleString('tr-TR')} jeton; set fiyatları parçalardan hesaplanır. Satıştan kaldırılan ürünü daha önce alanlar kullanmaya devam eder.`, button: 'Fiyatları kaydet' })}
    </form>${SHOP_FILTER}
    <details class="panel" style="margin-top:16px"><summary><b>Eski temalar</b> <span class="muted small">satışta değil · ${legacyBought} oyuncu jetonla almış, ${legacyCoins.toLocaleString('tr-TR')} jeton</span></summary>
      <p class="muted small" style="margin:8px 0 10px">Temalar Tug &amp; Tag (1.3.0) ile oyundan kalktı. 1.2.0 ve öncesine hâlâ "satışta değil" diye gönderilir: o sürümlerde yeni tema alınamaz, alınmış olan kullanılmaya devam eder. Jetonla alanlara iade Hediye gönder sayfasından yapılır.</p>
      <div class="scroll flat cardable"><table class="shopt"><thead><tr><th>Tema</th><th class="n">Satın alan</th><th class="n">Hediye alan</th><th class="n">Harcanan jeton</th></tr></thead><tbody>${LEGACY_THEMES.filter((c) => !c.fixed).map((c) => { const x = st.get(c.id) ?? {}; return `<tr><td data-label="Tema">${esc(c.name)}</td><td class="n" data-label="Satın alan">${Number(x.bought ?? 0).toLocaleString('tr-TR')}</td><td class="n" data-label="Hediye alan">${Number(x.gifted ?? 0).toLocaleString('tr-TR')}</td><td class="n" data-label="Harcanan jeton">${Number(x.coins ?? 0).toLocaleString('tr-TR')}</td></tr>`; }).join('')}</tbody></table></div>
    </details>`;
  } else if (tab === 'kesif') {
    const numIn = (part, k, unit) => {
      const [, , lo, hi, label] = DISCOVER_NUMS.find((x) => x[0] === part && x[1] === k);
      return numField({ name: `${part}_${k}`, value: d[part][k], unit, min: lo, max: hi, step: 1, required: true, extra: { 'aria-label': label } });
    };
    const sel = (name, value, list, none) => `<select name="${name}">${none ? `<option value="" ${value === '' ? 'selected' : ''}>${esc(none)}</option>` : ''}${list.map((c) => `<option value="${c.id}" ${c.id === value ? 'selected' : ''}>${esc(c.name)} (${esc(c.kind)})</option>`).join('')}</select>`;
    const themes = LEGACY_THEMES.filter((c) => isTheme(c.id));
    const chk = (name, on, text) => `<label class="tick"><input type="checkbox" name="${name}" value="1" ${on ? 'checked' : ''}>${esc(text)}</label>`;
    const D = DISCOVER_DEFAULTS;
    body = `<div class="settings-grid"><form method="post" action="/shop/discover" id="kesif" data-savebar>
      <p class="muted" style="margin:0 0 12px">Oyuncuların görünümleri ve efektleri bulması. Her biri ayrı açılıp kapanır; kapalı olan bugünkü davranışa döner. ${since('1.2')} Hediye tema ve hatırlatma temalarla çalışır; yalnızca 1.2.0 ve öncesini ilgilendirir.</p>
      ${setCard('Vitrin', `${settingRow({ label: 'Durum', help: 'Mağaza "Vitrin" sekmesiyle açılır: öne çıkan kart, yeni temalar ve efektler.', def: 'Varsayılan Açık', control: toggle('shopShowcase_on', d.shopShowcase.on), changed: !d.shopShowcase.on })}
        ${settingRow({ label: 'Öne çıkan', help: 'Boşsa en yeni setin en pahalı ürünü. 1.2.0 ve öncesi yalnızca temaları öne çıkarır; temalar satışta olmadığı için orada vitrin kartı boş kalır.', def: 'Varsayılan Kendiliğinden', control: sel('shopShowcase_featured', d.shopShowcase.featured, CATALOG.filter((c) => isItem(c.id)), 'Kendiliğinden'), changed: d.shopShowcase.featured !== D.shopShowcase.featured, dimWhen: 'shopShowcase_on=0' })}
        ${settingRow({ label: 'Video', help: 'Öne çıkan kartta kısa önizleme.', control: chk('shopShowcase_video', d.shopShowcase.video, 'video göster'), dimWhen: 'shopShowcase_on=0' })}`)}
      ${setCard('Hediye tema (yalnızca 1.2.0 ve öncesi)', `${settingRow({ label: 'Durum', help: 'Bu bölüm ilk kez kazanılınca bir tema hediye. Oyuncuda varsa yedeği; o da varsa çıkmaz. Tug & Tag (1.3.0) temaları kaldırdı ve hediye vermez; 1.2.0 oyuncularına yeni tema gitmesin istiyorsan kapat.', def: 'Varsayılan Açık', control: toggle('introGift_on', d.introGift.on), changed: !d.introGift.on })}
        ${settingRow({ label: 'Bölüm', def: `Varsayılan ${D.introGift.level}`, control: numIn('introGift', 'level', 'bölüm'), changed: d.introGift.level !== D.introGift.level, dimWhen: 'introGift_on=0' })}
        ${settingRow({ label: 'Tema', control: sel('introGift_theme', d.introGift.theme, themes), changed: d.introGift.theme !== D.introGift.theme, dimWhen: 'introGift_on=0' })}
        ${settingRow({ label: 'Yedek tema', help: 'Hediye temadan farklı olmalı.', control: sel('introGift_fallback', d.introGift.fallback, themes), changed: d.introGift.fallback !== D.introGift.fallback, dimWhen: 'introGift_on=0' })}`)}
      ${setCard('Bir bölüm dene', `${settingRow({ label: 'Durum', help: 'Öğeyi satın almadan bir bölüm kullanma. Her öğe ömür boyu bir kez denenir. Günün bulmacası ve meydan okumada yok.', def: 'Varsayılan Açık', control: toggle('tryIt_on', d.tryIt.on), changed: !d.tryIt.on })}
        ${settingRow({ label: 'Efektler', control: chk('tryIt_effects', d.tryIt.effects, 'efektlerde de'), dimWhen: 'tryIt_on=0' })}`)}
      ${setCard('Hatırlatma', `${settingRow({ label: 'Durum', help: 'Jetonu bir temaya yetince kazanma ekranında tek satır (1.2.0 ve öncesi; satışta tema olmadığı için artık çıkmaz). Rekor ya da başka satır varsa o kazanmada çıkmaz.', def: 'Varsayılan Açık', control: toggle('buyHint_on', d.buyHint.on), changed: !d.buyHint.on })}
        ${settingRow({ label: 'Sıklık', def: `Varsayılan ${D.buyHint.everyDays} günde bir`, control: numIn('buyHint', 'everyDays', 'günde bir'), changed: d.buyHint.everyDays !== D.buyHint.everyDays, dimWhen: 'buyHint_on=0' })}
        ${settingRow({ label: 'En düşük bölüm', def: `Varsayılan ${D.buyHint.minLevel}`, control: numIn('buyHint', 'minLevel', 'bölüm'), changed: d.buyHint.minLevel !== D.buyHint.minLevel, dimWhen: 'buyHint_on=0' })}`)}
      ${setCard('YENİ noktası', `${settingRow({ label: 'Durum', help: 'Görülmemiş yeni öğe varsa Mağaza sekmesinde nokta. Hangi öğenin yeni olduğu Ürünler sekmesindeki "yeni" işaretinden.', def: 'Varsayılan Açık', control: toggle('newDot_on', d.newDot.on), changed: !d.newDot.on })}
        ${settingRow({ label: 'Etiket süresi', help: 'Kart etiketi bu kadar gün kalır.', def: `Varsayılan ${D.newDot.newDays} gün`, control: numIn('newDot', 'newDays', 'gün'), changed: d.newDot.newDays !== D.newDot.newDays, dimWhen: 'newDot_on=0' })}`)}
      ${saveBar({ note: d.updated ? `Son değişiklik: ${when(d.updated)}` : 'Henüz kaydedilmedi; hepsi açık.' })}
    </form>${helpBox(['Oyunun 1.1.0 sürümü bu ayarları yok sayar.', 'Kapalı olan özellik oyunda bugünkü davranışa döner; oyuncunun aldığı hiçbir şey geri alınmaz.'])}</div>`;
  } else {
    const pr = edit?.prices ?? {};
    const bn = edit?.banner ?? {};
    const campRows = camps.rows.map((c) => {
      const s = stateOf(c);
      const n = Object.keys(c.prices ?? {}).length;
      return `<tr${c.id === cid ? ' class="sel"' : ''}><td data-label="Kampanya"><a href="/shop?tab=kampanyalar&c=${c.id}#kampanya">${esc(c.name)}</a></td><td data-label="Durum">${badge(s === 'yayında' ? 'green' : s === 'zamanlandı' ? 'yellow' : '', s === 'yayında' ? 'oyunda' : s)}</td>
        <td data-label="Tarih">${esc(when(c.starts))} → ${esc(when(c.ends))}</td><td data-label="Ürün">${n} ürün</td>
        <td><form method="post" action="/shop/delete" class="inline"><input type="hidden" name="id" value="${c.id}"><button class="danger" data-confirm="“${esc(c.name)}” kampanyası silinsin mi? ${s === 'yayında' ? 'Şu an oyunda: fiyatlar hemen eskiye döner. ' : ''}Geri alınamaz." data-confirm-ok="Sil" data-confirm-title="Kampanyayı sil">Sil</button></form></td></tr>`;
    }).join('');
    const priceInputs = KIND_ORDER.map((k) => `<h3>${esc(KIND_PLURAL[k])}</h3>${CATALOG.filter((c) => c.kind === k && !c.fixed).map((c) => `<label>${esc(c.name)} <span class="muted">normal ${it[c.id].price}</span><input type="number" name="p_${c.id}" value="${pr[c.id] ?? ''}" inputmode="numeric" min="0" max="${MAX_PRICE}" step="1" placeholder="kampanyada değil"></label>`).join('')}`).join('');
    body = `${SHOP_CSS}<div class="panel" style="padding:0;overflow:hidden;margin-bottom:16px">${camps.rows.length ? `<div class="scroll flat cardable"><table><thead><tr><th>Kampanya</th><th>Durum</th><th>Tarih (İstanbul)</th><th>Ürün</th><th></th></tr></thead><tbody>${campRows}</tbody></table></div>` : empty({ title: 'Henüz kampanya yok', why: 'Bir tarih aralığında fiyat indirimi ya da ücretsiz ürün. Aşağıdan ilkini oluştur.' })}</div>
      <form method="post" action="/shop/campaign" id="kampanya" data-savebar>
      <input type="hidden" name="id" value="${edit?.id ?? ''}">
      ${setCard(edit ? `Kampanya: ${edit.name}` : 'Yeni kampanya', `
        ${settingRow({ label: 'Ad', help: 'Yalnızca panelde görünür.', control: `<input name="name" value="${esc(edit?.name ?? '')}" required placeholder="ör. Kış kampanyası" style="width:220px">` })}
        ${settingRow({ label: 'Tarih', help: 'İstanbul saati. Bitince fiyatlar kendiliğinden eskiye döner.', wide: true, control: `<div class="nctl"><label>Başlangıç<input type="datetime-local" name="starts" value="${toInput(edit?.starts)}" required></label><label>Bitiş<input type="datetime-local" name="ends" value="${toInput(edit?.ends)}" required></label></div>` })}
        ${settingRow({ label: 'Oyunda görünen bant yazısı', help: 'Mağazanın üstündeki kampanya bandı. Türkçe ve İngilizce zorunlu; boş diller İngilizceyi gösterir.', wide: true, control: `<div class="nctl"><label>Türkçe<input name="b_tr" value="${esc(bn.tr ?? '')}" required maxlength="40" placeholder="Kış kampanyası"></label><label>İngilizce<input name="b_en" value="${esc(bn.en ?? '')}" required maxlength="40" placeholder="Winter sale"></label></div>
          <details><summary class="small">Diğer diller</summary><div class="langgrid">${LANGS.slice(2).map((l) => `<label>${LANG_TR[l]}<input name="b_${l}" value="${esc(bn[l] ?? '')}" maxlength="40"></label>`).join('')}</div></details>` })}
        ${settingRow({ label: 'Ürünler ve fiyatlar', help: 'Boş: kampanyada değil. 0: ücretsiz (alan kalıcı sahip olur). Başka bir sayı: indirimli fiyat; oyunda eski fiyat üstü çizili görünür.', wide: true, control: `<div class="cprices">${priceInputs}</div>` })}`,
        { badge: edit ? '<a class="btn" href="/shop?tab=kampanyalar#kampanya">+ Yeni kampanya</a>' : '' })}
      ${saveBar({ note: 'Aynı anda tek kampanya geçerli olur; çakışırsa en son oluşturulan.', button: edit ? 'Kampanyayı kaydet' : 'Kampanyayı oluştur' })}
    </form>`;
  }
  return page('/shop', 'Mağaza', head + body, flashOf(url));
}

export async function shopAction(db, path, f) {
  const to = await shopChange(db, path, f);
  // Any shop action may change what the game gets: the next /levels.json reads it again.
  if (to) cache = null;
  return to;
}

async function shopChange(db, path, f) {
  if (!path.startsWith('/shop/')) return null;
  const back = (m, c, bad, tab = 'kampanyalar') => `/shop?${tab ? `tab=${tab}&` : ''}${c ? `c=${c}&` : ''}${bad ? `bad=${bad}&` : ''}msg=${encodeURIComponent(m)}${c !== undefined ? '#kampanya' : ''}`;
  if (path === '/shop/items') {
    const out = {};
    for (const c of CATALOG) {
      if (c.fixed) continue;
      if (c.parts) { out[c.id] = { on: f.get(`on_${c.id}`) === '1', new: f.get(`new_${c.id}`) === '1' }; continue; }
      const p = Number(String(f.get(`price_${c.id}`) ?? '').trim());
      if (!Number.isInteger(p) || p < 1 || p > MAX_PRICE) return back(`Kaydedilmedi: ${c.name} fiyatı 1–${MAX_PRICE} arası tam sayı olmalı.`, undefined, `price_${c.id}`, '');
      out[c.id] = { on: f.get(`on_${c.id}`) === '1', price: p, new: f.get(`new_${c.id}`) === '1' };
    }
    await db.query("INSERT INTO app_settings (key, value, updated) VALUES ('shop', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated", [JSON.stringify(out), now()]);
    return back('Fiyatlar kaydedildi. Set fiyatları parçalardan yeniden hesaplandı. Oyuncular bir sonraki açılışta görür.', undefined, undefined, '');
  }
  if (path === '/shop/setdiscount') {
    const raw = String(f.get('setDiscount') ?? '').trim();
    const n = Number(raw);
    if (!/^\d{1,2}$/.test(raw) || n < SET_DISCOUNT_LIMITS[0] || n > SET_DISCOUNT_LIMITS[1]) return back(`Kaydedilmedi: set indirimi ${SET_DISCOUNT_LIMITS[0]}–${SET_DISCOUNT_LIMITS[1]} arası tam sayı olmalı.`, undefined, 'setDiscount', '');
    await db.query("INSERT INTO app_settings (key, value, updated) VALUES ('setdisc', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated", [JSON.stringify({ pct: n }), now()]);
    return back(`Set indirimi %${n} olarak kaydedildi. Oyuncular bir sonraki açılışta görür.`, undefined, undefined, '');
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
    if (bad.length) return `/shop?tab=kesif&bad=${bad.map((b) => b[0]).join(',')}&kind=err&msg=${encodeURIComponent(`Keşif kaydedilmedi: ${bad.map((b) => b[1]).join('; ')}.`)}`;
    await db.query("INSERT INTO app_settings (key, value, updated) VALUES ('discover', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated", [JSON.stringify(raw), now()]);
    const on = Object.entries(raw).filter(([, x]) => x.on).length;
    return `/shop?tab=kesif&msg=${encodeURIComponent(`Keşif kaydedildi: ${on} / 5 özellik açık. Oyuncular bir sonraki açılışta alır.`)}`;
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
    return back(`Kampanya kaydedildi (${when(starts)} → ${when(ends)}).`, cid);
  }
  return null;
}
