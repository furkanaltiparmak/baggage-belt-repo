/**
 * Cities of the level path (version 1.1). The panel sets how long each city is (10–100 levels) and
 * may give it a name; the last level of every city is its "big departure". The plan comes with the
 * published set (/levels.json `cities`: [[length, "tr|en|…" or null, postcard?], …]; the postcard number came
 * in 1.3.0, so a stop's drawing matches the name the panel gave it; 1.2.0 reads only the first two). Past the end of the plan,
 * and before the device has ever reached the server, cities are 20 levels long, as in 1.0.
 */
export const DEFAULT_CITY = 20;

interface City { first: number; len: number; names: string | null; card: number | null }
let plan: City[] = [];

/** Accepts the server's list; anything malformed keeps the 20-level cities. Returns false when rejected. */
export function setCityPlan(list: unknown): boolean {
  if (!Array.isArray(list)) {
    plan = [];
    return list == null;
  }
  const out: City[] = [];
  let first = 1;
  for (const e of list) {
    if (!Array.isArray(e)) return false;
    const [len, names, card] = e as [unknown, unknown, unknown];
    if (!Number.isInteger(len) || (len as number) < 1 || (len as number) > 500) return false;
    // The postcard (1.3.0): a whole number from 0; anything else (or none) keeps the stop's own number.
    const pc = Number.isInteger(card) && (card as number) >= 0 && (card as number) < 100_000 ? (card as number) : null;
    out.push({ first, len: len as number, names: typeof names === 'string' && names.length < 600 ? names : null, card: pc });
    first += len as number;
  }
  plan = out;
  return true;
}

/** The plan as the server sent it (kept on the device with the published set). */
export function cityPlanRaw(): CityEntry[] {
  return plan.map((c) => (c.card === null ? [c.len, c.names] : [c.len, c.names, c.card]));
}
export type CityEntry = [number, string | null] | [number, string | null, number];

/**
 * The postcard stop c shows: the number the panel set for it, or (none set, an older panel, or past the plan)
 * the stop's own number, as before 1.3.0. `total` is how many postcards the game has (it starts over after).
 */
export function cardOf(c: number, total: number): { k: number; set: boolean } {
  const set = plan[c]?.card ?? null;
  return set === null ? { k: c % total, set: false } : { k: set % total, set: true };
}

/** Index of the city (0-based) level n belongs to. */
export function cityOf(n: number): number {
  for (let i = 0; i < plan.length; i++) if (n < plan[i].first + plan[i].len) return i;
  const end = plan.length ? plan[plan.length - 1].first + plan[plan.length - 1].len : 1;
  return plan.length + Math.floor((n - end) / DEFAULT_CITY);
}

/** First level of city c. */
export function cityFirst(c: number): number {
  if (c < plan.length) return plan[c].first;
  const end = plan.length ? plan[plan.length - 1].first + plan[plan.length - 1].len : 1;
  return end + (c - plan.length) * DEFAULT_CITY;
}

/** How many levels city c has. */
export function cityLen(c: number): number {
  return c < plan.length ? plan[c].len : DEFAULT_CITY;
}

/** Last level of city c (its big departure). */
export const cityLast = (c: number) => cityFirst(c) + cityLen(c) - 1;

/** Is level n the last of its city (a big departure)? */
export function isFinale(n: number): boolean {
  return n >= 1 && n === cityLast(cityOf(n));
}

/**
 * The languages of a panel name written "tr|en|de|…" (city plan, postcards), in that order. 1.3.0's five new
 * languages come after the first eleven, so older apps keep reading theirs; a slot left empty (or missing) means
 * English, then Turkish.
 */
export const PANEL_LANGS = ['tr', 'en', 'de', 'es', 'fr', 'it', 'pt', 'ru', 'ja', 'ko', 'zh', 'id', 'pl', 'nl', 'zh-Hant', 'ar'];
const ORDER = PANEL_LANGS;
/** Name the panel gave city c in this language (English, then Turkish, when that one is empty), or null. */
export function planName(c: number, lang: string): string | null {
  const s = plan[c]?.names;
  if (!s) return null;
  const parts = s.split('|');
  return parts[ORDER.indexOf(lang)] || parts[1] || parts[0] || null;
}

/**
 * IATA city codes of the cities in the app's own list (locales' `cities`, the same order), for the
 * flight codes on the board ("IST 342") when the panel has sent none. Metropolitan city codes where a
 * city has one (PAR, not CDG), as the panel's list (İzmir: its airport, ADB).
 */
const CITY_CODES: [string, string][] = [
  ['Istanbul', 'IST'], ['Paris', 'PAR'], ['Tokyo', 'TYO'], ['New York', 'NYC'], ['Rio', 'RIO'], ['Cairo', 'CAI'],
  ['Sydney', 'SYD'], ['Reykjavik', 'REK'], ['Dubai', 'DXB'], ['Rome', 'ROM'], ['Seoul', 'SEL'], ['Lima', 'LIM'],
  ['London', 'LON'], ['Berlin', 'BER'], ['Madrid', 'MAD'], ['Amsterdam', 'AMS'], ['Bangkok', 'BKK'], ['Singapore', 'SIN'],
  ['Mumbai', 'BOM'], ['Beijing', 'BJS'], ['Toronto', 'YTO'], ['Mexico City', 'MEX'], ['Buenos Aires', 'BUE'], ['Cape Town', 'CPT'],
  ['Nairobi', 'NBO'], ['Marrakesh', 'RAK'], ['Athens', 'ATH'], ['Vienna', 'VIE'], ['Prague', 'PRG'], ['Stockholm', 'STO'],
  ['Los Angeles', 'LAX'], ['San Francisco', 'SFO'], ['Miami', 'MIA'], ['Vancouver', 'YVR'], ['Hanoi', 'HAN'], ['Doha', 'DOH'],
  ['Antalya', 'AYT'], ['Izmir', 'ADB'], ['Bali', 'DPS'], ['Barcelona', 'BCN'],
];
/** Plain capital letters: "İzmir" and "Izmir" are the same city, "Reykjavík" is "REYKJAVIK". */
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z ]/g, '').trim();
const BY_NAME = new Map(CITY_CODES.map(([name, code]) => [plain(name), code]));

/**
 * The three-letter code of city c, for its flight codes. `enName` is the English name the panel gave
 * it, if any: a city of the app's list has its IATA code, another one the first three letters of its
 * name. Without a name, the app's list in order (as the city names on screen); "BB" when nothing fits.
 */
export function cityCode(c: number, enName: string | null): string {
  if (enName) {
    const p = plain(enName);
    const known = BY_NAME.get(p);
    if (known) return known;
    const letters = p.replace(/ /g, '');
    return letters.length >= 3 ? letters.slice(0, 3) : 'BB';
  }
  return CITY_CODES[c % CITY_CODES.length]?.[1] ?? 'BB';
}
