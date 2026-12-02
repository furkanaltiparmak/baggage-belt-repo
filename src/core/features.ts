import type { LevelDef } from './types.ts';

/** Waiting bags under the cover before the flight panel starts showing them (GameScene uses it too). */
export const HIDDEN_NEXT = 3;

/**
 * The things a player meets one at a time. A feature's tip shows only in its intro level: the
 * lowest-numbered level whose data contains it. That is worked out from the levels themselves, so
 * it stays right when the panel reorders or edits levels; replays of that level show it again,
 * other levels never do.
 */
export const FEATURES = {
  arrows: (l: LevelDef) => l.carts.some((c) => c.dir !== 0 && c.role !== 2),
  mini: (l: LevelDef) => l.carts.some((c) => c.role === 0 && c.seats === 2),
  van: (l: LevelDef) => l.carts.some((c) => c.role === 0 && c.seats === 4),
  diag: (l: LevelDef) => l.carts.some((c) => c.dir >= 4),
  hidden: (l: LevelDef) => l.carts.some((c) => c.hidden && !c.fog),
  barrier: (l: LevelDef) => !!l.barriers?.length,
  long: (l: LevelDef) => l.carts.some((c) => c.role === 3),
  train: (l: LevelDef) => l.carts.some((c) => c.role === 1),
  lock: (l: LevelDef) => l.carts.some((c) => c.lock > 0),
  spin: (l: LevelDef) => l.carts.some((c) => !!c.spin),
  fog: (l: LevelDef) => l.carts.some((c) => !!c.fog),
  gate: (l: LevelDef) => !!l.gates?.length,
  /**
   * Bags shown in the flight panel as "next": after the belt is filled, the first HIDDEN_NEXT
   * waiting bags are under the cover and the ones after them are shown.
   */
  queue: (l: LevelDef) => l.queue.length > l.beltCap + HIDDEN_NEXT,
} as const;
export type Feature = keyof typeof FEATURES;
const KEYS = Object.keys(FEATURES) as Feature[];

export const featuresOf = (l: LevelDef): Set<Feature> => new Set(KEYS.filter((k) => FEATURES[k](l)));

/** Features of each level already looked at (cleared when a new set of levels is published). */
let memo = new Map<number, Set<Feature>>();
export function clearFeatureMemo() {
  memo = new Map();
}

/**
 * The features that level n introduces: in level n and in none before it. Levels before n that
 * cannot be read (not on the device) make the answer unknown for every feature they might hold, so
 * nothing is claimed as new then rather than a tip showing in the wrong level.
 */
export async function introducedIn(n: number, level: LevelDef, load: (m: number) => Promise<LevelDef>): Promise<Set<Feature>> {
  const here = featuresOf(level);
  memo.set(n, here);
  const left = new Set(here);
  for (let m = 1; m < n && left.size; m++) {
    let f = memo.get(m);
    if (!f) {
      try {
        f = featuresOf(await load(m));
        memo.set(m, f);
      } catch {
        return new Set();
      }
    }
    for (const k of f) left.delete(k);
  }
  return left;
}
