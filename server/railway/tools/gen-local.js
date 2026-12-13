#!/usr/bin/env node
// Makes city levels on this computer, several at a time, and saves them as drafts in the panel's
// database: the same work as "Kaydet ve üret" on the Şehirler page (same worker, same judge bot
// and multiplier from the city plan), only faster. Nothing reaches players until the drafts are
// published from "Yayınlar" and the city is opened.
//
//   DATABASE_URL=… node tools/gen-local.js --from 121 --to 200            (shows what it would do)
//   DATABASE_URL=… node tools/gen-local.js --from 121 --to 200 --write    (makes and saves them)
//
// Options: --workers N (default: performance cores − 1), --skip-existing (leave levels that
// already have a draft or are published), --overwrite (make those again too).
// It never touches open levels, and stops if the panel is generating at the same time.
import os from 'node:os';
import { execSync } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import pg from 'pg';
import { BOTS } from '../core/bots.ts';
import { tierFor } from '../core/tier.ts';
import { bandFor } from '../difficulty.js';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return def;
  const v = process.argv[i + 1];
  return v === undefined || v.startsWith('--') ? true : v;
};
const from = Number(arg('from')), to = Number(arg('to'));
const write = !!arg('write', false), skip = !!arg('skip-existing', false), overwrite = !!arg('overwrite', false);
const perf = (() => { try { return Number(execSync('sysctl -n hw.perflevel0.physicalcpu').toString()); } catch { return os.availableParallelism(); } })();
const workers = Math.max(1, Number(arg('workers', Math.max(1, perf - 1))));
const fail = (m) => { console.error(`\n✗ ${m}\n`); process.exit(1); };
if (!process.env.DATABASE_URL) fail('DATABASE_URL yok.');
if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from) fail('--from ve --to gerekli (ör. --from 121 --to 200).');

const db = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false } });
await db.connect();
const now = () => Math.floor(Date.now() / 1000);

// The plan as the panel sees it (citiespage.js loadPlan), without writing anything.
const rows = (await db.query('SELECT idx, len, names, groups FROM city_plan ORDER BY idx')).rows;
let start = 1;
const plan = rows.map((r) => { const c = { ...r, start, end: start + r.len - 1, name: (r.names ?? '').split('|')[0] || `Şehir ${r.idx + 1}` }; start += r.len; return c; });
const planEnd = plan.at(-1)?.end ?? 0;
if (to > planEnd) fail(`Şehir planı ${planEnd}. bölümde bitiyor. Önce panelde "+ Yeni şehir" → "Sadece oluştur" ile şehir ekle.`);

const rel = (await db.query('SELECT version, levels, open FROM level_releases WHERE active ORDER BY version DESC LIMIT 1')).rows[0];
const open = rel?.open ?? 100;
const published = new Set(Object.keys(rel?.levels ?? {}).map(Number));
if (from <= open) fail(`${open}. bölüme kadar oyunculara açık; açık bölümler değişmez. --from en az ${open + 1} olmalı.`);
const busy = (await db.query('SELECT MIN(lv) AS lo, MAX(lv) AS hi FROM gen_queue WHERE NOT done')).rows[0];
if (busy.lo !== null) fail(`Panelde üretim sürüyor (${busy.lo}–${busy.hi}). Bitince ya da durdurunca tekrar çalıştır.`);
const drafts = new Set((await db.query('SELECT lv FROM level_drafts WHERE lv BETWEEN $1 AND $2', [from, to])).rows.map((r) => r.lv));

const jobs = [];
const existing = [];
for (let n = from; n <= to; n++) {
  const c = plan.find((x) => n >= x.start && n <= x.end);
  const g = c.groups[Math.floor((n - c.start) / 10)] ?? c.groups.at(-1);
  const tier = tierFor(n);
  const mult = g.mult?.[tier] ?? 1;
  const has = drafts.has(n) ? 'taslak' : published.has(n) ? 'yayında' : '';
  if (has) existing.push(`${n} (${has})`);
  if (has && !overwrite) continue;
  jobs.push({ n, tier, bot: g.bot, mult, target: bandFor(tier, mult), city: c });
}
if (existing.length && !skip && !overwrite) fail(`Bu bölümlerin zaten taslağı ya da yayında hali var: ${existing.join(', ')}.\n  Onları bırakmak için --skip-existing, yeniden üretmek için --overwrite ekle.`);

