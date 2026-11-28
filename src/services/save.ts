import { Preferences } from '@capacitor/preferences';
import { ECONOMY } from '../config.ts';
import type { Lang } from '../ui/i18n.ts';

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
  dailyIndex: number;
  dailyLast: string;
  winsSinceAd: number;
  lastAdAt: number;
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
  /** Help pack: level it was last offered on, and which stage (1 boosters, 2 boosters + dock). */
  helpLevel: number;
  helpStage: number;
  /** Best stars per level (index = level - 1, 0 = not finished yet). */
  levelStars: number[];
}

const KEY = 'bagaj-bandi-save-v1';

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
    dailyIndex: 0,
    dailyLast: '',
    winsSinceAd: 0,
    lastAdAt: 0,
    processedTx: [],
    stats: { wins: 0, fails: 0, ads: 0 },
    lang: 'auto',
    analytics: true,
    installDay: new Date().toISOString().slice(0, 10),
    tryLevel: 0,
    tries: 0,
    lossStreak: 0,
    helpLevel: 0,
    helpStage: 0,
    levelStars: [],
  };
}

export let save: SaveData = fresh();
const listeners = new Set<() => void>();

export async function loadSave() {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value) {
      const old = JSON.parse(value);
      save = { ...fresh(), ...old };
      // Saves from before the level map: levels already passed count as 1 star, so they can
      // still be improved. Lives are gone, drop their fields.
      if (!Array.isArray(old.levelStars)) save.levelStars = Array.from({ length: Math.max(0, save.level - 1) }, () => 1);
      delete (save as unknown as Record<string, unknown>).lives;
      delete (save as unknown as Record<string, unknown>).livesAt;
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
  save = fresh();
  await flush();
  listeners.forEach((f) => f());
}
