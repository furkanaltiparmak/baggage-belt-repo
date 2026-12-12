// Level generation judged by one of the panel's test players (bots.ts). Like generateLevel, it
// hill-climbs on difficulty knobs until the judge's win rate lands in the target band, but the
// knobs include docks and belt places, kept inside the judge's limits: the stronger the judge,
// the tighter a level may be. Used by the admin panel only; the game never generates levels.
import { candidate, mechanicsFor, paramsFor, targetFor, type Mech } from './generator.ts';
import { botById, botRate, type BotId } from './bots.ts';
import { solve } from './solver.ts';
import { makeRng } from './rng.ts';
import { tierFor } from './tier.ts';
import type { LevelDef, Tier } from './types.ts';

export interface JudgedOptions {
  bot: BotId;
  tier?: Tier;
  /** Judge's win-rate band (default: the tier's band). */
  target?: [number, number];
  mech?: Mech[];
  /** Called after every candidate, for progress in the panel. */
  onTry?: (attempt: number) => void;
}

export interface JudgedResult {
  level: LevelDef;
  /** Judge's measured win rate of the returned level (0..1). */
  wr: number;
  /** Whether that rate is inside the band (otherwise the closest level found). */
  inBand: boolean;
  attempts: number;
}

const ATTEMPTS: Record<BotId, number> = { b0: 90, b3: 60, h10: 40 };
const QUICK: Record<BotId, number> = { b0: 60, b3: 16, h10: 10 };

export function generateJudged(level: number, salt: number, opts: JudgedOptions): JudgedResult {
  const tier = opts.tier ?? tierFor(level);
  const [lo, hi] = opts.target ?? targetFor(level, tier);
  const mid = (lo + hi) / 2;
  const judge = botById(opts.bot);
  const mech = opts.mech ? new Set(opts.mech) : mechanicsFor(level, tier, salt);
  const clamp = (v: number, [a, b]: [number, number]) => Math.max(a, Math.min(b, v));

  let cartBias = 0;
  let colorBias = 0;
  let base = paramsFor(level, tier, mech, cartBias, colorBias);
  let mix = base.mix;
  // Start at the loosest end of the judge's limits and tighten as needed.
  let docks = opts.bot === 'b0' ? 4 : judge.docks[1];
  let belt = clamp(base.beltCap, judge.belt);
  let best: LevelDef | null = null;
  let bestWr = 0;
  let bestErr = Infinity;
  const m = hi - lo >= 0.08 ? 0.025 : (hi - lo) / 4;
  const inside = (w: number) => w >= (lo > 0 ? lo + m : lo) && w <= (hi < 1 ? hi - m : hi);
  let attempt = 0;

  /** Judge's win rate: a quick estimate first, a full measurement only near the band. */
  const measure = (lvl: LevelDef): number => {
    const rng = makeRng(level * 977 + attempt * 31 + salt);
    // Hesap 10 always wins at least as often as Bakış 3: a level too easy for Bakış 3 needs no
    // slow measurement.
    if (opts.bot === 'h10') {
      const pre = botRate('b3', lvl, rng, 12);
      if (pre > hi + 0.1) return pre;
    }
    const quick = botRate(opts.bot, lvl, rng, QUICK[opts.bot]);
    if (quick < lo - 0.1 || quick > hi + 0.1) return quick;
    return botRate(opts.bot, lvl, makeRng(level * 4409 + attempt + salt), judge.runs);
  };

  for (; attempt < ATTEMPTS[opts.bot]; attempt++) {
    opts.onTry?.(attempt);
    const P = { ...base, mix, beltCap: belt, docks };
    const lvl = candidate(level, tier, P, level * 7919 + attempt * 104729 + salt * 15485863);
    if (!lvl) {
      if (cartBias > -6) base = paramsFor(level, tier, mech, --cartBias, colorBias);
      continue;
    }
    if (solve(lvl, 30000).solvable !== true) {
      // Too tight to be solvable: loosen one notch within the limits.
      if (belt < judge.belt[1]) belt++;
      else if (docks < judge.docks[1]) docks++;
      else if (mix > 1) mix--;
      continue;
    }
    const wr = measure(lvl);
    const err = Math.abs(wr - mid) / Math.max(0.01, hi - lo);
    if (err < bestErr) {
      bestErr = err;
      best = lvl;
      bestWr = wr;
    }
    if (inside(wr)) break;
    const step = attempt % 3;
    if (wr > hi) {
      // Too easy: tighten.
      if (step === 0 && belt > judge.belt[0]) belt--;
      else if (step === 1 && docks > judge.docks[0]) docks--;
      else if (mix < 16) mix++;
      else if (cartBias < 10) base = paramsFor(level, tier, mech, ++cartBias, colorBias);
      else if (colorBias < 2) base = paramsFor(level, tier, mech, cartBias, ++colorBias);
      else if (belt > judge.belt[0]) belt--;
    } else {
      // Too hard: loosen.
      if (step === 0 && belt < judge.belt[1]) belt++;
      else if (step === 1 && docks < judge.docks[1]) docks++;
      else if (mix > 1) mix--;
      else if (cartBias > -6) base = paramsFor(level, tier, mech, --cartBias, colorBias);
      else if (colorBias > -1) base = paramsFor(level, tier, mech, cartBias, --colorBias);
      else if (belt < judge.belt[1]) belt++;
    }
  }
  if (!best) {
    // Very unlikely: an easy, surely solvable layout at the loosest limits.
    const P = { ...paramsFor(level, tier, mech), mix: 1, hidden: 0, docks: judge.docks[1], beltCap: judge.belt[1] };
    for (let a = 0; !best && a < 50; a++) {
      const lvl = candidate(level, tier, P, level * 131 + a);
      if (lvl && solve(lvl, 30000).solvable === true) best = lvl;
    }
    bestWr = best ? botRate(opts.bot, best, makeRng(level), judge.runs) : 0;
  }
  return { level: best!, wr: bestWr, inBand: inside(bestWr) || (bestWr >= lo && bestWr <= hi), attempts: attempt };
}
