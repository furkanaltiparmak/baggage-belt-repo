// Starter pack (1.3.0): a one-time offer. Winning level `from` makes it ready; its `hours` start when its sheet
// is first shown on the home screen (a player who stays away a day after that win does not miss it unseen),
// then it never shows again (bought or run out). Consumable: 2500 coins, 3 of each booster and a vehicle look; a player who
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
 * Saved state (kept when progress is reset, like the ad-free purchase): `ready` once level `from` is won,
 * `at` when its time started (the home sheet first shown, ms; 0: not yet), whether its contents were given,
 * and whether its sheet was shown.
 */
export interface StarterState { ready: boolean; at: number; granted: boolean; sheet: boolean }
export const freshStarter = (): StarterState => ({ ready: false, at: 0, granted: false, sheet: false });

/**
 * A saved state as it is now. Test builds before this rule started the time at the win (`at` set, sheet not
 * shown): that offer is ready and its time starts at its first sheet.
 */
export function starterLoad(raw: unknown): StarterState {
  const r = raw && typeof raw === 'object' ? (raw as Partial<StarterState>) : {};
  const s = { ...freshStarter(), ...r } as StarterState;
  if (!s.sheet && s.at > 0) return { ...s, ready: true, at: 0 };
  return s;
}

/** A level was won: the offer becomes ready on the first win of level `from` or later (its time does not start yet). */
export function starterOpen(s: StarterState, rules: StarterRules, levelWon: number, _now?: number): StarterState {
  if (!rules.on || s.ready || s.at > 0 || s.granted || levelWon < rules.from) return s;
  return { ...s, ready: true };
}

/** Its sheet is shown on the home screen for the first time: the offer's time starts now. */
export function starterStart(s: StarterState, now: number): StarterState {
  return s.at > 0 ? { ...s, sheet: true } : { ...s, sheet: true, at: now };
}

/** Milliseconds the offer still runs (0: not open, bought, ended, or switched off in the panel). */
export function starterLeft(s: StarterState, rules: StarterRules, now: number): number {
  if (!rules.on || s.at <= 0 || s.granted) return 0;
  return Math.max(0, s.at + rules.hours * 3_600_000 - now);
}

export const starterActive = (s: StarterState, rules: StarterRules, now: number) => starterLeft(s, rules, now) > 0;

/** The home screen's one-time sheet is due: the offer is ready (level `from` won), not bought, its sheet not shown yet. */
export const starterSheetDue = (s: StarterState, rules: StarterRules, _now?: number) => rules.on && s.ready && !s.granted && !s.sheet && s.at <= 0;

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

/** The shop tab's countdown: whole hours left, minutes (rounded up) in the last hour; null when the offer does not run. */
export function starterTabCount(leftMs: number): { unit: 'h' | 'm'; n: number } | null {
  if (leftMs <= 0) return null;
  return leftMs >= 3_600_000 ? { unit: 'h', n: Math.floor(leftMs / 3_600_000) } : { unit: 'm', n: Math.max(1, Math.ceil(leftMs / 60_000)) };
}
