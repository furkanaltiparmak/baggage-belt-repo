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
  easy: [0.65, 0.8],
  normal: [0.45, 0.6],
  hard: [0.25, 0.38],
  super: [0.1, 0.18],
};
/** Levels 1 to 3 teach the game: they stay clearly easy whatever the bands say. */
export const TUTORIAL_TARGET: [number, number] = [0.85, 1];
export const targetFor = (level: number, tier: Tier): [number, number] => (level <= 3 ? TUTORIAL_TARGET : TARGET[tier]);
/** Bot runs for the final check of a candidate (and for the test). */
export const MEASURE_RUNS = 400;

/** Mechanics that come and go from level to level once introduced. */
export type Mech = 'diag' | 'barrier' | 'long' | 'train' | 'spin' | 'fog' | 'gate';
export const POOL: Mech[] = ['diag', 'barrier', 'long', 'train', 'spin', 'fog', 'gate'];

/**
 * First level of every kind of cart and obstacle (docs/oyun/zorluk.md). That level shows it alone,
 * with its info window; from then on it can turn up in any level, mixed with the others.
 * Mini carts, vans, hidden carts and customs locks are common once introduced.
 */
export const INTRO = { mini: 5, van: 7, diag: 11, hidden: 12, barrier: 14, long: 16, train: 18, lock: 21, spin: 22, fog: 24, gate: 26 } as const;

export interface Params {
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
  /** Chance that a single cart is a mini cart (2 seats), and a van (4 seats). */
  mini: number;
  van: number;
  /** At most this many of each kind (an intro level shows only a few). */
  max: { long: number; diag: number; train: number; spin: number; fog: number };
}

/**
 * Which mechanics a level uses: on its intro level a mechanic comes alone; otherwise a few of the
 * introduced ones are drawn at random (more as the game goes on, one more on very hard levels).
 * Deterministic per level and salt.
 */
export function mechanicsFor(level: number, tier: Tier, salt = 0): Set<Mech> {
  const intro = POOL.find((m) => INTRO[m] === level);
  if (intro) return new Set([intro]);
  const open = POOL.filter((m) => INTRO[m] < level);
  if (!open.length) return new Set();
  const rng = makeRng(level * 7907 + salt * 31 + 12345);
  const r = rng.next();
  let k = level <= 40 ? (r < 0.35 ? 2 : 1) : level <= 100 ? (r < 0.3 ? 1 : r < 0.8 ? 2 : 3) : level <= 300 ? (r < 0.5 ? 2 : 3) : r < 0.3 ? 2 : r < 0.75 ? 3 : 4;
  if (tier === 'super') k++;
  return new Set(rng.shuffle([...open]).slice(0, Math.min(k, open.length)));
}

