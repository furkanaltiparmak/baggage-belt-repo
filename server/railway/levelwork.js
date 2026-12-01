// Level work for the admin panel, in a worker thread: generating, tweaking and checking levels
// takes seconds of CPU, and the main thread must keep taking events from the game meanwhile.
// It uses the game's own level code (core/, copied by scripts/sync-server.mjs).
import { parentPort } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { generateLevel, targetFor, MEASURE_RUNS } from './core/generator.ts';
import { pack, unpack } from './core/pack.ts';
import { solve, winRate } from './core/solver.ts';
import { makeRng } from './core/rng.ts';
import { tierFor } from './core/tier.ts';

const chunks = new Map();
/** The level shipped with the app (packed), or null past the shipped ones. */
export function shipped(n) {
  const c = Math.floor((n - 1) / 100);
  if (!chunks.has(c)) {
    try {
      chunks.set(c, JSON.parse(readFileSync(new URL(`./levels/chunk-${String(c).padStart(3, '0')}.json`, import.meta.url), 'utf8')));
    } catch {
      chunks.set(c, null);
    }
  }
  return chunks.get(c)?.[(n - 1) % 100] ?? null;
}

function summary(lvl) {
  return {
    tier: lvl.tier, cols: lvl.cols, rows: lvl.rows, colors: lvl.colors, carts: lvl.carts.length, bags: lvl.queue.length,
    belt: lvl.beltCap, docks: lvl.docks, flights: lvl.flights.length,
    hidden: lvl.carts.filter((c) => c.hidden).length, locks: lvl.carts.filter((c) => c.lock).length,
    trains: lvl.carts.filter((c) => c.role === 1).length, long: lvl.carts.filter((c) => c.role === 3).length,
    diag: lvl.carts.filter((c) => c.dir >= 4).length, spin: lvl.carts.filter((c) => c.spin).length,
    fog: lvl.carts.filter((c) => c.fog).length, barriers: lvl.barriers?.length ?? 0, gates: lvl.gates?.length ?? 0,
  };
}

/** Solvable (search) and bot win rate (MEASURE_RUNS games), like the shipped levels' check. */
function check(n, lvl) {
  const s = solve(lvl, 100000);
  const wr = s.solvable === true ? winRate(lvl, makeRng(5000 + n), MEASURE_RUNS) : 0;
  const [lo, hi] = targetFor(n, lvl.tier);
  return { solvable: s.solvable === true, wr: Math.round(wr * 1000) / 10, band: [lo * 100, hi * 100], ...summary(lvl) };
}

const jobs = {
  /** A level as it is: shipped (or generated past the shipped ones) or the given packed one. */
  inspect({ n, packed }) {
    const p = packed ?? shipped(n) ?? pack(generateLevel(n));
    return { packed: p, ...check(n, unpack(n, p)) };
  },
  /** A new layout: optional tier, mechanics and seed; then optional fixed docks or belt size. */
  generate({ n, salt = 1, tier, mech, docks, belt }) {
    const opts = {};
    if (tier) opts.tier = tier;
    if (mech) opts.mech = mech;
    const lvl = generateLevel(n, salt, opts);
    if (docks) lvl.docks = docks;
    if (belt) lvl.beltCap = belt;
    return { packed: pack(lvl), ...check(n, lvl) };
  },
  /** The same layout with a different number of docks or belt size. */
  tweak({ n, packed, docks, belt }) {
    const lvl = unpack(n, packed);
    if (docks) lvl.docks = Math.max(1, Math.min(6, docks));
    if (belt) lvl.beltCap = Math.max(4, Math.min(18, belt));
    return { packed: pack(lvl), ...check(n, lvl) };
  },
  /** Tier a level has in the game when nothing is published for it. */
  tier({ n }) {
    return tierFor(n);
  },
};

parentPort?.on('message', ({ id, job, args }) => {
  try {
    parentPort.postMessage({ id, ok: true, result: jobs[job](args) });
  } catch (e) {
    parentPort.postMessage({ id, ok: false, error: String(e?.message ?? e) });
  }
});
