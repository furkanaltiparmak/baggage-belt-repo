// Bots page: the test players that judge level difficulty (core/bots.ts), their dock and belt
// limits, how they did on the reference test (bots-reference.json: 100 shipped levels, 25 per
// tier, under nine dock / belt settings) and, once players have played levels the panel made, how
// close each bot comes to real players.
import { readFileSync } from 'node:fs';
import { BOTS } from './core/bots.ts';
import { badge, esc, header, more, page } from './ui.js';
import { botName } from './terms.js';

const REF = JSON.parse(readFileSync(new URL('./bots-reference.json', import.meta.url), 'utf8'));
const TIERS = [['easy', 'Kolay'], ['normal', 'Normal'], ['hard', 'Zor'], ['super', 'Çok zor']];
/** Tier targets at ×1 (core/generator.ts TARGET), in %. */
const TARGET = { easy: [65, 80], normal: [45, 60], hard: [25, 38], super: [10, 18] };

export const BOTS_SCHEMA = `
CREATE TABLE IF NOT EXISTS level_meta (
  lv INTEGER PRIMARY KEY,
  bot TEXT,                -- judge the level was made with
  bots JSONB,              -- {"b0": 12.5, "b3": 40, "h10": 72} win %, measured when it was made
  version INTEGER,         -- release that published it
  created BIGINT NOT NULL
);`;

/** Store each published draft's bot results, so they can be compared with real players later. */
export async function saveMeta(client, drafts, version) {
  for (const d of drafts) {
    if (!d.packed || !d.info?.bots) continue;
    await client.query(`INSERT INTO level_meta (lv, bot, bots, version, created) VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (lv) DO UPDATE SET bot = EXCLUDED.bot, bots = EXCLUDED.bots, version = EXCLUDED.version, created = EXCLUDED.created`,
    [d.lv, d.info.bot ?? null, JSON.stringify(d.info.bots), version, Math.floor(Date.now() / 1000)]);
  }
}

const settingFits = (bot, s) => {
  const docks = s.id === 'd5' ? 5 : s.id.startsWith('d3') ? 3 : 4;
  const belt = s.id === 'base' || s.id === 'd5' ? null : Number(s.id.replace(/^d3/, '').slice(1));
  const dOk = docks >= bot.docks[0] && docks <= bot.docks[1];
  const bOk = belt === null ? bot.belt[1] >= 9 : belt >= bot.belt[0] && belt <= bot.belt[1];
  return dOk && bOk;
};

const cell = (v, t) => {
  if (v === null || v === undefined) return '<td class="muted">–</td>';
  const [lo, hi] = TARGET[t];
  const cls = v >= lo && v <= hi ? 'hit' : '';
  return `<td class="${cls}">%${v}</td>`;
};

