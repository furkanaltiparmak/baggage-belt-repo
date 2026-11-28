// Pre-generates the shipped levels so the game never waits on the generator. Each level is also
// measured the way tests/levels.test.ts measures it; one that falls outside its tier band is
// generated again with another layout (salt), so the shipped tiers stay stable.
import { writeFileSync } from 'node:fs';
import { generateLevel, MEASURE_RUNS, TARGET } from '../src/core/generator.ts';
import { pack } from '../src/core/pack.ts';
import { makeRng } from '../src/core/rng.ts';
import { winRate } from '../src/core/solver.ts';
const N = Number(process.argv[2] ?? 500);
const out = [];
let redone = 0;
for (let L = 1; L <= N; L++) {
  let lvl = generateLevel(L);
  for (let salt = 1; salt <= 6; salt++) {
    const [lo, hi] = TARGET[lvl.tier];
    const wr = winRate(lvl, makeRng(5000 + L), MEASURE_RUNS);
    if (wr >= lo - 0.03 && wr <= hi + 0.03) break;
    redone++;
    lvl = generateLevel(L, salt);
  }
  out.push(pack(lvl));
}
writeFileSync(new URL('../src/levels/levels.json', import.meta.url), JSON.stringify(out));
console.log(`wrote ${N} levels (${redone} regenerated after the tier check)`);
