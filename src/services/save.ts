import { Preferences } from '@capacitor/preferences';
import { ECONOMY } from '../config.ts';
import type { Lang } from '../ui/i18n.ts';
import { dayNum, freshStreak, type Streak } from '../core/streak.ts';
import { freshAttr, type AttrState } from '../core/revenue.ts';

export type BoosterId = 'crane' | 'sorter' | 'dock';

export interface SaveData {
  v: 1;
  level: number;
  coins: number;
  boosters: Record<BoosterId, number>;
  unlocked: BoosterId[];
  noAds: boolean;
  sound: boolean;
  music: boolean;
  stars: number;
  built: number;
  haptics: boolean;
  /** Daily streak (1.2.0, core/streak.ts): days in a row with a win, the longest, the last day won. */
  streak: Streak;
  /** Day number (core/streak.ts dayNum) the daily ticket was last taken (-1: never). */
  dailyTaken: number;
  /**
   * Daily puzzle: today's (id, best stars, attempts, moves of the best solve) and the records
   * (days solved, solved on the first attempt, fewest moves ever; 0 = none yet).
   */
  dp: { id: number; stars: number; tries: number; moves: number; paid: boolean; solved: number; firstTry: number; bestMoves: number };
  /** Puzzle days solved lately (day numbers, the last 14), for the puzzle sheet's "this week" strip. */
  dpDays: number[];
  /** Records (1.2.0): wins in a row (any loss resets it), the most, bags loaded and carts sent off in all. */
  winStreak: number;
  bestWinStreak: number;
  bags: number;
  cars: number;
  /** Records beaten since the records screen was last opened (core/streak.ts RecordKey): the star button's dot and the YENİ tags. */
  recNew: string[];
  winsSinceAd: number;
  lastAdAt: number;
  /** Rating prompt: how many times the game asked, and when last (services/review.ts). */
  reviewAsks: number;
  reviewAskedAt: number;
  processedTx: string[];
  stats: { wins: number; fails: number; ads: number };
  /** 'auto' follows the device language. */
  lang: Lang | 'auto';
  /** Send anonymous gameplay statistics (settings toggle). */
  analytics: boolean;
  /** Day the game was first opened (YYYY-MM-DD), for retention by install day. */
  installDay: string;
  /** Attempts at the level the player is on: `tries` counts starts of level `tryLevel`. */
  tryLevel: number;
  tries: number;
  /** Losses in a row across levels (reset by a win). */
  lossStreak: number;
  /** Best stars per level (index = level - 1, 0 = not finished yet). */
  levelStars: number[];
  /** Day each city's postcard was finished (YYYY-MM-DD, index = city). */
  cardDates: string[];
  /**
   * Random player ID for the statistics (made on this device, tied to nothing else: not the
   * device's or advertising ID). Kept when statistics are turned off; a new one only when progress is reset.
   */
  pid: string;
  /** Version 1.1: announcements already shown (ids), and the newest version whose "update" card was dismissed. */
  seenNotices: number[];
  updateSeen: string;
  /** Themes and trails owned (`theme:snow`, `trail:stars`; free ones are always owned) and the ones in use. */
  owned: string[];
  theme: string;
  trail: string;
  /** Tap effect on carts and the celebration when a level is won (shop "Effects"; next version). */
  tap: string;
  win: string;
  /** Weekly challenge progress, for the challenge with this id (a new challenge starts afresh). */
  chal: { id: number; stars: number[]; clean: boolean[]; bonus: boolean } | null;
  /** Local notifications: 'ask' until the first daily gift, then what the player answered. */
  notify: 'ask' | 'on' | 'off';
  /** Panel gifts already taken on this device (ids; services/gifts.ts), so none is given twice. */
  giftsTaken: number[];
  /**
   * 1.2.0 cosmetics discovery (core/discover.ts): new items seen in the shop (id -> day first seen,
   * for the "NEW" label's days), the theme gift already given, items already tried (once each, ever), day of the last buy hint.
   */
  seenNew: Record<string, number>;
  giftDone: boolean;
  tried: string[];
  hintLast: number;
  /**
   * Ads consent (UMP canRequestAds) from the last successful consent request, null before the first.
   * Used when a later request fails (services/ads.ts). Kept when progress is reset: it is the
   * player's choice about ads, not progress, and UMP keeps it on the device too.
   */
  adConsent: boolean | null;
  /**
   * 1.2.0: the "no ads plus" pack's coins and boosters were given (once per player: a restore or
   * reinstall brings back only the ad-free play). Kept when progress is reset, like noAds.
   */
  plusGranted: boolean;
  /** 1.2.0: the one-time install-source check (services/attr.ts). Kept when progress is reset: it is about the install. */
  attr: AttrState;
}

