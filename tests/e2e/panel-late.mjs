// A slow panel on a first start (no copy on the device): the home screen shows the daily puzzle and the
// challenge rows as soon as /levels.json answers — also when a pop-up was open meanwhile, and when the first
// try timed out (the game asks again a little later).
// Needs Playwright (not a dependency of the game) and a dev server started with a fake panel address:
//   VITE_LEVELS_URL=http://127.0.0.1:5413/__panel/levels.json npx vite --port 5413 --strictPort --host 127.0.0.1
//   PW_FROM=/path/to/a/project/with/playwright/package.json [PW_CHROME=/path/to/chrome] node tests/e2e/panel-late.mjs
// Nothing leaves the machine: every request outside the dev server is aborted; the panel is answered here.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(process.env.PW_FROM ?? import.meta.url);
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:5413';
const chunk = JSON.parse(readFileSync(new URL('../../src/levels/chunk-000.json', import.meta.url), 'utf8'));

const today = new Date();
const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const panel = {
  challenge: { id: 7, title: { en: 'Winter Marathon', 'zh-Hant': '冬季馬拉松' }, ends: Math.floor(Date.now() / 1000) + 7 * 86400, base: 100, bonus: 500, from: 21, levels: chunk.slice(5, 8) },
  daily: { on: true, from: 20, days: [{ id: Number(iso.replace(/-/g, '')), date: iso, n: 1, rev: 1, level: chunk[9], title: { en: 'Morning rush', 'zh-Hant': '早晨尖峰' } }] },
};

let failures = 0;
let checks = 0;
const ok = (what, cond) => {
  checks++;
  if (!cond) {
    failures++;
    console.log(`FAIL ${what}`);
  }
};

const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});

/** A first start (empty storage) at level 34; the panel answers after `delay` ms, or never on the first `drop` tries. */
async function run(name, { delay, drop = 0, lang = 'en', pop = false }) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  let asked = 0;
  await page.route('**/*', async (r) => {
    const u = new URL(r.request().url());
    if (u.origin !== BASE) return r.abort();
    if (u.pathname !== '/__panel/levels.json') return r.continue();
    asked++;
    if (asked <= drop) return; // never answered: the game's own timeout aborts it
    await new Promise((res) => setTimeout(res, delay));
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(panel) }).catch(() => {});
  });
  await page.addInitScript((lang) => {
    localStorage.clear();
    localStorage.setItem('CapacitorStorage.bagaj-bandi-save-v1', JSON.stringify({ v: 1, lang, level: 34, sound: false, music: false, analytics: false, notify: 'off', seenNotices: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], levelStars: Array(33).fill(3), tutorialDone: true, starter: { ready: false, at: 0, granted: true, sheet: true } }));
  }, lang);
  await page.goto(`${BASE}/?lang=${lang}`);
  await page.waitForFunction(() => document.querySelector('#screen.home'));
  await page.evaluate(() => document.querySelectorAll('.mwrap').forEach((x) => x.remove()));
  const rows = () => page.evaluate(() => ({ dp: !!document.querySelector('#screen.home .hrow.dp'), chal: document.querySelector('#screen.home .hrow.chal b')?.textContent ?? null }));
  ok(`${name}: no rows before the answer`, !(await rows()).chal);
  if (pop) await page.click('[data-go="settings"]');
  const wait = delay + (drop ? 6000 + 8000 : 0) + 2500;
  await page.waitForTimeout(wait);
  if (pop) {
    ok(`${name}: the pop-up is still open`, await page.evaluate(() => document.querySelector('#modal').childElementCount > 0));
    await page.keyboard.press('Escape');
    await page.evaluate(() => document.querySelectorAll('#modal > *').forEach((x) => x.remove()));
    await page.waitForTimeout(400);
  }
  const r = await rows();
  ok(`${name}: puzzle row shown (${JSON.stringify(r)})`, r.dp);
  ok(`${name}: challenge row shown`, !!r.chal);
  ok(`${name}: asked ${asked} time(s)`, asked === drop + 1);
  await page.close();
  return r;
}

await run('slow answer, home open', { delay: 4000 });
await run('slow answer under a pop-up', { delay: 3000, pop: true });
await run('first try timed out', { delay: 500, drop: 1 });
const zh = await run('zh-Hant titles', { delay: 300, lang: 'zh-Hant' });
ok(`zh-Hant challenge title (${zh.chal})`, zh.chal === '冬季馬拉松');

await browser.close();
console.log(`panel-late: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
