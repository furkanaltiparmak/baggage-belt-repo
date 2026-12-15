/**
 * Daily streak, daily ticket, the 7th-day chest and personal records (1.2.0): the rules only, no
 * storage and no screens, so they can be tested on their own (tests/streak.test.ts). The numbers
 * (ticket rewards, chest tiers, rescue) come from the panel through services/live12.ts.
 * See docs/tasarim-seri-ve-gunun-bulmacasi.md.
 *
 * Days are whole local calendar days, numbered (days since 1 Jan 1970 of the device's own date),
 * so "yesterday" is simply day - 1, whatever the time zone or daylight saving does.
 */

/** Local calendar day number of a moment, optionally with the day starting `hour` hours after midnight. */
export function dayNum(ms: number, hour = 0): number {
  const d = new Date(ms - hour * 3_600_000);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/** "2026-12-15" for a day number (the calendar date it stands for). */
export function dayIso(day: number): string {
  return new Date(day * 86_400_000).toISOString().slice(0, 10);
}

/** Day number of a calendar date "2026-12-15" (the inverse of dayIso). */
export function isoDay(iso: string): number {
  return Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
}

/** The moment (ms) the local day after `day` starts, at `hour` o'clock. */
export function dayEnds(day: number, hour = 0): number {
  const d = new Date(day * 86_400_000);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, Math.round(hour * 60)).getTime();
}

/** n: days in a row with a win; best: longest ever; last: the last day with a win (-1: never). */
export interface Streak { n: number; best: number; last: number }

export const freshStreak = (): Streak => ({ n: 0, best: 0, last: -1 });

/**
 * Where the streak stands today.
 * - won: today already has a win (the streak counts today);
 * - missed: whole days without a win between the last win and today (0 when the streak is alive);
 * - n: the streak still alive (0 when it has broken, or is waiting for a rescue).
 */
export function streakNow(s: Streak, today: number): { n: number; won: boolean; missed: number } {
  if (s.n <= 0 || s.last < 0) return { n: 0, won: false, missed: 0 };
  const gap = today - s.last;
  if (gap <= 0) return { n: s.n, won: true, missed: 0 };
  if (gap === 1) return { n: s.n, won: false, missed: 0 };
  return { n: 0, won: false, missed: gap - 1 };
}

/** Exactly one day missed: the streak can still be rescued today. */
export const canRescue = (s: Streak, today: number) => streakNow(s, today).missed === 1;

/**
 * A win today (a level or the daily puzzle). Counts once a day: the streak grows when yesterday had
 * a win, else starts again at 1. Returns whether this win added a day.
 */
export function winToday(s: Streak, today: number): { counted: boolean; broke: boolean } {
  if (s.last === today && s.n > 0) return { counted: false, broke: false };
  const alive = s.n > 0 && s.last === today - 1;
  const broke = s.n > 0 && !alive;
  s.n = alive ? s.n + 1 : 1;
  s.last = today;
  s.best = Math.max(s.best, s.n);
  return { counted: true, broke };
}

/** The streak is saved (coins or an ad): yesterday counts as won, so today's win adds the next day. */
export function rescue(s: Streak, today: number): boolean {
  if (!canRescue(s, today)) return false;
  s.last = today - 1;
  return true;
}

/** The streak ends (two days or more missed, a rescue turned down or not offered). Returns the length lost. */
export function breakStreak(s: Streak): number {
  const lost = s.n;
  s.n = 0;
  s.last = -1;
  return lost;
}

/**
 * Which day of the streak today is (1 = the first): today's own place when today is already won,
 * else the place a win today would give it. The daily ticket and the chest follow it.
 */
export function streakDay(s: Streak, today: number): number {
  const now = streakNow(s, today);
  return now.won ? now.n : now.n + 1;
}

/** Day of the 7-day ticket strip (1…7) for streak day `day`. */
export const cycleDay = (day: number) => ((Math.max(1, day) - 1) % 7) + 1;
/** Week of the streak (1 = the first seven days) for streak day `day`. */
export const streakWeek = (day: number) => Math.floor((Math.max(1, day) - 1) / 7) + 1;

export type Reward = { coins: number; crane: number; sorter: number; dock: number };
export type ChestTier = 'bronze' | 'silver' | 'gold';
export interface ChestDef extends Reward { tier: ChestTier; from: number }

/**
 * The chest for streak week `week`: the highest tier whose first week has come. Gold is the top:
 * from there on the chest stays gold, it never grows or doubles again.
 */
export function chestFor(week: number, chests: ChestDef[]): ChestDef {
  const sorted = [...chests].sort((a, b) => a.from - b.from);
  let pick = sorted[0];
  for (const c of sorted) if (c.from <= week) pick = c;
  return pick;
}

// ---------------------------------------------------------------- records

/** Records the win screen can announce, most important first (design note §2, "Rekorlar"). */
export const RECORD_ORDER = ['winStreak', 'streak', 'dpSolved', 'dpMoves'] as const;
/** dpFirstTry is a record too (records screen, events) but the win screen does not announce it. */
export type RecordKey = (typeof RECORD_ORDER)[number] | 'dpFirstTry';
export interface RecordHit { k: RecordKey; from: number; to: number }

/**
 * A new personal best on `k`: higher is better, except the fewest moves (lower is better, 0 = none
 * yet). Every improvement is a record (it marks the records screen); `announce` says whether the win
 * screen shows it: only once the old best had reached `min`, so the first few wins after the counters
 * start do not all say "new record".
 */
export function beats(k: RecordKey, before: number, after: number): boolean {
  if (k === 'dpMoves') return after > 0 && (before === 0 || after < before);
  return after > before;
}
export const announce = (h: RecordHit, min: number) => (h.k === 'dpMoves' ? h.from > 0 : h.from >= min);

/** The one record the win screen shows: the most important one that may be announced. */
export function topRecord(hits: RecordHit[], min: number): RecordHit | null {
  for (const k of RECORD_ORDER) {
    const h = hits.find((x) => x.k === k);
    if (h && announce(h, min)) return h;
  }
  return null;
}
