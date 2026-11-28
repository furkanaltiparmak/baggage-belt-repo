import { generateLevel, TARGET } from '../src/core/generator.ts';
import { solve, winRate } from '../src/core/solver.ts';
import { makeRng } from '../src/core/rng.ts';
import { Sim } from '../src/core/sim.ts';
import { CAP } from '../src/core/types.ts';
import { pack, unpack } from '../src/core/pack.ts';
import { readFileSync } from 'node:fs';

const N = Number(process.env.LEVELS ?? 60);
let failures = 0;
const t0 = performance.now();
let slowest = 0;
for (let L = 1; L <= N; L++) {
  const a = performance.now();
  const lvl = generateLevel(L);
  const ms = performance.now() - a;
  slowest = Math.max(slowest, ms);
  // Invariants
  const counts = new Map<number, number>();
  for (const c of lvl.queue) counts.set(c, (counts.get(c) ?? 0) + 1);
  for (const c of lvl.carts) counts.set(c.color, (counts.get(c.color) ?? 0) - CAP);
  if ([...counts.values()].some((v) => v !== 0)) { console.log('COUNT MISMATCH', L); failures++; }
  const s = solve(lvl, 100000);
  if (s.solvable !== true) { console.log('NOT SOLVABLE', L, s); failures++; }
  // Replaying the solver path must win.
  const sim = new Sim(lvl, false);
  for (const id of s.path) sim.send(id);
  if (sim.status !== 'win') { console.log('PATH REPLAY FAILED', L); failures++; }
  const wr = winRate(lvl, makeRng(999 + L), 100);
  const [lo, hi] = TARGET[lvl.tier];
  const mark = wr < lo || wr > hi ? ' (off target)' : '';
  if (process.env.VERBOSE) console.log(`L${L} ${lvl.tier.padEnd(6)} carts=${lvl.carts.length} colors=${lvl.colors} grid=${lvl.cols}x${lvl.rows} belt=${lvl.beltCap} hidden=${lvl.carts.filter(c=>c.hidden).length} locks=${lvl.carts.filter(c=>c.lock).length} trains=${lvl.carts.filter(c=>c.role===1).length} wr=${wr.toFixed(2)} ${ms.toFixed(0)}ms${mark}`);
}
// Bundled levels: format round-trips, and every shipped level is solvable.
{
  const shipped = process.env.SKIP_SHIPPED ? [] : JSON.parse(readFileSync(new URL('../src/levels/levels.json', import.meta.url), 'utf8'));
  const l5 = generateLevel(5);
  const norm = (o: unknown): string => JSON.stringify(o, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
  if (norm(unpack(5, pack(l5))) !== norm(l5)) { console.log('PACK ROUND TRIP FAILED'); failures++; }
  let unsolved = 0;
  shipped.forEach((p: any, i: number) => { if (solve(unpack(i + 1, p), 100000).solvable !== true) unsolved++; });
  if (unsolved) { console.log('SHIPPED LEVELS NOT SOLVABLE:', unsolved); failures++; }
  console.log(`${shipped.length} shipped levels checked`);
}
// Booster sanity: sorter and extra dock rescue a failed state.
{
  const lvl = generateLevel(20);
  let rescued = 0, fails = 0;
  for (let r = 0; r < 50; r++) {
    const rng = makeRng(r);
    const sim = new Sim(lvl, false);
    while (sim.status === 'play') { const o = sim.openCarts(); sim.send(rng.pick(o)); }
    if (sim.status === 'fail') { fails++; if (sim.addDock() && sim.status === 'play') rescued++; }
  }
  if (rescued !== fails) { console.log('extra dock did not resume play'); failures++; }
}
console.log(`${N} levels, ${failures} failures, total ${(performance.now() - t0).toFixed(0)}ms, slowest generation ${slowest.toFixed(0)}ms`);
process.exit(failures ? 1 : 0);
