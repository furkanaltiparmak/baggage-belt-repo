// Checks for version 1.1's city plan (src/core/cities.ts): run with
// node --experimental-strip-types tests/cities.test.ts
import { readFileSync } from 'node:fs';
import { cardOf, cityFirst, cityLen, cityOf, cityPlanRaw, isFinale, planName, setCityPlan } from '../src/core/cities.ts';

let fails = 0;
const eq = (a: unknown, b: unknown, what: string) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) { console.log('FAIL', what, a, '!==', b); fails++; }
};

// No plan (1.0 server, or never reached the server): 20-level cities.
setCityPlan(undefined);
eq([cityOf(1), cityOf(20), cityOf(21), cityOf(100), cityOf(101)], [0, 0, 1, 4, 5], 'default cityOf');
eq([isFinale(20), isFinale(40), isFinale(21), isFinale(100)], [true, true, false, true], 'default finale');
eq([cityFirst(5), cityLen(5)], [101, 20], 'default first/len');

// A plan: five shipped cities of 20, then 30, then 10.
setCityPlan([[20, null], [20, null], [20, null], [20, null], [20, null], [30, 'Ankara|Ankara|Ankara'], [10, null]]);
eq([cityOf(100), cityOf(101), cityOf(130), cityOf(131), cityOf(140), cityOf(141), cityOf(160), cityOf(161)], [4, 5, 5, 6, 6, 7, 7, 8], 'plan cityOf');
eq([isFinale(100), isFinale(120), isFinale(130), isFinale(140), isFinale(160)], [true, false, true, true, true], 'plan finale');
eq([cityFirst(5), cityLen(5), cityFirst(6), cityFirst(7), cityLen(7)], [101, 30, 131, 141, 20], 'plan first/len');
eq([planName(5, 'en'), planName(5, 'ja'), planName(4, 'en')], ['Ankara', 'Ankara', null], 'plan names');

// Broken lists are refused (the caller then falls back to 20-level cities).
eq(setCityPlan([[0, null]]), false, 'zero length refused');
eq(setCityPlan([['x', null]]), false, 'non-number refused');
eq(setCityPlan('nope'), false, 'non-array refused');
eq(setCityPlan(null), true, 'null accepted (no plan)');
eq(cityOf(21), 1, 'after reset');

// 1.3.0: the panel sets each stop's postcard ([len, names, card]); without it, the stop's own number (as before).
const TOTAL = 300;
const specs = [...readFileSync('src/ui/postcard/specs.ts', 'utf8').matchAll(/^  c\('([^']*)'/gm)].map((m) => m[1].split('|')[0]);
setCityPlan([[20, 'İstanbul|Istanbul'], [20, null], [20, null], [20, null], [20, null], [20, 'Ankara|Ankara', 40], [20, 'Londra|London', 12], [20, null, 'x'], [20, null, -3]]);
eq(cardOf(5, TOTAL), { k: 40, set: true }, 'Ankara stop → card 40');
eq(specs[40 - 40], 'Ankara', 'card 40 is Ankara in specs.ts');
const hand = readFileSync('src/ui/locales/tr.ts', 'utf8').match(/export const cities = (\[[^\]]*\])/)![1];
eq((JSON.parse(hand) as string[])[12], 'Londra', 'card 12 is London (drawn by hand, the app\'s own city order)');
eq(cardOf(6, TOTAL), { k: 12, set: true }, 'London stop → card 12');
eq(cardOf(0, TOTAL), { k: 0, set: false }, 'no card: the stop number');
eq([cardOf(7, TOTAL), cardOf(8, TOTAL)], [{ k: 7, set: false }, { k: 8, set: false }], 'a broken card is ignored');
eq(cardOf(305, TOTAL), { k: 5, set: false }, 'past the plan: the stop number, starting over after 300');
eq(cityPlanRaw()[5], [20, 'Ankara|Ankara', 40], 'kept on the device with the card');
eq(cityPlanRaw()[1], [20, null], 'no card: kept as before');
setCityPlan(cityPlanRaw());
eq(cardOf(5, TOTAL), { k: 40, set: true }, 'the kept plan still has it');
setCityPlan([[20, 'Ankara|Ankara']]);
eq(cardOf(0, TOTAL), { k: 0, set: false }, 'an older panel (no card): unchanged behaviour');

// The 1.2.0 app reads [len, names] and ignores the third value (its setCityPlan, kept here as it shipped).
function setCityPlan120(list: unknown) {
  if (!Array.isArray(list)) return list == null;
  for (const e of list) {
    if (!Array.isArray(e)) return false;
    const [len] = e as [unknown, unknown];
    if (!Number.isInteger(len) || (len as number) < 1 || (len as number) > 500) return false;
  }
  return true;
}
eq(setCityPlan120([[20, 'Ankara|Ankara', 40], [30, null, 51]]), true, '1.2.0 accepts a plan with cards');

// Every place that draws or names a postcard goes through cardOf (home, Bags, bag detail, share).
const pc = readFileSync('src/ui/postcard/postcard.ts', 'utf8');
eq(/function cityCard\(i: number\): CityCard \{\n  const \{ k \} = cardOf\(i, CARD_TOTAL\);/.test(pc), true, 'drawing from cardOf');
eq(/export function cityLabel\(i: number\) \{\n  const panel = cityNameFor\(i, LANG\);/.test(pc), true, 'name from the panel first');
eq((pc.match(/i % CARD_TOTAL/g) ?? []).length, 0, 'no stop-number-only lookup left');

console.log(fails ? `${fails} failures` : 'cities: all checks passed');
if (fails) process.exit(1);
