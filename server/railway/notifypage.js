// Notification settings ("Bildirimler"): local notifications the game schedules on the phone
// itself (no push server): "daily gift is ready" (with its 1.2 wording for players who have the daily
// puzzle), "we miss you" and (1.2) the evening streak reminder. Sent with /levels.json as
// {notify: {...}} only when switched on; the game (1.1 and later) asks for permission after the
// first daily gift and reports "notify" events ({k, act: "perm" | "deny" | "open"}).
import { LANG_TR, LANGS, NEW_LANGS } from './editor.js';
import { badge, esc, flashOf, fmt, header, helpBox, numField, page, saveBar, setCard, settingRow, since, toggle } from './ui.js';

const DEFAULTS = {
  // On unless switched off in the panel (an emergency stop): nothing reaches a player who has not
  // allowed notifications, and versions before 1.1 ignore the setting.
  on: true,
  daily: {
    on: true, hour: 19,
    texts: {
      tr: 'Günlük hediyen hazır 🎁', en: 'Your daily gift is ready 🎁', de: 'Dein tägliches Geschenk ist bereit 🎁',
      es: 'Tu regalo diario está listo 🎁', fr: 'Ton cadeau du jour est prêt 🎁', it: 'Il tuo regalo giornaliero è pronto 🎁',
      pt: 'Seu presente diário está pronto 🎁', ru: 'Ежедневный подарок ждёт тебя 🎁', ja: '今日のプレゼントが届いています 🎁',
      ko: '오늘의 선물이 준비됐어요 🎁', zh: '你的每日礼物已准备好 🎁',
      // Machine-translated (worldwide launch, January 2027): marked in the panel until saved by a person.
      'zh-Hant': '你的每日禮物已準備好 🎁', id: 'Hadiah harianmu sudah siap 🎁', pl: 'Twój codzienny prezent jest gotowy 🎁',
      nl: 'Je dagelijkse cadeau staat klaar 🎁', ar: 'هديتك اليومية جاهزة 🎁',
    },
  },
  missed: {
    on: true, days: [3, 7], hour: 19,
    texts: {
      tr: 'Valizler seni bekliyor! 🧳', en: 'The suitcases are waiting for you! 🧳', de: 'Die Koffer warten auf dich! 🧳',
      es: '¡Las maletas te esperan! 🧳', fr: "Les valises t'attendent ! 🧳", it: 'Le valigie ti aspettano! 🧳',
      pt: 'As malas estão esperando por você! 🧳', ru: 'Чемоданы ждут тебя! 🧳', ja: 'スーツケースが待っています！🧳',
      ko: '여행가방들이 기다리고 있어요! 🧳', zh: '行李箱在等你！🧳',
      'zh-Hant': '行李箱在等你！🧳', id: 'Koper-koper menunggumu! 🧳', pl: 'Walizki na ciebie czekają! 🧳',
      nl: 'De koffers wachten op je! 🧳', ar: 'الحقائب بانتظارك! 🧳',
    },
  },
  // 1.2: the daily notification's wording for a player whose daily puzzle is open (same hour and switch).
  puzzle: {
    texts: {
      tr: 'Günün bulmacası hazır 🧩 Hediyen de seni bekliyor', en: "Today's puzzle is ready 🧩 Your gift is waiting too",
      de: 'Das Tagesrätsel ist da 🧩 Dein Geschenk wartet auch', es: 'El puzle del día está listo 🧩 Tu regalo también te espera',
      fr: "Le puzzle du jour est prêt 🧩 Ton cadeau t'attend aussi", it: 'Il puzzle del giorno è pronto 🧩 Ti aspetta anche il regalo',
      pt: 'O quebra-cabeça do dia está pronto 🧩 Seu presente também te espera', ru: 'Головоломка дня готова 🧩 Подарок тоже ждёт тебя',
      ja: '今日のパズルができました 🧩 プレゼントも届いています', ko: '오늘의 퍼즐이 준비됐어요 🧩 선물도 기다리고 있어요',
      zh: '今日谜题已就绪 🧩 你的礼物也在等你',
      'zh-Hant': '今日謎題已就緒 🧩 你的禮物也在等你', id: 'Teka-teki hari ini sudah siap 🧩 Hadiahmu juga menunggu',
      pl: 'Łamigłówka dnia jest gotowa 🧩 Prezent też na ciebie czeka', nl: 'De puzzel van de dag staat klaar 🧩 Je cadeau wacht ook',
      ar: 'لغز اليوم جاهز 🧩 وهديتك بانتظارك أيضًا',
    },
  },
  // 1.2: evening streak reminder, to a player with a streak of at least `min` days who has not won a level today.
  // {n} is the streak's days.
  streak: {
    on: true, hour: 20, min: 2,
    texts: {
      tr: '{n} günlük serin bitmek üzere 🔥 Bugün 1 bölüm kazan', en: 'Your {n}-day streak is about to end 🔥 Win 1 level today',
      de: 'Deine {n}-Tage-Serie endet bald 🔥 Gewinne heute 1 Level', es: 'Tu racha de {n} días está por terminar 🔥 Gana 1 nivel hoy',
      fr: "Ta série de {n} jours va s'arrêter 🔥 Gagne 1 niveau aujourd'hui", it: 'La tua serie di {n} giorni sta per finire 🔥 Vinci 1 livello oggi',
      pt: 'Sua sequência de {n} dias está acabando 🔥 Vença 1 fase hoje', ru: 'Серия дней подряд: {n}, скоро прервётся 🔥 Пройди сегодня 1 уровень',
      ja: '{n}日連続記録が途切れそう 🔥 今日1ステージクリアしよう', ko: '{n}일 연속 기록이 곧 끊겨요 🔥 오늘 1판만 이겨요',
      zh: '你已连续{n}天，即将中断 🔥 今天通过一关吧',
      'zh-Hant': '你已連續{n}天，即將中斷 🔥 今天通過一關吧', id: 'Rentetan {n} harimu hampir berakhir 🔥 Menangkan 1 level hari ini',
      pl: 'Twoja seria dni z rzędu ({n}) zaraz się skończy 🔥 Wygraj dziś 1 poziom', nl: 'Je reeks van {n} dagen loopt bijna af 🔥 Win vandaag 1 level',
      ar: 'سلسلتك اليومية ({n}) على وشك الانتهاء 🔥 اربح مستوى واحدًا اليوم',
    },
  },
};
const STREAK_MIN = [1, 30];

