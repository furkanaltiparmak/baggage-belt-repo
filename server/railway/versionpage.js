// Version control ("Sürüm kontrolü"): the oldest app version allowed to play (forced update) and
// the version players are told about (suggested update, can be dismissed). Sent to the game with
// /levels.json as {update: {min, latest, url}}; the game (1.1 and later) shows its own screens in
// the player's language. Version 1.0 ignores it: it has no update screen.
import { esc, page, flashOf } from './ui.js';

export const STORE_URL = 'https://apps.apple.com/app/id6840464543';
const SEMVER = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/;
/** The first version that understands this setting. */
export const FIRST_AWARE = '1.1.0';

/** -1, 0, 1 for semantic versions (only the x.y.z part; "1.0.0-b11" counts as 1.0.0). */
export function cmpVersion(a, b) {
  const p = (v) => String(v ?? '').split('-')[0].split('.').map((x) => Number(x) || 0);
  const [x, y] = [p(a), p(b)];
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) < (y[i] ?? 0) ? -1 : 1;
  return 0;
}

let cache = null;
export async function versionRules(db) {
  if (cache) return cache;
  const r = await db.query("SELECT value, updated FROM app_settings WHERE key = 'version'");
  const v = r.rows[0]?.value ?? {};
  cache = {
    min: SEMVER.test(v.min ?? '') ? v.min : '',
    latest: SEMVER.test(v.latest ?? '') ? v.latest : '',
    url: typeof v.url === 'string' && /^https:\/\/apps\.apple\.com\//.test(v.url) ? v.url : STORE_URL,
    updated: r.rows[0] ? Number(r.rows[0].updated) : 0,
  };
  return cache;
}

/** What the game gets; nothing when neither version is set. */
export async function versionForGame(db) {
  const v = await versionRules(db);
  if (!v.min && !v.latest) return undefined;
  return { min: v.min || undefined, latest: v.latest || undefined, url: v.url };
}

