// 1.2.0 revenue and measurement rules (src/core/revenue.ts, docs/gelir/olcum.md).
// Run: node --experimental-strip-types tests/revenue.test.ts (part of `npm test`).
import {
  asaFields, ATTR_MAX_TRIES, ATTR_WINDOW_MS, attrRetry, CONT_DEFAULT, contAllowed, cutRef, errFields, errNoise, fileOnly,
  firstFrame, interstitialsOff, netName, noIntFrom, parseAds, parseCont, plusContents, PLUS_FRESH_MS,
} from '../src/core/revenue.ts';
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

// ---- ads.cont (Bölüm 2)
const base = { on: true, from: 8, every: 2, gap: 120 };
eq('cont missing -> default', parseAds(base)?.cont, CONT_DEFAULT);
eq('cont default is {1,2}', CONT_DEFAULT, { from: 1, max: 2 });
eq('cont ok', parseAds({ ...base, cont: { from: 10, max: 1 } })?.cont, { from: 10, max: 1 });
eq('cont max 0 ok', parseCont({ from: 1, max: 0 }), { from: 1, max: 0 });
for (const bad of [null, 'x', 5, [], {}, { from: 0, max: 1 }, { from: 501, max: 1 }, { from: 1, max: 6 }, { from: 1, max: -1 }, { from: 1.5, max: 1 }, { from: '3', max: 1 }, { from: 3 }]) {
  const r = parseAds({ ...base, cont: bad });
  eq(`bad cont ${JSON.stringify(bad)} -> default`, r?.cont, CONT_DEFAULT);
  eq(`bad cont ${JSON.stringify(bad)} keeps the rest`, r && { on: r.on, from: r.from, every: r.every, gapMs: r.gapMs }, { on: true, from: 8, every: 2, gapMs: 120_000 });
}
eq('broken interstitial part -> null', parseAds({ ...base, every: 0, cont: { from: 1, max: 1 } }), null);
eq('not an object -> null', parseAds('x'), null);
eq('allowed: path level at from', contAllowed({ from: 5, max: 2 }, 5, 0), true);
eq('not before from', contAllowed({ from: 5, max: 2 }, 4, 0), false);
eq('not past max', contAllowed({ from: 1, max: 2 }, 9, 2), false);
eq('max 0: never', contAllowed({ from: 1, max: 0 }, 9, 0), false);
eq('puzzle/challenge: only max', contAllowed({ from: 50, max: 1 }, null, 0), true);
eq('puzzle/challenge past max', contAllowed({ from: 50, max: 1 }, null, 1), false);

// ---- no ads plus (Bölüm 1)
const NOW = Date.UTC(2026, 11, 16);
eq('plus: buy gives once', plusContents('buy', NOW, NOW, false), true);
eq('plus: not twice', plusContents('buy', NOW, NOW, true), false);
eq('plus: restore never', plusContents('restore', NOW, NOW, false), false);
eq('plus: unfinished fresh', plusContents('unfinished', NOW - 3600_000, NOW, false), true);
eq('plus: old purchase (reinstall/other device) no goods', plusContents('update', NOW - PLUS_FRESH_MS - 1, NOW, false), false);
eq('plus: fresh update (ask to buy)', plusContents('update', NOW - 60_000, NOW, false), true);
eq('plus: bad date no goods', plusContents('update', NaN, NOW, false), false);

// ---- install source (Bölüm 3)
eq('asa fields only', asaFields({ attribution: true, orgId: 1, campaignId: 12, adGroupId: 34, keywordId: 56, countryOrRegion: 'TR', adId: 78, clickDate: 'x', conversionType: 'Download' }),
  { attribution: true, campaignId: 12, adGroupId: 34, keywordId: 56, countryOrRegion: 'TR', adId: 78 });
eq('asa organic', asaFields({ attribution: false }), { attribution: false });
eq('asa junk', asaFields('nope'), null);
const st = (o: Partial<{ done: boolean; first: number; tries: number }>) => ({ done: false, first: NOW, tries: 1, ...o });
eq('404 within 24h: retry', attrRetry(st({}), NOW + ATTR_WINDOW_MS - 1, true), true);
eq('404 after 24h: give up', attrRetry(st({}), NOW + ATTR_WINDOW_MS, true), false);
eq('offline: retry', attrRetry(st({}), NOW + 5 * ATTR_WINDOW_MS, false), true);
eq('too many tries: give up', attrRetry(st({ tries: ATTR_MAX_TRIES }), NOW, false), false);
eq('referrer cut to 200', cutRef('x'.repeat(300)).length, 200);

// ---- ad revenue network names (Bölüm 4)
eq('net admob ios', netName('GADMAdapterGoogleAdMobAds'), 'admob');
eq('net admob android', netName('com.google.ads.mediation.admob.AdMobAdapter'), 'admob');
eq('net unity', netName('com.google.ads.mediation.unity.UnityMediationAdapter'), 'unity');
eq('net vungle', netName('GADMediationAdapterVungle'), 'liftoff');
eq('net mintegral', netName('com.google.ads.mediation.mintegral.MintegralMediationAdapter'), 'mintegral');
eq('net empty', netName(''), 'unknown');
eq('net other', netName('com.foo.bar.SomeAdapter'), 'SomeAdapter');

