import { generateLevel, INTRO, MEASURE_RUNS, targetFor } from '../src/core/generator.ts';
import { solve, winRate } from '../src/core/solver.ts';
import { makeRng } from '../src/core/rng.ts';
import { Sim } from '../src/core/sim.ts';
import { capOf, firstBlocker } from '../src/core/types.ts';
import { pack, unpack } from '../src/core/pack.ts';
import { readFileSync, readdirSync } from 'node:fs';

/** Shipped levels, all files in order (src/levels/chunk-NNN.json). */
const levelDir = new URL('../src/levels/', import.meta.url);
const readShipped = (): any[] => readdirSync(levelDir).filter((f) => /^chunk-\d+\.json$/.test(f)).sort().flatMap((f) => JSON.parse(readFileSync(new URL(f, levelDir), 'utf8')));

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
  for (const c of lvl.carts) counts.set(c.color, (counts.get(c.color) ?? 0) - capOf(c));
  if ([...counts.values()].some((v) => v !== 0)) { console.log('COUNT MISMATCH', L); failures++; }
  const s = solve(lvl, 100000);
  if (s.solvable !== true) { console.log('NOT SOLVABLE', L, s); failures++; }
  // Replaying the solver path must win.
  const sim = new Sim(lvl, false);
  for (const id of s.path) sim.send(id);
  if (sim.status !== 'win') { console.log('PATH REPLAY FAILED', L); failures++; }
  // Docks are interchangeable: the same taps win whichever free dock the renderer picks.
  const picked = new Sim(lvl, false);
  picked.dockPicker = (free) => free[free.length - 1];
  for (const id of s.path) picked.send(id);
  if (picked.status !== 'win') { console.log('DOCK PICKER CHANGED THE OUTCOME', L); failures++; }
  const wr = winRate(lvl, makeRng(999 + L), 100);
  const [lo, hi] = targetFor(L, lvl.tier);
  const mark = wr < lo || wr > hi ? ' (off target)' : '';
  if (process.env.VERBOSE) console.log(`L${L} ${lvl.tier.padEnd(6)} carts=${lvl.carts.length} colors=${lvl.colors} grid=${lvl.cols}x${lvl.rows} belt=${lvl.beltCap} hidden=${lvl.carts.filter(c=>c.hidden).length} locks=${lvl.carts.filter(c=>c.lock).length} trains=${lvl.carts.filter(c=>c.role===1).length} wr=${wr.toFixed(2)} ${ms.toFixed(0)}ms${mark}`);
}
// Bundled levels: format round-trips, and every shipped level is solvable.
{
  const shipped = process.env.SKIP_SHIPPED ? [] : readShipped();
  const l5 = generateLevel(5);
  const norm = (o: unknown): string => JSON.stringify(o, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
  if (norm(unpack(5, pack(l5))) !== norm(l5)) { console.log('PACK ROUND TRIP FAILED'); failures++; }
  let unsolved = 0;
  // Tier bands stay stable: every shipped level's win rate, measured independently, sits in its band
  // (a small allowance for measurement noise).
  const outOfBand: string[] = [];
  // Every level up to 500 and every fifth after that; FULL=1 checks all of them.
  shipped.forEach((p: any, i: number) => {
    if (!process.env.FULL && i >= 500 && i % 5) return;
    const lvl = unpack(i + 1, p);
    if (solve(lvl, 100000).solvable !== true) unsolved++;
    const wr = winRate(lvl, makeRng(5000 + i + 1), MEASURE_RUNS);
    // Levels 1–3 are the tutorial: their band is "clearly easy" (targetFor).
    const [lo, hi] = targetFor(i + 1, lvl.tier);
    if (wr < lo - 0.05 || wr > hi + 0.05) outOfBand.push(`L${i + 1} ${lvl.tier} ${(wr * 100).toFixed(0)}%`);
  });
  if (outOfBand.length) { console.log('LEVELS OUT OF THEIR TIER BAND:', outOfBand.join(', ')); failures++; }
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
// Diagonal rule: an up-right cart at the bottom-left of a 3x3 garage needs its corners free too.
{
  const g = (cells: Record<number, number>) => Array.from({ length: 9 }, (_, i) => cells[i] ?? -1);
  const cases: [Record<number, number>, number][] = [
    [{}, -1], // nothing in the way
    [{ 3: 7 }, 7], // cell above (0,1)
    [{ 7: 8 }, 8], // cell to the right (1,2)
    [{ 4: 5 }, 5], // the diagonal cell (1,1)
    [{ 2: 9 }, 9], // further along the diagonal (2,0)
    [{ 1: 4 }, 4], // corner of the second step (1,0)
    [{ 0: 3, 8: 6 }, -1], // off the path entirely
  ];
  for (const [cells, want] of cases) {
    const got = firstBlocker(g(cells), 3, 3, 0, 2, 4);
    if (got !== want) { console.log('DIAGONAL RULE', cells, 'want', want, 'got', got); failures++; }
  }
}
// Every intro level shows its new kind of cart or obstacle.
{
  const shipped = readShipped();
  const lv = (n: number) => unpack(n, shipped[n - 1]);
  const has: Record<keyof typeof INTRO, (n: number) => boolean> = {
    mini: (n) => lv(n).carts.some((c) => c.seats === 2),
    van: (n) => lv(n).carts.some((c) => c.seats === 4),
    diag: (n) => lv(n).carts.some((c) => c.dir >= 4),
    hidden: (n) => lv(n).carts.some((c) => c.hidden),
    barrier: (n) => !!lv(n).barriers?.length,
    long: (n) => lv(n).carts.some((c) => c.role === 3),
    train: (n) => lv(n).carts.some((c) => c.role === 1),
    lock: (n) => lv(n).carts.some((c) => c.lock > 0),
    spin: (n) => lv(n).carts.some((c) => c.spin),
    fog: (n) => lv(n).carts.some((c) => c.fog),
    gate: (n) => !!lv(n).gates?.length,
  };
  for (const [k, n] of Object.entries(INTRO) as [keyof typeof INTRO, number][]) {
    if (!has[k](n)) { console.log(`INTRO LEVEL ${n} HAS NO ${k}`); failures++; }
    // Nothing shows up before its intro level.
    for (let m = 1; m < n; m++) if (has[k](m)) { console.log(`${k} SHOWS UP AT ${m}, BEFORE ITS INTRO ${n}`); failures++; break; }
  }
}
// The garage never stalls with a free dock (level 52: a shut gate in front of the last cart):
// bots play every shipped level; no game may end with a free dock and nothing able to leave.
// With a crane rescue, a stalled garage (locks) always gets going again.
{
  const shipped = readShipped();
  const upto = process.env.FULL ? shipped.length : Math.min(300, shipped.length);
  let stalls = 0;
  for (let n = 1; n <= upto; n++) {
    const lvl = unpack(n, shipped[n - 1]);
    const rng = makeRng(9000 + n);
    for (let t = 0; t < 30; t++) {
      const s = new Sim(lvl, false);
      while (s.status === 'play') {
        const m = s.movableCarts();
        s.send(m[Math.floor(rng.next() * m.length)]);
      }
      if (s.status === 'fail' && s.freeDocks() > 0 && s.jammed()) {
        if (stalls++ < 5) console.log(`GARAGE STALLS AT LEVEL ${n} WITH A FREE DOCK`);
        if (!(s.rescue() && s.status !== 'fail')) { console.log(`RESCUE DOES NOT FREE LEVEL ${n}`); failures++; }
      }
    }
  }
  if (stalls) { console.log(`${stalls} stalled games`); failures++; }
  // Level 52 itself: the corner cart behind the gate must always get out.
  {
    const lvl = unpack(52, shipped[51]);
    const rng = makeRng(52);
    for (let t = 0; t < 400; t++) {
      const s = new Sim(lvl, false);
      while (s.status === 'play') { const m = s.movableCarts(); s.send(m[Math.floor(rng.next() * m.length)]); }
      if (s.status === 'fail' && s.freeDocks() === s.dockCount) { console.log('LEVEL 52 STILL STALLS'); failures++; break; }
    }
  }
}
console.log(`${N} levels, ${failures} failures, total ${(performance.now() - t0).toFixed(0)}ms, slowest generation ${slowest.toFixed(0)}ms`);
process.exit(failures ? 1 : 0);
