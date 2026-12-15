import * as de from './locales/de.ts';
import * as en from './locales/en.ts';
import * as es from './locales/es.ts';
import * as fr from './locales/fr.ts';
import * as it from './locales/it.ts';
import * as ja from './locales/ja.ts';
import * as ko from './locales/ko.ts';
import * as pt from './locales/pt.ts';
import * as ru from './locales/ru.ts';
import * as tr from './locales/tr.ts';
import * as zh from './locales/zh.ts';
import type { Dict, Plurals } from './locales/tr.ts';

interface Locale {
  strings: Dict;
  plurals: Plurals;
  cities: string[];
  destinations: string[];
}

const LOCALES = { en, tr, de, fr, es, pt, it, ru, ja, ko, zh } satisfies Record<string, Locale>;
export type Lang = keyof typeof LOCALES;

/** Language names as their own speakers write them, for the settings picker. */
export const LANG_NAMES: Record<Lang, string> = {
  en: 'English', tr: 'Türkçe', de: 'Deutsch', fr: 'Français', es: 'Español', pt: 'Português',
  it: 'Italiano', ru: 'Русский', ja: '日本語', ko: '한국어', zh: '简体中文',
};
export const LANGS = Object.keys(LOCALES) as Lang[];

/** Best match for the device's preferred languages; English when none is supported. */
export function deviceLang(): Lang {
  const prefs = navigator.languages?.length ? navigator.languages : [navigator.language || 'en'];
  for (const p of prefs) {
    const base = p.toLowerCase().split(/[-_]/)[0];
    if (base in LOCALES) return base as Lang;
  }
  return 'en';
}

export let LANG: Lang = deviceLang();
let dict: Dict = LOCALES[LANG].strings;
let plurals: Plurals = LOCALES[LANG].plurals;
let pluralRules = new Intl.PluralRules(LANG);
export let CITIES: string[] = LOCALES[LANG].cities;
export let DESTINATIONS: string[] = LOCALES[LANG].destinations;

/** Switch language: `auto` follows the device. A `?lang=xx` URL parameter wins (web preview). */
export function setLang(choice: Lang | 'auto') {
  const forced = new URLSearchParams(location.search).get('lang');
  const l: Lang = forced && forced in LOCALES ? (forced as Lang) : choice === 'auto' ? deviceLang() : choice;
  LANG = l;
  dict = LOCALES[l].strings;
  plurals = LOCALES[l].plurals;
  pluralRules = new Intl.PluralRules(l);
  CITIES = LOCALES[l].cities;
  DESTINATIONS = LOCALES[l].destinations;
  document.documentElement.lang = l === 'zh' ? 'zh-Hans' : l;
  document.title = dict.title;
}

/** A string, with its {vars} filled in; a numeric {n} picks the language's plural form ("1 day", "2 days"). */
export function t(key: keyof Dict, vars?: Record<string, string | number>): string {
  const forms = plurals[key];
  // {n} may come already formatted with digit grouping (num(): "1.500", "1 500").
  const n = typeof vars?.n === 'number' ? vars.n : typeof vars?.n === 'string' && /^[\d\s.,\u00a0\u202f']+$/.test(vars.n) ? Number(vars.n.replace(/\D/g, '')) : NaN;
  let s = (forms && Number.isFinite(n) && forms[pluralRules.select(n)]) || dict[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

/** Numbers with the language's digit grouping (1.000 / 1,000 / 1 000). */
export function num(n: number): string {
  return n.toLocaleString(LANG === 'zh' ? 'zh-CN' : LANG);
}