// ---- error log (Bölüm 5)
eq('file only', fileOnly('capacitor://localhost/assets/index-AbC.js?v=1'), 'index-AbC.js');
eq('file only android', fileOnly('https://localhost/assets/ui-1.js'), 'ui-1.js');
eq('chrome frame', firstFrame('TypeError: x\n    at foo (https://localhost/assets/index-a.js:1:2345)\n    at bar'), { src: 'index-a.js', line: 1, col: 2345 });
eq('safari frame', firstFrame('foo@capacitor://localhost/assets/index-a.js:3:17\nbar@...'), { src: 'index-a.js', line: 3, col: 17 });
eq('err from event', errFields('Boom', 'capacitor://localhost/assets/a.js', 4, 5), { msg: 'Boom', src: 'a.js', line: 4, col: 5 });
eq('err from stack', errFields('Error: x', '', 0, 0, 'f@capacitor://localhost/assets/b.js:7:8'), { msg: 'Error: x', src: 'b.js', line: 7, col: 8 });
eq('err msg cut', errFields('m'.repeat(300), '', 0, 0).msg.length, 200);
eq('err no path at all', errFields('x', '/var/mobile/Containers/Data/App/x/public/a.js', 1, 1).src, 'a.js');
eq('noise', [errNoise('Script error.'), errNoise('ResizeObserver loop limit exceeded'), errNoise(''), errNoise('TypeError')], [true, true, true, false]);

// 1.3.0: the pack now holds 4000 coins and 4 of each booster. A player who bought it in 1.2.0 (save.plusGranted)
// gets nothing more: not on a restore, a reinstall, another device or the store reporting the old purchase again;
// nor does an old purchase without the flag (a fresh install) count as new. Only a new buyer gets the new contents.
{
  const DAY = 86_400_000;
  const bought120 = NOW - 40 * DAY;
  for (const src of ['buy', 'unfinished', 'update', 'restore'] as const) eq(`1.2.0 buyer, ${src}: nothing more`, plusContents(src, bought120, NOW, true), false);
  eq('old purchase on a fresh install: nothing', plusContents('update', bought120, NOW, false), false);
  eq('old purchase, unfinished: nothing', plusContents('unfinished', bought120, NOW, false), false);
  eq('new buyer: the contents', plusContents('buy', NOW, NOW, false), true);
  const cfg = readFileSync('src/config.ts', 'utf8');
  eq('pack: 4000 coins, 4 of each booster, $8.99', /kind: 'noadsplus', coins: 4000, boosters: 4, consumable: false, fallbackPrice: '\$8\.99'/.test(cfg), true);
}

// 1.3.0: the panel switches interstitials off for one player (GET /gifts.json `noInt`), quietly. Only true
// switches them off; false or no field brings them back; a bad answer keeps the last known value. Rewarded ads
// and the ad-free purchases are not touched.
eq('noInt true', noIntFrom({ gifts: [], noInt: true }, false), true);
eq('noInt false brings them back', noIntFrom({ gifts: [], noInt: false }, true), false);
eq('no field brings them back', noIntFrom({ gifts: [] }, true), false);
eq('not a boolean: on', noIntFrom({ noInt: 'yes' }, true), false);
eq('bad answer keeps the last value (off)', noIntFrom(null, true), true);
eq('bad answer keeps the last value (on)', noIntFrom([1, 2], false), false);
eq('interstitials off: noInt', interstitialsOff({ noAds: false, noInt: true }), true);
eq('interstitials off: ad-free', interstitialsOff({ noAds: true, noInt: false }), true);
eq('interstitials on', interstitialsOff({ noAds: false, noInt: false }), false);
{
  // A player's day: switched off, stays off offline, switched on again.
  let noInt = false;
  const shown: boolean[] = [];
  for (const answer of [{ gifts: [], noInt: true }, null, { gifts: [], noInt: false }]) {
    noInt = noIntFrom(answer, noInt);
    shown.push(!interstitialsOff({ noAds: false, noInt }));
  }
  eq('off, still off offline, back on', shown, [false, false, true]);
}
// The game goes through these rules: interstitials ask interstitialsOff, rewarded ads never do; the gifts answer
// sets save.noInt; the ad-free purchase and its shop offer look only at save.noAds.
{
  const ads = readFileSync('src/services/ads.ts', 'utf8');
  const fn = (src: string, name: string) => src.slice(src.indexOf(`export async function ${name}`), src.indexOf('\nexport ', src.indexOf(`export async function ${name}`) + 10));
  const inter = fn(ads, 'maybeInterstitial');
  const rewarded = fn(ads, 'showRewarded');
  eq('interstitial checks the switch', /if \(interstitialsOff\(save\) \|\| !rules\.on/.test(inter), true);
  eq('interstitial reload checks the switch', /if \(!interstitialsOff\(save\)\) setTimeout/.test(inter), true);
  eq('warm-up checks the switch', /if \(!interstitialsOff\(save\) && rules\.on && level >= rules\.from - INTERSTITIAL_LEAD\)/.test(ads), true);
  eq('rewarded ignores the switch', /interstitialsOff|noInt|noAds/.test(rewarded), false);
  eq('no interstitial path left on noAds alone', /save\.noAds/.test(ads), false);
  const gifts = readFileSync('src/services/gifts.ts', 'utf8');
  eq('gifts answer sets the switch', /const noInt = noIntFrom\(data, save\.noInt\);/.test(gifts), true);
  const iap = readFileSync('src/services/iap.ts', 'utf8');
  eq('purchases ignore the switch', /noInt/.test(iap), false);
  eq('ad-free still on sale for a switched player', /return !save\.noAds && !!priceOf/.test(iap), true);
}

console.log(`revenue: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
