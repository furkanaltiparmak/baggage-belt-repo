#!/usr/bin/env node
// Measures how hard each judge bot × multiplier really is, on one common scale, so the panel's
// difficulty map (Zorluk haritası) can place groups that are not made yet. For every pair it makes
// one ten-level group (levels 151–160: the usual rhythm of tiers) with the panel's own worker and
// reads all three bots' win rates of every level. Difficulty = 100 − the mean win rate of B0, B3
// and H10. Runs on this computer only, writes server/railway/difficulty-scale.json.
//
//   node tools/calibrate-difficulty.js [--workers N] [--groups 2] [--mults 0.5,0.6]
// With --mults only those multipliers are measured and merged into the existing file.
import os from 'node:os';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { tierFor } from '../core/tier.ts';
import { bandFor, PRESETS } from '../difficulty.js';

const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? def : process.argv[i + 1]; };
const perf = (() => { try { return Number(execSync('sysctl -n hw.perflevel0.physicalcpu').toString()); } catch { return os.availableParallelism(); } })();
const workers = Number(arg('workers', Math.max(1, perf - 1)));
const groups = Number(arg('groups', 2));
const only = arg('mults') ? String(arg('mults')).split(',').map(Number) : null;
const MULTS = only ?? PRESETS;
const BOTS = ['b0', 'b3', 'h10'];
const FROM = 151;

const jobs = [];
for (const bot of BOTS) for (const mult of MULTS) for (let g = 0; g < groups; g++) for (let k = 0; k < 10; k++) {
  const n = FROM + k;
  const tier = tierFor(n);
  jobs.push({ bot, mult, n, tier, salt: 1000 * g + k + 1, target: bandFor(tier, mult) });
}
// Slow judges first, so the long ones do not finish last on a single core.
jobs.sort((a, b) => BOTS.indexOf(b.bot) - BOTS.indexOf(a.bot));
console.log(`${jobs.length} bölüm, ${workers} çekirdek`);

const results = [];
let next = 0, done = 0;
const t0 = Date.now();
async function run() {
  const w = new Worker(new URL('../levelwork.js', import.meta.url));
  const call = (args) => new Promise((resolve, reject) => {
    const on = ({ ok, result, error }) => { w.off('message', on); ok ? resolve(result) : reject(new Error(error)); };
    w.on('message', on);
    w.postMessage({ id: 1, job: 'generate', args });
  });
  try {
    while (next < jobs.length) {
      const j = jobs[next++];
      try {
        const r = await call({ n: j.n, salt: j.salt, bot: j.bot, target: j.target });
        if (r.solvable && r.bots) results.push({ bot: j.bot, mult: j.mult, tier: j.tier, bots: r.bots, inBand: r.inBand !== false });
      } catch (e) { console.log('hata', j.bot, j.mult, j.n, e.message); }
      done++;
      if (done % 10 === 0) console.log(`  ${done}/${jobs.length} · ${((Date.now() - t0) / 60000).toFixed(1)} dk`);
    }
  } finally { await w.terminate(); }
}
await Promise.all(Array.from({ length: workers }, run));

const out = new URL('../difficulty-scale.json', import.meta.url);
const old = only && existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : null;
const scale = { ...(old?.scale ?? {}) };
for (const bot of BOTS) for (const mult of MULTS) {
  const rs = results.filter((r) => r.bot === bot && r.mult === mult);
  if (!rs.length) continue;
  const d = rs.map((r) => 100 - (r.bots.b0 + r.bots.b3 + r.bots.h10) / 3);
  const mean = (xs) => Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10;
  scale[`${bot}|${mult}`] = { d: mean(d), n: rs.length, b0: mean(rs.map((r) => r.bots.b0)), b3: mean(rs.map((r) => r.bots.b3)), h10: mean(rs.map((r) => r.bots.h10)) };
}
writeFileSync(out, JSON.stringify({ made: new Date().toISOString().slice(0, 10), levels: `${FROM}–${FROM + 9}`, groups, scale }, null, 1) + '\n');
console.log(`\nBitti · ${((Date.now() - t0) / 60000).toFixed(1)} dk`);
for (const [k, v] of Object.entries(scale).filter(([k]) => MULTS.includes(Number(k.split('|')[1])))) console.log(`  ${k.padEnd(9)} zorluk ${String(v.d).padStart(5)} · B0 %${v.b0} B3 %${v.b3} H10 %${v.h10} (${v.n} bölüm)`);