export async function botsPage(db) {
  const real = await db.query(`WITH first AS (
      SELECT lv, COUNT(*) AS tries, COUNT(*) FILTER (WHERE res = 'win' AND COALESCE((data->>'cont')::int, 0) = 0
        AND COALESCE((data->>'crane')::int, 0) + COALESCE((data->>'sorter')::int, 0) + COALESCE((data->>'dock')::int, 0) = 0) AS wins
      FROM events WHERE name = 'level_end' AND try = 1 GROUP BY lv)
    SELECT m.lv, m.bot, m.bots, f.tries, ROUND(100.0 * f.wins / NULLIF(f.tries, 0), 1) AS real
    FROM level_meta m JOIN first f USING (lv) WHERE f.tries >= 20 ORDER BY m.lv`);
  const cards = BOTS.map((b) => {
    const home = REF.settings.filter((s) => settingFits(b, s));
    const ms = home.length ? Math.round(home.reduce((a, s) => a + s.bots[b.id].ms, 0) / home.length) : null;
    const rows = REF.settings.map((s) => `<tr class="${settingFits(b, s) ? 'home' : 'off'}"><td>${esc(s.label)}</td>${TIERS.map(([t]) => cell(s.bots[b.id][t], t)).join('')}</tr>`).join('');
    return `<div class="panel bot"><div class="bot-info">
      <div class="card-h"><h2>${esc(botName(b.id))}</h2>${badge('yellow', b.id === 'b0' ? 'bugünkü bölümler' : b.id === 'b3' ? 'dikkatli oyuncu' : 'iyi oyuncu')}</div>
      <p class="about">${esc(b.about)}</p>
      <div class="cards mini">
        <div class="card"><span>Rampa</span><b>${b.docks[0] === b.docks[1] ? b.docks[0] : `${b.docks[0]}–${b.docks[1]}`}</b></div>
        <div class="card"><span>Bant yeri</span><b>${b.belt[0]}–${b.belt[1]}</b></div>
        <div class="card"><span>Bir oyun</span><b>${ms === null ? '–' : ms < 20 ? 'anlık' : `${(ms / 1000).toFixed(1)} sn`}</b></div>
      </div></div>
      <div class="bot-ref">${more('Referans testi tablosu', `<div class="scroll flat cardable"><table class="ref"><thead><tr><th>Ayar</th>${TIERS.map(([, l]) => `<th>${l}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`)}</div></div>`;
  }).join('');

  let realHtml;
  if (!real.rows.length) {
    realHtml = '<p class="muted">Henüz yok. Panelde botla üretilip yayınlanan bölümler en az 20 kez ilk denemede oynanınca burada her botun gerçek oyunculara ne kadar yakın olduğu görünür.</p>';
  } else {
    const diff = { b0: [], b3: [], h10: [] };
    for (const r of real.rows) for (const id of Object.keys(diff)) if (r.bots?.[id] !== undefined) diff[id].push(Math.abs(Number(r.bots[id]) - Number(r.real)));
    const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
    const closest = Object.entries(diff).filter(([, a]) => a.length).sort((x, y) => avg(x[1]) - avg(y[1]))[0]?.[0];
    realHtml = `<div class="cards mini">${BOTS.map((b) => `<div class="card"><span>${esc(botName(b.id))}: ortalama fark</span><b>${avg(diff[b.id]) === null ? '–' : `${avg(diff[b.id])} puan`}</b></div>`).join('')}</div>
      <p class="muted small">${real.rows.length} bölüm. Oyunculara en yakın bot: <b>${closest ? esc(botName(closest)) : '–'}</b>. Gerçek oran: ilk denemede yardımsız kazananlar.</p>
      <div class="scroll cardable"><table><thead><tr><th>Bölüm</th><th>Üreten bot</th><th>Oyuncu (ilk deneme)</th>${BOTS.map((b) => `<th>${esc(botName(b.id))}</th>`).join('')}<th>Deneme</th></tr></thead><tbody>
      ${real.rows.map((r) => `<tr><td><a href="/editor?lv=${r.lv}">${r.lv}</a></td><td>${r.bot ? esc(botName(r.bot)) : '–'}</td><td><b>%${esc(r.real)}</b></td>${BOTS.map((b) => `<td>${r.bots?.[b.id] === undefined ? '–' : `%${esc(r.bots[b.id])}`}</td>`).join('')}<td>${esc(r.tries)}</td></tr>`).join('')}</tbody></table></div>`;
  }

  const body = `${header('Botlar', 'Bölüm zorluğunu ölçen test oyuncuları. Şehir ve bölüm üretirken hangisinin hakem olacağını seçersin; motor o botun rampa ve bant sınırlarının dışına çıkmaz.')}
    <div class="bots-grid">${cards}</div>
    <p class="muted small" style="margin-top:10px">Referans tablolarında koyu satırlar botun sınırları içindeki ayarlar; yeşil oranlar o bölüm türünün ×1 hedef aralığında. Rampa ve bant azaldıkça bölüm zorlaşır.</p>
    <h2>Gerçek oyuncularla karşılaştırma</h2>${realHtml}
    <h2>Bilmen gerekenler</h2><div class="panel"><ul class="notes">
      <li><b>Hedef oranlar (×1):</b> kolay %65–80, normal %45–60, zor %25–38, çok zor %10–18. Seçtiğin bot bu oranlarla kazanacak şekilde üretilir; çarpan bunu zorlaştırır ya da kolaylaştırır.</li>
      <li><b>Referans testi:</b> ${REF.levels} bölüm (her türden ${REF.perTier}), ${REF.date}. Bölümler bugünkü motorla ${esc(botName('b0'))} bota göre yapılmıştı; rampa ve bant değiştirilerek denendi.</li>
      <li>Aynı zorluk farklı botlarla farklı görünür: ${esc(botName('h10'))} bot için yapılmış bir bölümü ${esc(botName('b0'))} bot neredeyse hiç geçemez. Bu yüzden her bölümde üç botun sonucu birlikte gösterilir.</li></ul></div>`;
  return page('/bots', 'Botlar', body);
}
