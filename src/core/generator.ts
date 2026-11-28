import { DX, DY, capOf, cellsOf, firstBlocker, type CartDef, type Dir, type LevelDef, type Tier } from './types.ts';
import { makeRng, type Rng } from './rng.ts';
import { solve, winRate } from './solver.ts';
import { tierFor } from './tier.ts';

export { tierFor };

/**
 * Share of bot runs that should win, per tier (the bot plays roughly like a casual player).
 * The bands are kept narrow and apart, so a tier always means the same thing: every shipped level
 * is generated until its measured win rate lands inside its band (tests/levels.test.ts checks it).
 */
export const TARGET: Record<Tier, [number, number]> = {
  easy: [0.75, 0.92],
  normal: [0.55, 0.75],
  hard: [0.3, 0.45],
  super: [0.12, 0.22],
};
/** Bot runs for the final check of a candidate (and for the test). */
export const MEASURE_RUNS = 400;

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
  /** Chance that a placement is a baggage train (tug + trailer). */
  trains: number;
  /** Chance that a single cart gets a customs lock. */
  locks: number;
  /** Chance that a single cart is tried on a diagonal first. */
  diag: number;
  /** Expected number of coloured barriers. */
  barriers: number;
  /** Chance that a placement is a long cart (two cells, six seats). */
  long: number;
  /** Chance that a single straight cart stands on a turntable. */
  spin: number;
  /** Chance that a blocked cart in the back three rows is in the fog. */
  fog: number;
  /** Expected number of gates. */
  gates: number;
  /** At most this many of each kind (a preview level shows exactly one). */
  max: { long: number; diag: number; train: number; spin: number; fog: number };
}

/** Level where each later mechanic becomes common (see docs/DIFFICULTY.md). */
export const MECHANIC_FROM = { barrier: 61, long: 101, spin: 151, fog: 201, gate: 301 } as const;
/**
 * Preview: every mechanic shows up once, alone, in an easy or normal level between 15 and 30, so
 * players see early how varied the game gets. Between its preview and its main level a mechanic
 * appears now and then (a tenth of its usual rate).
 */
export const PREVIEW = { diag: 12, barrier: 14, long: 16, train: 18, spin: 22, fog: 24, gate: 26 } as const;
const ramp = (level: number, from: number, intro: number, byTier: Record<Tier, number>, tier: Tier, preview = 0, previewRate = 1) =>
  level === preview ? previewRate : level < from ? (preview && level > preview ? byTier[tier] * 0.1 : 0) : level === from ? intro : byTier[tier];

/** First level with diagonal carts. */
export const DIAG_FROM = 41;

export function paramsFor(level: number, tier: Tier, cartBias = 0, colorBias = 0): Params {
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
  if (level > 3) {
    carts += cartBias;
    colors = Math.max(3, Math.min(8, colors + colorBias));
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
    trains: ramp(level, 31, 0.35, { easy: 0.06, normal: 0.1, hard: 0.14, super: 0.16 }, tier, PREVIEW.train, 0.5),
    locks: level < 21 ? 0 : level === 21 ? 0.3 : { easy: 0.04, normal: 0.08, hard: 0.12, super: 0.15 }[tier],
    diag: ramp(level, DIAG_FROM, 0.4, { easy: 0.2, normal: 0.25, hard: 0.3, super: 0.32 }, tier, PREVIEW.diag, 0.6),
    barriers: ramp(level, MECHANIC_FROM.barrier, 2, { easy: 0.6, normal: 1, hard: 1.5, super: 2 }, tier, PREVIEW.barrier, 1),
    long: ramp(level, MECHANIC_FROM.long, 0.25, { easy: 0.05, normal: 0.08, hard: 0.1, super: 0.12 }, tier, PREVIEW.long, 0.6),
    spin: ramp(level, MECHANIC_FROM.spin, 0.25, { easy: 0.05, normal: 0.07, hard: 0.09, super: 0.1 }, tier, PREVIEW.spin, 1),
    fog: ramp(level, MECHANIC_FROM.fog, 0.6, { easy: 0.2, normal: 0.3, hard: 0.4, super: 0.45 }, tier, PREVIEW.fog, 1),
    gates: ramp(level, MECHANIC_FROM.gate, 2, { easy: 0.5, normal: 0.8, hard: 1.2, super: 1.5 }, tier, PREVIEW.gate, 1),
    max: {
      long: level === PREVIEW.long ? 1 : 99, diag: level === PREVIEW.diag ? 1 : 99, train: level === PREVIEW.train ? 1 : 99,
      spin: level === PREVIEW.spin ? 1 : 99, fog: level === PREVIEW.fog ? 1 : 99,
    },
  };
}

