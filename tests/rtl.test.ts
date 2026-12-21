// Right to left (Arabic, 1.3.0): html dir="rtl" for ar and only for ar; numbers in Western digits; the board,
// the logo and the first screen keep left to right (the game itself is never mirrored); only arrows that point
// the reading way turn round.
// Run: node --experimental-strip-types tests/rtl.test.ts (part of `npm test`).
import { readFileSync } from 'node:fs';

let failures = 0;
let checks = 0;
const ok = (what: string, cond: boolean) => {
  checks++;
  if (!cond) {
    failures++;
    console.log(`FAIL ${what}`);
  }
};

// A minimal page for i18n.setLang (it writes html lang and dir and the title).
const root = { lang: '', dir: '' };
Object.assign(globalThis, { document: { documentElement: root, title: '' }, location: { search: '' } });
const { setLang, num, intlTag, LANGS, signed, t } = await import('../src/ui/i18n.ts');

setLang('ar');
ok('ar: html dir rtl', root.dir === 'rtl');
ok('ar: html lang ar', root.lang === 'ar');
ok('ar: Western digits', num(12345) === '12,345');
ok('ar: Intl with the latn numbering', intlTag('ar') === 'ar-u-nu-latn');
ok('ar: dates in Western digits', /^[0-9/]+$/.test(new Date(Date.UTC(2026, 0, 5)).toLocaleDateString(intlTag('ar'), { day: '2-digit', month: '2-digit', timeZone: 'UTC' }).replace(/[\u200e\u200f\u061c]/g, '')));
for (const l of LANGS.filter((x) => x !== 'ar')) {
  setLang(l);
  ok(`${l}: html dir ltr`, root.dir === 'ltr');
}
setLang('zh-Hant');
ok('zh-Hant: html lang zh-Hant', root.lang === 'zh-Hant');

// B-16: a signed number inside Arabic text keeps its sign in front (isolated left to right).
const LRI = '\u2066', PDI = '\u2069';
setLang('ar');
ok('ar: "+1 رصيف" isolated', t('continueCoins').includes(`${LRI}+1${PDI}`));
ok('ar: combo "×2" isolated', t('combo', { n: 2 }).includes(`${LRI}×2${PDI}`));
ok('ar: built text "+500" isolated', signed('مكافأة الحزمة: +500') === `مكافأة الحزمة: ${LRI}+500${PDI}`);
ok('ar: grouped number isolated whole', signed('+12,345') === `${LRI}+12,345${PDI}`);
ok('ar: isolated once only', signed(signed('+9')) === `${LRI}+9${PDI}`);
ok('ar: a plain number is left alone', signed('3 عملات') === '3 عملات');
setLang('tr');
ok('tr: unchanged', signed('+500') === '+500' && !t('continueCoins').includes(LRI));

// The board is not mirrored: the game canvas, the logo and the first screen keep left to right, and nothing in
// the sheet flips the stage or the canvas; the only mirrors are the reading-way arrows (svg.fl, the text chevron .chevt).
const css = readFileSync('src/style.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
ok('board, logo and first screen left to right', /#game, #game canvas, \.logo, #boot \{ direction: ltr; \}/.test(css));
ok('arrows turn round in rtl', /\[dir='rtl'\] svg\.fl \{ transform: scaleX\(-1\); \}/.test(css));
const mirrors = [...css.matchAll(/([^{}]+)\{[^}]*scaleX\(-1\)[^}]*\}/g)].map((m) => m[1].trim());
ok(`no other mirror in the sheet (${mirrors.join(' | ')})`, mirrors.length === 2 && mirrors.every((m) => m === "[dir='rtl'] svg.fl" || m === "[dir='rtl'] .chevt"));
ok('signed numbers keep their sign in front', /\[dir='rtl'\] :is\(\.tile, \.kzchip, b\.coin, \[data-count\]/.test(css));
// B-17: one-line Arabic headings that clip get room for Cairo's dots and tails; no spacing between joined letters.
ok('ar headings: taller line', /html:lang\(ar\) :is\([^)]*\.stopline h1[^)]*\.topbar \.scr-title[^)]*\) \{ line-height: 1\.5;/.test(css));
ok('ar: no letter spacing (logo keeps its own)', /html:lang\(ar\) body :not\(\.logo, \.logo \*, #boot, #boot \*\) \{ letter-spacing: 0 !important; \}/.test(css));
const scene = readFileSync('src/game/GameScene.ts', 'utf8');
ok('the scene knows nothing of rtl (the board is the same in every language)', !/\brtl\b|documentElement\.dir|LANG === 'ar'/.test(scene));
const icons = readFileSync('src/ui/icons.ts', 'utf8');
for (const k of ['back', 'next', 'arrow']) ok(`icon ${k} mirrors`, new RegExp(`\\n  ${k}: svg\\([^\\n]*'fl'\\),`).test(icons));
for (const k of ['coin', 'crane', 'sorter', 'dock', 'star']) ok(`icon ${k} does not mirror`, !new RegExp(`\\n  ${k}: svg\\([^\\n]*'fl'\\),`).test(icons));

// The game runs from iOS 15 (Safari 15): no RegExp lookbehind anywhere in the code (Safari 16.4+), or the
// whole bundle fails to load on older iPhones.
{
  const { readdirSync } = await import('node:fs');
  const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.ts$/.test(f));
  const bad = files.filter((f) => /\(\?<[!=]/.test(readFileSync(`src/${f}`, 'utf8')));
  ok(`no RegExp lookbehind in src (${bad.join(', ')})`, bad.length === 0);
}

console.log(`rtl: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
