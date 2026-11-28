import { CAP, DX, DY, type CartDef, type Dir, type LevelDef, type Tier } from './types.ts';
import { makeRng, type Rng } from './rng.ts';
import { solve, winRate } from './solver.ts';

/** Ten-level rhythm: mostly relaxed levels, a "hard" twice, a "super hard" to close each set. */
const RHYTHM: Tier[] = ['easy', 'normal', 'normal', 'hard', 'easy', 'normal', 'normal', 'hard', 'normal', 'super'];

export function tierFor(level: number): Tier {
  if (level <= 3) return 'easy';
  const t = RHYTHM[(level - 1) % 10];
  if (level <= 10) return t === 'super' ? 'hard' : t === 'hard' ? 'normal' : t;
  return t;
}

/** Share of bot runs that should win, per tier (the bot plays roughly like a casual player). */
export const TARGET: Record<Tier, [number, number]> = {
  easy: [0.7, 1],
  normal: [0.4, 0.75],
  hard: [0.14, 0.38],
  super: [0.04, 0.16],
};

interface Params {
  colors: number;
  carts: number;
  cols: number;
  rows: number;
  beltCap: number;
  docks: number;
  mix: number;
  hidden: number;
  upBias: number;
}

export function paramsFor(level: number, tier: Tier): Params {
  const p = Math.min(1, (level - 1) / 70);
  const tierCarts = { easy: -2, normal: 0, hard: 4, super: 6 }[tier];
  let colors: number;
  let carts: number;
  if (level === 1) [colors, carts] = [2, 4];
  else if (level === 2) [colors, carts] = [3, 6];
  else if (level === 3) [colors, carts] = [3, 9];
  else {
    colors = Math.min(8, Math.round(3 + p * 5 + (tier === 'super' ? 1 : 0)));
    carts = Math.min(42, Math.round(11 + p * 25 + tierCarts));
  }
  carts = Math.max(carts, colors * 2);
  const cells = Math.ceil(carts / (level <= 3 ? 0.75 : 0.72));
  const cols = Math.min(7, Math.max(3, Math.round(Math.sqrt(cells * 0.9))));
  const rows = Math.min(9, Math.max(3, Math.ceil(cells / cols)));
  const beltBase = { easy: 13, normal: 11, hard: 10, super: 9 }[tier];
  return {
    colors,
    carts: Math.min(carts, cols * rows - 1),
    cols,
    rows,
    beltCap: level <= 3 ? 16 : beltBase,
    docks: 4,
    mix: { easy: 3, normal: 5, hard: 8, super: 10 }[tier] + Math.round(p * 2),
    hidden: level < 14 ? 0 : { easy: 0, normal: 0.12, hard: 0.22, super: 0.28 }[tier],
    upBias: level <= 3 ? 1 : level <= 8 ? 0.75 : 0.5,
  };
}

/**
 * Builds the garage backwards from the intended removal order: each cart placed must have a
 * clear way out past the carts placed before it (those leave after it). That guarantees the
 * garage can always be emptied, whatever the player taps.
 */
function buildGarage(P: Params, rng: Rng): { carts: CartDef[]; order: number[] } | null {
  const grid = new Int16Array(P.cols * P.rows).fill(-1);
  const placed: CartDef[] = [];
  for (let k = 0; k < P.carts; k++) {
    let ok = false;
    for (let tries = 0; tries < 80 && !ok; tries++) {
      const x = rng.int(P.cols);
      const y = rng.int(P.rows);
      if (grid[y * P.cols + x] !== -1) continue;
      const dirs: Dir[] = rng.next() < P.upBias ? [0] : (rng.shuffle([0, 1, 2, 3]) as Dir[]);
      for (const dir of dirs) {
        let cx = x + DX[dir];
        let cy = y + DY[dir];
        let clear = true;
        while (cx >= 0 && cy >= 0 && cx < P.cols && cy < P.rows) {
          if (grid[cy * P.cols + cx] !== -1) {
            clear = false;
            break;
          }
          cx += DX[dir];
          cy += DY[dir];
        }
        if (!clear) continue;
        const id = placed.length;
        grid[y * P.cols + x] = id;
        placed.push({ id, color: 0, x, y, dir, hidden: false });
        ok = true;
        break;
      }
    }
    if (!ok) return null;
  }
  // Placed last = leaves first.
  const order = placed.map((c) => c.id).reverse();
  return { carts: placed, order };
}

