/**
 * Revenue and measurement rules for 1.2.0 (docs/GELIR-OLCUM.md), kept free of Capacitor so the
 * tests run them under Node: the panel's "continue with an ad" limits, when the "no ads plus"
 * pack's coins and boosters are given, the install-source retries, and the shape of the
 * ad_rev and err events.
 */

// ---------------------------------------------------------------- continue with an ad (Bölüm 2)

export interface ContRules { from: number; max: number }
export const CONT_DEFAULT: ContRules = { from: 1, max: 2 };

const int = (x: unknown, lo: number, hi: number): x is number => Number.isInteger(x) && (x as number) >= lo && (x as number) <= hi;

/** The panel's `ads.cont`; missing or malformed: the default (the rest of `ads` is checked on its own). */
export function parseCont(v: unknown): ContRules {
  const o = v as { from?: unknown; max?: unknown } | null;
  if (!o || typeof o !== 'object' || !int(o.from, 1, 500) || !int(o.max, 0, 5)) return { ...CONT_DEFAULT };
  return { from: o.from, max: o.max };
}

/** Ad settings from the panel (`ads` in /levels.json). */
export interface AdRules { on: boolean; from: number; every: number; gapMs: number; cont: ContRules }

/**
 * Checks the panel's {on, from, every, gap (seconds), cont?}: null when the interstitial part is
 * malformed (the caller keeps its current rules). `cont` is checked on its own (parseCont), so a
 * broken one never throws the rest away.
 */
export function parseAds(v: unknown): AdRules | null {
  const o = v as { on?: unknown; from?: unknown; every?: unknown; gap?: unknown; cont?: unknown } | null;
  if (!o || typeof o !== 'object') return null;
  if (typeof o.on !== 'boolean' || !int(o.from, 1, 500) || !int(o.every, 1, 20) || !int(o.gap, 0, 3600)) return null;
  return { on: o.on, from: o.from, every: o.every, gapMs: o.gap * 1000, cont: parseCont(o.cont) };
}

/**
 * May the fail card offer "continue with an ad"? `level` is the path level, or null for a daily
 * puzzle or challenge level (no place on the path: only the per-attempt limit applies).
 */
export function contAllowed(c: ContRules, level: number | null, usedThisAttempt: number): boolean {
  if (usedThisAttempt >= c.max) return false;
  return level === null || level >= c.from;
}

// ---------------------------------------------------------------- no ads plus (Bölüm 1)

/**
 * Where a purchase reached the game: a purchase just made on this device ('buy'), one left
 * unfinished at the last launch ('unfinished'), one the store reported on its own ('update';
 * e.g. an approved "Ask to Buy", or one made on another device), or a restore ('restore').
 */
export type TxSource = 'buy' | 'unfinished' | 'update' | 'restore';

/** A purchase this recent, reported by the store on its own, is taken as just made (Play refunds an unacknowledged one after 3 days). */
export const PLUS_FRESH_MS = 3 * 86_400_000;

/**
 * Are the "no ads plus" pack's coins and boosters given for this purchase? Only once per player
 * (`granted`), and never on a restore or for an old purchase showing up again (a reinstall, a
 * second device): those bring back only the ad-free play.
 */
export function plusContents(source: TxSource, purchasedAtMs: number, nowMs: number, granted: boolean): boolean {
  if (granted || source === 'restore') return false;
  if (source === 'buy') return true;
  return Number.isFinite(purchasedAtMs) && nowMs - purchasedAtMs <= PLUS_FRESH_MS;
}

// ---------------------------------------------------------------- interstitials off for one player (1.3.0)

/**
 * The panel can switch interstitials off for one player, quietly (GET /gifts.json answers `noInt`, always a
 * boolean). Only `true` switches them off; `false` or no field brings them back. An answer that is not an
 * object keeps what was known (`prev`); a failed request never gets here, so the last known value stays.
 */
export function noIntFrom(data: unknown, prev: boolean): boolean {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return prev;
  return (data as { noInt?: unknown }).noInt === true;
}

