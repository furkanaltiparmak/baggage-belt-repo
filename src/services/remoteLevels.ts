import { Preferences } from '@capacitor/preferences';
import { ECONOMY, LEVELS_URL } from '../config.ts';
import { CONT_DEFAULT, parseAds, type AdRules } from '../core/revenue.ts';
import type { Packed } from '../core/pack.ts';
import { dph, loadDays, mergeDays } from './dpDays.ts';
import { cityPlanRaw, PANEL_LANGS, planName, setCityPlan, type CityEntry } from '../core/cities.ts';

/**
 * Levels published from the admin panel (server/railway): a small JSON file the game fetches at
 * launch. It only holds level data (no code): a published level replaces the shipped one with the
 * same number. The last copy is kept on the device, so play never waits for the network and works
 * offline; without any copy, the shipped levels are used.
 */
interface Release {
  v: number; id: string; levels: Record<string, Packed>; open: number; cards: number; names: Record<string, string>; cities?: CityEntry[];
  /** The cities' three-letter codes from the panel, in the plan's order (null: that one was not valid). */
  codes?: (string | null)[];
  /** 2 once a 1.1 app has read a full answer (with the city plan); a copy kept by 1.0 has none. */
  fmt?: number;
}

/**
 * Levels open to play when the device has never reached the server: the first five cities (all of the bundled chunk).
 * Later cities ship in the app too, but open only when they are published from the panel.
 */
export const OPEN_DEFAULT = 100;
/** Postcards open to build when nothing is published: the first ten. */
export const CARDS_DEFAULT = 10;

const KEY = 'bagaj-bandi-levels';
const ADS_KEY = 'bagaj-bandi-ads';

/**
 * Interstitial pacing set in the panel ("Reklam ayarları"), sent with every /levels.json answer.
 * Kept on the device; until the server has answered once, the built-in ECONOMY values apply.
 */
export type { AdRules };
const AD_DEFAULTS: AdRules = { on: true, from: ECONOMY.interstitialFromLevel, every: ECONOMY.interstitialEveryWins, gapMs: ECONOMY.interstitialMinGapMs, cont: CONT_DEFAULT };
let ads: AdRules = AD_DEFAULTS;

/**
 * Accepts the server's {on, from, every, gap (seconds), cont?}; a malformed interstitial part keeps
 * the current rules. `cont` (1.2.0, "continue with an ad" on the fail card) is checked on its own:
 * missing or malformed, it is the default {from: 1, max: 2}, and the rest still applies.
 */
function useAds(v: unknown): boolean {
  const next = parseAds(v);
  if (!next) return false;
  if (next.on === ads.on && next.from === ads.from && next.every === ads.every && next.gapMs === ads.gapMs
    && next.cont.from === ads.cont.from && next.cont.max === ads.cont.max) return false;
  ads = next;
  return true;
}

/** Current interstitial pacing (panel's, or the built-in one). */
export function adRules(): AdRules {
  return ads;
}
let release: Release = { v: 0, id: '', levels: {}, open: OPEN_DEFAULT, cards: CARDS_DEFAULT, names: {} };

/** Checks the shape of one level, so a broken file can never break play. */
function valid(p: unknown): p is Packed {
  const q = p as Packed;
  return !!q && typeof q === 'object' && typeof q.t === 'string' && Number.isInteger(q.c) && Number.isInteger(q.r)
    && q.c >= 2 && q.c <= 9 && q.r >= 2 && q.r <= 12 && Number.isInteger(q.b) && Number.isInteger(q.d) && q.d >= 1 && q.d <= 7
    && Array.isArray(q.f) && Array.isArray(q.g) && q.g.length > 0 && q.g.every((c) => Array.isArray(c) && c.length >= 8)
    && typeof q.q === 'string' && /^[0-7]+$/.test(q.q);
}

/** A copy kept by version 1.0 has no `fmt`: ask the server for the full answer once, to get the city plan. */
const fmtOf = (r: Release) => (r.fmt === 2 ? 2 : 0);