function clean(v) {
  const o = v && typeof v === 'object' ? v : {};
  const hour = (h, d) => (Number.isInteger(h) && h >= 6 && h <= 22 ? h : d);
  const texts = (t, d) => Object.fromEntries(LANGS.map((l) => [l, typeof t?.[l] === 'string' && t[l].trim() ? t[l].trim().slice(0, 120) : d[l]]));
  const days = Array.isArray(o.missed?.days) ? o.missed.days.filter((x) => Number.isInteger(x) && x >= 1 && x <= 30).slice(0, 3).sort((a, b) => a - b) : DEFAULTS.missed.days;
  return {
    on: typeof o.on === 'boolean' ? o.on : DEFAULTS.on,
    daily: { on: o.daily?.on !== false, hour: hour(o.daily?.hour, DEFAULTS.daily.hour), texts: texts(o.daily?.texts, DEFAULTS.daily.texts) },
    missed: { on: o.missed?.on !== false, days: days.length ? days : DEFAULTS.missed.days, hour: hour(o.missed?.hour, DEFAULTS.missed.hour), texts: texts(o.missed?.texts, DEFAULTS.missed.texts) },
    puzzle: { texts: texts(o.puzzle?.texts, DEFAULTS.puzzle.texts) },
    streak: {
      on: o.streak?.on !== false,
      hour: hour(o.streak?.hour, DEFAULTS.streak.hour),
      min: Number.isInteger(o.streak?.min) && o.streak.min >= STREAK_MIN[0] && o.streak.min <= STREAK_MIN[1] ? o.streak.min : DEFAULTS.streak.min,
      texts: texts(o.streak?.texts, DEFAULTS.streak.texts),
    },
  };
}

