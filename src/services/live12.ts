import type { ChestDef, ChestTier, Reward } from '../core/streak.ts';
import { dayFor, type PuzzleDay } from './dpDays.ts';
import { liveSettings } from './remoteLevels.ts';

/**
 * Every number of the 1.2.0 features (daily streak and ticket, the 7th-day chest, the streak
 * rescue, the daily puzzle, records) read from the panel in this one place, as docs/panel/seri-ve-bulmaca.md
 * defines them (`streak`, `daily`, `records` in /levels.json). Nothing about them is fixed in the
 * game: DEFAULTS below are the panel's own first values, used only while the panel's answer is
 * missing or broken. Each field is checked on its own, so one bad value falls back alone.
 */

export type TicketKind = 'coins' | 'crane' | 'sorter' | 'dock';
export interface Ticket { kind: TicketKind; n: number }

export interface Settings12 {
  /**
   * `streak.on`: off hides the streak everywhere (gift button's number, rescue, chest, the records'
   * streak card, the evening reminder). It is still counted quietly, so switching it back on
   * carries on from where it is. The daily ticket stays.
   */
  streakOn: boolean;
  /** Days 1…6 of the ticket strip (day 7 is the chest). */
  tickets: Ticket[];
  chestAd: boolean;
  chests: ChestDef[];
  rescue: { price: number; coins: boolean; ad: boolean };
  /** from: opens once this level is won; at: the new puzzle's local time, minutes after midnight; mult: ×reward without help. */
  puzzle: { on: boolean; reward: number; mult: number; from: number; at: number };
  /** The records screen and the "new record" row show once this level is won (the counters run from the start). */
  recordsFrom: number;
}

export const DEFAULTS: Settings12 = {
  streakOn: true,
  tickets: [
    { kind: 'coins', n: 30 }, { kind: 'coins', n: 40 }, { kind: 'coins', n: 60 },
    { kind: 'crane', n: 1 }, { kind: 'coins', n: 80 }, { kind: 'sorter', n: 1 },
  ],
  chestAd: true,
  chests: [
    { tier: 'bronze', from: 1, coins: 150, crane: 1, sorter: 0, dock: 0 },
    { tier: 'silver', from: 2, coins: 250, crane: 1, sorter: 1, dock: 0 },
    { tier: 'gold', from: 3, coins: 400, crane: 1, sorter: 1, dock: 1 },
  ],
  rescue: { price: 400, coins: true, ad: true },
  puzzle: { on: true, reward: 200, mult: 2, from: 10, at: 0 },
  recordsFrom: 21,
};

const int = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const KINDS: TicketKind[] = ['coins', 'crane', 'sorter', 'dock'];
const TIERS: ChestTier[] = ['bronze', 'silver', 'gold'];

function tickets(v: unknown): Ticket[] {
  if (!Array.isArray(v) || v.length !== 6) return DEFAULTS.tickets;
  const out = v.map((x, i) => {
    const o = x as { k?: unknown; n?: unknown };
    const kind = KINDS.includes(o?.k as TicketKind) ? (o.k as TicketKind) : null;
    return kind && int(o.n, 1, kind === 'coins' ? 100_000 : 99) ? { kind, n: o.n } : DEFAULTS.tickets[i];
  });
  return out as Ticket[];
}

/** Exactly three tiers in order (bronze, silver, gold), `from` (streak week) rising. */
function chests(v: unknown): ChestDef[] {
  if (!Array.isArray(v) || v.length !== 3) return DEFAULTS.chests;
  const out: ChestDef[] = [];
  for (let i = 0; i < 3; i++) {
    const o = v[i] as Partial<Record<keyof ChestDef, unknown>>;
    if (!o || typeof o !== 'object' || !int(o.from, 1, 520) || (i && (o.from as number) <= out[i - 1].from)) return DEFAULTS.chests;
    const r = (k: keyof Reward, hi: number) => (int(o[k], 0, hi) ? (o[k] as number) : 0);
    out.push({ tier: TIERS[i], from: o.from as number, coins: r('coins', 100_000), crane: r('crane', 99), sorter: r('sorter', 99), dock: r('dock', 99) });
  }
  return out;
}
const CLEAN = [1, 1.5, 2, 2.5, 3];

let memo: { src: unknown[]; val: Settings12 } | null = null;

/** The 1.2.0 settings now in force (panel's, else the defaults). */
export function settings12(): Settings12 {
  const live = liveSettings() as Record<string, unknown>;
  const src = [live.streak, live.daily, live.records];
  if (memo && memo.src.every((x, i) => x === src[i])) return memo.val;
  const ok = (o: unknown): o is Record<string, unknown> => !!o && typeof o === 'object';
  const s = ok(src[0]) ? src[0] : {};
  const p = ok(src[1]) ? src[1] : {};
  const r = ok(src[2]) ? src[2] : {};
  const sv = ok(s.save) ? s.save : {};
  const D = DEFAULTS;
  const val: Settings12 = {
    streakOn: bool(s.on, D.streakOn),
    tickets: tickets(s.tickets),
    chestAd: bool(s.chestAd, D.chestAd),
    chests: chests(s.chests),
    rescue: { price: int(sv.price, 0, 100_000) ? sv.price : D.rescue.price, coins: bool(sv.coin, D.rescue.coins), ad: bool(sv.ad, D.rescue.ad) },
    puzzle: {
      on: bool(p.on, D.puzzle.on),
      reward: int(p.reward, 0, 100_000) ? p.reward : D.puzzle.reward,
      mult: CLEAN.includes(p.clean as number) ? (p.clean as number) : D.puzzle.mult,
      from: int(p.from, 0, 100_000) ? p.from : D.puzzle.from,
      at: int(p.at, 0, 1439) ? p.at : D.puzzle.at,
    },
    recordsFrom: int(r.from, 0, 100_000) ? r.from : D.recordsFrom,
  };
  memo = { src, val };
  return val;
}

// ---------------------------------------------------------------- daily puzzle data

/** One day's puzzle (kept on the device by dpDays.ts); id is YYYYMMDD, n the level number to unpack it with. */
export type Puzzle = PuzzleDay;

/** The puzzle for the calendar date `iso` (the player's local puzzle day), if the panel has published it. */
export const puzzleFor = (iso: string): Puzzle | null => dayFor(iso);