function use(data: unknown): boolean {
  const r = data as Release;
  if (!r || typeof r !== 'object' || !Number.isInteger(r.v) || typeof r.levels !== 'object' || !r.levels) return false;
  const levels: Record<string, Packed> = {};
  for (const [n, p] of Object.entries(r.levels)) if (/^\d+$/.test(n) && valid(p)) levels[n] = p;
  const open = Number.isInteger(r.open) && r.open >= 1 ? r.open : OPEN_DEFAULT;
  const cards = Number.isInteger(r.cards) && r.cards >= 1 ? r.cards : CARDS_DEFAULT;
  // City names set in the panel, per group of 20 levels: "tr|en|de|es|fr|it|pt|ru|ja|ko|zh".
  const names: Record<string, string> = {};
  if (r.names && typeof r.names === 'object') for (const [g, s] of Object.entries(r.names)) if (/^\d+$/.test(g) && typeof s === 'string' && s.length < 600) names[g] = s;
  // City lengths and names (1.1): a broken list keeps the 20-level cities rather than the whole set failing.
  if (!setCityPlan(r.cities)) setCityPlan(null);
  const cities = cityPlanRaw();
  const codes = codesOf(r.codes, cities.length);
  release = { v: r.v, id: typeof r.id === 'string' ? r.id : String(r.v), levels, open, cards, names, ...(cities.length ? { cities } : {}), ...(codes ? { codes } : {}), fmt: fmtOf(r) };
  return true;
}

/** The panel's city codes, one per city of the plan: a list of another length is not used at all. */
function codesOf(v: unknown, cities: number): (string | null)[] | null {
  if (!Array.isArray(v) || !cities || v.length !== cities) return null;
  return v.map((c) => (typeof c === 'string' && /^[A-Z]{3}$/.test(c) ? c : null));
}

/** Loads the copy kept on the device, then (in the background) asks the server for a newer one. */
export async function initRemoteLevels() {
  // The daily puzzles' store is read alongside the rest (its own key), not after it: no extra wait at start.
  const days = loadDays();
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value) use(JSON.parse(value));
  } catch {
    // A damaged copy: ignore it, the shipped levels are used.
  }
  try {
    const { value } = await Preferences.get({ key: ADS_KEY });
    if (value) {
      const r = JSON.parse(value);
      useAds({ on: r.on, from: r.from, every: r.every, gap: Math.round(r.gapMs / 1000), cont: r.cont });
    }
  } catch {
    // A damaged copy: the built-in rules apply.
  }
  await days;
  try {
    const { value } = await Preferences.get({ key: LIVE_KEY });
    if (value) live = { ...live, ...JSON.parse(value) };
  } catch {
    // A damaged copy: nothing from the panel until the server answers.
  }
  void refresh();
}

// ---------------------------------------------------------------- panel settings (1.1)

/**
 * Settings the panel sends with every /levels.json answer besides the levels: update rules, the
 * announcement, local notification rules, shop prices, the weekly challenge and the help pack. Kept on the device
 * (the last answer wins), so they apply offline too. Each part is checked by the module that uses it.
 */
export interface Live {
  update?: unknown; notice?: unknown; notify?: unknown; shop?: unknown; challenge?: unknown; help?: unknown;
  /** 1.2.0 (docs/panel/seri-ve-bulmaca.md): ticket, chest and rescue numbers; daily puzzle settings (its days go to dpDays.ts); records. */
  streak?: unknown; records?: unknown; daily?: unknown;
  /** 1.3.0: coins for a finished bag (services/panel.ts bagReward). */
  bagReward?: unknown;
  /** 1.3.0: set discount in percent (services/panel.ts setDiscount). */
  setDiscount?: unknown;
}
const LIVE_KEY = 'bagaj-bandi-live';
let live: Live = {};
let liveChanged: (() => void) | null = null;

async function useLive(data: Record<string, unknown>) {
  const next: Live = {
    update: data.update, notice: data.notice, notify: data.notify, shop: data.shop, challenge: data.challenge, help: data.help,
    streak: data.streak, records: data.records, bagReward: data.bagReward, setDiscount: data.setDiscount, daily: data.daily && typeof data.daily === 'object' ? { ...(data.daily as object), days: undefined } : data.daily,
  };
  // The daily puzzles go to their own store (levels only for new or changed days, docs/panel/seri-ve-bulmaca.md).
  await mergeDays(data.daily);
  const same = JSON.stringify(next) === JSON.stringify(live);
  live = next;
  if (same) return;
  await Preferences.set({ key: LIVE_KEY, value: JSON.stringify(live) }).catch(() => {});
  liveChanged?.();
}

/** The panel settings kept on the device. */
export function liveSettings(): Live {
  return live;
}

/** Called when newer panel settings have arrived. */
export function onLiveChange(fn: () => void) {
  liveChanged = fn;
}

/**
 * Waits before each new try when the server did not answer (timeout, offline, 5xx): a panel that wakes slowly
 * (a cold server) still reaches a first-time player in their first session, not only at the next start.
 */
export const RETRY_MS = [8000, 25000];

