// Zorluk haritası: every ten-level group of every planned city on one difficulty scale, in play
// order, so the waves between cities can be seen and kept within bounds.
//
// The scale: difficulty = 100 − the mean win rate of the three test bots (B0, B3, H10) on a level.
// A weak judge with a high multiplier and a strong judge with a low one land on the same line.
//   - groups whose levels were made in the panel: measured from the levels themselves (the draft
//     if there is one, else the published level's numbers);
//   - other groups: estimated from the city plan (judge × multiplier) with difficulty-scale.json,
//     measured once on this computer by tools/calibrate-difficulty.js.
// Steps 1–10 cut that scale into named bands; a jump of STEP_WARN or more between two groups in a
// row is flagged (waves are wanted, cliffs are not).
import { readFileSync } from 'node:fs';
import { BOTS } from './core/bots.ts';
import { tierFor } from './core/tier.ts';
import { PRESETS, presetsFor, TIER_KEYS } from './difficulty.js';
import { active } from './editor.js';
import { loadPlan } from './citiespage.js';
import { attention, badge, esc, flashOf, header, more, page } from './ui.js';
import { botName, STATE } from './terms.js';

/** Upper edge of each step on the difficulty scale (step 10 has no upper edge). */
// Cut where the measured settings fall (difficulty-scale.json, 2026-12-13): B0 ×0.5–0.9 · B0 ×1–1.1 ·
// B0 ×1.2–1.3 · B0 ×1.5 · B3 ×0.5–0.6 · B3 ×0.7–0.8 · B3 ×0.9–1 · B3 ×1.1–1.2 · B3 ×1.3 ·
// B3 ×1.5 and H10 ×1.2 and up. Nothing measured falls between B0 ×1.5 (33) and B3 ×0.5 (42).
export const STEPS = [
  [17, 'Çok rahat'], [24, 'Rahat'], [30, 'Kolay'], [38, 'Hafif'], [47, 'Orta'],
  [53, 'Orta-zor'], [60, 'Zorlu'], [67, 'Zor'], [76, 'Çok zor'], [Infinity, 'Tepe'],
];
const STEP_WARN = 4;
const BUNDLED = 100;

export const stepOf = (d) => STEPS.findIndex(([hi]) => d < hi) + 1;
const stepName = (s) => STEPS[s - 1]?.[1] ?? '–';

let scaleCache;
function loadScale() {
  if (scaleCache !== undefined) return scaleCache;
  try { scaleCache = JSON.parse(readFileSync(new URL('./difficulty-scale.json', import.meta.url), 'utf8')); } catch { scaleCache = null; }
  return scaleCache;
}

/** Scale difficulty of judge × multiplier, interpolated between the measured multipliers. */
function scaleD(scale, bot, mult) {
  const pts = PRESETS.map((m) => [m, scale?.scale?.[`${bot}|${m}`]?.d]).filter(([, d]) => d !== undefined);
  if (!pts.length) return null;
  if (mult <= pts[0][0]) return pts[0][1];
  if (mult >= pts.at(-1)[0]) return pts.at(-1)[1];
  for (let i = 1; i < pts.length; i++) {
    const [m1, d1] = pts[i - 1], [m2, d2] = pts[i];
    if (mult <= m2) return d1 + ((d2 - d1) * (mult - m1)) / (m2 - m1);
  }
  return pts.at(-1)[1];
}

/** Estimated difficulty of a group from its judge and per-tier multipliers. */
function estimate(scale, g, a, b) {
  let sum = 0, n = 0;
  for (let lv = a; lv <= b; lv++) {
    const d = scaleD(scale, g.bot, g.mult?.[tierFor(lv)] ?? 1);
    if (d === null) return null;
    sum += d;
    n++;
  }
  return n ? sum / n : null;
}

const multText = (g) => {
  const v = TIER_KEYS.map((t) => g.mult?.[t] ?? 1);
  return v.every((x) => x === v[0]) ? `×${v[0]}` : `×${Math.min(...v)}–${Math.max(...v)}`;
};
const r1 = (x) => Math.round(x * 10) / 10;

