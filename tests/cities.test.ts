// Checks for version 1.1's city plan (src/core/cities.ts): run with
// node --experimental-strip-types tests/cities.test.ts
import { cityFirst, cityLen, cityOf, isFinale, planName, setCityPlan } from '../src/core/cities.ts';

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

console.log(fails ? `${fails} failures` : 'cities: all checks passed');
if (fails) process.exit(1);
