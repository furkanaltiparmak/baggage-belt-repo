// Plural forms of the 16 locales (src/ui/locales/*.ts `plurals`): each form keeps its string's {vars},
// uses only the language's own plural categories, and "1 day" / "2 days" come out right.
// Run: node --experimental-strip-types tests/i18n.test.ts (part of `npm test`).
import type { Dict, Plurals } from '../src/ui/locales/tr.ts';

const LANGS = ['tr', 'en', 'de', 'fr', 'es', 'pt', 'it', 'ru', 'ja', 'ko', 'zh', 'zh-Hant', 'id', 'pl', 'nl', 'ar'];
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
      // Arabic one/two are words ("عملة واحدة", "عملتان"): only {n} may go; the other vars stay.
      const wordy = lang === 'ar' && (cat === 'one' || cat === 'two');
      ok(`${lang}.${key}.${cat} keeps the vars`, wordy ? vars(text!) === vars(base.replace('{n}', '')) : vars(text!) === vars(base));
      if (wordy) ok(`${lang}.${key}.${cat} in words, no digit`, !text!.includes('{n}') && !/\d(?!\s*نجوم)/.test(text!.replace(/\{\w+\}/g, '')));
    }
  }
  // Every locale has every English key, with the same {vars}; 40 cities and 18 board destinations (1.3.0 added five).
  const { strings: en } = (await import('../src/ui/locales/en.ts')) as { strings: Dict };
  const loc = (await import(`../src/ui/locales/${lang}.ts`)) as { cities: string[]; destinations: string[] };
  for (const k of Object.keys(en) as (keyof Dict)[]) {
    if (typeof strings[k] !== 'string') { ok(`${lang}.${k} present`, false); continue; }
    if (vars(strings[k]) !== vars(en[k])) ok(`${lang}.${k} has the vars of en (${vars(en[k])})`, false);
  }
  ok(`${lang} 40 cities`, loc.cities.length === 40);
  ok(`${lang} 18 destinations`, loc.destinations.length === 18);
  if (lang === 'pl') {
    ok('pl 1 moneta', /monet[aę]\b/.test(pick(strings, plurals, 'pl', 'coinPack', 1)));
    ok('pl 3 monety', /monety\b/.test(pick(strings, plurals, 'pl', 'coinPack', 3)));
    ok('pl 5 monet', /monet\b/.test(pick(strings, plurals, 'pl', 'coinPack', 5)));
    ok('pl 22 monety', /monety\b/.test(pick(strings, plurals, 'pl', 'coinPack', 22)));
  }
  if (lang === 'ar') {
    const f = (n: number) => pick(strings, plurals, 'ar', 'coinPack', n);
    ok('ar 3 coins: plural noun (few)', f(3) !== f(100) && f(3).includes('عملات'));
    ok('ar 11 days: accusative (many)', pick(strings, plurals, 'ar', 'daysLeft', 11) !== pick(strings, plurals, 'ar', 'daysLeft', 100));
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
// Device language → game language (i18n.ts langOf): Taiwan, Hong Kong, Macau and Hant → Traditional Chinese,
// Indonesian's old code `in`, any Arabic.
{
  const { langOf } = await import('../src/ui/i18n.ts');
  const M: [string, string | null][] = [['zh-TW', 'zh-Hant'], ['zh-HK', 'zh-Hant'], ['zh-MO', 'zh-Hant'], ['zh-Hant', 'zh-Hant'], ['zh-Hant-TW', 'zh-Hant'], ['zh_TW', 'zh-Hant'],
    ['zh-CN', 'zh'], ['zh-Hans-CN', 'zh'], ['zh-SG', 'zh'], ['zh', 'zh'], ['id-ID', 'id'], ['in-ID', 'id'], ['in', 'id'], ['pl-PL', 'pl'], ['nl-NL', 'nl'], ['nl-BE', 'nl'],
    ['ar', 'ar'], ['ar-SA', 'ar'], ['ar-EG', 'ar'], ['ar-AE', 'ar'], ['tr-TR', 'tr'], ['sv-SE', null]];
  for (const [tag, want] of M) ok(`langOf ${tag} → ${want}`, langOf(tag) === want);
}
// The word before a city name (i18n.ts beforeCity): French elision and contraction, Spanish and Italian articles.
{
  const { beforeCity } = await import('../src/ui/i18n.ts');
  const { strings: fr } = (await import('../src/ui/locales/fr.ts')) as { strings: Dict };
  const C = (lang: 'fr' | 'es' | 'it' | 'pt' | 'tr', tpl: string, city: string) => beforeCity(tpl.replace('{city}', `\u0001${city}`), lang);
  ok('fr d’Istanbul', C('fr', fr.postcardOf, 'Istanbul') === 'Carte postale d’Istanbul');
  ok('fr d’Amsterdam', C('fr', fr.airportDone, 'Amsterdam') === 'Carte postale d’Amsterdam terminée\u00a0!');
  ok('fr du Caire', C('fr', fr.greetings, 'Le Caire') === 'Bons baisers du Caire');
  ok('fr de Paris', C('fr', fr.postcardOf, 'Paris') === 'Carte postale de Paris');
  ok('fr d’Athènes', C('fr', fr.postcardOf, 'Athènes') === 'Carte postale d’Athènes');
  ok('es del Cairo', C('es', 'Postal de {city}', 'El Cairo') === 'Postal del Cairo');
  ok('es desde El Cairo', C('es', 'Saludos desde {city}', 'El Cairo') === 'Saludos desde El Cairo');
  ok('it del Cairo', C('it', 'Cartolina di {city}', 'Il Cairo') === 'Cartolina del Cairo');
  ok('it dal Cairo', C('it', 'Saluti da {city}', 'Il Cairo') === 'Saluti dal Cairo');
  ok('pt do Rio', C('pt', 'Cartão-postal de {city}', 'Rio') === 'Cartão-postal do Rio');
  ok('pt do Cairo', C('pt', 'Lembranças de {city}', 'Cairo') === 'Lembranças do Cairo');
  ok('pt da Cidade do Cabo', C('pt', 'Cartão-postal de {city}', 'Cidade do Cabo') === 'Cartão-postal da Cidade do Cabo');
  ok('pt de Paris', C('pt', 'Cartão-postal de {city}', 'Paris') === 'Cartão-postal de Paris');
  ok('pt de Roma', C('pt', 'Cartão-postal de {city}', 'Roma') === 'Cartão-postal de Roma');
  ok('tr unchanged', C('tr', '{city} kartpostalı', 'Kahire') === 'Kahire kartpostalı');
}
// French puts a space before ? ! : ; and it must not break: every one is a no-break space, in the strings and
// in their plural forms (a plain one let "?" fall alone onto the next line on a narrow phone).
{
  const { strings, plurals } = (await import('../src/ui/locales/fr.ts')) as { strings: Dict; plurals: Plurals };
  const all = [...Object.entries(strings), ...Object.entries(plurals).flatMap(([k, f]) => Object.values(f ?? {}).map((v) => [k, v] as const))];
  for (const [k, v] of all) if (typeof v === 'string') ok(`fr ${k}: no-break space before ? ! : ;`, !/ [?!:;]/.test(v));
}

// Postcards 41–300 (specs.ts): 16 "|" slots in the panel order; the new languages filled where their name differs.
{
  const { readFileSync } = await import('node:fs');
  const names = [...readFileSync('src/ui/postcard/specs.ts', 'utf8').matchAll(/^  c\('([^']*)'/gm)].map((m) => m[1].split('|'));
  ok(`specs: 260 cards (${names.length})`, names.length === 260);
  ok('specs: 16 slots each', names.every((n) => n.length === 16));
  ok('specs: every card has its Arabic and zh-Hant name', names.every((n) => n[15] && n[14]));
  ok('specs: Ölüdeniz is not the Dead Sea', !names.some((n) => n[0] === 'Ölüdeniz' && n[10] === '死海'));
}

// Arabic 1 and 2 (Intl one/two): natural words, never "2 عملة".
{
  const ar = (await import('../src/ui/locales/ar.ts')) as { strings: Dict; plurals: Plurals };
  const f = (key: keyof Dict, n: number) => pick(ar.strings, ar.plurals, 'ar', key, n).replace('{n}', String(n));
  ok('ar 1 coin: عملة واحدة', f('coinPack', 1) === 'عملة واحدة');
  ok('ar 2 coins: عملتان', f('coinPack', 2) === 'عملتان');
  ok('ar 2 days left: بقي يومان', f('daysLeft', 2) === 'بقي يومان');
  ok('ar 1 bag: حقيبة واحدة', f('bagsLeft', 1) === 'حقيبة واحدة');
  ok('ar 2 more stars (object): نجمتين', f('needStars', 2).includes('نجمتين'));
  ok('ar 3 coins still with the number', f('coinPack', 3) === '3 عملات');
  ok('ar every counted key has one and two', Object.values(ar.plurals).every((x) => x?.one && x?.two));
}

console.log(`i18n: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