let cache = null;
export async function notifyRules(db) {
  if (cache) return cache;
  const r = await db.query("SELECT value, updated FROM app_settings WHERE key = 'notify'");
  cache = { ...clean(r.rows[0]?.value), updated: r.rows[0] ? Number(r.rows[0].updated) : 0 };
  return cache;
}

/** What the game gets: nothing while switched off (the game then cancels anything it scheduled). */
export async function notifyForGame(db) {
  const n = await notifyRules(db);
  if (!n.on) return { on: false };
  return {
    on: true,
    daily: n.daily.on ? { hour: n.daily.hour, texts: n.daily.texts } : undefined,
    missed: n.missed.on ? { days: n.missed.days, hour: n.missed.hour, texts: n.missed.texts } : undefined,
    // 1.2 (docs/panel/seri-ve-bulmaca.md): older versions ignore these.
    puzzle: { texts: n.puzzle.texts },
    streak: { on: n.streak.on, hour: n.streak.hour, min: n.streak.min, texts: n.streak.texts },
  };
}

const hours = (sel) => Array.from({ length: 17 }, (_, i) => i + 6).map((h) => `<option value="${h}" ${h === sel ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('');
// A new language still showing its machine-translated default is marked "otomatik çeviri".
const autoMark = (k, l, v) => (NEW_LANGS.includes(l) && v === DEFAULTS[k]?.texts?.[l] ? ' <span class="tag yellow" style="font-size:10px;padding:0 5px" title="Otomatik çeviri (varsayılan metin): bir kişi kontrol edip değiştirince bu etiket kalkar.">otomatik çeviri</span>' : '');
const textTable = (k, texts) => `<details><summary class="small">Metinler (${LANGS.length} dil)</summary><div class="langgrid">${LANGS.map((l) => `<label>${LANG_TR[l]}${autoMark(k, l, texts[l])}<input name="${k}_${l}" value="${esc(texts[l])}" maxlength="${TEXT_MAX}" dir="auto" required></label>`).join('')}</div></details>`;

export async function notifyPage(db, url) {
  const n = await notifyRules(db);
  const st = (await db.query(`SELECT data->>'k' AS k, data->>'act' AS act, COUNT(DISTINCT pid) AS players FROM events WHERE name = 'notify' GROUP BY 1, 2`)).rows;
  const count = (k, act) => Number(st.find((r) => (k === null || r.k === k) && r.act === act)?.players ?? 0);
  const perm = st.filter((r) => r.act === 'perm').reduce((t, r) => t + Number(r.players), 0);
  const deny = st.filter((r) => r.act === 'deny').reduce((t, r) => t + Number(r.players), 0);
  const hourSel = (name, h) => `<select name="${name}">${hours(h)}</select>`;
  const dayMax = Math.max(14, ...n.missed.days);
  const dayPick = `<input type="hidden" name="missed_days" value="${esc(n.missed.days.join(', '))}" data-days>
    <div class="daypick" role="group" aria-label="Kaçıncı gün">${Array.from({ length: dayMax }, (_, i) => i + 1).map((d) => `<label><input type="checkbox" value="${d}" form="nodays" ${n.missed.days.includes(d) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div>`;
  const sample = Math.max(n.streak.min, 5);
  const body = `<style>
.daypick{display:flex;flex-wrap:wrap;gap:6px}.daypick label{cursor:pointer}.daypick input{position:absolute;opacity:0;pointer-events:none}
.daypick span{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9px;border:1px solid var(--line2);background:var(--raised);font-weight:700;font-variant-numeric:tabular-nums}
.daypick input:checked+span{background:var(--yellow);border-color:var(--yellow);color:#14181F}.daypick input:focus-visible+span{outline:2px solid var(--yellow);outline-offset:2px}
.daypick input:disabled+span{opacity:.35;cursor:not-allowed}
</style>${header('Bildirimler', 'Telefonun kendisinin gösterdiği yerel bildirimler. Saatler oyuncunun kendi saatine göre.')}
    <div class="settings-grid">
      <form method="post" action="/notify/save" id="nform" data-savebar>
        ${setCard('Bildirimler', settingRow({ label: 'Durum', help: 'Kapalıyken oyun hiç bildirim kurmaz, kurduklarını da siler. Acil durdurma için.', def: 'Varsayılan Açık', control: toggle('on', n.on), changed: !n.on }))}
        ${setCard('Günlük hediye hazır', `${settingRow({ label: 'Durum', help: 'O gün oyunu açmadıysa, seçilen saatte günde bir kez.', control: toggle('daily_on', n.daily.on), dimWhen: 'on=0' })}
          ${settingRow({ label: 'Saat', control: hourSel('daily_hour', n.daily.hour), dimWhen: 'daily_on=0' })}
          ${settingRow({ label: 'Metinler', wide: true, control: textTable('daily', n.daily.texts) })}`)}
        ${setCard('Seni özledik', `${settingRow({ label: 'Durum', help: 'Oyunu şu kadar gündür açmayana, her gün için bir kez; sonra durur.', control: toggle('missed_on', n.missed.on), dimWhen: 'on=0' })}
          ${settingRow({ label: 'Kaçıncı gün', help: 'En çok 3 gün seç.', wide: true, control: dayPick, dimWhen: 'missed_on=0' })}
          ${settingRow({ label: 'Saat', control: hourSel('missed_hour', n.missed.hour), dimWhen: 'missed_on=0' })}
          ${settingRow({ label: 'Metinler', wide: true, control: textTable('missed', n.missed.texts) })}`)}
        ${setCard('Günün bulmacası hazır', `<p class="lead">Günlük hediye bildiriminin yerine, oyuncunun bulmacası açıksa bu metin gider (aynı saat, aynı açma ve kapama). Bulmacası açılmamış oyuncu günlük hediye metnini alır.</p>
          ${settingRow({ label: 'Metinler', wide: true, control: textTable('puzzle', n.puzzle.texts) })}`, { badge: since('1.2') })}
        ${setCard('Seri hatırlatması', `${settingRow({ label: 'Durum', help: 'Akşam, serisi en az bu kadar gün olan ve o gün bölüm kazanmamış oyuncuya bir kez.', control: toggle('streak_on', n.streak.on), dimWhen: 'on=0' })}
          ${settingRow({ label: 'En az seri', def: `${STREAK_MIN[0]}–${STREAK_MIN[1]} arası`, control: numField({ name: 'streak_min', value: n.streak.min, unit: 'gün', min: STREAK_MIN[0], max: STREAK_MIN[1], step: 1, required: true }), dimWhen: 'streak_on=0' })}
          ${settingRow({ label: 'Saat', control: hourSel('streak_hour', n.streak.hour), dimWhen: 'streak_on=0' })}
          ${settingRow({ label: 'Metinler', help: 'Metinde <b>{n}</b> yazan yere oyuncunun serisi gelir: örneğin “<b>{n}</b> günlük serin bitmesin” oyuncuda “<b>5</b> günlük serin bitmesin” olur. Her dilde {n} bulunmalı.', wide: true, control: textTable('streak', n.streak.texts) })}`, { badge: since('1.2') })}
        ${saveBar({ note: n.updated ? `Son değişiklik: ${fmt.dateTime(n.updated)}` : 'Henüz kaydedilmedi; varsayılanlar gösteriliyor.' })}
      </form>
      <div class="side-stack">
        <div class="panel"><div class="card-h"><h2>Şu an oyunda</h2>${n.on ? badge('green', 'açık') : badge('', 'kapalı')}</div>
          <div class="notif-preview"><div class="np"><i></i><div><b>Tug &amp; Tag</b><span>${esc(n.daily.texts.tr)}</span></div><small>${n.daily.on ? `${String(n.daily.hour).padStart(2, '0')}:00` : 'kapalı'}</small></div>
            <div class="np"><i></i><div><b>Tug &amp; Tag</b><span>${esc(n.missed.texts.tr)}</span></div><small>${n.missed.on ? `${n.missed.days.join('. ve ')}. gün` : 'kapalı'}</small></div>
            <div class="np"><i></i><div><b>Tug &amp; Tag</b><span>${esc(n.puzzle.texts.tr)}</span></div><small>${String(n.daily.hour).padStart(2, '0')}:00 · bulmaca açıksa</small></div>
            <div class="np"><i></i><div><b>Tug &amp; Tag</b><span>${esc(n.streak.texts.tr.replaceAll('{n}', String(sample)))}</span></div><small>${n.streak.on ? `${String(n.streak.hour).padStart(2, '0')}:00 · seri en az ${n.streak.min} gün` : 'kapalı'}</small></div></div></div>
        <div class="panel"><div class="card-h"><h2>Oyuncular</h2></div><div class="cards mini">
          <div class="card"><span>İzin verdi</span><b>${fmt.num(perm)}</b></div><div class="card"><span>Reddetti</span><b>${fmt.num(deny)}</b></div>
          <div class="card"><span>Bildirimden açtı</span><b>${fmt.num(count('daily', 'open') + count('missed', 'open') + count('streak', 'open'))}</b></div></div>
          <p class="muted small" style="margin:10px 0 0">Oyunun 1.1.0 ve sonraki sürümleri. İzin, oyuncu ilk günlük hediyesini alınca sorulur.</p></div>
        ${helpBox(['İlk 2 hafta kapalı tutup bildirimsiz geri dönüşü (1. ve 7. gün dönen) ölçmek, sonra açıp farka bakmak iyi bir yol.', 'Günde birden fazla bildirim oyuncuyu bildirimleri kapatmaya iter.'])}
      </div>
    </div>
    <script>(function(){var h=document.querySelector('[data-days]');if(!h)return;var box=document.querySelector('.daypick'),cs=box.querySelectorAll('input');
      function sync(){var on=[].filter.call(cs,function(c){return c.checked}).map(function(c){return c.value});h.value=on.join(', ');cs.forEach(function(c){c.disabled=!c.checked&&on.length>=3});h.dispatchEvent(new Event('input',{bubbles:true}))}
      box.addEventListener('change',sync);cs.forEach(function(c){c.disabled=!c.checked&&[].filter.call(cs,function(x){return x.checked}).length>=3});
      h.form.addEventListener('reset',function(){setTimeout(function(){var v=h.value.split(/[,\\s]+/);cs.forEach(function(c){c.checked=v.indexOf(c.value)>=0});cs.forEach(function(c){c.disabled=!c.checked&&v.filter(Boolean).length>=3})},0)})})();</script>`;
  return page('/notify', 'Bildirimler', body, flashOf(url));
}

/** Longest notification text the panel saves: the game cuts at 160 (src/services/panel.ts), 120 stays whole. */
const TEXT_MAX = 120;
const TEXT_PARTS = [['daily', 'Günlük hediye'], ['missed', 'Seni özledik'], ['puzzle', 'Günün bulmacası'], ['streak', 'Seri hatırlatması']];

export async function notifyAction(db, path, f) {
  if (path !== '/notify/save') return null;
  const texts = (k) => Object.fromEntries(LANGS.map((l) => [l, String(f.get(`${k}_${l}`) ?? '').trim()]));
  const dayParts = String(f.get('missed_days') ?? '').split(/[,\s]+/).filter(Boolean);
  const days = dayParts.map(Number).filter((x) => Number.isInteger(x) && x >= 1 && x <= 30);
  const bad = [];
  if (!dayParts.length || days.length !== dayParts.length || days.length > 3) bad.push(['missed_days', '"Seni özledik" günleri 1–30 arası, en çok 3 gün olmalı']);
  const minS = String(f.get('streak_min') ?? '').trim();
  if (!/^\d{1,2}$/.test(minS) || Number(minS) < STREAK_MIN[0] || Number(minS) > STREAK_MIN[1]) bad.push(['streak_min', `Seri hatırlatmasında "En az seri" ${STREAK_MIN[0]}–${STREAK_MIN[1]} arası olmalı`]);
  for (const [k, l] of [['daily_hour', 'Günlük hediye saati'], ['missed_hour', '"Seni özledik" saati'], ['streak_hour', 'Seri hatırlatması saati']]) {
    const h = Number(f.get(k));
    if (!Number.isInteger(h) || h < 6 || h > 22) bad.push([k, `${l} 06:00–22:00 arası olmalı`]);
  }
  // Texts: none empty, none over TEXT_MAX; each part's bad languages named in one line.
  for (const [k, l] of TEXT_PARTS) {
    const t = texts(k);
    const empty = LANGS.filter((x) => !t[x]);
    const long = LANGS.filter((x) => t[x] && t[x].length > TEXT_MAX);
    if (empty.length) bad.push(...empty.map((x, i) => [`${k}_${x}`, i ? null : `"${l}" metni boş: ${empty.map((y) => LANG_TR[y]).join(', ')}`]));
    if (long.length) bad.push(...long.map((x, i) => [`${k}_${x}`, i ? null : `"${l}" metni en çok ${TEXT_MAX} karakter olmalı: ${long.map((y) => `${LANG_TR[y]} (${t[y].length})`).join(', ')}`]));
    // Only the streak text has a placeholder: the game puts the streak's days in place of {n} (src/core/notifyPlan.ts).
    const ph = k === 'streak'
      ? LANGS.filter((x) => t[x] && !t[x].includes('{n}'))
      : LANGS.filter((x) => /\{[^}]*\}/.test(t[x]));
    if (ph.length) bad.push(...ph.map((x, i) => [`${k}_${x}`, i ? null : k === 'streak'
      ? `"${l}" metninde {n} (seri günü) olmalı: ${ph.map((y) => LANG_TR[y]).join(', ')}`
      : `"${l}" metninde yer tutucu kullanılmaz, {…} oyuncuya olduğu gibi görünür: ${ph.map((y) => LANG_TR[y]).join(', ')}`]));
  }
  if (bad.length) return `/notify?bad=${bad.map((b) => b[0]).join(',')}&msg=${encodeURIComponent(`Kaydedilmedi: ${bad.map((b) => b[1]).filter(Boolean).join('; ')}.`)}`;
  const value = clean({
    on: f.get('on') === '1',
    daily: { on: f.get('daily_on') !== '0', hour: Number(f.get('daily_hour')), texts: texts('daily') },
    missed: { on: f.get('missed_on') !== '0', days, hour: Number(f.get('missed_hour')), texts: texts('missed') },
    puzzle: { texts: texts('puzzle') },
    streak: { on: f.get('streak_on') !== '0', hour: Number(f.get('streak_hour')), min: Number(f.get('streak_min')), texts: texts('streak') },
  });
  await db.query("INSERT INTO app_settings (key, value, updated) VALUES ('notify', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated",
    [JSON.stringify(value), Math.floor(Date.now() / 1000)]);
  cache = null;
  return `/notify?msg=${encodeURIComponent(value.on ? 'Kaydedildi: bildirimler açık. Oyuncular bir sonraki açılışta alır.' : 'Kaydedildi: bildirimler kapalı.')}`;
}
