// Starter pack (1.3.0): a one-time offer that opens when level `from` is won and lasts `hours`, then never
// shows again (bought or run out). Consumable: 2500 coins, 3 of each booster and a vehicle look; a player who
// already owns that look gets the look's coin value instead. No Phaser, no save: services/starter.ts holds the
// state and the panel rules, the tests read these.
import type { TxSource } from './revenue.ts';

/** What the pack holds. `look` is a vehicle look id (core/cosmetics.ts). */
export const STARTER = { coins: 2500, boosters: 3, look: 'car-van' } as const;

/** Panel `shop.starter`: on, the level whose win opens the offer, how long it lasts. */
export interface StarterRules { on: boolean; from: number; hours: number }
export const STARTER_DEFAULT: StarterRules = { on: true, from: 15, hours: 24 };

export function parseStarter(raw: unknown): StarterRules {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const int = (v: unknown, lo: number, hi: number, d: number) => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : d);
  return {
    on: r.on !== false,
    from: int(r.from, 1, 500, STARTER_DEFAULT.from),
    hours: int(r.hours, 1, 720, STARTER_DEFAULT.hours),
  };
}

/**
 * Saved state (kept when progress is reset, like the ad-free purchase): when the offer opened (ms, 0: not
 * yet), whether its contents were given, and whether its sheet was shown on the home screen.
 */
export interface StarterState { at: number; granted: boolean; sheet: boolean }
export const freshStarter = (): StarterState => ({ at: 0, granted: false, sheet: false });

/** A level was won: the offer opens on the first win of level `from` or later (once; its time is kept). */
export function starterOpen(s: StarterState, rules: StarterRules, levelWon: number, now: number): StarterState {
  if (!rules.on || s.at > 0 || s.granted || levelWon < rules.from) return s;
  return { ...s, at: now };
}

/** Milliseconds the offer still runs (0: not open, bought, ended, or switched off in the panel). */
export function starterLeft(s: StarterState, rules: StarterRules, now: number): number {
  if (!rules.on || s.at <= 0 || s.granted) return 0;
  return Math.max(0, s.at + rules.hours * 3_600_000 - now);
}

export const starterActive = (s: StarterState, rules: StarterRules, now: number) => starterLeft(s, rules, now) > 0;

/** The home screen's one-time sheet is due: the offer runs and its sheet has not been shown. */
export const starterSheetDue = (s: StarterState, rules: StarterRules, now: number) => starterActive(s, rules, now) && !s.sheet;

/**
 * What a starter purchase gives, or null when nothing is given. Once per player (`granted`): a second report
 * of the same purchase, or a restore (a consumable is never restored), gives nothing. A purchase just made, one
 * left unfinished at the last launch or one the store reports on its own is paid for, so it is given (once).
 * The look comes as the look; if the player owns it already, as its coin value (`lookCoins`) added to the coins.
 */
export function starterContents(source: TxSource, granted: boolean, ownsLook: boolean, lookCoins: number) {
  if (granted || source === 'restore') return null;
  return ownsLook
    ? { coins: STARTER.coins + Math.max(0, lookCoins), boosters: STARTER.boosters, look: null }
    : { coins: STARTER.coins, boosters: STARTER.boosters, look: STARTER.look as string };
}

/**
 * What the pack's contents cost bought one by one in the shop (the sheet's "worth … if bought separately"
 * line, no made-up discount): its coins, each booster at its shop price times the count, and the look at its
 * price (or, owned already, the coins given for it: the same number).
 */
export function starterValue(boosterPrices: number[], lookCoins: number) {
  const boosters = boosterPrices.reduce((a, p) => a + p, 0) * STARTER.boosters;
  return { boosters, look: Math.max(0, lookCoins), total: STARTER.coins + boosters + Math.max(0, lookCoins), boosterCount: boosterPrices.length * STARTER.boosters };
}
