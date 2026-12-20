// Difficulty multiplier: turns a multiplier into the judge bot's win-rate target for a tier.
// It is set per ten-level group on the Duraklar page (citiespage.js).
// "Difficulty" is the share of bot games lost: easy ~28, normal ~48, hard ~69, very hard
// ~86 at ×1. A multiplier scales that, capped at 98 (the bot still wins 2 games in 100).
// The tier labels players see do not change: they follow the ten-level rhythm as before.
export const TIER_KEYS = ['easy', 'normal', 'hard', 'super'];
export const TIER_NAMES = { easy: 'Kolay', normal: 'Normal', hard: 'Zor', super: 'Çok zor' };
/** Centre of today's bands (src/core/generator.ts TARGET) as loss share, and half the band width. */
const BASE_LOSS = { easy: 0.275, normal: 0.475, hard: 0.685, super: 0.86 };
const HALF = { easy: 0.075, normal: 0.075, hard: 0.065, super: 0.04 };
export const MAX_LOSS = 0.98;
export const MULT_MIN = 0.5;
export const MULT_MAX = 2;
export const PRESETS = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.5];
/**
 * Multipliers offered per judge (difficulty-scale.json, 2026-12-13): a difficulty a simpler judge
 * already gives is not offered again on a stronger one. B0 covers the easy steps, B3 the middle to
 * hard ones (×0.5 and ×0.6 fill the gap after B0 ×1.5); H10 only what B3 cannot reach (above B3 ×1.5).
 * Settings saved before keep their value; only new choices are limited.
 */
export const BOT_PRESETS = { b0: PRESETS, b3: PRESETS, h10: [1.2, 1.3, 1.5] };
export const presetsFor = (bot) => BOT_PRESETS[bot] ?? PRESETS;
/** For the page scripts: keeps a multiplier list in step with its judge list. */
export const MULT_FIT_SCRIPT = `<script>(function(){var P=${JSON.stringify(BOT_PRESETS)};
function lab(p,plain){return '×'+p+(plain?'':p===1?' (normal)':p<1?' (daha kolay)':' (daha zor)')}
window.bbFitMult=function(bot,mult){var list=P[bot.value]||P.b0,cur=parseFloat(mult.value),plain=mult.hasAttribute('data-plain');
  var keep=list.indexOf(cur)>=0?cur:list.reduce(function(a,b){return Math.abs(b-cur)<Math.abs(a-cur)?b:a},list[0]);
  mult.innerHTML=list.map(function(p){return '<option value="'+p+'"'+(p===keep?' selected':'')+'>'+lab(p,plain)+'</option>'}).join('');
  if(keep!==cur)mult.dispatchEvent(new Event('change',{bubbles:true}))};
document.querySelectorAll('select[data-bot-for]').forEach(function(b){var m=document.querySelector('select[name="'+b.dataset.botFor+'"]');if(!m)return;
  b.addEventListener('change',function(){window.bbFitMult(b,m)})});})();</script>`;

/** Bot win-rate band [lo, hi] (0..1) for a tier at a multiplier; ×1 gives today's bands exactly. */
export function bandFor(tier, mult = 1) {
  const loss = Math.min(MAX_LOSS, BASE_LOSS[tier] * mult);
  const w = 1 - loss;
  const hw = Math.min(HALF[tier], Math.max(0.01, w * 0.5));
  const r = (x) => Math.round(x * 1000) / 1000;
  return [r(Math.max(0, w - hw)), r(Math.min(1, w + hw))];
}
/** Difficulty score (0–100) of a tier at a multiplier. */
export const scoreFor = (tier, mult = 1) => Math.round(Math.min(MAX_LOSS, BASE_LOSS[tier] * mult) * 100);

