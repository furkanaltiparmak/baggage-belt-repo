/**
 * Puts levels published from the panel into the levels that ship with the app (src/levels/chunk-000.json),
 * so a new install plays them offline from the first launch. Used for version 1.1: the rebuilt
 * levels 31–100, once they are published from the panel ("Yayınlar", with the rebuild box ticked).
 *
 *   node --experimental-strip-types scripts/bundle-levels.ts <levels.json file or URL> [from] [to] [--write]
 *
 * Reads the full /levels.json answer (its `levels` map), checks every level in from…to (default
 * 31…100) is there and well formed, and that each one wins with the solver; without --write it only
 * reports what would change. Nothing is published anywhere: it reads, and writes one local file.
 * Afterwards run `npm test`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { unpack, type Packed } from '../src/core/pack.ts';
import { solve } from '../src/core/solver.ts';

const [src, a = '31', b = '100'] = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const write = process.argv.includes('--write');
if (!src) {
  console.error('usage: bundle-levels.ts <levels.json file or URL> [from] [to] [--write]');
  process.exit(1);
}
const from = Number(a), to = Number(b);
if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to > 100 || from > to) {
  console.error('from/to must be within 1…100 (only the first file ships with the app)');
  process.exit(1);
}

const text = /^https?:\/\//.test(src) ? await (await fetch(src, { cache: 'no-store' })).text() : readFileSync(src, 'utf8');
const release = JSON.parse(text) as { v?: number; levels?: Record<string, Packed> };
if (!release.levels) {
  console.error('No `levels` in this file: fetch /levels.json without ?have= to get the full answer.');
  process.exit(1);
}

const valid = (q: Packed) => !!q && typeof q === 'object' && /^[enhs]$/.test(q.t) && Number.isInteger(q.c) && Number.isInteger(q.r)
  && q.c >= 2 && q.c <= 9 && q.r >= 2 && q.r <= 12 && Number.isInteger(q.b) && Number.isInteger(q.d) && q.d >= 1 && q.d <= 7
  && Array.isArray(q.f) && Array.isArray(q.g) && q.g.length > 0 && q.g.every((c) => Array.isArray(c) && c.length >= 8)
  && typeof q.q === 'string' && /^[0-7]+$/.test(q.q);

const file = new URL('../src/levels/chunk-000.json', import.meta.url);
const chunk = JSON.parse(readFileSync(file, 'utf8')) as Packed[];
const missing: number[] = [], broken: number[] = [], unsolved: number[] = [];
let changed = 0, same = 0;
for (let n = from; n <= to; n++) {
  const p = release.levels[String(n)];
  if (!p) { missing.push(n); continue; }
  if (!valid(p)) { broken.push(n); continue; }
  const s = solve(unpack(n, p), 200000);
  if (s.solvable !== true) { unsolved.push(n); continue; }
  if (JSON.stringify(chunk[n - 1]) === JSON.stringify(p)) same++;
  else { chunk[n - 1] = p; changed++; }
}
console.log(`release v${release.v ?? '?'}: levels ${from}–${to}: ${changed} new, ${same} already the same`);
if (missing.length) console.log(`not in this release (shipped level kept): ${missing.join(', ')}`);
if (broken.length) console.log(`malformed (skipped): ${broken.join(', ')}`);
if (unsolved.length) console.log(`solver found no win (skipped): ${unsolved.join(', ')}`);
if (broken.length || unsolved.length) process.exitCode = 1;
if (write && changed && !broken.length && !unsolved.length) {
  writeFileSync(file, JSON.stringify(chunk));
  console.log('src/levels/chunk-000.json written. Now run: npm test');
} else if (write) console.log('Nothing written.');
else console.log('Dry run: add --write to change src/levels/chunk-000.json.');