export function paramsFor(level: number, tier: Tier, mech: Set<Mech>, cartBias = 0, colorBias = 0): Params {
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
  const on = (m: Mech, intro: number, byTier: Record<Tier, number>) => (!mech.has(m) ? 0 : level === INTRO[m] ? intro : byTier[tier]);
  const t = <T,>(easy: T, normal: T, hard: T, sup: T): Record<Tier, T> => ({ easy, normal, hard, super: sup });
  const isIntro = (m: Mech) => level === INTRO[m];
  return {
    colors,
    carts: Math.min(carts, cols * rows - 1),
    cols,
    rows,
    beltCap: level <= 3 ? 16 : beltBase,
    docks: 4,
    mix: { easy: 3, normal: 5, hard: 8, super: 10 }[tier] + Math.round(p * 2),
    hidden: level < INTRO.hidden ? 0 : level === INTRO.hidden ? 0.3 : t(0.04, 0.12, 0.22, 0.28)[tier],
    upBias: level <= 3 ? 1 : level <= 8 ? 0.75 : 0.5,
    trains: on('train', 0.5, t(0.06, 0.1, 0.14, 0.16)),
    locks: level < INTRO.lock ? 0 : level === INTRO.lock ? 0.3 : t(0.04, 0.08, 0.12, 0.15)[tier],
    diag: on('diag', 0.6, t(0.2, 0.25, 0.3, 0.32)),
    barriers: on('barrier', 1, t(0.8, 1.2, 1.6, 2)),
    long: on('long', 0.6, t(0.08, 0.1, 0.12, 0.14)),
    spin: on('spin', 1, t(0.06, 0.08, 0.1, 0.12)),
    fog: on('fog', 1, t(0.25, 0.35, 0.4, 0.45)),
    gates: on('gate', 1, t(0.6, 0.9, 1.2, 1.5)),
    mini: level < INTRO.mini ? 0 : level === INTRO.mini ? 0.45 : t(0.14, 0.12, 0.1, 0.1)[tier],
    van: level < INTRO.van ? 0 : level === INTRO.van ? 0.45 : t(0.1, 0.13, 0.15, 0.15)[tier],
    max: {
      long: isIntro('long') ? 1 : 99, diag: isIntro('diag') ? 2 : 99, train: isIntro('train') ? 1 : 99,
      spin: isIntro('spin') ? 1 : 99, fog: isIntro('fog') ? 1 : 99,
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
      // Diagonals: single carts only (a train needs a straight tow line).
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
          const cart: CartDef = { id, color: 0, x, y, dir, hidden: false, lock: 0, role: 0, link: -1 };
          if (P.mini > 0 || P.van > 0) {
            const r = rng.next();
            if (r < P.mini) cart.seats = 2;
            else if (r < P.mini + P.van) cart.seats = 4;
          }
          placed.push(cart);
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

export function candidate(level: number, tier: Tier, P: Params, seed: number): LevelDef | null {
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
export interface GenOptions {
  /** Difficulty tier (default: the level's place in the ten-level rhythm). */
  tier?: Tier;
  /** Bot win-rate band to aim for (default: the tier's band). */
  target?: [number, number];
  /** Mechanics to mix in (default: drawn per level, see mechanicsFor). */
  mech?: Mech[];
}

export function generateLevel(level: number, salt = 0, opts: GenOptions = {}): LevelDef {
  const key = `${level}:${salt}:${JSON.stringify(opts)}`;
  const hit = cache.get(key);
  if (hit) return structuredClone(hit);
  const tier = opts.tier ?? tierFor(level);
  const [lo, hi] = opts.target ?? targetFor(level, tier);
  const mech = opts.mech ? new Set(opts.mech.filter((m) => POOL.includes(m))) : mechanicsFor(level, tier, salt);
  const mid = (lo + hi) / 2;
  let best: LevelDef | null = null;
  let bestErr = Infinity;
  // Hill-climb on three difficulty knobs, a fresh layout each try: interleaving of the queue
  // (mix), belt size, and, once those run out, a few carts more or less.
  let cartBias = 0;
  let colorBias = 0;
  let base = paramsFor(level, tier, mech, cartBias);
  let mix = base.mix;
  let belt = base.beltCap;
  const beltMin = tier === 'hard' || tier === 'super' ? 6 : 7;
  const quickRuns = level <= 3 ? 40 : 60;
  let stuck = 0;
  for (let attempt = 0; attempt < 90; attempt++) {
    const P = { ...base, mix, beltCap: belt };
    const lvl = candidate(level, tier, P, level * 7919 + attempt * 104729 + salt * 15485863);
    if (!lvl) {
      if (cartBias > -6) base = paramsFor(level, tier, mech, --cartBias, colorBias);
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
    // Narrow bands (set from the panel's difficulty multiplier) get a smaller margin, or nothing
    // would ever count as inside; the standard bands (8+ points wide) keep 2.5 points.
    const m = hi - lo >= 0.08 ? 0.025 : (hi - lo) / 4;
    const inside = (w: number) => w >= (lo > 0 ? lo + m : lo) && w <= (hi < 1 ? hi - m : hi);
    if (inside(wr) && inside(winRate(lvl, makeRng(level * 4409 + attempt), MEASURE_RUNS))) break;
    const step = attempt % 3;
    if (wr > hi) {
      // Too easy.
      if (step === 0 && mix < 16) mix++;
      else if (step === 1 && belt > beltMin) belt--;
      else if (cartBias < 10) base = paramsFor(level, tier, mech, ++cartBias, colorBias);
      else if (colorBias < 2) base = paramsFor(level, tier, mech, cartBias, ++colorBias);
      else if (mix < 16) mix++;
    } else {
      // Too hard.
      if (step === 0 && mix > 1) mix--;
      else if (step === 1 && belt < 18) belt++;
      else if (cartBias > -6) base = paramsFor(level, tier, mech, --cartBias, colorBias);
      else if (colorBias > -1) base = paramsFor(level, tier, mech, cartBias, --colorBias);
      else if (belt < 18) belt++;
    }
  }
  if (!best) {
    // Very unlikely: fall back to an easier, surely solvable layout.
    const P = { ...paramsFor(level, tier, mech), mix: 1, hidden: 0 };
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