const botName = (id) => BOTS.find((b) => b.id === id)?.name ?? id;
console.log(`\nAçık son bölüm: ${open} · yayın v${rel?.version ?? 0} · ${jobs.length} bölüm · ${workers} çekirdek${existing.length ? ` · atlanan/yenilenen: ${existing.length}` : ''}`);
for (const c of plan.filter((x) => x.end >= from && x.start <= to)) {
  const js = jobs.filter((j) => j.city.idx === c.idx);
  if (!js.length) continue;
  const groups = [...new Set(js.map((j) => `${botName(j.bot)} ×${j.mult}`))].join(', ');
  console.log(`  ${c.name}: ${js[0].n}–${js.at(-1).n} (${js.length} bölüm) · ${groups}`);
}
if (!write) { console.log('\nDeneme: hiçbir şey üretilmedi ya da yazılmadı. Yapmak için --write ekle.\n'); await db.end(); process.exit(0); }
if (!jobs.length) { console.log('\nÜretilecek bölüm yok.\n'); await db.end(); process.exit(0); }

// Workers: the panel's own level worker (levelwork.js), one level each at a time.
const t0 = Date.now();
let done = 0, miss = 0, failed = 0, next = 0;
const label = (j) => `${j.city.name} ${j.city.start}–${j.city.end} (Mac)`;
async function runWorker() {
  const w = new Worker(new URL('../levelwork.js', import.meta.url));
  const call = (args) => new Promise((resolve, reject) => {
    const onMsg = ({ ok, result, error }) => { w.off('message', onMsg); ok ? resolve(result) : reject(new Error(error)); };
    w.on('message', onMsg);
    w.postMessage({ id: 1, job: 'generate', args });
  });
  try {
    while (next < jobs.length) {
      const j = jobs[next++];
      const t = Date.now();
      try {
        const r = await call({ n: j.n, salt: 1 + Math.floor(Math.random() * 1e6), bot: j.bot, target: j.target });
        if (!r.solvable) { failed++; console.log(`  ${j.n} çözülemedi, atlandı`); continue; }
        // Same row as the panel's saveDraft (editor.js).
        await db.query(`INSERT INTO level_drafts (lv, packed, info, note, created) VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (lv) DO UPDATE SET packed = EXCLUDED.packed, info = EXCLUDED.info, note = EXCLUDED.note, created = EXCLUDED.created`,
          [j.n, JSON.stringify(r.packed), JSON.stringify({ ...r, packed: undefined }), `${label(j)} · ${botName(j.bot)} ×${j.mult}`, now()]);
        done++;
        if (r.inBand === false) miss++;
        console.log(`  ${String(j.n).padStart(4)} ${j.tier.padEnd(6)} %${r.wr} (hedef ${r.band[0]}–${r.band[1]})${r.inBand === false ? ' hedef dışı' : ''} · ${((Date.now() - t) / 1000).toFixed(0)} sn · ${done}/${jobs.length}`);
      } catch (e) {
        failed++;
        console.log(`  ${j.n} hata: ${e.message}`);
      }
    }
  } finally {
    await w.terminate();
  }
}
await Promise.all(Array.from({ length: Math.min(workers, jobs.length) }, runWorker));
await db.end();
console.log(`\nBitti: ${done} bölüm taslakta${miss ? `, ${miss} tanesi hedefin dışında (en yakını alındı)` : ''}${failed ? `, ${failed} hata` : ''} · ${((Date.now() - t0) / 60000).toFixed(1)} dk.`);
console.log('Sıradaki adım: panelde Yayınlar\'dan yayınla, sonra Şehirler\'den oyunculara aç.\n');