/** No interstitials: an ad-free purchase, or the panel's switch for this player. Rewarded ads are never affected. */
export const interstitialsOff = (s: { noAds: boolean; noInt: boolean }) => s.noAds || s.noInt;

// ---------------------------------------------------------------- install source (Bölüm 3)

/** The only fields taken from Apple's AdServices answer. */
export const ASA_FIELDS = ['attribution', 'campaignId', 'adGroupId', 'keywordId', 'countryOrRegion', 'adId'] as const;

export function asaFields(body: unknown): Record<string, string | number | boolean> | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const out: Record<string, string | number | boolean> = {};
  for (const k of ASA_FIELDS) {
    const v = b[k];
    if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) out[k] = v;
    else if (typeof v === 'string' && v.length <= 40) out[k] = v;
  }
  return out;
}

/** Saved progress of the one-time install-source check. */
export interface AttrState { done: boolean; first: number; tries: number }
export const freshAttr = (): AttrState => ({ done: false, first: 0, tries: 0 });

/** Apple: a 404 (attribution not ready yet) is asked again for at most this long after the first try. */
export const ATTR_WINDOW_MS = 86_400_000;
/** Any other failure (offline, the plugin erring) is tried again at later launches, this many times in all. */
export const ATTR_MAX_TRIES = 20;
/** Seconds between the in-session attempts after a 404 (Apple suggests a few seconds). */
export const ATTR_RETRY_S = [5, 10, 20];

/**
 * After a failed attempt: try again later (true), or give up and report "no source" (false).
 * `notReady` is Apple's 404.
 */
export function attrRetry(s: AttrState, nowMs: number, notReady: boolean): boolean {
  if (s.tries >= ATTR_MAX_TRIES) return false;
  if (notReady) return nowMs - s.first < ATTR_WINDOW_MS;
  return true;
}

/** Android's install referrer, cut to what the event carries. */
export const cutRef = (r: string) => r.slice(0, 200);

// ---------------------------------------------------------------- ad revenue (Bölüm 4)

/**
 * The ad network that served an impression, from the adapter class AdMob reports (iOS
 * `adNetworkClassName`, Android `mediationAdapterClassName`): the same short name on both.
 */
export function netName(cls: string): string {
  const c = (cls || '').toLowerCase();
  if (!c) return 'unknown';
  if (c.includes('unity')) return 'unity';
  if (c.includes('vungle') || c.includes('liftoff')) return 'liftoff';
  if (c.includes('mintegral')) return 'mintegral';
  if (c.includes('admob') || c.includes('google') || c.includes('gadmadapter')) return 'admob';
  return (cls.split(/[.$]/).pop() || cls).slice(0, 40);
}

// ---------------------------------------------------------------- error log (Bölüm 5)

export const ERR_MAX_PER_SESSION = 5;

export interface ErrFields { msg: string; src: string; line: number; col: number }

/** A file name only (no folders, host or query), so no path on the device is ever sent. */
export function fileOnly(url: string): string {
  const s = (url || '').split(/[?#]/)[0];
  return (s.split('/').pop() || '').slice(0, 80);
}

/** First frame "file.js:line:col" of a stack (Safari `fn@url:1:2`, Chrome `at fn (url:1:2)`). */
export function firstFrame(stack: string): { src: string; line: number; col: number } | null {
  const m = /([^\s()@]+):(\d+):(\d+)/.exec(stack || '');
  if (!m) return null;
  return { src: fileOnly(m[1]), line: Number(m[2]), col: Number(m[3]) };
}

/** Messages that are noise, not faults: cross-origin "Script error." and the benign ResizeObserver warning. */
export const errNoise = (msg: string) => !msg || msg === 'Script error.' || msg.startsWith('ResizeObserver loop');

export function errFields(msg: string, file: string, line: number, col: number, stack = ''): ErrFields {
  const f = file ? { src: fileOnly(file), line, col } : firstFrame(stack) ?? { src: '', line: 0, col: 0 };
  return { msg: msg.replace(/\s+/g, ' ').trim().slice(0, 200), src: f.src, line: f.line || 0, col: f.col || 0 };
}
