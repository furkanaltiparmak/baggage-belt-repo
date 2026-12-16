// Interstitial pacing, set from the panel ("Reklam ayarları") and sent to the game with
// /levels.json. The game keeps the last copy; without one it uses its built-in rules (the same
// numbers as DEFAULTS here). Changes reach players at their next launch, with no app update.
import { esc, page } from './ui.js';

/** Same as the game's built-in ECONOMY values (src/config.ts). */
export const AD_DEFAULTS = { on: true, from: 8, every: 2, gap: 120 };
export const AD_LIMITS = { from: [1, 500], every: [1, 20], gap: [0, 3600] };
/**
 * Continue with an ad on the fail card (1.2.0, docs/GELIR-OLCUM.md section 2): from which level, and at
 * most how many times in one attempt (0 = never). Sent as ads.cont; 1.1.0 ignores it.
 */
export const CONT_DEFAULTS = { from: 1, max: 2 };
export const CONT_LIMITS = { from: [1, 500], max: [0, 5] };

/**
 * Help pack: after this many starts of the same level in a row through the fail card's "start over",
 * the next attempt opens with +1 dock (src/ui/ui.ts helpPackFor). Same defaults as the game's own.
 */
export const HELP_DEFAULTS = { on: true, run: 8 };
export const HELP_LIMITS = { run: [2, 50] };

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
  const c = o.cont && typeof o.cont === 'object' ? o.cont : {};
  const ci = (k) => (Number.isInteger(c[k]) && c[k] >= CONT_LIMITS[k][0] && c[k] <= CONT_LIMITS[k][1] ? c[k] : CONT_DEFAULTS[k]);
  return { on: typeof o.on === 'boolean' ? o.on : AD_DEFAULTS.on, from: int('from'), every: int('every'), gap: int('gap'), cont: { from: ci('from'), max: ci('max') } };
}

export async function adRules(db) {
  if (cache) return cache;
  const r = await db.query("SELECT value, updated FROM app_settings WHERE key = 'ads'");
  cache = { ...cleanRules(r.rows[0]?.value), updated: r.rows[0] ? Number(r.rows[0].updated) : 0 };
  return cache;
}

/** What the game gets: the rules only. */
export async function adRulesForGame(db) {
  const { on, from, every, gap, cont } = await adRules(db);
  return { on, from, every, gap, cont };
}

let helpCache = null;

export function cleanHelp(v) {
  const o = v && typeof v === 'object' ? v : {};
  const [lo, hi] = HELP_LIMITS.run;
  return { on: typeof o.on === 'boolean' ? o.on : HELP_DEFAULTS.on, run: Number.isInteger(o.run) && o.run >= lo && o.run <= hi ? o.run : HELP_DEFAULTS.run };
}

export async function helpRules(db) {
  if (helpCache) return helpCache;
  const r = await db.query("SELECT value, updated FROM app_settings WHERE key = 'help'");
  helpCache = { ...cleanHelp(r.rows[0]?.value), updated: r.rows[0] ? Number(r.rows[0].updated) : 0 };
  return helpCache;
}

/** What the game gets. */
export async function helpForGame(db) {
  const { on, run } = await helpRules(db);
  return { on, run };
}

/** Levels after which an interstitial would show, if every level is won on the first try (gap ignored). */
function adLevels(a, upTo = 24) {
  const out = new Set();
  if (!a.on) return out;
  for (let lv = a.from; lv <= upTo; lv++) if ((lv - a.from + 1) % a.every === 0) out.add(lv);
  return out;
}

const strip = (a) => {
  const ads = adLevels(a);
  return Array.from({ length: 24 }, (_, i) => i + 1).map((lv) => `<i class="${ads.has(lv) ? 'ad' : lv < a.from ? 'free' : ''}" title="${lv}. bölüm${ads.has(lv) ? ': sonra reklam' : ''}">${lv}</i>`).join('');
};

const human = (sec) => (sec % 60 === 0 && sec >= 60 ? `${sec / 60} dk` : `${sec} sn`);

