// Pre-generates the shipped levels so the game never waits on the generator.
import { writeFileSync } from 'node:fs';
import { generateLevel } from '../src/core/generator.ts';
import { pack } from '../src/core/pack.ts';
const N = Number(process.argv[2] ?? 500);
const out = [];
for (let L = 1; L <= N; L++) out.push(pack(generateLevel(L)));
writeFileSync(new URL('../src/levels/levels.json', import.meta.url), JSON.stringify(out));
console.log(`wrote ${N} levels`);
