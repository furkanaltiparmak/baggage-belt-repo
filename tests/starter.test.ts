// Starter pack (src/core/starter.ts): the offer opens at the first win of level 15 (panel `shop.starter.from`)
// and lasts 48 hours (`hours`), never again once bought or run out, never when the panel switches it off; its
// contents are given once per player (never on a restore), and a look already owned comes as its coin value.
// Run: node --experimental-strip-types tests/starter.test.ts (part of `npm test`).
import { STARTER, STARTER_DEFAULT, freshStarter, parseStarter, starterActive, starterContents, starterLeft, starterOpen, starterSheetDue } from '../src/core/starter.ts';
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
eq('defaults', parseStarter(undefined), { on: true, from: 15, hours: 48 });
eq('default constant', STARTER_DEFAULT, { on: true, from: 15, hours: 48 });
eq('panel values', parseStarter({ on: true, from: 20, hours: 24 }), { on: true, from: 20, hours: 24 });
eq('switched off', parseStarter({ on: false }).on, false);
eq('bad values fall back', parseStarter({ from: 0, hours: 9999 }), { on: true, from: 15, hours: 48 });
eq('not an object', parseStarter('x'), STARTER_DEFAULT);

// Opening.
const R = STARTER_DEFAULT;
let s = freshStarter();
eq('closed before level 15', starterOpen(s, R, 14, T0).at, 0);
s = starterOpen(s, R, 15, T0);
eq('opens at level 15', s.at, T0);
eq('opens once (its time kept)', starterOpen(s, R, 16, T0 + 5 * H).at, T0);
eq('a later first win opens too', starterOpen(freshStarter(), R, 22, T0).at, T0);
eq('panel off: never opens', starterOpen(freshStarter(), { ...R, on: false }, 30, T0).at, 0);
eq('panel level 20', starterOpen(freshStarter(), { ...R, from: 20 }, 19, T0).at, 0);

// Duration: 48 hours from the win.
eq('runs right after', starterActive(s, R, T0), true);
eq('47 h left at 1 h', Math.round(starterLeft(s, R, T0 + H) / H), 47);
eq('runs at 47:59', starterActive(s, R, T0 + 48 * H - 60_000), true);
eq('ends at 48 h', starterActive(s, R, T0 + 48 * H), false);
eq('ended: 0 left', starterLeft(s, R, T0 + 50 * H), 0);
eq('panel hours 24', starterActive(s, { ...R, hours: 24 }, T0 + 30 * H), false);
eq('panel off later: hidden', starterActive(s, { ...R, on: false }, T0 + H), false);
eq('bought: hidden', starterActive({ ...s, granted: true }, R, T0 + H), false);
eq('ended stays ended (no reopen)', starterOpen(s, R, 40, T0 + 60 * H).at, T0);

// The home sheet: once, while the offer runs.
eq('sheet due', starterSheetDue(s, R, T0 + H), true);
eq('sheet once', starterSheetDue({ ...s, sheet: true }, R, T0 + H), false);
eq('no sheet after the end', starterSheetDue(s, R, T0 + 49 * H), false);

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