async function refresh(attempt = 0) {
  if (!LEVELS_URL) return;
  const again = () => {
    if (attempt < RETRY_MS.length) setTimeout(() => void refresh(attempt + 1), RETRY_MS[attempt]);
  };
  try {
    const ctl = new AbortController();
    // The first try is short (start-up must not wait on it); later ones give a waking server more time.
    const timer = setTimeout(() => ctl.abort(), attempt ? 15000 : 6000);
    const have = release.fmt === 2 ? release.id : '';
    const held = dph();
    const res = await fetch(`${LEVELS_URL}?have=${encodeURIComponent(have)}${held ? `&dph=${held}` : ''}`, { signal: ctl.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!res.ok) {
      if (res.status >= 500) again();
      return;
    }
    const data = await res.json();
    if (data && useAds(data.ads)) await Preferences.set({ key: ADS_KEY, value: JSON.stringify(ads) });
    if (data && typeof data === 'object') await useLive(data);
    // The server answers {"v", "id", "ads", "codes", …} alone when the copy on the device is already
    // current: the city codes may still be new (codes set after the set was published).
    if (data && data.id === release.id && !data.levels) {
      const codes = codesOf(data.codes, release.cities?.length ?? 0);
      if (codes && JSON.stringify(codes) !== JSON.stringify(release.codes ?? null)) {
        release.codes = codes;
        await Preferences.set({ key: KEY, value: JSON.stringify(release) });
      }
      return;
    }
    if (use(data)) {
      release.fmt = 2;
      await Preferences.set({ key: KEY, value: JSON.stringify(release) });
      changed?.();
    }
  } catch {
    // Offline, slow or down: keep playing with what we have, and ask again a little later.
    again();
  }
}

let changed: (() => void) | null = null;
/** Version of the published set on the device (0 = none yet). */
export function levelsVersion(): number {
  return release.v;
}

// ---------------------------------------------------------------- level files past the first 100

const chunkMem = new Map<number, { v: string; data: (Packed | null)[] }>();
const chunkKey = (i: number) => `bagaj-bandi-chunk-${i}`;

/**
 * Level file i (levels i*100+1 … i*100+100) from the server, as published (levels past the open
 * limit come as null). Kept on the device; a newer published set downloads it again. Offline,
 * the last copy kept is used; with none, null.
 */
export async function remoteChunk(i: number): Promise<(Packed | null)[] | null> {
  const mem = chunkMem.get(i);
  if (mem && mem.v === release.id) return mem.data;
  let kept = mem ?? null;
  if (!kept) {
    try {
      const { value } = await Preferences.get({ key: chunkKey(i) });
      if (value) kept = JSON.parse(value);
    } catch {
      kept = null;
    }
  }
  if (kept && kept.v === release.id) {
    chunkMem.set(i, kept);
    return kept.data;
  }
  if (LEVELS_URL) {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 8000);
      const res = await fetch(`${LEVELS_URL.replace(/levels\.json$/, '')}levels/${i}.json?v=${encodeURIComponent(release.id)}`, { signal: ctl.signal });
      clearTimeout(timer);
      if (res.ok) {
        const arr = await res.json();
        if (Array.isArray(arr) && arr.length <= 100) {
          const data = arr.map((p) => (valid(p) ? p : null));
          const entry = { v: release.id, data };
          chunkMem.set(i, entry);
          void Preferences.set({ key: chunkKey(i), value: JSON.stringify(entry) }).catch(() => {});
          return data;
        }
      }
    } catch {
      // Offline: fall back to the copy kept, if any.
    }
  }
  if (kept) chunkMem.set(i, kept);
  return kept?.data ?? null;
}

/** Called when a newer published set has been downloaded. */
export function onLevelsChange(fn: () => void) {
  changed = fn;
}

/** Highest level number open to play (published from the panel). */
export function openLimit(): number {
  return release.open;
}

/** How many postcards can be built (published from the panel). */
export function cardsLimit(): number {
  return release.cards;
}

const ORDER = PANEL_LANGS;
/** Name the panel gave city group `g` (0-based) in language `lang`, or null. */
export function cityNameFor(g: number, lang: string): string | null {
  // With a city plan (1.1 server), its names count; the per-20 names are for the 1.0 app.
  if (release.cities?.length) return planName(g, lang);
  const s = release.names[String(g)];
  if (!s) return null;
  const parts = s.split('|');
  return parts[ORDER.indexOf(lang)] || parts[1] || parts[0] || null;
}

/** The code the panel gave city `g` (0-based), or null (no plan, no codes, or not a valid one). */
export function cityCodeFor(g: number): string | null {
  return release.codes?.[g] ?? null;
}

/** A published level for this number, if there is one. */
export function remoteLevel(n: number): Packed | null {
  return release.levels[String(n)] ?? null;
}

/** Version of the published set this level comes from (0 = the level shipped with the app). */
export function levelVersion(n: number): number {
  return release.levels[String(n)] ? release.v : 0;
}