const KEY = 'bagaj-bandi-save-v1';

export const freshDp = (): SaveData['dp'] => ({ id: 0, stars: 0, tries: 0, moves: 0, paid: false, solved: 0, firstTry: 0, bestMoves: 0 });

function fresh(): SaveData {
  return {
    v: 1,
    level: 1,
    coins: ECONOMY.startCoins,
    boosters: { crane: 0, sorter: 0, dock: 0 },
    unlocked: [],
    noAds: false,
    sound: true,
    music: true,
    stars: 0,
    built: 0,
    haptics: true,
    streak: freshStreak(),
    dailyTaken: -1,
    dp: freshDp(),
    dpDays: [],
    winStreak: 0,
    bestWinStreak: 0,
    bags: 0,
    cars: 0,
    recNew: [],
    winsSinceAd: 0,
    lastAdAt: 0,
    reviewAsks: 0,
    reviewAskedAt: 0,
    processedTx: [],
    stats: { wins: 0, fails: 0, ads: 0 },
    lang: 'auto',
    analytics: true,
    installDay: new Date().toISOString().slice(0, 10),
    tryLevel: 0,
    tries: 0,
    lossStreak: 0,
    levelStars: [],
    cardDates: [],
    pid: newPid(),
    seenNotices: [],
    updateSeen: '',
    owned: [],
    theme: 'apron',
    trail: 'none',
    tap: 'none',
    win: 'confetti',
    chal: null,
    notify: 'ask',
    giftsTaken: [],
    seenNew: {},
    giftDone: false,
    tried: [],
    hintLast: -1,
    adConsent: null,
    plusGranted: false,
    attr: freshAttr(),
  };
}

/** A random version-4 UUID. */
export function newPid(): string {
  const c = globalThis.crypto as Crypto;
  if (typeof c.randomUUID === 'function') return c.randomUUID();
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export let save: SaveData = fresh();
const listeners = new Set<() => void>();

export async function loadSave() {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value) {
      const old = JSON.parse(value);
      save = { ...fresh(), ...old };
      if (typeof save.pid !== 'string' || save.pid.length < 32) save.pid = newPid();
      // Saves from before the level map: levels already passed count as 1 star, so they can
      // still be improved. Lives are gone, drop their fields.
      if (!Array.isArray(old.levelStars)) save.levelStars = Array.from({ length: Math.max(0, save.level - 1) }, () => 1);
      delete (save as unknown as Record<string, unknown>).lives;
      delete (save as unknown as Record<string, unknown>).livesAt;
      // 1.2.0: the daily ticket follows the streak instead of the old 7-day cycle. A gift already
      // taken today (old format "2026-12-15", unpadded) keeps today's ticket taken. The streak and
      // the new records start from nothing.
      if (typeof old.dailyLast === 'string' && !Number.isInteger(old.dailyTaken)) {
        const d = new Date();
        if (old.dailyLast === `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`) save.dailyTaken = dayNum(Date.now());
      }
      delete (save as unknown as Record<string, unknown>).dailyIndex;
      delete (save as unknown as Record<string, unknown>).dailyLast;
      save.streak = { ...freshStreak(), ...(old.streak ?? {}) };
      save.dp = { ...freshDp(), ...(old.dp ?? {}) };
      save.attr = { ...freshAttr(), ...(old.attr ?? {}) };
      if (!save.seenNew || typeof save.seenNew !== 'object' || Array.isArray(save.seenNew)) save.seenNew = {};
      // A 1.2.0 test build kept a day's tries instead: what it tried counts as tried.
      const td = (old as { triesDay?: { items?: unknown } }).triesDay;
      if (!Array.isArray(save.tried)) save.tried = Array.isArray(td?.items) ? td.items.filter((x): x is string => typeof x === 'string') : [];
      delete (save as unknown as Record<string, unknown>).triesDay;
    }
  } catch {
    save = fresh();
  }
}

let pending: ReturnType<typeof setTimeout> | null = null;
/** Write soon (batched), and tell the UI something changed. */
export function commit() {
  listeners.forEach((f) => f());
  if (pending) return;
  pending = setTimeout(flush, 150);
}
export async function flush() {
  if (pending) clearTimeout(pending);
  pending = null;
  await Preferences.set({ key: KEY, value: JSON.stringify(save) });
}
export function onSave(f: () => void) {
  listeners.add(f);
  return () => listeners.delete(f);
}
export async function resetSave() {
  const { adConsent, plusGranted, attr } = save;
  save = fresh();
  Object.assign(save, { adConsent, plusGranted, attr });
  await flush();
  listeners.forEach((f) => f());
}
