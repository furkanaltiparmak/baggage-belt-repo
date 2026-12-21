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

console.log(`i18n: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
