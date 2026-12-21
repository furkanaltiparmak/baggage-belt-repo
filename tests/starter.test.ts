// Starter pack (src/core/starter.ts): the offer is ready at the first win of level 15 (panel `shop.starter.from`)
// and lasts 24 hours (`hours`) from its first home sheet, never again once bought or run out, never when the panel switches it off; its
// contents are given once per player (never on a restore), and a look already owned comes as its coin value.
// Run: node --experimental-strip-types tests/starter.test.ts (part of `npm test`).
import { STARTER, STARTER_DEFAULT, freshStarter, parseStarter, starterActive, starterContents, starterLeft, starterLoad, starterOpen, starterSheetDue, starterStart, starterTabCount } from '../src/core/starter.ts';
import { readFileSync } from 'node:fs';

let failures = 0;
let checks = 0;
const eq = (what: string, got: unknown, want: unknown) => {
  checks++;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures++;
    console.log(`FAIL ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
};
const H = 3_600_000;
const T0 = Date.UTC(2026, 11, 21, 12);

// Panel rules.
eq('defaults', parseStarter(undefined), { on: true, from: 15, hours: 24 });
eq('default constant', STARTER_DEFAULT, { on: true, from: 15, hours: 24 });
eq('panel values', parseStarter({ on: true, from: 20, hours: 24 }), { on: true, from: 20, hours: 24 });
eq('switched off', parseStarter({ on: false }).on, false);
eq('bad values fall back', parseStarter({ from: 0, hours: 9999 }), { on: true, from: 15, hours: 24 });
eq('not an object', parseStarter('x'), STARTER_DEFAULT);

// Ready at the win, time from the first sheet.
const R = STARTER_DEFAULT;
let s = freshStarter();
eq('not ready before level 15', starterOpen(s, R, 14, T0).ready, false);
s = starterOpen(s, R, 15, T0);
eq('ready at level 15', [s.ready, s.at], [true, 0]);
eq('ready: no time running yet', starterActive(s, R, T0 + 30 * H), false);
eq('ready once', starterOpen(s, R, 16, T0 + 5 * H), s);
eq('a later first win makes it ready too', starterOpen(freshStarter(), R, 22, T0).ready, true);
eq('panel off: never ready', starterOpen(freshStarter(), { ...R, on: false }, 30, T0).ready, false);
eq('panel level 20', starterOpen(freshStarter(), { ...R, from: 20 }, 19, T0).ready, false);
// A player who stays away two days after the win still gets the sheet, and the full 24 hours from it.
eq('sheet due days later', starterSheetDue(s, R, T0 + 50 * H), true);
const SHOWN = T0 + 50 * H;
s = starterStart(s, SHOWN);
eq('time starts at the first sheet', [s.at, s.sheet], [SHOWN, true]);
eq('sheet once', starterSheetDue(s, R, SHOWN + H), false);
eq('a second start keeps the first time', starterStart(s, SHOWN + 5 * H).at, SHOWN);

// Duration: 24 hours from the first sheet.
eq('runs right after', starterActive(s, R, SHOWN), true);
eq('23 h left at 1 h', Math.round(starterLeft(s, R, SHOWN + H) / H), 23);
eq('runs at 23:59', starterActive(s, R, SHOWN + 24 * H - 60_000), true);
eq('ends at 24 h', starterActive(s, R, SHOWN + 24 * H), false);
eq('ended: 0 left', starterLeft(s, R, SHOWN + 26 * H), 0);
eq('panel hours 48', starterActive(s, { ...R, hours: 48 }, SHOWN + 30 * H), true);
eq('panel off later: hidden', starterActive(s, { ...R, on: false }, SHOWN + H), false);
eq('panel off: no sheet', starterSheetDue(starterOpen(freshStarter(), R, 15, T0), { ...R, on: false }), false);
eq('bought: hidden', starterActive({ ...s, granted: true }, R, SHOWN + H), false);
eq('bought before its sheet: no sheet', starterSheetDue({ ...starterOpen(freshStarter(), R, 15, T0), granted: true }, R), false);
eq('ended stays ended (no reopen)', starterOpen(s, R, 40, SHOWN + 60 * H), s);
eq('ended: no sheet again', starterSheetDue(s, R, SHOWN + 60 * H), false);

// Saves from test builds that started the time at the win: ready, time from the first sheet.
eq('old save, sheet not shown', starterLoad({ at: T0, granted: false, sheet: false }), { ready: true, at: 0, granted: false, sheet: false });
eq('old save, sheet shown: kept', starterLoad({ at: T0, granted: false, sheet: true }), { ready: false, at: T0, granted: false, sheet: true });
eq('no save', starterLoad(undefined), freshStarter());

// The shop tab's countdown: "23 sa" while hours are left, "45 dk" in the last hour, gone when it ends.
eq('tab at start', starterTabCount(24 * H), { unit: 'h', n: 24 });
eq('tab 23:59', starterTabCount(24 * H - 60_000), { unit: 'h', n: 23 });
eq('tab 1:00', starterTabCount(H), { unit: 'h', n: 1 });
eq('tab 59:59 → minutes', starterTabCount(H - 1000), { unit: 'm', n: 60 });
eq('tab 45 min', starterTabCount(45 * 60_000), { unit: 'm', n: 45 });
eq('tab last seconds', starterTabCount(20_000), { unit: 'm', n: 1 });
eq('tab gone at the end', starterTabCount(0), null);

// Contents: once per player, never on a restore; an owned look as its coin value.
eq('buy', starterContents('buy', false, false, 2500), { coins: 2500, boosters: 3, look: 'car-van' });
eq('pack constant', STARTER, { coins: 2500, boosters: 3, look: 'car-van' });
eq('unfinished purchase delivered', starterContents('unfinished', false, false, 2500)?.coins, 2500);
eq('store update delivered', starterContents('update', false, false, 2500)?.look, 'car-van');
eq('second time: nothing', starterContents('buy', true, false, 2500), null);
eq('unfinished after granted: nothing', starterContents('unfinished', true, false, 2500), null);
eq('restore: nothing', starterContents('restore', false, false, 2500), null);
eq('look owned: its coins instead', starterContents('buy', false, true, 2500), { coins: 5000, boosters: 3, look: null });
eq('look owned, panel price 3000', starterContents('buy', false, true, 3000)?.coins, 5500);
eq('look owned, bad price', starterContents('buy', false, true, -5)?.coins, 2500);

// One-time guard across a whole flow: two reports of the purchase give the contents once.
{
  let granted = false;
  let coins = 0;
  for (const src of ['buy', 'update', 'unfinished'] as const) {
    const c = starterContents(src, granted, false, 2500);
    if (c) { coins += c.coins; granted = true; }
  }
  eq('three reports, one delivery', coins, 2500);
}

// Products (src/config.ts reads Vite's env, so its PRODUCTS list is read as text here): the new consumable at
// $1.99, the ad-free prices, the shop event id.
const cfg = readFileSync('src/config.ts', 'utf8');
const row = (k: string) => cfg.match(new RegExp(`\\{ id: \`\\$\\{BUNDLE_ID\\}\\.${k}\`[^}]*\\}`))?.[0] ?? '';
eq('starter product', /kind: 'starter', coins: 2500, boosters: 3, consumable: true, fallbackPrice: '\$1\.99'/.test(row('starter')), true);
eq('no ads $5.99', /fallbackPrice: '\$5\.99'/.test(row('noads')), true);
eq('no ads plus $8.99: 4000 coins, 4 of each booster', /coins: 4000, boosters: 4, consumable: false, fallbackPrice: '\$8\.99'/.test(row('noadsplus')), true);
eq('shop event id', /k === 'starter'/.test(cfg), true);

console.log(`starter: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
