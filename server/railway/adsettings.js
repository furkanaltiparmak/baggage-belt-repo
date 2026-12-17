// Interstitial pacing, set from the panel ("Reklamlar") and sent to the game with
// /levels.json. The game keeps the last copy; without one it uses its built-in rules (the same
// numbers as DEFAULTS here). Changes reach players at their next launch, with no app update.
import { badge, defLine, esc, flashOf, fmt, header, helpBox, numField, page, resetButton, saveBar, setCard, settingRow, since, toggle } from './ui.js';
import { HELP_PACK_TITLE } from './terms.js';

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
  const when = a.updated ? fmt.dateTime(a.updated * 1000) : null;
  const helpWhen = h.updated ? fmt.dateTime(h.updated * 1000) : null;
  const num = (name, value, [lo, hi], unit, def) => numField({ name, value, unit, min: lo, max: hi, required: true, extra: { 'data-k': name } });
  const row = (label, help, name, value, limits, unit, def, o = {}) => settingRow({ label, help, def: defLine(def, ...limits, unit), control: num(name, value, limits, unit, def), changed: value !== def, ...o });
  const summary = a.on
    ? `<b>${a.from}.</b> bölümden itibaren, her <b>${a.every}</b> galibiyette bir, iki reklam arasında en az <b>${human(a.gap)}</b>.`
    : 'Geçiş reklamı <b>kapalı</b>. Oyuncular yalnızca kendi seçtikleri ödüllü reklamları görür.';
  const defaults = { on: '1', from: AD_DEFAULTS.from, every: AD_DEFAULTS.every, gap: AD_DEFAULTS.gap, cont_from: CONT_DEFAULTS.from, cont_max: CONT_DEFAULTS.max, help_on: '1', run: HELP_DEFAULTS.run };
  const body = `${header('Reklamlar', 'Bölüm aralarındaki geçiş reklamı, kaybedince reklamla devam ve zorlanan oyuncuya yardım. Uygulama güncellemesi gerekmez.')}
    <div class="settings-grid">
      <form method="post" action="/ads/save" id="adform" data-savebar>
        ${setCard('Geçiş reklamı', `
          ${settingRow({ label: 'Durum', help: 'Kapalıyken hiç geçiş reklamı çıkmaz.', def: 'Varsayılan Açık', control: toggle('on', a.on), changed: !a.on })}
          ${row('İlk reklam bölümü', 'Bu bölümden önce hiç çıkmaz.', 'from', a.from, AD_LIMITS.from, 'bölüm', AD_DEFAULTS.from, { dimWhen: 'on=0', dimNote: 'Geçiş reklamı kapalıyken kullanılmaz.' })}
          ${row('Kaç galibiyette bir', 'Kazanılan her bu kadar bölümden sonra bir reklam.', 'every', a.every, AD_LIMITS.every, 'galibiyet', AD_DEFAULTS.every, { dimWhen: 'on=0', dimNote: 'Geçiş reklamı kapalıyken kullanılmaz.' })}
          ${row('En az aralık', 'İki reklam arasında en az bu kadar süre geçer.', 'gap', a.gap, AD_LIMITS.gap, 'saniye', AD_DEFAULTS.gap, { dimWhen: 'on=0', dimNote: 'Geçiş reklamı kapalıyken kullanılmaz.' })}`, { badge: a.on ? badge('green', 'oyunda') : badge('', 'kapalı') })}
        ${setCard('Reklamla devam', `
          ${row('İlk bölüm', 'Kaybetme ekranında ödüllü reklam izleyip kaldığı yerden devam etme bu bölümden itibaren çıkar. Geçiş reklamı kapalıyken de geçerli; oyuncu kendisi seçer.', 'cont_from', a.cont.from, CONT_LIMITS.from, 'bölüm', CONT_DEFAULTS.from)}
          ${row('Bir denemede en fazla', 'Aynı denemede kaç kez reklamla devam edilebilir. 0 yazarsan hiç çıkmaz.', 'cont_max', a.cont.max, CONT_LIMITS.max, 'kez', CONT_DEFAULTS.max)}`, { badge: since('1.2') })}
        ${setCard(HELP_PACK_TITLE, `
          ${settingRow({ label: 'Yardım paketi', help: 'Aynı bölüme kaybetme ekranındaki "Baştan dene" ile üst üste başlayan oyuncu, o denemeye ücretsiz +1 rampayla başlar. Başka bölüme geçince sayaç sıfırlanır.', def: 'Varsayılan Açık', control: toggle('help_on', h.on), changed: !h.on })}
          ${row('Kaçıncı denemede', 'Aynı bölüme üst üste kaçıncı başlayışta çıksın.', 'run', h.run, HELP_LIMITS.run, 'deneme', HELP_DEFAULTS.run, { dimWhen: 'help_on=0', dimNote: 'Yardım paketi kapalıyken kullanılmaz.' })}`, { badge: h.on ? badge('green', 'oyunda') : badge('', 'kapalı') })}
        ${saveBar({ extra: resetButton(defaults) })}
      </form>
      <div class="side-stack">
        <div class="panel"><div class="card-h"><h2>Şu an oyunda</h2>${a.on ? badge('green', 'oyunda') : badge('', 'kapalı')}</div>
          <p class="big">${summary}</p>
          <p class="muted small" style="margin:0">${when ? `Son değişiklik: ${esc(when)}` : 'Henüz değiştirilmedi; oyunun kendi ayarları geçerli.'}${helpWhen ? ` Yardım paketi: ${esc(helpWhen)}.` : ''}</p></div>
        <div class="panel"><div class="card-h"><h2>Önizleme</h2><span class="muted small">ilk 24 bölüm</span></div>
          <div class="adstrip" id="adstrip">${strip(a)}</div>
          <p class="legend"><span><i class="ad"></i>sonrasında reklam</span><span><i class="free"></i>reklamsız başlangıç</span></p>
          <p class="muted small" style="margin:0">Her bölüm ilk denemede geçilirse. En az aralık kuralı hızlı oynayanlarda bazı reklamları atlatır.</p></div>
        ${helpBox([
          'Ödüllü reklamlar ("+1 rampa", kaybedince devam) geçiş reklamı ayarından etkilenmez; oyuncu kendisi seçer.',
          '"Reklamları Kaldır"ı satın alanlar hiç geçiş reklamı görmez.',
          'Değişikliğin etkisini ölçmek için aynı anda tek bir değeri değiştir.',
          '"Reklamla devam" yalnızca oyunun 1.2 ve sonraki sürümlerinde çıkar.',
        ])}
      </div>
    </div>
    <script>(function(){var f=document.getElementById('adform'),s=document.getElementById('adstrip');
      function v(k){return parseInt(f.querySelector('[data-k='+k+']').value,10)}
      function draw(){var on=f.querySelector('input[name=on]:checked').value==='1',from=v('from'),every=v('every'),h='';
        for(var lv=1;lv<=24;lv++){var ad=on&&from>0&&every>0&&lv>=from&&(lv-from+1)%every===0;h+='<i class="'+(ad?'ad':lv<from?'free':'')+'">'+lv+'</i>'}s.innerHTML=h}
      f.addEventListener('input',draw);f.addEventListener('change',draw);draw()})();</script>`;
  return page('/ads', 'Reklamlar', body, flashOf(url));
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
  // The page sends one form with all three cards (cont_* and help_on/run too); older forms sent only
  // the interstitial fields. Everything is checked first: nothing is saved if any field is refused.
  const all = form.has('cont_from') || form.has('run');
  const num = (k) => {
    const s = String(form.get(k) ?? '').trim();
    const [lo, hi] = AD_LIMITS[k];
    return /^\d{1,5}$/.test(s) && Number(s) >= lo && Number(s) <= hi ? Number(s) : undefined;
  };
  const rules = { on: form.get('on') !== '0', from: num('from'), every: num('every'), gap: num('gap') };
  const names = { from: 'İlk reklam bölümü', every: 'Kaç galibiyette bir', gap: 'En az aralık' };
  const bad = Object.keys(names).filter((k) => rules[k] === undefined).map((k) => [k, `"${names[k]}" ${AD_LIMITS[k][0]}–${AD_LIMITS[k][1]} arası olmalı`]);
  let cont = (await adRules(db)).cont;
  let help = null;
  if (all) {
    const cn = { from: 'İlk bölüm', max: 'Bir denemede en fazla' };
    const c = {};
    for (const k of ['from', 'max']) {
      const v = String(form.get(`cont_${k}`) ?? '').trim();
      const [lo, hi] = CONT_LIMITS[k];
      if (/^\d{1,3}$/.test(v) && Number(v) >= lo && Number(v) <= hi) c[k] = Number(v);
      else bad.push([`cont_${k}`, `Reklamla devam "${cn[k]}" ${lo}–${hi} arası olmalı`]);
    }
    cont = c;
    const run = String(form.get('run') ?? '').trim();
    const [lo, hi] = HELP_LIMITS.run;
    if (!/^\d{1,3}$/.test(run) || Number(run) < lo || Number(run) > hi) bad.push(['run', `Yardım paketi "Kaçıncı denemede" ${lo}–${hi} arası olmalı`]);
    help = { on: form.get('help_on') !== '0', run: Number(run) };
  }
  if (bad.length) return `/ads?bad=${bad.map((b) => b[0]).join(',')}&kind=err&msg=${encodeURIComponent(`Kaydedilmedi: ${bad.map((b) => b[1]).join(', ')}.`)}`;
  await saveAds(db, { ...rules, cont });
  if (help) {
    await db.query(
      "INSERT INTO app_settings (key, value, updated) VALUES ('help', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated",
      [JSON.stringify(help), Math.floor(Date.now() / 1000)],
    );
    helpCache = null;
  }
  return `/ads?kind=ok&msg=${encodeURIComponent('Kaydedildi. Oyuncular bir sonraki açılışta alır.')}`;
}
