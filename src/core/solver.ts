import { CAP, type LevelDef } from './types.ts';
import { Sim } from './sim.ts';
import type { Rng } from './rng.ts';

/** How attractive sending this cart is right now, for ordering search and for the bot player. */
function score(sim: Sim, id: number): number {
  const color = sim.lvl.carts[id].color;
  let onBelt = 0;
  for (const it of sim.belt) if (it && it.color === color) onBelt++;
  let waiting = 0;
  for (let d = 0; d < sim.dockCount; d++) {
    const ds = sim.docks[d];
    if (ds && ds.color === color) waiting += ds.cap - ds.filled;
  }
  return Math.min(onBelt - waiting, CAP) * 10 - waiting * 3;
}

/** Depth-first search with dead-state memo. Returns true/false, or null if the budget ran out. */
export function solve(lvl: LevelDef, maxNodes = 60000): { solvable: boolean | null; nodes: number; path: number[] } {
  const dead = new Set<string>();
  let nodes = 0;
  const path: number[] = [];
  const dfs = (sim: Sim): boolean | null => {
    if (sim.status === 'win') return true;
    if (sim.status === 'fail') return false;
    const k = sim.key();
    if (dead.has(k)) return false;
    if (++nodes > maxNodes) return null;
    const open = sim.movableCarts().sort((a, b) => score(sim, b) - score(sim, a));
    // Different taps can lead to the same state: try each resulting state once.
    const seen = new Set<string>();
    for (const id of open) {
      const c = sim.clone();
      if (!c.send(id)) continue;
      const ck = c.status + c.key();
      if (seen.has(ck)) continue;
      seen.add(ck);
      path.push(id);
      const r = dfs(c);
      if (r) return true;
      path.pop();
      if (r === null) return null;
    }
    dead.add(k);
    return false;
  };
  const r = dfs(new Sim(lvl, false));
  return { solvable: r, nodes, path: r ? path.slice() : [] };
}

/**
 * A rough model of a player: usually takes the cart that fits the belt best, sometimes not.
 * Used to measure how hard a generated level feels.
 */
export function botPlay(lvl: LevelDef, rng: Rng, greed = 0.75): boolean {
  const sim = new Sim(lvl, false);
  let guard = 0;
  while (sim.status === 'play' && guard++ < 500) {
    const open = sim.movableCarts();
    if (!open.length) return false;
    let id: number;
    if (rng.next() < greed) {
      let best = -1e9;
      id = open[0];
      for (const o of open) {
        const s = score(sim, o) + rng.next();
        if (s > best) {
          best = s;
          id = o;
        }
      }
    } else id = rng.pick(open);
    sim.send(id);
  }
  return sim.status === 'win';
}

export function winRate(lvl: LevelDef, rng: Rng, runs = 60, greed = 0.75): number {
  let w = 0;
  for (let i = 0; i < runs; i++) if (botPlay(lvl, rng, greed)) w++;
  return w / runs;
}

/** Best next cart to tap, used by the hint shown when a player waits too long. */
export function hint(sim: Sim): number {
  const open = sim.movableCarts();
  if (!open.length) return -1;
  let best = open[0];
  let bs = -1e9;
  for (const id of open) {
    const s = score(sim, id);
    if (s > bs) {
      bs = s;
      best = id;
    }
  }
  return best;
}
