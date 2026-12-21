// The release the game downloads (/levels.json) must follow a publish made outside this process.
// Run: node server/railway/tools/release-cache.test.js   (no database: a fake one answers the two queries)
import { active, RELEASE_RECHECK_MS } from '../editor.js';

let failures = 0;
let checks = 0;
const eq = (what, got, want) => {
  checks++;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures++;
    console.log(`FAIL ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
};

// Fake database: one active release row; counts the small check and the full load.
const rel = (version, created) => ({ version, created: String(created), levels: { 1: `lv-v${version}` }, open: 150, cards: 30, names: {}, cities: [[20, `Ankara-v${version}`]], codes: ['ESB'] });
let row = rel(1, 1000);
const asked = { head: 0, full: 0 };
const db = {
  async query(sql) {
    if (/^SELECT version, created FROM level_releases WHERE active/.test(sql)) { asked.head++; return { rows: row ? [{ version: row.version, created: row.created }] : [] }; }
    if (/^SELECT version, created, levels/.test(sql)) { asked.full++; return { rows: row ? [row] : [] }; }
    throw new Error(`unexpected query: ${sql}`);
  },
};

// A clock the test moves.
let t = 1_000_000;
Date.now = () => t;

const a1 = await active(db);
eq('first call loads the active release', [a1.v, a1.id, asked.full], [1, '1-1000', 1]);

// Inside the window: no query at all.
t += RELEASE_RECHECK_MS - 1;
eq('kept inside the window', (await active(db)).v, 1);
eq('no query inside the window', asked, { head: 0, full: 1 });

// After the window, same release: one small check, same object, no reload.
t += 2;
const a2 = await active(db);
eq('same release after the window', [a2 === a1, asked.head, asked.full], [true, 1, 1]);

// Another process publishes v2 (what happened on staging: a script, not the panel's own request).
row = rel(2, 2000);
eq('still v1 right after (inside the new window)', (await active(db)).v, 1);
t += RELEASE_RECHECK_MS;
const a3 = await active(db);
eq('v2 once the window passes', [a3.v, a3.id, a3.levels[1], a3.cities[0][1]], [2, '2-2000', 'lv-v2', 'Ankara-v2']);
eq('one more full load for v2', asked.full, 2);

// Same version number again but a new publish time (database rebuilt): also a new release.
row = rel(2, 3000);
t += RELEASE_RECHECK_MS;
eq('new publish time is a new release', (await active(db)).id, '2-3000');

// Nothing active any more: the game falls back to its bundled levels (v 0).
row = null;
t += RELEASE_RECHECK_MS;
eq('no active release -> v 0', [(await active(db)).v, (await active(db)).id], [0, '0']);

console.log(`${checks - failures}/${checks} checks passed`);
process.exit(failures ? 1 : 0);
