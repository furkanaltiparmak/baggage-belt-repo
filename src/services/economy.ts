import { ECONOMY } from '../config.ts';
import { commit, save, type BoosterId } from './save.ts';

export function refreshLives() {
  const now = Date.now();
  if (save.lives >= ECONOMY.maxLives) {
    save.livesAt = now;
    return;
  }
  while (save.lives < ECONOMY.maxLives && now - save.livesAt >= ECONOMY.lifeRegenMs) {
    save.lives++;
    save.livesAt += ECONOMY.lifeRegenMs;
  }
  if (save.lives >= ECONOMY.maxLives) save.livesAt = now;
}

/** Milliseconds until the next life, or 0 when full. */
export function nextLifeIn(): number {
  refreshLives();
  if (save.lives >= ECONOMY.maxLives) return 0;
  return Math.max(0, ECONOMY.lifeRegenMs - (Date.now() - save.livesAt));
}

export function loseLife() {
  refreshLives();
  if (save.lives >= ECONOMY.maxLives) save.livesAt = Date.now();
  save.lives = Math.max(0, save.lives - 1);
  commit();
}

export function addLives(n: number) {
  save.lives = Math.min(ECONOMY.maxLives, save.lives + n);
  commit();
}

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
