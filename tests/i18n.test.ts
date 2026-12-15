// Plural forms of the 11 locales (src/ui/locales/*.ts `plurals`): each form keeps its string's {vars},
// uses only the language's own plural categories, and "1 day" / "2 days" come out right.
// Run: node --experimental-strip-types tests/i18n.test.ts (part of `npm test`).
import type { Dict, Plurals } from '../src/ui/locales/tr.ts';

const LANGS = ['tr', 'en', 'de', 'fr', 'es', 'pt', 'it', 'ru', 'ja', 'ko', 'zh'];
let failures = 0;
let checks = 0;
const ok = (what: string, cond: boolean) => {
  checks++;
  if (!cond) {
    failures++;
    console.log(`FAIL ${what}`);
  }
};
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const pick = (strings: Dict, plurals: Plurals, lang: string, key: keyof Dict, n: number) =>
  plurals[key]?.[new Intl.PluralRules(lang).select(n)] ?? strings[key];

for (const lang of LANGS) {
  const { strings, plurals } = (await import(`../src/ui/locales/${lang}.ts`)) as { strings: Dict; plurals: Plurals };
  const cats = new Intl.PluralRules(lang).resolvedOptions().pluralCategories as string[];
  for (const [key, forms] of Object.entries(plurals)) {
    const base = strings[key as keyof Dict];
    ok(`${lang}.${key} exists`, typeof base === 'string');
    ok(`${lang}.${key} counts {n}`, base.includes('{n}'));
    for (const [cat, text] of Object.entries(forms!)) {
      ok(`${lang}.${key}.${cat} is a ${lang} category`, cats.includes(cat));
      ok(`${lang}.${key}.${cat} keeps the vars`, vars(text!) === vars(base));
    }
  }
  if (lang === 'en') {
    ok('en 1 day', pick(strings, plurals, 'en', 'streakDays', 1) === 'Won {n} day in a row');
    ok('en 2 days', pick(strings, plurals, 'en', 'streakDays', 2) === 'Won {n} days in a row');
  }
  if (lang === 'ru') {
    ok('ru 1 звезду', pick(strings, plurals, 'ru', 'needStars', 21).endsWith('звезду'));
    ok('ru 3 звезды', pick(strings, plurals, 'ru', 'needStars', 3).endsWith('звезды'));
    ok('ru 5 звёзд', pick(strings, plurals, 'ru', 'needStars', 5).endsWith('звёзд'));
  }
}
console.log(`i18n: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