/**
 * Builds the garage backwards from the intended removal order: each cart placed must have a
 * clear way out past the carts placed before it (those leave after it). That guarantees the
 * garage can always be emptied, whatever the player taps.
 */
function buildGarage(P: Params, rng: Rng): { carts: CartDef[]; order: number[]; unitOf: Map<number, number> } | null {
  const grid = new Int16Array(P.cols * P.rows).fill(-1);
  const inGrid = (x: number, y: number) => x >= 0 && y >= 0 && x < P.cols && y < P.rows;
  const clearPath = (x: number, y: number, dir: Dir) => firstBlocker(grid, P.cols, P.rows, x, y, dir) === -1;
  const placed: CartDef[] = [];
  // Placement units in reverse removal order: each is one cart or a [tug, trailer] pair.
  const units: number[][] = [];
  const count = { long: 0, train: 0, diag: 0 };
  while (placed.length < P.carts) {
    const wantTrain = P.carts - placed.length >= 2 && rng.next() < P.trains && count.train < P.max.train;
    // Drawn only when long carts are on, so earlier levels keep their layouts.
    const wantLong = !wantTrain && P.long > 0 && rng.next() < P.long && count.long < P.max.long;
    let ok = false;
    for (let tries = 0; tries < 80 && !ok; tries++) {
      const x = rng.int(P.cols);
      const y = rng.int(P.rows);
      if (grid[y * P.cols + x] !== -1) continue;
      let dirs: Dir[] = rng.next() < P.upBias ? [0] : (rng.shuffle([0, 1, 2, 3]) as Dir[]);
      // Diagonals: single carts only (a train needs a straight tow line). The rng is only drawn
      // when diagonals are on, so levels before DIAG_FROM stay exactly as they were.
      if (!wantTrain && P.diag > 0 && rng.next() < P.diag && count.diag < P.max.diag) dirs = [...(rng.shuffle([4, 5, 6, 7]) as Dir[]), ...dirs];
      if (wantLong) dirs = dirs.filter((d) => d < 4);
      for (const dir of dirs) {
        if (!clearPath(x, y, dir)) continue;
        if (wantLong) {
          const tx = x - DX[dir];
          const ty = y - DY[dir];
          if (!inGrid(tx, ty) || grid[ty * P.cols + tx] !== -1) continue;
          const id = placed.length;
          grid[y * P.cols + x] = id;
          grid[ty * P.cols + tx] = id;
          placed.push({ id, color: 0, x, y, dir, hidden: false, lock: 0, role: 3, link: -1 });
          units.push([id]);
          count.long++;
        } else if (wantTrain) {
          const tx = x - DX[dir];
          const ty = y - DY[dir];
          if (!inGrid(tx, ty) || grid[ty * P.cols + tx] !== -1) continue;
          const lead = placed.length;
          const trail = lead + 1;
          grid[y * P.cols + x] = lead;
          grid[ty * P.cols + tx] = trail;
          placed.push({ id: lead, color: 0, x, y, dir, hidden: false, lock: 0, role: 1, link: trail });
          placed.push({ id: trail, color: 0, x: tx, y: ty, dir, hidden: false, lock: 0, role: 2, link: lead });
          units.push([lead, trail]);
          count.train++;
        } else {
          const id = placed.length;
          grid[y * P.cols + x] = id;
          placed.push({ id, color: 0, x, y, dir, hidden: false, lock: 0, role: 0, link: -1 });
          units.push([id]);
          if (dir >= 4) count.diag++;
        }
        ok = true;
        break;
      }
    }
    if (!ok) {
      if (wantTrain || wantLong) continue; // try a single cart instead
      return null;
    }
  }
  // Placed last = leaves first.
  units.reverse();
  const unitOf = new Map<number, number>();
  units.forEach((u, k) => u.forEach((id) => unitOf.set(id, k)));
  return { carts: placed, order: units.flat(), unitOf };
}

