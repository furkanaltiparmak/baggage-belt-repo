// 1.3.0 looks and bags (src/core/cosmetics.ts, src/core/bags.ts): ids, sets, the theme migration, the
// bag rules (label at the big departure, card with stars, paid once) and the Turkish name endings.
// Run: node --experimental-strip-types tests/looks.test.ts (part of `npm test`).
import { CARS, BAGS, BELTS, SETS, SET_PARTS, LOOK_PRICES, dropThemes, grantLook, lookKind, outfitOf, ownsLook, roundSetPrice, setPrice } from '../src/core/cosmetics.ts';
import { bagState, canBuild, pieceCost, unpaidBags } from '../src/core/bags.ts';

let failures = 0;
let checks = 0;
const eq = (what: string, got: unknown, want: unknown) => {
  checks++;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures++;
    console.log(`FAIL ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
};

// The panel's ids.
eq('cars', CARS.length, 7);
eq('bags', BAGS.length, 6);
eq('belts', BELTS.length, 5);
eq('sets', SETS.length, 4);
eq('kind car', lookKind('car-old'), 'car');
eq('kind set', lookKind('set-night'), 'set');
eq('kind unknown look', lookKind('car-nope'), null);
eq('kind theme', lookKind('theme:snow'), null);
eq('kind trail', lookKind('trail:stars'), null);
for (const s of SETS) {
  const parts = SET_PARTS[s];
  eq(`${s} parts`, [CARS.includes(parts[0] as never), BAGS.includes(parts[1] as never), BELTS.includes(parts[2] as never)], [true, true, true]);
  eq(`${s} cheaper than parts`, LOOK_PRICES[s] < parts.reduce((a, p) => a + LOOK_PRICES[p], 0), true);
}
for (const id of [...CARS, ...BAGS, ...BELTS, ...SETS]) eq(`${id} has a price`, LOOK_PRICES[id] > 0, true);

// Buying a set gives its parts; owning the parts owns the set.
eq('grant set', grantLook(['trail:stars'], 'set-toy'), ['trail:stars', 'set-toy', 'car-toy', 'bag-dots', 'belt-rubber']);
eq('grant twice', grantLook(['car-old'], 'car-old'), ['car-old']);
eq('owns set by parts', ownsLook(['car-race', 'bag-sticker', 'belt-neon'], 'set-night'), true);
eq('not all parts', ownsLook(['car-race', 'bag-sticker'], 'set-night'), false);

// Worn looks: only owned ones count.
const owned = ['car-old', 'bag-dots'];
eq('outfit', outfitOf({ car: 'car-old', bag: 'bag-dots', belt: 'belt-neon' }, (id) => owned.includes(id)), { car: 'car-old', bag: 'bag-dots', belt: '' });
eq('outfit wrong slot', outfitOf({ car: 'bag-dots', bag: '', belt: '' }, () => true), { car: '', bag: '', belt: '' });

// Migration: themes leave the save; effects stay.
const old: { owned: string[]; seenNew: Record<string, number>; tried: string[] } & Record<string, unknown> = {
  owned: ['theme:snow', 'trail:stars', 'theme:vip'], seenNew: { 'theme:vip': 3, 'trail:flaps': 4 }, tried: ['theme:paris', 'tap:stamp'], theme: 'snow', giftDone: true,
};
eq('drop changed', dropThemes(old), true);
eq('drop owned', old.owned, ['trail:stars']);
eq('drop seen', old.seenNew, { 'trail:flaps': 4 });
eq('drop tried', old.tried, ['tap:stamp']);
eq('drop fields', ['theme' in old, 'giftDone' in old], [false, false]);
eq('drop again', dropThemes(old), false);

// Bags: stops of 20 levels (no plan loaded). Player on level 34 (stop 1, Paris).
const s = { level: 34, cards: [5, 3], bagsPaid: [] as number[], stars: 10 };
const b0 = bagState(0, s), b1 = bagState(1, s), b2 = bagState(2, s), b3 = bagState(3, s);
eq('stop 0 label', b0.label, true);
eq('stop 0 complete', b0.complete, true);
eq('stop 1 progress', [b1.done, b1.len, b1.label, b1.pieces], [13, 20, false, 3]);
eq('next stop open', b2.open, true);
eq('later stop closed', b3.open, false);
eq('unpaid', unpaidBags(s), [0]);
eq('paid', unpaidBags({ ...s, bagsPaid: [0] }), []);
eq('Paris costs', [0, 1, 2, 3, 4].map((k) => pieceCost(1, k)), [4, 5, 6, 7, 9]);
eq('can build', canBuild(1, s, 99), true);
eq('too few stars', canBuild(1, { ...s, stars: 6 }, 99), false);
eq('unpublished', canBuild(1, s, 1), false);
eq('card done', canBuild(0, s, 99), false);
eq('next stop card ahead', canBuild(2, s, 99), true);
eq('closed stop', canBuild(3, s, 99), false);
// Card first, label later: complete only once the big departure is passed.
eq('card before label', bagState(1, { ...s, cards: [5, 5] }).complete, false);
eq('label then', bagState(1, { ...s, level: 41, cards: [5, 5] }).complete, true);

// Set prices: missing parts less the set discount (10 % by default), rounded down to a hundred.
const P = (id: string) => LOOK_PRICES[id];
eq('retro full', setPrice('set-retro', P, []), { price: 4200, full: 4700, missing: 3 });
eq('cargo full', setPrice('set-cargo', P, []).price, 5200);
eq('toy full', setPrice('set-toy', P, []).price, 3700);
eq('night full', setPrice('set-night', P, []).price, 6100);
for (const s of SETS) eq(`${s} default = computed`, LOOK_PRICES[s], setPrice(s, P, []).price);
eq('retro with car', setPrice('set-retro', P, ['car-old']), { price: 2400, full: 2700, missing: 2 });
eq('retro with car and bag', setPrice('set-retro', P, ['car-old', 'bag-leather']), { price: 1000, full: 1200, missing: 1 });
// Rounding: from 1000 up to a hundred, under 1000 to ten.
eq('round 2750', roundSetPrice(2750), 2700);
eq('round 4230', roundSetPrice(4230), 4200);
eq('round 1000', roundSetPrice(1000), 1000);
eq('round 999', roundSetPrice(999), 990);
eq('round 945', roundSetPrice(945), 940);
eq('round 270', roundSetPrice(270), 270);
eq('round 1080', roundSetPrice(1080), 1000);
eq('round 9', roundSetPrice(9), 0);
eq('round 0.9 × 1050 (float)', roundSetPrice((1050 * 90) / 100), 940);
eq('toy with car and bag (1000 × 0.9 = 900)', setPrice('set-toy', P, ['car-toy', 'bag-dots']).price, 900);
eq('night with belt', setPrice('set-night', P, ['belt-neon']).price, 4300);
eq('all parts owned', setPrice('set-toy', P, ['car-toy', 'bag-dots', 'belt-rubber']), { price: 0, full: 0, missing: 0 });
eq('other parts ignored', setPrice('set-retro', P, ['car-race', 'bag-metal']).price, 4200);
eq('round down 2750', setPrice('set-retro', () => 1000, ['car-old'], 0).price, 2000);
eq('round 2750 → 2700', setPrice('set-retro', (id) => (id === 'bag-leather' ? 1750 : 1000), ['car-old'], 0).price, 2700);
eq('discount 20', setPrice('set-retro', P, [], 20).price, 3700);
eq('discount 0', setPrice('set-retro', P, [], 0).price, 4700);
eq('discount capped at 90', setPrice('set-retro', P, [], 150).price, 470);
eq('discount below 0', setPrice('set-retro', P, [], -5).price, 4700);
eq('under a thousand to ten', setPrice('set-retro', () => 150, ['car-old']).price, 270);
eq('never free by rounding', setPrice('set-retro', () => 5, ['car-old']).price, 10);
eq('panel prices', setPrice('set-cargo', (id) => ({ 'car-cargo': 3000, 'bag-metal': 2000, 'belt-roller': 1000 })[id] ?? 0, []).price, 5400);

console.log(`looks: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
