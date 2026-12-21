// Skill ladder of test players, used by the admin panel to judge how hard a level is.
// The game itself never plays with these (the in-game hint uses solver.ts).
//
//   Bakış 0   no look-ahead: takes the cart that fits the belt best, now and then a random one
//             (solver.ts botPlay, the bot every shipped level was tuned with)
//   Bakış 3   looks three moves ahead and never takes a move that loses within them
//   Hesap 10  Bakış 3, plus a small search (10 positions) on every option: it prefers moves it can
//             prove win and avoids moves it can prove lose
//
// Each bot has dock and belt limits: the range of level settings where it can be held to the tier
// targets (from a test of 100 shipped levels, 25 per tier, docs/oyun/zorluk.md).
import { Sim } from './sim.ts';
import { botPlay } from './solver.ts';
import { CAP, type LevelDef } from './types.ts';
import type { Rng } from './rng.ts';

export type BotId = 'b0' | 'b3' | 'h10';

export interface BotDef {
  id: BotId;
  name: string;
  /** One line on how it plays, for the panel. */
  about: string;
  /** Docks and belt places a level judged by this bot may have. */
  docks: [number, number];
  belt: [number, number];
  /** Games per measurement: slower bots play fewer. */
  runs: number;
}

export const BOTS: BotDef[] = [
  { id: 'b0', name: 'Bakış 0', about: 'İleriyi düşünmez: o an banda en uygun araca dokunur, arada rastgele seçer.', docks: [4, 5], belt: [7, 13], runs: 400 },
  { id: 'b3', name: 'Bakış 3', about: 'Her dokunuştan önce 3 hamle ileri bakar; yakında kaybettirecek hamleyi yapmaz.', docks: [3, 4], belt: [5, 8], runs: 80 },
  { id: 'h10', name: 'Hesap 10', about: 'Bakış 3 gibi oynar; ayrıca her seçenek için 10 olasılığı dener, kazandıracağını gördüğü hamleyi seçer.', docks: [3, 3], belt: [5, 7], runs: 40 },
];
export const botById = (id: string): BotDef => BOTS.find((b) => b.id === id) ?? BOTS[0];

/** How well a cart fits the belt right now (same measure as the solver's move ordering). */
function appeal(sim: Sim, id: number): number {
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

/** The distinct moves from a state (taps that lead to the same state count once). */
function options(sim: Sim): [number, Sim][] {
  const out: [number, Sim][] = [];
  const seen = new Set<string>();
  for (const id of sim.movableCarts()) {
    const c = sim.clone();
    if (!c.send(id)) continue;
    const k = c.status + c.key();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push([id, c]);
  }
  return out;
}

/** Can play go on for `depth` more moves (or is the level won) from here? */
function survives(sim: Sim, depth: number, memo: Map<string, boolean>): boolean {
  if (sim.status === 'win') return true;
  if (sim.status === 'fail') return false;
  if (depth === 0) return true;
  const k = depth + ':' + sim.key();
  const m = memo.get(k);
  if (m !== undefined) return m;
  let ok = false;
  for (const [, c] of options(sim)) {
    if (survives(c, depth - 1, memo)) {
      ok = true;
      break;
    }
  }
  memo.set(k, ok);
  return ok;
}

/** The solver's search from a state, with a node budget: true, false, or null when it ran out. */
function searchFrom(start: Sim, budget: number, dead: Set<string>): boolean | null {
  let nodes = 0;
  const dfs = (sim: Sim): boolean | null => {
    if (sim.status === 'win') return true;
    if (sim.status === 'fail') return false;
    const k = sim.key();
    if (dead.has(k)) return false;
    if (++nodes > budget) return null;
    const opts = options(sim).sort((a, b) => appeal(sim, b[0]) - appeal(sim, a[0]));
    for (const [, c] of opts) {
      const r = dfs(c);
      if (r) return true;
      if (r === null) return null;
    }
    dead.add(k);
    return false;
  };
  return dfs(start);
}

/** Plays a level with look-ahead `depth` and, when budget > 0, a search on every option. */
function thinker(lvl: LevelDef, rng: Rng, depth: number, budget: number, noise = 4): boolean {
  const sim = new Sim(lvl, false);
  const memo = new Map<string, boolean>();
  const dead = new Set<string>();
  for (let guard = 0; sim.status === 'play' && guard < 500; guard++) {
    const opts = options(sim);
    if (!opts.length) return false;
    let best = opts[0][0];
    let bs = -1e9;
    for (const [id, c] of opts) {
      if (c.status === 'win') {
        best = id;
        break;
      }
      let s: number;
      if (!survives(c, depth - 1, memo)) s = -1000;
      else if (budget > 0) {
        const r = searchFrom(c, budget, dead);
        s = r === true ? 2000 : r === false ? -500 : 0;
      } else s = 1000;
      s += appeal(sim, id) + rng.next() * noise;
      if (s > bs) {
        bs = s;
        best = id;
      }
    }
    sim.send(best);
  }
  return sim.status === 'win';
}

export function playBot(id: BotId, lvl: LevelDef, rng: Rng): boolean {
  if (id === 'b3') return thinker(lvl, rng, 3, 0);
  if (id === 'h10') return thinker(lvl, rng, 3, 10);
  return botPlay(lvl, rng);
}

/** Share of games the bot wins (0..1). */
export function botRate(id: BotId, lvl: LevelDef, rng: Rng, runs = botById(id).runs): number {
  let w = 0;
  for (let i = 0; i < runs; i++) if (playBot(id, lvl, rng)) w++;
  return w / runs;
}