/** Interleaves suitcases of the next `mix` carts in removal order: larger mix, harder level. */
function buildQueue(carts: CartDef[], order: number[], mix: number, rng: Rng): number[] {
  const left = new Map<number, number>();
  for (const c of carts) left.set(c.id, capOf(c));
  const active: number[] = [];
  let next = 0;
  const out: number[] = [];
  const total = carts.reduce((n, c) => n + capOf(c), 0);
  while (out.length < total) {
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
  // Turntables: the cart turns a quarter per send, so start it turned back by the number of sends
  // planned before it; it then faces its planned way out when its turn comes.
  if (P.spin > 0) {
    let n = 0;
    for (const c of g.carts) {
      if (n < P.max.spin && c.role === 0 && c.dir < 4 && rng.next() < P.spin) {
        n++;
        c.dir = (((c.dir - g.unitOf.get(c.id)!) % 4) + 4) % 4 as Dir;
        c.spin = true;
      }
    }
  }
  const grid = new Int16Array(P.cols * P.rows).fill(-1);
  for (const c of g.carts) for (const [x, y] of cellsOf(c)) grid[y * P.cols + x] = c.id;
  if (P.hidden > 0) {
    for (const c of g.carts) {
      const blocked = firstBlocker(grid, P.cols, P.rows, c.x, c.y, c.dir) !== -1;
      if (blocked && rng.next() < P.hidden) c.hidden = true;
    }
  }
  // Fog over the back three rows: blocked carts there hide their direction and colour.
  if (P.fog > 0) {
    let n = 0;
    for (const c of g.carts) {
      if (n < P.max.fog && c.role === 0 && !c.spin && c.y >= P.rows - 3 && firstBlocker(grid, P.cols, P.rows, c.x, c.y, c.dir) !== -1 && rng.next() < P.fog) {
        c.fog = true;
        c.hidden = false;
        n++;
      }
    }
  }
  // Barriers and gates go on empty cells that some cart has to cross on its way out.
  const onPaths = (): number[] => {
    const cells = new Set<number>();
    for (const c of g.carts) {
      let x = c.x, y = c.y;
      const dx = DX[c.dir], dy = DY[c.dir];
      for (;;) {
        x += dx; y += dy;
        if (x < 0 || y < 0 || x >= P.cols || y >= P.rows) break;
        if (grid[y * P.cols + x] === -1) cells.add(y * P.cols + x);
      }
    }
    return [...cells];
  };
  if (P.barriers > 0) {
    const n = Math.floor(P.barriers + rng.next());
    const early = g.order.slice(0, Math.max(2, Math.floor(g.order.length / 3)));
    const bars: { x: number; y: number; color: number }[] = [];
    for (let i = 0; i < n; i++) {
      const free = onPaths();
      if (!free.length) break;
      const cell = free[rng.int(free.length)];
      const color = g.carts[early[rng.int(early.length)]].color;
      grid[cell] = 30000 + i;
      bars.push({ x: cell % P.cols, y: Math.floor(cell / P.cols), color });
    }
    if (bars.length) lvl.barriers = bars;
  }
  if (P.gates > 0) {
    const n = Math.floor(P.gates + rng.next());
    const gates: { x: number; y: number; open: boolean }[] = [];
    for (let i = 0; i < n; i++) {
      const free = onPaths();
      if (!free.length) break;
      const cell = free[rng.int(free.length)];
      grid[cell] = 31000 + i;
      gates.push({ x: cell % P.cols, y: Math.floor(cell / P.cols), open: rng.next() < 0.5 });
    }
    if (gates.length) lvl.gates = gates;
  }
  // Customs locks on single carts that are meant to leave late: they wait for earlier departures.
  if (P.locks > 0) {
    g.order.forEach((id, k) => {
      const c = g.carts[id];
      const room = k - P.docks - 1;
      if (c.role === 0 && room >= 2 && rng.next() < P.locks) c.lock = 2 + rng.int(Math.min(room - 1, 6));
    });
  }
  const nFlights = P.carts < 10 ? 1 : P.carts < 22 ? 2 : 3;
  for (let f = 1; f <= nFlights; f++) lvl.flights.push(Math.round((queue.length * f) / nFlights));
  return lvl;
}

const cache = new Map<string, LevelDef>();

/**
 * Deterministic: the same level number (and salt) always gives the same, solvable level.
 * `salt` asks for a different layout; the level build script uses it when a level fails the
 * independent difficulty check.
 */
export function generateLevel(level: number, salt = 0): LevelDef {
  const key = `${level}:${salt}`;
  const hit = cache.get(key);
  if (hit) return structuredClone(hit);
  const tier = tierFor(level);
  const [lo, hi] = TARGET[tier];
  const mid = (lo + hi) / 2;
  let best: LevelDef | null = null;
  let bestErr = Infinity;
  // Hill-climb on three difficulty knobs, a fresh layout each try: interleaving of the queue
  // (mix), belt size, and, once those run out, a few carts more or less.
  let cartBias = 0;
  let colorBias = 0;
  let base = paramsFor(level, tier, cartBias);
  let mix = base.mix;
  let belt = base.beltCap;
  const beltMin = tier === 'hard' || tier === 'super' ? 6 : 7;
  const quickRuns = level <= 3 ? 40 : 60;
  let stuck = 0;
  for (let attempt = 0; attempt < 90; attempt++) {
    const P = { ...base, mix, beltCap: belt };
    const lvl = candidate(level, tier, P, level * 7919 + attempt * 104729 + salt * 15485863);
    if (!lvl) {
      if (cartBias > -6) base = paramsFor(level, tier, --cartBias, colorBias);
      continue;
    }
    const s = solve(lvl, 30000);
    if (s.solvable !== true) {
      // Too tight to be solvable: loosen a little. With barriers, gates or turntables the layout
      // itself is often the problem, so first just try a fresh layout.
      const fixtures = !!(lvl.barriers || lvl.gates || lvl.carts.some((c) => c.spin));
      if ((!fixtures || ++stuck % 3 === 0) && belt < 18) belt++;
      continue;
    }
    let wr = winRate(lvl, makeRng(level * 31 + attempt), quickRuns);
    // Close to the band: measure properly before deciding.
    if (wr >= lo - 0.05 && wr <= hi + 0.05) wr = winRate(lvl, makeRng(level * 977 + attempt), MEASURE_RUNS);
    const err = Math.abs(wr - mid) / (hi - lo);
    if (err < bestErr) {
      bestErr = err;
      best = lvl;
    }
    // Accept only clearly inside the band, confirmed by a second, independent measurement.
    const m = 0.025;
    const inside = (w: number) => w >= (lo > 0 ? lo + m : lo) && w <= (hi < 1 ? hi - m : hi);
    if (inside(wr) && inside(winRate(lvl, makeRng(level * 4409 + attempt), MEASURE_RUNS))) break;
    const step = attempt % 3;
    if (wr > hi) {
      // Too easy.
      if (step === 0 && mix < 16) mix++;
      else if (step === 1 && belt > beltMin) belt--;
      else if (cartBias < 10) base = paramsFor(level, tier, ++cartBias, colorBias);
      else if (colorBias < 2) base = paramsFor(level, tier, cartBias, ++colorBias);
      else if (mix < 16) mix++;
    } else {
      // Too hard.
      if (step === 0 && mix > 1) mix--;
      else if (step === 1 && belt < 18) belt++;
      else if (cartBias > -6) base = paramsFor(level, tier, --cartBias, colorBias);
      else if (colorBias > -1) base = paramsFor(level, tier, cartBias, --colorBias);
      else if (belt < 18) belt++;
    }
  }
  if (!best) {
    // Very unlikely: fall back to an easier, surely solvable layout.
    const P = { ...paramsFor(level, tier), mix: 1, hidden: 0 };
    for (let a = 0; !best && a < 50; a++) {
      const lvl = candidate(level, tier, P, level * 131 + a);
      if (lvl && solve(lvl, 30000).solvable === true) best = lvl;
    }
  }
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  if (env?.GEN_DEBUG && bestErr > 0.5) console.log(`level ${level} (${tier}) missed its band`);
  cache.set(key, best!);
  return structuredClone(best!);
}
