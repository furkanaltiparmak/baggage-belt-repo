// Interstitial pacing, set from the panel ("Reklam ayarları") and sent to the game with
// /levels.json. The game keeps the last copy; without one it uses its built-in rules (the same
// numbers as DEFAULTS here). Changes reach players at their next launch, with no app update.
import { esc, page } from './ui.js';

/** Same as the game's built-in ECONOMY values (src/config.ts). */
export const AD_DEFAULTS = { on: true, from: 8, every: 2, gap: 120 };
export const AD_LIMITS = { from: [1, 500], every: [1, 20], gap: [0, 3600] };

export const ADS_SCHEMA = `
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated BIGINT NOT NULL
);`;

let cache = null;

/** Clean rules from any stored value: unknown or out-of-range fields fall back to the defaults. */
export function cleanRules(v) {
  const o = v && typeof v === 'object' ? v : {};
  const int = (k) => {
    const [lo, hi] = AD_LIMITS[k];
    return Number.isInteger(o[k]) && o[k] >= lo && o[k] <= hi ? o[k] : AD_DEFAULTS[k];
  };
  return { on: typeof o.on === 'boolean' ? o.on : AD_DEFAULTS.on, from: int('from'), every: int('every'), gap: int('gap') };
}

export async function adRules(db) {
  if (cache) return cache;
  const r = await db.query("SELECT value, updated FROM app_settings WHERE key = 'ads'");
  cache = { ...cleanRules(r.rows[0]?.value), updated: r.rows[0] ? Number(r.rows[0].updated) : 0 };
  return cache;
}

/** What the game gets: the rules only. */
export async function adRulesForGame(db) {
  const { on, from, every, gap } = await adRules(db);
  return { on, from, every, gap };
}

export async function adsPage(db, url) {
  const a = await adRules(db);
  const when = a.updated ? new Date(a.updated * 1000).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }) : null;
  const n = (k, label, hint) => `<label>${label}<input name="${k}" value="${a[k]}" inputmode="numeric" size="6" required><span class="muted small">${hint}</span></label>`;
  const body = `<h1>Reklam ayarları</h1>
    <p class="muted">Bölüm aralarındaki (geçiş) reklamın ne sıklıkla çıkacağı. Oyuncular yeni ayarı bir sonraki açılışta alır; uygulama güncellemesi gerekmez. Ödüllü reklamlar (oyuncunun kendi dokunduğu "+1 rampa" gibi) bu ayardan etkilenmez. "Reklamları Kaldır"ı alanlar hiç geçiş reklamı görmez.</p>
    <div class="panel"><form method="post" action="/ads/save" class="row" style="align-items:flex-end;flex-wrap:wrap;gap:16px">
      <label>Geçiş reklamı<select name="on"><option value="1" ${a.on ? 'selected' : ''}>Açık</option><option value="0" ${a.on ? '' : 'selected'}>Kapalı</option></select></label>
      ${n('from', 'İlk reklam bölümü', `${AD_LIMITS.from[0]}–${AD_LIMITS.from[1]}. Bu bölümden önce hiç çıkmaz.`)}
      ${n('every', 'Kaç galibiyette bir', `${AD_LIMITS.every[0]}–${AD_LIMITS.every[1]}`)}
      ${n('gap', 'En az aralık (saniye)', `${AD_LIMITS.gap[0]}–${AD_LIMITS.gap[1]}. İki reklam arasında en az bu kadar süre geçer.`)}
      <button class="primary">Kaydet</button>
    </form></div>
    <p class="muted small">Şu an: ${a.on ? `${a.from}. bölümden itibaren, her ${a.every} galibiyette bir, en az ${a.gap} saniye arayla` : 'geçiş reklamı kapalı'}. ${when ? `Son değişiklik: ${esc(when)}.` : 'Henüz değiştirilmedi (oyunun kendi ayarları).'} Varsayılan: ${AD_DEFAULTS.from}. bölüm, ${AD_DEFAULTS.every} galibiyet, ${AD_DEFAULTS.gap} saniye.</p>`;
  return page('/ads', 'Reklam ayarları', body, { flash: url.searchParams.get('msg') ?? '' });
}

export async function adsAction(db, path, form) {
  if (path !== '/ads/save') return null;
  const num = (k) => {
    const s = String(form.get(k) ?? '').trim();
    const [lo, hi] = AD_LIMITS[k];
    return /^\d{1,5}$/.test(s) && Number(s) >= lo && Number(s) <= hi ? Number(s) : undefined;
  };
  const rules = { on: form.get('on') !== '0', from: num('from'), every: num('every'), gap: num('gap') };
  if (rules.from === undefined || rules.every === undefined || rules.gap === undefined) {
    return `/ads?msg=${encodeURIComponent('Değerlerden biri aralığın dışında; kaydedilmedi.')}`;
  }
  await db.query(
    "INSERT INTO app_settings (key, value, updated) VALUES ('ads', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated",
    [JSON.stringify(rules), Math.floor(Date.now() / 1000)],
  );
  cache = null;
  return `/ads?msg=${encodeURIComponent('Kaydedildi. Oyuncular bir sonraki açılışta alır.')}`;
}
