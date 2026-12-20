// Cosmetics discovery rules (src/core/discover.ts): panel `shop.discover` and the try, hint, new-dot rules (1.3.0: looks, no theme gift).
// Run: node --experimental-strip-types tests/discover.test.ts (part of `npm test`).
import { canTryOnce, DISCOVER_OFF, discoverDefaults, featuredId, hintLook, markTried, newLabel, parseDiscover, unseenNew, type DiscItem } from '../src/core/discover.ts';

let failures = 0;
let checks = 0;
const eq = (what: string, got: unknown, want: unknown) => {
  checks++;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures++;
    console.log(`FAIL ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
};

const IDS = ['car-old', 'car-toy', 'car-van', 'car-vip', 'set-retro', 'trail:flaps', 'win:tags'];
const P = (v: unknown) => parseDiscover(v, IDS);

// 1.2.0: every feature on by default; nothing sent, a wrong shape or a missing `on` keeps the defaults.
const DEF = { showcase: { featured: null, video: true }, tryIt: { effects: true }, hint: { everyDays: 3, minLevel: 10 }, newDot: { newDays: 7 } };
eq('undefined', P(undefined), DEF);
eq('array', P([]), DEF);
eq('empty', P({}), DEF);
eq('discoverDefaults', discoverDefaults(IDS), DEF);
eq('on missing', P({ shopShowcase: { featured: 'car-vip' } }).showcase?.featured, 'car-vip');
eq('introGift ignored', 'gift' in P({ introGift: { on: true, level: 20 } }), false);
eq('on not boolean', P({ shopShowcase: { on: 1 } }).showcase, DEF.showcase);
eq('feature not an object', P({ newDot: 'x', tryIt: [] }).newDot, DEF.newDot);
const all = P({ shopShowcase: { on: true }, introGift: { on: true }, tryIt: { on: true }, buyHint: { on: true }, newDot: { on: true } });
eq('only on', all, DEF);

// Only `on: false` turns a feature off, each on its own.
const offAll = P({ shopShowcase: { on: false }, introGift: { on: false }, tryIt: { on: false }, buyHint: { on: false }, newDot: { on: false } });
eq('all off', offAll, DISCOVER_OFF);
const oneOff = P({ tryIt: { on: false } });
eq('one off, rest on', [oneOff.tryIt, oneOff.newDot], [null, DEF.newDot]);

// Showcase.
eq('featured known look', P({ shopShowcase: { on: true, featured: 'car-vip', video: false } }).showcase, { featured: 'car-vip', video: false });
eq('featured unknown', P({ shopShowcase: { on: true, featured: 'car-nope' } }).showcase, { featured: null, video: true });
eq('featured not a look', P({ shopShowcase: { on: true, featured: 'trail:flaps' } }).showcase, { featured: null, video: true });

// Try, hint, dot: out of range takes the default; `perDay` is gone.
eq('perDay ignored', P({ tryIt: { on: true, perDay: 3 } }).tryIt, { effects: true });
eq('effects off', P({ tryIt: { on: true, effects: false } }).tryIt, { effects: false });
eq('everyDays 31', P({ buyHint: { on: true, everyDays: 31 } }).hint, DEF.hint);
eq('minLevel 0', P({ buyHint: { on: true, minLevel: 0, everyDays: 5 } }).hint, { everyDays: 5, minLevel: 10 });
eq('newDays 61', P({ newDot: { on: true, newDays: 61 } }).newDot, DEF.newDot);
eq('newDays 3', P({ newDot: { on: true, newDays: 3 } }).newDot, { newDays: 3 });

// Featured.
const items: DiscItem[] = [
  { id: 'car-old', kind: 'car', on: true, price: 1500, isNew: false },
  { id: 'bag-plaid', kind: 'bag', on: true, price: 2000, isNew: false },
  { id: 'car-vip', kind: 'car', on: true, price: 2000, isNew: true },
  { id: 'set-retro', kind: 'set', on: true, price: 2500, isNew: true },
  { id: 'belt-neon', kind: 'belt', on: false, price: 3000, isNew: true },
  { id: 'trail:flaps', kind: 'trail', on: true, price: 9000, isNew: true },
];
eq('featured off', featuredId(null, items), null);
eq('featured pick', featuredId({ featured: 'car-vip', video: true }, items), 'car-vip');
eq('featured pick off -> dearest new', featuredId({ featured: 'belt-neon', video: true }, items), 'set-retro');
eq('featured auto', featuredId({ featured: null, video: true }, items), 'set-retro');
const old = items.map((i) => ({ ...i, isNew: false }));
eq('featured none new -> dearest on sale', featuredId({ featured: null, video: true }, old), 'set-retro');
eq('featured none new, owned skipped', featuredId({ featured: null, video: true }, old, (id) => id === 'set-retro'), 'bag-plaid');
eq('featured none new, owns all', featuredId({ featured: null, video: true }, old, () => true), null);
eq('featured none new, free skipped', featuredId({ featured: null, video: true }, [{ id: 'car-toy', kind: 'car', on: true, price: 0, isNew: false }]), null);
eq('featured new skips owned', featuredId({ featured: null, video: true }, items, (id) => id === 'set-retro'), 'car-vip');
eq('featured owns all', featuredId({ featured: null, video: true }, items, () => true), null);

// Tries: once per item, ever.
eq('try off', canTryOnce(null, [], 'car-vip'), false);
eq('try fresh', canTryOnce({ effects: true }, [], 'car-vip'), true);
const t1 = markTried([], 'car-vip');
eq('mark', t1, ['car-vip']);
eq('tried', canTryOnce({ effects: true }, t1, 'car-vip'), false);
eq('other item', canTryOnce({ effects: true }, t1, 'tap:stamp'), true);
eq('mark twice', markTried(t1, 'car-vip'), ['car-vip']);
eq('mark keeps all', markTried(markTried(t1, 'tap:stamp'), 'win:tags'), ['car-vip', 'tap:stamp', 'win:tags']);

// Hint.
const H = { everyDays: 3, minLevel: 10 };
const base = { level: 20, today: 100, last: -1, coins: 2200, featured: 'set-retro' as string | null, items, owns: (id: string) => id === 'car-old' };
eq('hint off', hintLook(null, base), null);
eq('hint low level', hintLook(H, { ...base, level: 9 }), null);
eq('hint level 10', hintLook(H, { ...base, level: 10 }), 'car-vip');
eq('hint featured too dear -> newest affordable', hintLook(H, base), 'car-vip');
eq('hint featured affordable', hintLook(H, { ...base, coins: 2500 }), 'set-retro');
eq('hint off sale not offered', hintLook(H, { ...base, coins: 5000, featured: 'belt-neon' }), 'set-retro');
eq('hint too soon', hintLook(H, { ...base, last: 98 }), null);
eq('hint after 3 days', hintLook(H, { ...base, last: 97 }), 'car-vip');
eq('hint poor', hintLook(H, { ...base, coins: 1000 }), null);
eq('hint owns all affordable', hintLook(H, { ...base, owns: () => true }), null);
eq('hint skips trails', hintLook(H, { ...base, coins: 9000, featured: null, items: items.filter((i) => i.kind === 'trail') }), null);

// New dot and labels.
const ND = { newDays: 7 };
eq('unseen off', unseenNew(null, items, {}, () => false), []);
eq('unseen', unseenNew(ND, items, {}, () => false), ['car-vip', 'set-retro', 'trail:flaps']);
eq('unseen minus seen and owned', unseenNew(ND, items, { 'car-vip': 100 }, (id) => id === 'trail:flaps'), ['set-retro']);
const vip = items[2];
eq('label unseen', newLabel(ND, vip, {}, () => false, 200), true);
eq('label day 6', newLabel(ND, vip, { 'car-vip': 100 }, () => false, 106), true);
eq('label day 7', newLabel(ND, vip, { 'car-vip': 100 }, () => false, 107), false);
eq('label owned', newLabel(ND, vip, {}, () => true, 100), false);
eq('label off', newLabel(null, vip, {}, () => false, 100), false);
eq('label not new', newLabel(ND, items[0], {}, () => false, 100), false);

console.log(`discover: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
