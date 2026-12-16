// Cosmetics discovery rules (src/core/discover.ts): panel `shop.discover` and the gift, try, hint, new-dot rules.
// Run: node --experimental-strip-types tests/discover.test.ts (part of `npm test`).
import { canTryOnce, DISCOVER_OFF, discoverDefaults, featuredId, giftTheme, hintTheme, markTried, newLabel, parseDiscover, unseenNew, type DiscItem } from '../src/core/discover.ts';

let failures = 0;
let checks = 0;
const eq = (what: string, got: unknown, want: unknown) => {
  checks++;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures++;
    console.log(`FAIL ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
};

const IDS = ['theme:apron', 'theme:sunrise', 'theme:tropic', 'theme:vip', 'theme:istanbul', 'trail:flaps', 'win:tags'];
const P = (v: unknown) => parseDiscover(v, IDS);

// 1.2.0: every feature on by default; nothing sent, a wrong shape or a missing `on` keeps the defaults.
const DEF = { showcase: { featured: null, video: true }, gift: { level: 12, theme: 'theme:sunrise', fallback: 'theme:tropic' }, tryIt: { effects: true }, hint: { everyDays: 3, minLevel: 10 }, newDot: { newDays: 7 } };
eq('undefined', P(undefined), DEF);
eq('array', P([]), DEF);
eq('empty', P({}), DEF);
eq('discoverDefaults', discoverDefaults(IDS), DEF);
eq('on missing', P({ shopShowcase: {}, introGift: { level: 20 } }).gift?.level, 20);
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
eq('featured known theme', P({ shopShowcase: { on: true, featured: 'theme:vip', video: false } }).showcase, { featured: 'theme:vip', video: false });
eq('featured unknown', P({ shopShowcase: { on: true, featured: 'theme:nope' } }).showcase, { featured: null, video: true });
eq('featured not a theme', P({ shopShowcase: { on: true, featured: 'trail:flaps' } }).showcase, { featured: null, video: true });

// Gift: bounds and unknown themes take the defaults; fallback can be cleared.
eq('gift level', P({ introGift: { on: true, level: 30 } }).gift?.level, 30);
eq('gift level 0', P({ introGift: { on: true, level: 0 } }).gift?.level, 12);
eq('gift level 5001', P({ introGift: { on: true, level: 5001 } }).gift?.level, 12);
eq('gift level float', P({ introGift: { on: true, level: 1.5 } }).gift?.level, 12);
eq('gift bad theme', P({ introGift: { on: true, theme: 'theme:nope' } }).gift?.theme, 'theme:sunrise');
eq('gift trail', P({ introGift: { on: true, theme: 'trail:flaps' } }).gift?.theme, 'theme:sunrise');
eq('gift theme', P({ introGift: { on: true, theme: 'theme:vip' } }).gift, { level: 12, theme: 'theme:vip', fallback: 'theme:tropic' });
eq('gift no fallback', P({ introGift: { on: true, fallback: null } }).gift, { level: 12, theme: 'theme:sunrise', fallback: null });
eq('gift empty fallback', P({ introGift: { on: true, fallback: '' } }).gift?.fallback, null);
eq('gift bad fallback', P({ introGift: { on: true, fallback: 'theme:nope' } }).gift?.fallback, 'theme:tropic');
eq('gift same fallback', P({ introGift: { on: true, theme: 'theme:tropic', fallback: 'theme:tropic' } }).gift?.fallback, null);
eq('gift theme unknown to app', parseDiscover(undefined, ['theme:apron']).gift, null);

// Try, hint, dot: out of range takes the default; `perDay` is gone.
eq('perDay ignored', P({ tryIt: { on: true, perDay: 3 } }).tryIt, { effects: true });
eq('effects off', P({ tryIt: { on: true, effects: false } }).tryIt, { effects: false });
eq('everyDays 31', P({ buyHint: { on: true, everyDays: 31 } }).hint, DEF.hint);
eq('minLevel 0', P({ buyHint: { on: true, minLevel: 0, everyDays: 5 } }).hint, { everyDays: 5, minLevel: 10 });
eq('newDays 61', P({ newDot: { on: true, newDays: 61 } }).newDot, DEF.newDot);
eq('newDays 3', P({ newDot: { on: true, newDays: 3 } }).newDot, { newDays: 3 });

// Featured.
const items: DiscItem[] = [
  { id: 'theme:sunrise', kind: 'theme', on: true, price: 1500, isNew: false },
  { id: 'theme:tropic', kind: 'theme', on: true, price: 2000, isNew: false },
  { id: 'theme:vip', kind: 'theme', on: true, price: 2000, isNew: true },
  { id: 'theme:istanbul', kind: 'theme', on: true, price: 2500, isNew: true },
  { id: 'theme:paris', kind: 'theme', on: false, price: 3000, isNew: true },
  { id: 'trail:flaps', kind: 'trail', on: true, price: 9000, isNew: true },
];
eq('featured off', featuredId(null, items), null);
eq('featured pick', featuredId({ featured: 'theme:vip', video: true }, items), 'theme:vip');
eq('featured pick off -> dearest new', featuredId({ featured: 'theme:paris', video: true }, items), 'theme:istanbul');
eq('featured auto', featuredId({ featured: null, video: true }, items), 'theme:istanbul');
const old = items.map((i) => ({ ...i, isNew: false }));
eq('featured none new -> dearest on sale', featuredId({ featured: null, video: true }, old), 'theme:istanbul');
eq('featured none new, owned skipped', featuredId({ featured: null, video: true }, old, (id) => id === 'theme:istanbul'), 'theme:tropic');
eq('featured none new, owns all', featuredId({ featured: null, video: true }, old, () => true), null);
eq('featured none new, free skipped', featuredId({ featured: null, video: true }, [{ id: 'theme:apron', kind: 'theme', on: true, price: 0, isNew: false }]), null);
eq('featured new set ignores owns', featuredId({ featured: null, video: true }, items, () => true), 'theme:istanbul');

// Gift theme.
const rule = { level: 12, theme: 'theme:sunrise', fallback: 'theme:tropic' };
eq('gift fresh', giftTheme(rule, () => false), 'theme:sunrise');
eq('gift owns first', giftTheme(rule, (id) => id === 'theme:sunrise'), 'theme:tropic');
eq('gift owns both', giftTheme(rule, () => true), null);
eq('gift owns first, no fallback', giftTheme({ ...rule, fallback: null }, (id) => id === 'theme:sunrise'), null);
eq('gift off', giftTheme(null, () => false), null);

// Tries: once per item, ever.
eq('try off', canTryOnce(null, [], 'theme:vip'), false);
eq('try fresh', canTryOnce({ effects: true }, [], 'theme:vip'), true);
const t1 = markTried([], 'theme:vip');
eq('mark', t1, ['theme:vip']);
eq('tried', canTryOnce({ effects: true }, t1, 'theme:vip'), false);
eq('other item', canTryOnce({ effects: true }, t1, 'tap:stamp'), true);
eq('mark twice', markTried(t1, 'theme:vip'), ['theme:vip']);
eq('mark keeps all', markTried(markTried(t1, 'tap:stamp'), 'win:tags'), ['theme:vip', 'tap:stamp', 'win:tags']);

// Hint.
const H = { everyDays: 3, minLevel: 10 };
const base = { level: 20, today: 100, last: -1, coins: 2200, featured: 'theme:istanbul' as string | null, items, owns: (id: string) => id === 'theme:sunrise' };
eq('hint off', hintTheme(null, base), null);
eq('hint low level', hintTheme(H, { ...base, level: 9 }), null);
eq('hint level 10', hintTheme(H, { ...base, level: 10 }), 'theme:vip');
eq('hint featured too dear -> newest affordable', hintTheme(H, base), 'theme:vip');
eq('hint featured affordable', hintTheme(H, { ...base, coins: 2500 }), 'theme:istanbul');
eq('hint off sale not offered', hintTheme(H, { ...base, coins: 5000, featured: 'theme:paris' }), 'theme:istanbul');
eq('hint too soon', hintTheme(H, { ...base, last: 98 }), null);
eq('hint after 3 days', hintTheme(H, { ...base, last: 97 }), 'theme:vip');
eq('hint poor', hintTheme(H, { ...base, coins: 1000 }), null);
eq('hint owns all affordable', hintTheme(H, { ...base, owns: () => true }), null);
eq('hint skips trails', hintTheme(H, { ...base, coins: 9000, featured: null, items: items.filter((i) => i.kind === 'trail') }), null);

// New dot and labels.
const ND = { newDays: 7 };
eq('unseen off', unseenNew(null, items, {}, () => false), []);
eq('unseen', unseenNew(ND, items, {}, () => false), ['theme:vip', 'theme:istanbul', 'trail:flaps']);
eq('unseen minus seen and owned', unseenNew(ND, items, { 'theme:vip': 100 }, (id) => id === 'trail:flaps'), ['theme:istanbul']);
const vip = items[2];
eq('label unseen', newLabel(ND, vip, {}, () => false, 200), true);
eq('label day 6', newLabel(ND, vip, { 'theme:vip': 100 }, () => false, 106), true);
eq('label day 7', newLabel(ND, vip, { 'theme:vip': 100 }, () => false, 107), false);
eq('label owned', newLabel(ND, vip, {}, () => true, 100), false);
eq('label off', newLabel(null, vip, {}, () => false, 100), false);
eq('label not new', newLabel(ND, items[0], {}, () => false, 100), false);

console.log(`discover: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
