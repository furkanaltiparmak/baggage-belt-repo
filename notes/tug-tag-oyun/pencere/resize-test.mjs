// Resizes the window through many sizes on each screen and checks the layout stays inside and centred.
import { createRequire } from 'module';
const require = createRequire('/Users/codex/Desktop/projects/mes/package.json');
const { chromium } = require('playwright');
const OUT = '/private/tmp/claude-502/s/570562644931/scratchpad/tt4/';
const SIZES = [[390, 844], [844, 390], [1024, 768], [1366, 1024], [768, 1024], [673, 841], [500, 500], [1280, 600], [320, 568], [1024, 1366], [390, 844]];
const b = await chromium.launch({ executablePath: '/Users/codex/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell' });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await p.route((u) => !/^http:\/\/127\.0\.0\.1:5411\//.test(u.href), (r) => r.abort());
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
await p.addInitScript(() => localStorage.setItem('CapacitorStorage.bagaj-bandi-save-v1', JSON.stringify({ v: 1, lang: 'tr', level: 34, stars: 12, coins: 5000, sound: false, music: false, analytics: false, notify: 'off', seenNotices: [1,2,3,4,5,6,7,8,9,10], levelStars: Array(33).fill(2), cards: [5, 3], bagsPaid: [0], unlocked: ['crane', 'sorter', 'dock'] })));
await p.goto('http://127.0.0.1:5411/?lang=tr');
await p.waitForFunction(() => document.querySelector('#screen.home'), null, { timeout: 30000 });
await p.waitForTimeout(800);
await p.evaluate(() => document.querySelectorAll('.mwrap').forEach((x) => x.remove()));
const problems = [];
const check = async (screen, w, h) => {
  const r = await p.evaluate((screen) => {
    const out = [];
    const W = innerWidth, H = innerHeight;
    if (document.documentElement.scrollWidth > W + 1) out.push('page scrolls sideways');
    const inside = (sel, need = true) => {
      const el = document.querySelector(sel);
      if (!el) { if (need) out.push(`${sel} missing`); return null; }
      const b = el.getBoundingClientRect();
      if (b.width === 0) return b;
      if (b.left < -1 || b.right > W + 1 || b.top < -1 || b.bottom > H + 1) out.push(`${sel} outside (${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.right)},${Math.round(b.bottom)})`);
      return b;
    };
    const appw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--appw'));
    if (screen === 'game') {
      const hud = inside('#hud .flt'); inside('#boosters .bubble');
      // centred: HUD's middle near the window's middle
      if (hud && Math.abs((hud.left + hud.right) / 2 - W / 2) > W * 0.1) out.push('HUD off centre');
      const g = document.querySelector('#guide');
    } else {
      const scr = document.querySelector('#screen').getBoundingClientRect();
      if (Math.abs(scr.width - appw) > 2) out.push(`screen width ${scr.width} != appw ${appw}`);
      if (Math.abs((scr.left + scr.right) / 2 - W / 2) > 2) out.push('screen off centre');
      inside('.tabbar'); inside('.topbar');
      if (screen === 'home') { inside('.cta'); inside('.hpc'); const t = document.querySelector('.tabbar').getBoundingClientRect(), c = document.querySelector('.cta').getBoundingClientRect(); if (c.bottom > t.top + 1) out.push('cta under tabbar'); const hc = document.querySelector('.hpcbox').getBoundingClientRect(); const rows = document.querySelector('.hpcfoot').getBoundingClientRect(); if (hc.bottom > rows.top + 1) out.push('card over its foot'); if (rows.bottom > c.top + 1) out.push('foot under cta'); const hit = document.elementFromPoint((c.left + c.right) / 2, (c.top + c.bottom) / 2); if (!hit || !hit.closest('.cta')) out.push('cta not visible'); if (c.height < 30) out.push('cta squashed ' + c.height); }
    }
    return { out, appw, p: getComputedStyle(document.documentElement).getPropertyValue('--p') };
  }, screen);
  if (r.out.length) problems.push(`${screen} ${w}x${h}: ${r.out.join('; ')}`);
  return r;
};
const run = async (screen, enter) => {
  await enter();
  for (const [w, h] of SIZES) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(450);
    await check(screen, w, h);
    await p.screenshot({ path: `${OUT}${screen}-${w}x${h}.png` });
  }
};
await run('home', async () => p.click('[data-tab="play"]'));
await run('levels', async () => p.click('[data-tab="levels"]'));
await run('bags', async () => p.click('[data-tab="cards"]'));
await run('bag', async () => p.click('[data-bag="1"]'));
await run('game', async () => { await p.click('[data-tab="play"]'); await p.click('[data-go="play"]'); await p.waitForTimeout(2500); await p.evaluate(() => { document.querySelectorAll('.mwrap').forEach((x) => x.remove()); document.querySelectorAll('.tip,.tiersplash').forEach((x) => x.remove()); }); });
console.log(problems.length ? problems.join('\n') : 'layout ok');
console.log(errs.length ? errs.join('\n') : 'no errors');
await b.close();