export async function difficultyPage(db, url) {
  const [a, plan] = await Promise.all([active(db), loadPlan(db)]);
  const [drafts, meta] = await Promise.all([
    db.query("SELECT lv, info->'bots' AS bots FROM level_drafts WHERE info ? 'bots'"),
    db.query('SELECT lv, bots FROM level_meta WHERE bots IS NOT NULL'),
  ]);
  const scale = loadScale();
  const draftBots = new Map(drafts.rows.map((r) => [r.lv, r.bots]));
  const liveBots = new Map(meta.rows.filter((r) => a.levels[String(r.lv)]).map((r) => [r.lv, r.bots]));
  const levelD = (b) => (b && [b.b0, b.b3, b.h10].every((x) => typeof x === 'number') ? 100 - (b.b0 + b.b3 + b.h10) / 3 : null);

  // Every ten-level group in play order.
  const groups = [];
  for (const c of plan) {
    c.groups.forEach((g, gi) => {
      const lo = c.start + gi * 10, hi = Math.min(c.end, lo + 9);
      const ds = [];
      let fromDraft = 0;
      for (let lv = lo; lv <= hi; lv++) {
        const db_ = draftBots.get(lv);
        const d = levelD(db_ ?? liveBots.get(lv));
        if (d !== null) { ds.push(d); if (db_) fromDraft++; }
      }
      const measured = ds.length >= Math.ceil((hi - lo + 1) / 2);
      const est = estimate(scale, g, lo, hi);
      const d = measured ? ds.reduce((s, x) => s + x, 0) / ds.length : est;
      const state = hi <= a.open ? 'open' : lo > a.open && fromDraft ? 'draft' : Array.from({ length: hi - lo + 1 }, (_, k) => lo + k).every((n) => a.levels[String(n)] || n <= BUNDLED) ? 'pub' : fromDraft ? 'draft' : 'plan';
      groups.push({ c, gi, g, lo, hi, d, step: d === null ? null : stepOf(d), measured, count: ds.length, est, state });
    });
  }
  // Jumps between groups in a row.
  const warns = [];
  for (let i = 1; i < groups.length; i++) {
    const p = groups[i - 1], q = groups[i];
    if (p.step === null || q.step === null) continue;
    const delta = q.step - p.step;
    if (Math.abs(delta) >= STEP_WARN) warns.push({ p, q, delta });
    q.delta = delta;
  }
  const flagged = new Set(warns.map((w) => w.q));

  // ---- chart: one bar per group, cities marked under the bars
  const W = 22, GAP = 4, H = 220, TOP = 14, LEFT = 40, BOTTOM = 54;
  const width = LEFT + groups.length * (W + GAP) + 10;
  const y = (d) => TOP + H - (Math.max(0, Math.min(100, d)) / 100) * H;
  const stepLines = STEPS.slice(0, -1).map(([hi], i) => `<line x1="${LEFT}" x2="${width - 6}" y1="${y(hi)}" y2="${y(hi)}" class="dgrid"/><text x="${LEFT - 6}" y="${(y(hi) + (i ? y(STEPS[i - 1][0]) : y(0))) / 2 + 4}" class="dax">${i + 1}</text>`).join('') + `<text x="${LEFT - 6}" y="${(y(STEPS.at(-2)[0]) + y(100)) / 2 + 4}" class="dax">10</text>`;
  const bars = groups.map((gr, i) => {
    const x = LEFT + i * (W + GAP);
    if (gr.d === null) return `<rect x="${x}" y="${y(100)}" width="${W}" height="${H}" class="dnone"/>`;
    const top = y(gr.d), h = Math.max(2, TOP + H - top);
    const tip = `${gr.c.name} ${gr.lo}–${gr.hi} · ${botName(gr.g.bot)} ${multText(gr.g)} · zorluk ${r1(gr.d)} · basamak ${gr.step} (${stepName(gr.step)}) · ${gr.measured ? `ölçüldü (${gr.count} bölüm)` : 'tahmini'}${gr.delta ? ` · önceki gruba göre ${gr.delta > 0 ? '+' : ''}${gr.delta}` : ''}`;
    return `<g class="dbar ${gr.measured ? '' : 'est'} ${flagged.has(gr) ? 'warn' : ''}" data-tip="${esc(tip)}"><rect x="${x - GAP / 2}" y="${TOP}" width="${W + GAP}" height="${H}" class="dhit"/><path d="M${x},${TOP + H} V${top + 4} q0,-4 4,-4 h${W - 8} q4,0 4,4 V${TOP + H} Z" class="dfill"/>${flagged.has(gr) ? `<text x="${x + W / 2}" y="${top - 6}" class="dwarn">!</text>` : ''}</g>`;
  }).join('');
  let k = 0;
  const cityMarks = plan.map((c) => {
    const n = c.groups.length, x0 = LEFT + k * (W + GAP), x1 = x0 + n * (W + GAP) - GAP;
    k += n;
    return `<line x1="${x0}" x2="${x1}" y1="${TOP + H + 8}" y2="${TOP + H + 8}" class="dcity"/><text x="${(x0 + x1) / 2}" y="${TOP + H + 24}" class="dcname">${esc(c.name.length > 9 && n < 2 ? c.name.slice(0, 8) + '…' : c.name)}</text><text x="${(x0 + x1) / 2}" y="${TOP + H + 40}" class="dcnum">${c.start}–${c.end}</text>`;
  }).join('');
  const chart = `<div class="dchart"><svg width="${width}" height="${TOP + H + BOTTOM}" role="img" aria-label="Her 10'luk grubun zorluğu, oyun sırasıyla">${stepLines}${bars}${cityMarks}</svg><div class="dtip" hidden></div></div>`;

  // ---- per city
  let prevAvg = null;
  const cityRows = plan.map((c) => {
    const gs = groups.filter((x) => x.c.idx === c.idx);
    const st = gs.filter((x) => x.step !== null);
    const avg = st.length ? st.reduce((s, x) => s + x.step, 0) / st.length : null;
    const state = gs.every((x) => x.state === 'open') ? badge('green', STATE.live) : gs.some((x) => x.state === 'open') ? badge('yellow', `kısmen ${STATE.live}`) : gs.every((x) => x.state === 'pub') ? badge('info', STATE.ready) : gs.some((x) => x.state === 'draft') ? badge('yellow', 'taslak') : badge('', 'üretilmedi');
    // One small bar per ten-level group: height = step (1–10), the label on hover.
    const chips = `<div class="dmini">${gs.map((x) => `<i class="${x.measured ? '' : 'est'} ${flagged.has(x) ? 'warn' : ''}" style="height:${x.step ? x.step * 10 : 4}%" title="${x.lo}–${x.hi} · ${esc(botName(x.g.bot))} ${multText(x.g)} · basamak ${x.step ?? '–'} · ${x.measured ? 'ölçüldü' : 'tahmini'}"></i>`).join('')}</div>`;
    // Change against the city before, in steps (the city-to-city wave).
    const diff = avg !== null && prevAvg !== null ? r1(avg - prevAvg) : null;
    if (avg !== null) prevAvg = avg;
    const diffHtml = diff === null ? '<span class="muted">–</span>' : `<b class="${Math.abs(diff) >= STEP_WARN ? 'bad' : ''}">${diff > 0 ? '+' : ''}${diff}</b> <span class="muted small">${diff > 0.4 ? 'daha zor' : diff < -0.4 ? 'daha kolay' : 'benzer'}</span>`;
    return `<tr><td data-label="Durak"><a href="/groups?c=${c.idx}"><b>${esc(c.name)}</b></a><div class="muted small">${c.start}–${c.end}</div></td><td data-label="Durum">${state}</td><td data-label="10'luk gruplar">${chips}</td><td data-label="Ortalama basamak">${avg === null ? '–' : `<b>${r1(avg)}</b> <span class="muted small">${stepName(Math.round(avg))}</span>`}</td><td data-label="Önceki durağa göre">${diffHtml}</td></tr>`;
  }).join('');

  // ---- scale reference
  const scaleRows = BOTS.map((b) => `<tr><td><b>${esc(botName(b.id))}</b></td>${PRESETS.map((m) => {
    const v = scale?.scale?.[`${b.id}|${m}`];
    const off = !presetsFor(b.id).includes(m);
    return v ? `<td class="${off ? 'off' : ''}" title="${esc(botName('b0'))} %${v.b0} · ${esc(botName('b3'))} %${v.b3} · ${esc(botName('h10'))} %${v.h10} (${v.n} bölüm)${off ? ' · panelde sunulmuyor: daha basit bir bot aynı zorluğu veriyor' : ''}"><b>${stepOf(v.d)}</b> <span class="muted small">${r1(v.d)}</span></td>` : '<td class="muted">–</td>';
  }).join('')}</tr>`).join('');

  const measuredN = groups.filter((x) => x.measured).length;
  const warnItems = warns.map((w) => ({
    level: w.q.hi <= a.open ? 'info' : 'red',
    title: `${w.p.c.name} ${w.p.lo}–${w.p.hi} → ${w.q.c.name === w.p.c.name ? '' : `${w.q.c.name} `}${w.q.lo}–${w.q.hi} arasında zorluk birden ${Math.abs(w.delta)} basamak ${w.delta > 0 ? 'artıyor' : 'düşüyor'}`,
    text: w.q.hi <= a.open ? 'Bu bölümler oyunda, değişmez.' : `Basamak ${w.p.step} → ${w.q.step}.`,
    href: w.q.hi <= a.open ? '' : `/groups?c=${w.q.c.idx}`, link: 'Ayarla',
  }));
  const body = `${header('Zorluk haritası', `Her 10 bölümün ne kadar zor olduğu. Çubuk ne kadar yüksekse o kadar zor. Duraklar arası dalga istenir; art arda iki grup arasında ${STEP_WARN} basamak ya da daha büyük fark uyarılır.`)}
    ${warnItems.length ? attention(warnItems, 'Sert geçişler') : ''}
    ${scale ? '' : '<p class="flash">Ölçek dosyası (difficulty-scale.json) yok: üretilmemiş grupların zorluğu tahmin edilemiyor.</p>'}
    <div class="panel">${chart}<p class="dlegend"><span><i class="lg m"></i>Ölçüldü (bölümlerin kendi bot sonuçları)</span><span><i class="lg e"></i>Tahmini (plan ayarından)</span><span><b class="dwarn">!</b> Sert geçiş</span><span class="muted">Soldaki sayılar basamak (1 Çok rahat … 10 Tepe)</span></p></div>
    <div class="cards">${[['10\'luk grup', groups.length], ['Ölçülen', `${measuredN} / ${groups.length}`], ['Sert geçiş', warns.length]].map(([l, v]) => `<div class="card"><span>${l}</span><b>${esc(v)}</b></div>`).join('')}</div>
    <h2>Duraklar</h2>
    <style>.dmini{display:flex;align-items:flex-end;gap:3px;height:34px;min-width:60px}.dmini i{display:block;width:10px;background:var(--yellow);border-radius:3px 3px 1px 1px;min-height:3px}.dmini i.est{background:rgba(255,199,44,.35)}.dmini i.warn{background:var(--red)}</style>
    <div class="scroll cardable"><table><thead><tr><th>Durak</th><th>Durum</th><th>10'luk gruplar</th><th>Ortalama basamak</th><th>Önceki durağa göre</th></tr></thead><tbody>${cityRows}</tbody></table></div>
    ${more('Gelişmiş: basamak cetveli', `<p class="muted small">Her hakem bot ve çarpanın basamağı (küçük sayı: ölçekteki zorluk). Zorluk = 100 − üç botun ortalama kazanma oranı. ${scale ? `Bu bilgisayarda ölçüldü (${esc(scale.made)}, bölüm ${esc(scale.levels)}); üstüne gelince botların kazanma oranları görünür. Soluk hücreler panelde sunulmuyor: aynı zorluğu daha basit bir bot zaten veriyor.` : ''}</p>
    <div class="scroll cardable"><table class="dscale"><thead><tr><th>Hakem</th>${PRESETS.map((m) => `<th>×${m}</th>`).join('')}</tr></thead><tbody>${scaleRows}</tbody></table></div>
    <p class="muted small">Basamaklar: ${STEPS.map(([hi, n], i) => `${i + 1} ${n}${hi < Infinity ? ` (<${hi})` : ''}`).join(' · ')}.</p>`)}
    <script>(function(){var box=document.querySelector('.dchart'),tip=box&&box.querySelector('.dtip');if(!box)return;
      box.querySelectorAll('.dbar').forEach(function(g){g.addEventListener('mouseenter',function(){tip.textContent=g.dataset.tip;tip.hidden=false});
        g.addEventListener('mousemove',function(e){var r=box.getBoundingClientRect();tip.style.left=Math.min(e.clientX-r.left+box.scrollLeft+12,box.scrollWidth-260)+'px';tip.style.top=(e.clientY-r.top+12)+'px'});
        g.addEventListener('mouseleave',function(){tip.hidden=true})});})();</script>`;
  return page('/difficulty', 'Zorluk haritası', body, flashOf(url));
}