/** Interleaves suitcases of the next `mix` carts in removal order: larger mix, harder level. */
function buildQueue(carts: CartDef[], order: number[], mix: number, rng: Rng): number[] {
  const left = new Map<number, number>();
  for (const c of carts) left.set(c.id, CAP);
  const active: number[] = [];
  let next = 0;
  const out: number[] = [];
  while (out.length < carts.length * CAP) {
    while (active.length < mix && next < order.length) active.push(order[next++]);
    const i = rng.int(active.length);
    const id = active[i];
    out.push(carts[id].color);
    const n = left.get(id)! - 1;
    left.set(id, n);
    if (n === 0) active.splice(i, 1);
  }
  return out;
}

function candidate(level: number, tier: Tier, P: Params, seed: number): LevelDef | null {
  const rng = makeRng(seed);
  const g = buildGarage(P, rng);
  if (!g) return null;
  // Colours: every colour gets at least two carts, the rest spread at random.
  const colorList: number[] = [];
  for (let i = 0; i < P.carts; i++) colorList.push(i < P.colors * 2 ? i % P.colors : rng.int(P.colors));
  rng.shuffle(colorList);
  g.carts.forEach((c, i) => (c.color = colorList[i]));
  const queue = buildQueue(g.carts, g.order, P.mix, rng);
  const lvl: LevelDef = {
    id: level,
    tier,
    cols: P.cols,
    rows: P.rows,
    colors: P.colors,
    carts: g.carts,
    queue,
    beltCap: P.beltCap,
    docks: P.docks,
    flights: [],
  };
  // Hidden carts: only ones that start blocked, so their colour is a real unknown.
  if (P.hidden > 0) {
    const grid = new Int16Array(P.cols * P.rows).fill(-1);
    for (const c of g.carts) grid[c.y * P.cols + c.x] = c.id;
    for (const c of g.carts) {
      let x = c.x + DX[c.dir];
      let y = c.y + DY[c.dir];
      let blocked = false;
      while (x >= 0 && y >= 0 && x < P.cols && y < P.rows) {
        if (grid[y * P.cols + x] !== -1) blocked = true;
        x += DX[c.dir];
        y += DY[c.dir];
      }
      if (blocked && rng.next() < P.hidden) c.hidden = true;
    }
  }
  const nFlights = P.carts < 10 ? 1 : P.carts < 22 ? 2 : 3;
  for (let f = 1; f <= nFlights; f++) lvl.flights.push(Math.round((queue.length * f) / nFlights));
  return lvl;
}

const cache = new Map<number, LevelDef>();

/** Deterministic: the same level number always gives the same, solvable level. */
export function generateLevel(level: number): LevelDef {
  const hit = cache.get(level);
  if (hit) return structuredClone(hit);
  const tier = tierFor(level);
  const base = paramsFor(level, tier);
  const [lo, hi] = TARGET[tier];
  const mid = (lo + hi) / 2;
  let best: LevelDef | null = null;
  let bestErr = Infinity;
  // Hill-climb on the two difficulty knobs (belt size, interleaving), fresh layout each try.
  let mix = base.mix;
  let belt = base.beltCap;
  const beltMin = tier === 'hard' || tier === 'super' ? 6 : 8;
  for (let attempt = 0; attempt < 30; attempt++) {
    const P = { ...base, mix, beltCap: belt };
    const lvl = candidate(level, tier, P, level * 7919 + attempt * 104729);
    if (!lvl) continue;
    const s = solve(lvl, 30000);
    if (s.solvable !== true) {
      // Too tight to be solvable: loosen a little.
      if (belt < 16) belt++;
      continue;
    }
    const wr = winRate(lvl, makeRng(level * 31 + attempt), level <= 3 ? 20 : 50);
    const err = wr < lo ? lo - wr : wr > hi ? wr - hi : Math.abs(wr - mid) * 0.1;
    if (err < bestErr) {
      bestErr = err;
      best = lvl;
    }
    if (wr >= lo && wr <= hi) break;
    if (wr > hi) {
      if (mix < 14 && (attempt % 2 === 0 || belt <= beltMin)) mix++;
      else if (belt > beltMin) belt--;
    } else {
      if (mix > 1 && (attempt % 2 === 0 || belt >= 16)) mix--;
      else if (belt < 16) belt++;
    }
  }
  if (!best) {
    // Very unlikely: fall back to an easier, surely solvable layout.
    const P = { ...base, mix: 1, hidden: 0 };
    for (let a = 0; !best && a < 50; a++) {
      const lvl = candidate(level, tier, P, level * 131 + a);
      if (lvl && solve(lvl, 30000).solvable === true) best = lvl;
    }
  }
  cache.set(level, best!);
  return structuredClone(best!);
}