export async function versionPage(db, url) {
  const v = await versionRules(db);
  // Players by app version in the last 7 days, to see who a setting would reach.
  const seen = (await db.query(`SELECT split_part(v, '-', 1) AS ver, COUNT(DISTINCT pid) AS players
      FROM events WHERE pid IS NOT NULL AND v IS NOT NULL AND ts > $1 GROUP BY 1`, [Math.floor(Date.now() / 1000) - 7 * 86400])).rows
    .sort((a, b) => cmpVersion(b.ver, a.ver));
  const total = seen.reduce((t, r) => t + Number(r.players), 0);
  const reach = (min) => seen.filter((r) => min && cmpVersion(r.ver, min) < 0);
  const blocked = reach(v.min).filter((r) => cmpVersion(r.ver, FIRST_AWARE) >= 0).reduce((t, r) => t + Number(r.players), 0);
  const tooOld = reach(v.min).filter((r) => cmpVersion(r.ver, FIRST_AWARE) < 0).reduce((t, r) => t + Number(r.players), 0);
  const when = v.updated ? new Date(v.updated * 1000).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' }) : null;
  const status = v.min
    ? `<b>${esc(v.min)}</b> altındaki sürümler oyunu açınca <b>güncellemeden devam edemez</b>.`
    : 'Zorunlu güncelleme yok.';
  const suggest = v.latest ? `<b>${esc(v.latest)}</b> altındakilere "Yeni sürüm var" uyarısı (kapatılabilir) gösterilir.` : 'Güncelleme uyarısı yok.';
  const rows = seen.length
    ? seen.map((r) => `<tr><td><code>${esc(r.ver)}</code>${cmpVersion(r.ver, FIRST_AWARE) < 0 ? ' <span class="tag">ayarı tanımaz</span>' : ''}</td><td>${esc(r.players)}</td><td>${v.min && cmpVersion(r.ver, v.min) < 0 ? (cmpVersion(r.ver, FIRST_AWARE) < 0 ? '<span class="muted">etkilenmez</span>' : '<span class="tag red">zorunlu güncelleme</span>') : v.latest && cmpVersion(r.ver, v.latest) < 0 ? '<span class="tag yellow">uyarı</span>' : '<span class="muted">–</span>'}</td></tr>`).join('')
    : '<tr><td colspan="3" class="muted">Son 7 günde veri yok.</td></tr>';
  const body = `<div class="top"><div><h1>Sürüm kontrolü</h1><p class="muted" style="margin:0">Oyuncuları yeni sürüme yönlendirmek için. Oyun, mesajları oyuncunun dilinde kendisi gösterir.</p></div></div>
    <div class="settings-grid">
      <form method="post" action="/version/save" class="panel setcard" data-confirm-if="min" data-confirm="Zorunlu güncelleme: {v} altındaki sürümler oyunu güncellemeden açamaz. Oyuncuların bir kısmı mağazadan güncelleyene kadar oynayamaz." data-confirm-word="GÜNCELLE" data-confirm-ok="Zorunlu yap" data-confirm-title="Zorunlu güncelleme">
        <div class="card-h"><h2>Ayarlar</h2><span class="muted small">Oyuncular bir sonraki açılışta alır</span></div>
        <div class="setrow"><div><b>Zorunlu güncelleme: en düşük sürüm</b><span>Bunun altındaki sürümler oyunu açınca sadece "Güncelle" ekranını görür. Boş: kapalı.</span></div>
          <div class="unit"><input name="min" value="${esc(v.min)}" placeholder="ör. 1.1.0" pattern="\\d+\\.\\d+\\.\\d+" aria-label="En düşük sürüm"><em>sürüm</em></div></div>
        <div class="setrow"><div><b>Önerilen sürüm</b><span>Bunun altındakilere bir kez "Yeni sürüm var" uyarısı çıkar, kapatıp oynamaya devam edebilirler. Boş: kapalı.</span></div>
          <div class="unit"><input name="latest" value="${esc(v.latest)}" placeholder="ör. 1.1.0" pattern="\\d+\\.\\d+\\.\\d+" aria-label="Önerilen sürüm"><em>sürüm</em></div></div>
        <div class="setrow"><div><b>App Store linki</b><span>"Güncelle" butonunun açtığı sayfa.</span></div>
          <input name="url" value="${esc(v.url)}" class="mono" style="width:min(360px,100%)" aria-label="App Store linki"></div>
        <div class="setfoot"><span class="muted small">${when ? `Son değişiklik: ${esc(when)}` : 'Henüz ayarlanmadı.'}</span><button class="primary">Kaydet</button></div>
      </form>
      <div class="side-stack">
        <div class="panel"><div class="card-h"><h2>Şu an</h2></div><p class="big" style="font-size:15px">${status}<br>${suggest}</p>
          ${v.min ? `<p class="muted small" style="margin:0">Son 7 günde bu ayarla güncellemeye zorlanacak oyuncu: <b>${blocked}</b>${tooOld ? ` · ${tooOld} oyuncu ${FIRST_AWARE} öncesi sürümde (ayarı tanımaz, etkilenmez)` : ''}.</p>` : ''}</div>
        <div class="panel"><div class="card-h"><h2>Son 7 günde sürümler</h2><span class="muted small">${total} oyuncu</span></div>
          <div class="scroll flat"><table><thead><tr><th>Sürüm</th><th>Oyuncu</th><th>Bu ayarla</th></tr></thead><tbody>${rows}</tbody></table></div></div>
        <div class="panel"><div class="card-h"><h2>Bilmen gerekenler</h2></div><ul class="notes">
          <li>Bu ayarı oyunun <b>${FIRST_AWARE}</b> ve sonraki sürümleri tanır. 1.0 kullananlar etkilenmez; onları güncellemeye zorlamanın yolu yok.</li>
          <li>Zorunlu güncellemeyi ancak yeni sürüm <b>App Store'da yayına girdikten sonra</b> aç; yoksa oyuncular güncelleyemeden kilitli kalır.</li>
          <li>İnternet yokken oyun son bildiği ayarla çalışır.</li></ul></div>
      </div>
    </div>`;
  return page('/version', 'Sürüm kontrolü', body, flashOf(url));
}

export async function versionAction(db, path, form) {
  if (path !== '/version/save') return null;
  const s = (k) => String(form.get(k) ?? '').trim();
  const min = s('min'), latest = s('latest');
  let link = s('url') || STORE_URL;
  const back = (m) => `/version?msg=${encodeURIComponent(m)}`;
  if ((min && !SEMVER.test(min)) || (latest && !SEMVER.test(latest))) return back('Sürüm 1.2.3 biçiminde olmalı; kaydedilmedi.');
  if (min && latest && cmpVersion(min, latest) > 0) return back('En düşük sürüm, önerilen sürümden yüksek olamaz; kaydedilmedi.');
  if (!/^https:\/\/apps\.apple\.com\//.test(link)) return back('Link https://apps.apple.com/ ile başlamalı; kaydedilmedi.');
  await db.query("INSERT INTO app_settings (key, value, updated) VALUES ('version', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated",
    [JSON.stringify({ min, latest, url: link }), Math.floor(Date.now() / 1000)]);
  cache = null;
  return back('Kaydedildi. Oyuncular bir sonraki açılışta alır.');
}
