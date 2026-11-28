// Pre-generates shipped levels so the game never waits on the generator, in files of 100
// (src/levels/chunk-NNN.json). Usage: build-levels.ts <first chunk> <last chunk>
// Each level is also measured the way tests/levels.test.ts measures it; one that falls outside its
// tier band is generated again with another layout (salt), so the shipped tiers stay stable.
import { writeFileSync } from 'node:fs';
import { generateLevel, MEASURE_RUNS, TARGET } from '../src/core/generator.ts';
import { pack } from '../src/core/pack.ts';
import { makeRng } from '../src/core/rng.ts';
import { winRate } from '../src/core/solver.ts';
const CHUNK = 100;
const from = Number(process.argv[2] ?? 0);
const to = Number(process.argv[3] ?? from);
for (let c = from; c <= to; c++) {
  const out = [];
  let redone = 0;
  for (let L = c * CHUNK + 1; L <= (c + 1) * CHUNK; L++) {
    let lvl = generateLevel(L);
    for (let salt = 1; salt <= 6; salt++) {
      const [lo, hi] = TARGET[lvl.tier];
      const wr = winRate(lvl, makeRng(5000 + L), MEASURE_RUNS);
      if (L <= 3 || (wr >= lo - 0.03 && wr <= hi + 0.03)) break;
      redone++;
      lvl = generateLevel(L, salt);
    }
    out.push(pack(lvl));
  }
  writeFileSync(new URL(`../src/levels/chunk-${String(c).padStart(3, '0')}.json`, import.meta.url), JSON.stringify(out));
  console.log(`chunk ${c}: levels ${c * CHUNK + 1}-${(c + 1) * CHUNK} (${redone} regenerated after the tier check)`);
}
