import { ECONOMY } from '../config.ts';
import type { Tier } from '../core/types.ts';
import { commit, save, type BoosterId } from './save.ts';

export function addCoins(n: number) {
  save.coins += n;
  commit();
}

export function spendCoins(n: number): boolean {
  if (save.coins < n) return false;
  save.coins -= n;
  commit();
  return true;
}

export function addBoosters(n: number) {
  for (const k of Object.keys(save.boosters) as BoosterId[]) save.boosters[k] += n;
  commit();
}

/** Boosters that unlock at this level (each comes with two free uses). */
export function unlockFor(level: number): BoosterId[] {
  const out: BoosterId[] = [];
  for (const [id, at] of Object.entries(ECONOMY.unlock) as [BoosterId, number][]) {
    if (level >= at && !save.unlocked.includes(id)) {
      save.unlocked.push(id);
      save.boosters[id] += 2;
      out.push(id);
    }
  }
  if (out.length) commit();
  return out;
}

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function dailyAvailable() {
  return save.dailyLast !== today();
}

/** Fixed 7-day cycle (no random rewards). */
export function claimDaily(): number | 'crane' | 'sorter' {
  const r = ECONOMY.daily[save.dailyIndex % ECONOMY.daily.length];
  if (typeof r === 'number') save.coins += r;
  else save.boosters[r] += 1;
  save.dailyIndex++;
  save.dailyLast = today();
  commit();
  return r;
}

/** Coins a win with `stars` stars is worth on a level of this tier (3 stars = the full amount). */
export function coinsFor(tier: Tier, stars: number) {
  return Math.round((ECONOMY.winCoins[tier] * stars) / 3);
}

export function bestStars(level: number) {
  return save.levelStars[level - 1] ?? 0;
}

/**
 * Records a win. A level pays only once per star: replaying pays nothing, unless it ends with
 * more stars than before, and then only the difference (1 to 3 stars pays the 2-star and 3-star
 * share, never the first star again).
 */
export function recordWin(level: number, tier: Tier, stars: number) {
  const prev = bestStars(level);
  const gained = Math.max(0, stars - prev);
  const coins = coinsFor(tier, Math.max(prev, stars)) - coinsFor(tier, prev);
  if (gained) {
    while (save.levelStars.length < level) save.levelStars.push(0);
    save.levelStars[level - 1] = stars;
  }
  return { prev, gained, coins, first: prev === 0 };
}