export async function adsPage(db, url) {
  const a = await adRules(db);
  const h = await helpRules(db);
  const helpWhen = h.updated ? new Date(h.updated * 1000).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' }) : null;
  const when = a.updated ? new Date(a.updated * 1000).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'medium', timeStyle: 'short' }) : null;
  const num = (k, title, hint, unit) => `<div class="setrow"><div><b>${title}</b><span>${hint}</span></div>
    <div class="unit"><input type="number" name="${k}" value="${a[k]}" inputmode="numeric" min="${AD_LIMITS[k][0]}" max="${AD_LIMITS[k][1]}" step="1" required data-k="${k}" aria-label="${title}"><em>${unit}</em></div></div>`;
  const summary = a.on
    ? `<b>${a.from}.</b> bölümden itibaren, her <b>${a.every}</b> galibiyette bir, iki reklam arasında en az <b>${human(a.gap)}</b>.`
    : 'Geçiş reklamı <b>kapalı</b>. Oyuncular yalnızca kendi seçtikleri ödüllü reklamları görür.';
  const body = `<div class="top"><div><h1>Reklam ayarları</h1><p class="muted" style="margin:0">Bölüm aralarındaki geçiş reklamının sıklığı. Uygulama güncellemesi gerekmez.</p></div></div>
    <div class="settings-grid">
      <div class="side-stack">
      <form method="post" action="/ads/save" class="panel setcard" id="adform">
        <div class="card-h"><h2>Geçiş reklamı</h2><span class="muted small">Kaydedince oyuncular bir sonraki açılışta alır</span></div>
        <div class="setrow"><div><b>Durum</b><span>Kapalıyken hiç geçiş reklamı çıkmaz.</span></div>
          <div class="seg" role="radiogroup" aria-label="Geçiş reklamı"><label><input type="radio" name="on" value="1" ${a.on ? 'checked' : ''}><span>Açık</span></label><label><input type="radio" name="on" value="0" ${a.on ? '' : 'checked'}><span>Kapalı</span></label></div></div>
        ${num('from', 'İlk reklam bölümü', `Bu bölümden önce hiç çıkmaz (${AD_LIMITS.from[0]}–${AD_LIMITS.from[1]}).`, 'bölüm')}
        ${num('every', 'Kaç galibiyette bir', `Kazanılan her bu kadar bölümden sonra (${AD_LIMITS.every[0]}–${AD_LIMITS.every[1]}).`, 'galibiyet')}
        ${num('gap', 'En az aralık', `İki reklam arasında en az bu kadar süre geçer (${AD_LIMITS.gap[0]}–${AD_LIMITS.gap[1]}).`, 'saniye')}
        <div class="setfoot"><button type="button" class="link" id="adreset">Varsayılana dön (${AD_DEFAULTS.from} / ${AD_DEFAULTS.every} / ${AD_DEFAULTS.gap})</button><button class="primary">Kaydet</button></div>
      </form>
      <form method="post" action="/ads/cont" class="panel setcard" id="contform">
        <div class="card-h"><h2>Reklamla devam</h2><span class="tag">1.2</span></div>
        <p class="muted small" style="margin:0;padding:0 20px 16px">Kaybetme ekranında ödüllü reklam izleyip kaldığı yerden devam etme. Geçiş reklamı kapalıyken de geçerli; oyuncu kendisi seçer.</p>
        <div class="setrow"><div><b>İlk bölüm</b><span>Bu bölümden önce çıkmaz (${CONT_LIMITS.from[0]}–${CONT_LIMITS.from[1]}).</span></div>
          <div class="unit"><input type="number" name="cont_from" value="${a.cont.from}" inputmode="numeric" min="${CONT_LIMITS.from[0]}" max="${CONT_LIMITS.from[1]}" step="1" required aria-label="Reklamla devam: ilk bölüm"><em>bölüm</em></div></div>
        <div class="setrow"><div><b>Bir denemede en fazla</b><span>Aynı denemede kaç kez (${CONT_LIMITS.max[0]}–${CONT_LIMITS.max[1]}; 0 = hiç çıkmaz).</span></div>
          <div class="unit"><input type="number" name="cont_max" value="${a.cont.max}" inputmode="numeric" min="${CONT_LIMITS.max[0]}" max="${CONT_LIMITS.max[1]}" step="1" required aria-label="Reklamla devam: en fazla"><em>kez</em></div></div>
        <div class="setfoot"><span class="muted small">Varsayılan: ${CONT_DEFAULTS.from}. bölümden, en fazla ${CONT_DEFAULTS.max} kez (1.1.0'ın davranışı).</span><button class="primary">Kaydet</button></div>
      </form>
      <form method="post" action="/ads/help" class="panel setcard" id="helpform">
        <div class="card-h"><h2>Yardım paketi</h2>${h.on ? '<span class="tag green">açık</span>' : '<span class="tag">kapalı</span>'}</div>
        <p class="muted small" style="margin:0;padding:0 20px 16px">Aynı bölüme kaybetme ekranındaki "Baştan dene" ile üst üste bu kadar kez başlayan oyuncu, o denemeye ücretsiz +1 rampayla başlar. Başka bölüme geçince sayaç sıfırlanır.</p>
        <div class="setrow"><div><b>Durum</b><span>Kapalıyken yardım paketi hiç çıkmaz.</span></div>
          <div class="seg" role="radiogroup" aria-label="Yardım paketi"><label><input type="radio" name="on" value="1" ${h.on ? 'checked' : ''}><span>Açık</span></label><label><input type="radio" name="on" value="0" ${h.on ? '' : 'checked'}><span>Kapalı</span></label></div></div>
        <div class="setrow"><div><b>Kaçıncı denemede</b><span>Aynı bölüme üst üste kaçıncı başlayışta çıksın (${HELP_LIMITS.run[0]}–${HELP_LIMITS.run[1]}).</span></div>
          <div class="unit"><input type="number" name="run" value="${h.run}" inputmode="numeric" min="${HELP_LIMITS.run[0]}" max="${HELP_LIMITS.run[1]}" step="1" required aria-label="Kaçıncı denemede"><em>deneme</em></div></div>
        <div class="setfoot"><span class="muted small">${helpWhen ? `Son değişiklik: ${esc(helpWhen)}` : `Henüz değiştirilmedi; oyunun kendi ayarı (${HELP_DEFAULTS.run}) geçerli.`}</span><button class="primary">Kaydet</button></div>
      </form>
      </div>
      <div class="side-stack">
        <div class="panel"><div class="card-h"><h2>Şu an oyunda</h2>${a.on ? '<span class="tag green">açık</span>' : '<span class="tag">kapalı</span>'}</div>
          <p class="big">${summary}</p>
          <p class="muted small" style="margin:0">${when ? `Son değişiklik: ${esc(when)}` : 'Henüz değiştirilmedi; oyunun kendi ayarları geçerli.'}</p></div>
        <div class="panel"><div class="card-h"><h2>Önizleme</h2><span class="muted small">ilk 24 bölüm</span></div>
          <div class="adstrip" id="adstrip">${strip(a)}</div>
          <p class="legend"><span><i class="ad"></i>sonrasında reklam</span><span><i class="free"></i>reklamsız başlangıç</span></p>
          <p class="muted small" style="margin:0">Her bölüm ilk denemede geçilirse. En az aralık kuralı hızlı oynayanlarda bazı reklamları atlatır.</p></div>
        <div class="panel"><div class="card-h"><h2>Bilmen gerekenler</h2></div><ul class="notes">
          <li>Ödüllü reklamlar ("+1 rampa", kaybedince devam) bu ayardan etkilenmez; oyuncu kendisi seçer.</li>
          <li>"Reklamları Kaldır"ı satın alanlar hiç geçiş reklamı görmez.</li>
          <li>Değişikliğin etkisini ölçmek için aynı anda tek bir değeri değiştir.</li></ul></div>
      </div>
    </div>
    <script>(function(){var f=document.getElementById('adform'),s=document.getElementById('adstrip');
      function v(k){return parseInt(f.querySelector('[data-k='+k+']').value,10)}
      function draw(){var on=f.querySelector('input[name=on]:checked').value==='1',from=v('from'),every=v('every'),h='';
        for(var lv=1;lv<=24;lv++){var ad=on&&from>0&&every>0&&lv>=from&&(lv-from+1)%every===0;h+='<i class="'+(ad?'ad':lv<from?'free':'')+'">'+lv+'</i>'}s.innerHTML=h;
        f.querySelectorAll('.setrow .unit input').forEach(function(i){i.disabled=!on})}
      f.addEventListener('input',draw);f.addEventListener('change',draw);
      document.getElementById('adreset').onclick=function(){f.querySelector('[data-k=from]').value=${AD_DEFAULTS.from};f.querySelector('[data-k=every]').value=${AD_DEFAULTS.every};f.querySelector('[data-k=gap]').value=${AD_DEFAULTS.gap};f.querySelector('input[name=on][value="1"]').checked=true;draw()};
      f.addEventListener('submit',function(){f.querySelectorAll('input:disabled').forEach(function(i){i.disabled=false})});draw()})();</script>`;
  return page('/ads', 'Reklam ayarları', body, { flash: url.searchParams.get('msg') ?? '' });
}

