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
// 1.3.0: five more languages (Traditional Chinese for Taiwan and Hong Kong, Indonesian, Polish, Dutch, Arabic).
import * as id from './locales/id.ts';
import * as pl from './locales/pl.ts';
import * as nl from './locales/nl.ts';
import * as zhHant from './locales/zh-Hant.ts';
import * as ar from './locales/ar.ts';
import type { Dict, Plurals } from './locales/tr.ts';

interface Locale {
  strings: Dict;
  plurals: Plurals;
  cities: string[];
  destinations: string[];
}

const LOCALES = { en, tr, de, fr, es, pt, it, ru, ja, ko, zh, 'zh-Hant': zhHant, id, pl, nl, ar } satisfies Record<string, Locale>;
export type Lang = keyof typeof LOCALES;

/** Language names as their own speakers write them, for the settings picker. */
export const LANG_NAMES: Record<Lang, string> = {
  en: 'English', tr: 'Türkçe', de: 'Deutsch', fr: 'Français', es: 'Español', pt: 'Português',
  it: 'Italiano', ru: 'Русский', ja: '日本語', ko: '한국어', zh: '简体中文', 'zh-Hant': '繁體中文',
  id: 'Bahasa Indonesia', pl: 'Polski', nl: 'Nederlands', ar: 'العربية',
};
export const LANGS = Object.keys(LOCALES) as Lang[];

/**
 * The game's language for one device language tag: Chinese for Taiwan, Hong Kong and Macau or written in
 * Traditional script → zh-Hant (other Chinese → zh); Indonesian also under its old code `in`; any Arabic → ar;
 * otherwise the base language when the game has it. null when it has none.
 */
export function langOf(tag: string): Lang | null {
  const p = tag.toLowerCase().replace(/_/g, '-');
  const base = p.split('-')[0];
  if (base === 'zh') return /-(hant|tw|hk|mo)\b/.test(p) ? 'zh-Hant' : 'zh';
  if (base === 'in') return 'id';
  return base in LOCALES ? (base as Lang) : null;
}

/** Best match for the device's preferred languages; English when none is supported. */
export function deviceLang(): Lang {
  const prefs = navigator.languages?.length ? navigator.languages : [navigator.language || 'en'];
  for (const p of prefs) {
    const l = langOf(p);
    if (l) return l;
  }
  return 'en';
}

/**
 * The tag Intl formats with: Simplified Chinese as in mainland China, Traditional as in Taiwan; Arabic with
 * Western digits (the game shows 0-9 everywhere, also on the board).
 */
export function intlTag(l: Lang = LANG): string {
  return l === 'zh' ? 'zh-CN' : l === 'zh-Hant' ? 'zh-TW' : l === 'ar' ? 'ar-u-nu-latn' : l;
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
  // Arabic reads right to left: the HTML screens mirror (the board does not, see GameScene).
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  document.title = dict.title;
}

/** A string, with its {vars} filled in; a numeric {n} picks the language's plural form ("1 day", "2 days"). */
export function t(key: keyof Dict, vars?: Record<string, string | number>): string {
  const forms = plurals[key];
  // {n} may come already formatted with digit grouping (num(): "1.500", "1 500").
  const n = typeof vars?.n === 'number' ? vars.n : typeof vars?.n === 'string' && /^[\d\s.,\u00a0\u202f']+$/.test(vars.n) ? Number(vars.n.replace(/\D/g, '')) : NaN;
  let s = (forms && Number.isFinite(n) && forms[pluralRules.select(n)]) || dict[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, k === 'city' ? `\u0001${v}` : String(v));
  return signed(vars?.city !== undefined ? beforeCity(s, LANG) : s);
}

/**
 * Arabic (B-16): a signed number inside right-to-left text ("+9", "+500", "×2", "+1 رصيف") is isolated as
 * left to right, so its sign stays in front ("9+" otherwise). Other languages: unchanged.
 */
export function signed(s: string): string {
  // No RegExp lookbehind: Safari reads it only from iOS 16.4, and the game runs from iOS 15.
  return LANG === 'ar' ? s.replace(/(^|[^\w\u2066])([+×−]\s?\d[\d,.\u00a0\u202f]*)/g, '$1\u2066$2\u2069') : s;
}

/**
 * The word before a city name, as the language joins it: French "de Istanbul" → "d’Istanbul",
 * "de Le Caire" → "du Caire"; Spanish "de El Cairo" → "del Cairo"; Italian "di Il Cairo" → "del
 * Cairo", "da Il Cairo" → "dal Cairo"; Portuguese "de Rio" → "do Rio", "de Cidade do Cabo" → "da Cidade do Cabo". `\u0001` marks where the city starts (t() puts it there).
 */
export function beforeCity(s: string, lang: Lang): string {
  if (lang === 'fr') s = s.replace(/\bde \u0001Le /g, 'du ').replace(/\bde \u0001Les /g, 'des ').replace(/\bde \u0001(?=[AEIOUYÀÂÉÈÊËÎÏÔÛÜaeiouy])/g, 'd’');
  else if (lang === 'es') s = s.replace(/\bde \u0001El /g, 'del ');
  else if (lang === 'it') s = s.replace(/\bdi \u0001Il /g, 'del ').replace(/\bda \u0001Il /g, 'dal ');
  else if (lang === 'pt') s = s.replace(/\bde \u0001(?=(Rio|Cairo)\b)/g, 'do \u0001').replace(/\bde \u0001(?=Cidade )/g, 'da \u0001');
  else if (lang === 'tr') s = s.replace(/\u0001([^\u0001']+)'(in|i)\b/g, (_, name: string, sfx: string) => `${name}'${trSuffix(name, sfx === 'in' ? 'gen' : 'acc')}`);
  return s.replace(/\u0001/g, '');
}

/**
 * Turkish case ending after a name, by vowel harmony: accusative "Paris'i", "İstanbul'u", "Tokyo'yu";
 * genitive "Paris'in", "Roma'nın". The strings write {city}'i or {city}'in; this picks the right one.
 */
export function trSuffix(name: string, kind: 'acc' | 'gen'): string {
  const low = name.toLocaleLowerCase('tr');
  const vowels = [...low].filter((ch) => 'aıoueiöü'.includes(ch));
  const last = vowels[vowels.length - 1] ?? 'e'; // not Array.prototype.at (Safari 15.4+; the game runs from iOS 15)
  const v = 'aı'.includes(last) ? 'ı' : 'ei'.includes(last) ? 'i' : 'ou'.includes(last) ? 'u' : 'ü';
  const endsVowel = 'aıoueiöü'.includes(low.slice(-1));
  return kind === 'acc' ? (endsVowel ? 'y' : '') + v : (endsVowel ? 'n' : '') + v + 'n';
}

/** Numbers with the language's digit grouping (1.000 / 1,000 / 1 000). */
export function num(n: number): string {
  return n.toLocaleString(intlTag());
}

