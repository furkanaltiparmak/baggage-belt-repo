// Phrase marks for Japanese and Chinese titles (src/ui/cjk.ts): a line may break only between the
// pieces, so no word is cut ("イスタンブールのポス / トカード") and particles stay on their word.
// Run: node --experimental-strip-types tests/cjk.test.ts (part of `npm test`).
import { cjkPhrases, hasDictionary } from '../src/ui/cjk.ts';
import * as ja from '../src/ui/locales/ja.ts';
import * as zh from '../src/ui/locales/zh.ts';
import * as zhHant from '../src/ui/locales/zh-Hant.ts';

let failures = 0;
let checks = 0;
const ok = (what: string, cond: boolean) => {
  checks++;
  if (!cond) {
    failures++;
    console.log('FAIL', what);
  }
};
const KANA = /[\p{Script=Katakana}ー]/u;

for (const [lang, loc] of [['ja', ja], ['zh', zh], ['zh-Hant', zhHant]] as const) {
  const seg = new Intl.Segmenter(lang, { granularity: 'word' });
  const d = loc.strings as unknown as Record<string, string>;
  const keep = [...loc.cities, ...loc.destinations];
  const titles = [
    ...loc.cities.map((c) => d.postcardOf.replace('{city}', c)),
    ...['dpTitle', 'records', 'finaleLevel', 'recWins', 'recStreak', 'recDpSolved', 'recDpFirst', 'recDpMoves', 'recDpMovesSub', 'recLevel', 'recInRow', 'recTotals', 'chal', 'dpSolved', 'giftTitle', 'win'].map((k) => d[k]).filter(Boolean),
  ];
  for (const text of titles) {
    const parts = cjkPhrases(text, seg, lang, keep);
    ok(`${lang} "${text}" keeps every character`, parts.join('') === text);
    for (let i = 1; i < parts.length; i++) {
      const a = parts[i - 1].slice(-1);
      const b = parts[i][0];
      ok(`${lang} "${text}": no break inside a katakana word (${parts.join(' / ')})`, !(KANA.test(a) && KANA.test(b)));
      if (lang === 'ja') ok(`${lang} "${text}": no line starts with a particle (${parts.join(' / ')})`, !/^[\p{Script=Hiragana}]/u.test(parts[i]));
    }
  }
  // The city name never splits inside the postcard title.
  for (const c of loc.cities) {
    const text = d.postcardOf.replace('{city}', c);
    const at = text.indexOf(c);
    let pos = 0;
    const cuts = cjkPhrases(text, seg, lang, keep).slice(0, -1).map((p) => (pos += p.length));
    ok(`${lang} "${text}": the city "${c}" is not split (${cjkPhrases(text, seg, lang, keep).join(' / ')})`, !cuts.some((x) => x > at && x < at + c.length));
  }
}
const seg = new Intl.Segmenter('ja', { granularity: 'word' });
ok('ja イスタンブールの / ポストカード', cjkPhrases('イスタンブールのポストカード', seg, 'ja').join('/') === 'イスタンブールの/ポストカード');

// B-14: the tip box and the Bags intro (and every paragraph) break only between phrases.
ok('ja シートの / クルマ', cjkPhrases('シートのクルマ', seg, 'ja').join('/') === 'シートの/クルマ');
{
  const { readFileSync } = await import('node:fs');
  const dom = readFileSync('src/ui/cjkdom.ts', 'utf8');
  ok('paragraphs and tips are watched', /const PROSE = 'p, \.tip b, \.tip span'/.test(dom));
  ok('watchCjk started at boot', /watchCjk\(\);/.test(readFileSync('src/main.ts', 'utf8')));
  const css = readFileSync('src/style.css', 'utf8');
  ok('auto-phrase only for Japanese (Chinese: keep-all, Chrome breaks anywhere with auto-phrase)', !/lang\(zh\)[^{]*\{[^}]*auto-phrase/.test(css) && /html:lang\(ja\) \.fit2, html:lang\(ja\) \.cjk \{ word-break: auto-phrase/.test(css));
  ok('tip text cut before it is measured', /cjkBreaks\(tip, 'b, span'\)/.test(readFileSync('src/ui/guide.ts', 'utf8')));
}

// Android's WebView: Intl.Segmenter without the Chinese dictionary cuts at every character. Then no <wbr>
// (they would let 顏 / 色 split); with a dictionary (iOS, desktop, Node) the phrases as above.
{
  const perChar = { segment: (t: string) => [...t].map((c, i) => ({ segment: c, index: i, input: t, isWordLike: /\p{L}/u.test(c) })) } as unknown as Intl.Segmenter;
  for (const l of ['zh', 'zh-Hant', 'ja']) {
    ok(`${l}: a real dictionary is seen`, hasDictionary(new Intl.Segmenter(l, { granularity: 'word' }), l));
    ok(`${l}: one character per word = no dictionary`, !hasDictionary(perChar, l));
  }
  const dom = (await import('node:fs')).readFileSync('src/ui/cjkdom.ts', 'utf8');
  ok('no dictionary: Chinese left to the browser, Japanese without <wbr>', /if \(!dict && LANG !== 'ja'\) return;/.test(dom) && /el\.classList\.add\('cjk'\);\n    if \(!dict\) continue;/.test(dom));
}

console.log(`cjk: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