async function saveAds(db, rules) {
  await db.query(
    "INSERT INTO app_settings (key, value, updated) VALUES ('ads', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated",
    [JSON.stringify(rules), Math.floor(Date.now() / 1000)],
  );
  cache = null;
}

export async function adsAction(db, path, form) {
  if (path === '/ads/cont') {
    const names = { from: 'İlk bölüm', max: 'Bir denemede en fazla' };
    const cont = {};
    const bad = [];
    for (const k of ['from', 'max']) {
      const s = String(form.get(`cont_${k}`) ?? '').trim();
      const [lo, hi] = CONT_LIMITS[k];
      if (/^\d{1,3}$/.test(s) && Number(s) >= lo && Number(s) <= hi) cont[k] = Number(s);
      else bad.push(k);
    }
    if (bad.length) {
      const what = bad.map((k) => `"${names[k]}" ${CONT_LIMITS[k][0]}–${CONT_LIMITS[k][1]} arası olmalı`).join(', ');
      return `/ads?bad=${bad.map((k) => `cont_${k}`).join(',')}&msg=${encodeURIComponent(`Reklamla devam kaydedilmedi: ${what}.`)}`;
    }
    const { on, from, every, gap } = await adRules(db);
    await saveAds(db, { on, from, every, gap, cont });
    return `/ads?msg=${encodeURIComponent(`Reklamla devam kaydedildi: ${cont.from}. bölümden, ${cont.max ? `bir denemede en fazla ${cont.max} kez` : 'kapalı (0)'}. Oyuncular bir sonraki açılışta alır.`)}`;
  }
  if (path === '/ads/help') {
    const s = String(form.get('run') ?? '').trim();
    const [lo, hi] = HELP_LIMITS.run;
    if (!/^\d{1,3}$/.test(s) || Number(s) < lo || Number(s) > hi) return `/ads?bad=run&msg=${encodeURIComponent(`Yardım paketi kaydedilmedi: "Kaçıncı denemede" ${lo}–${hi} arası olmalı.`)}`;
    await db.query(
      "INSERT INTO app_settings (key, value, updated) VALUES ('help', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated",
      [JSON.stringify({ on: form.get('on') !== '0', run: Number(s) }), Math.floor(Date.now() / 1000)],
    );
    helpCache = null;
    return `/ads?msg=${encodeURIComponent('Yardım paketi kaydedildi. Oyuncular bir sonraki açılışta alır.')}`;
  }
  if (path !== '/ads/save') return null;
  const num = (k) => {
    const s = String(form.get(k) ?? '').trim();
    const [lo, hi] = AD_LIMITS[k];
    return /^\d{1,5}$/.test(s) && Number(s) >= lo && Number(s) <= hi ? Number(s) : undefined;
  };
  const rules = { on: form.get('on') !== '0', from: num('from'), every: num('every'), gap: num('gap') };
  const names = { from: 'İlk reklam bölümü', every: 'Kaç galibiyette bir', gap: 'En az aralık' };
  const bad = Object.keys(names).filter((k) => rules[k] === undefined);
  if (bad.length) {
    const what = bad.map((k) => `"${names[k]}" ${AD_LIMITS[k][0]}–${AD_LIMITS[k][1]} arası olmalı`).join(', ');
    return `/ads?bad=${bad.join(',')}&msg=${encodeURIComponent(`Kaydedilmedi: ${what}.`)}`;
  }
  // The continue settings have their own form: kept as they are.
  await saveAds(db, { ...rules, cont: (await adRules(db)).cont });
  return `/ads?msg=${encodeURIComponent('Kaydedildi. Oyuncular bir sonraki açılışta alır.')}`;
}
