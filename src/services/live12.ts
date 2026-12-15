import type { Packed } from '../core/pack.ts';
import type { ChestDef, ChestTier, Reward } from '../core/streak.ts';
import { liveSettings } from './remoteLevels.ts';

/**
 * Every number of the 1.2.0 features (daily streak and ticket, the 7th-day chest, the streak
 * rescue, the daily puzzle, records) read from the panel in this one place. Nothing about them is
 * fixed in the game: DEFAULTS below are the panel's own first values ("Seri ve bulmaca ayarları"),
 * used only while the panel's answer is missing or broken. Each field is checked on its own, so one
 * bad value falls back alone and never breaks the rest.
 *
 * NOTE: the field names follow the design note until the panel's data contract arrives
 * (gorev/seri-bulmaca-panel); only this file needs to change then.
 */

export type TicketKind = 'coins' | 'crane' | 'sorter' | 'dock';
export interface Ticket { kind: TicketKind; n: number }

export interface Settings12 {
  /** Days 1…6 of the ticket strip (day 7 is the chest). */
  tickets: Ticket[];
  ticketAd: boolean;
  chestAd: boolean;
  chests: ChestDef[];
  rescue: { price: number; coins: boolean; ad: boolean };
  puzzle: { on: boolean; reward: number; mult: number; from: number; hour: number };
  /** The win screen announces a record only once the old best had reached this. */
  recordMin: number;
}

export const DEFAULTS: Settings12 = {
  tickets: [
    { kind: 'coins', n: 30 }, { kind: 'coins', n: 40 }, { kind: 'coins', n: 60 },
    { kind: 'crane', n: 1 }, { kind: 'coins', n: 80 }, { kind: 'sorter', n: 1 },
  ],
  ticketAd: true,
  chestAd: true,
  chests: [
    { tier: 'bronze', from: 1, coins: 150, crane: 1, sorter: 0, dock: 0 },
    { tier: 'silver', from: 2, coins: 250, crane: 1, sorter: 1, dock: 0 },
    { tier: 'gold', from: 3, coins: 400, crane: 1, sorter: 1, dock: 1 },
  ],
  rescue: { price: 400, coins: true, ad: true },
  puzzle: { on: true, reward: 200, mult: 2, from: 10, hour: 0 },
  recordMin: 3,
};

const int = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const KINDS: TicketKind[] = ['coins', 'crane', 'sorter', 'dock'];
const TIERS: ChestTier[] = ['bronze', 'silver', 'gold'];

function tickets(v: unknown): Ticket[] {
  if (!Array.isArray(v) || v.length !== 6) return DEFAULTS.tickets;
  const out = v.map((x, i) => {
    const o = x as { kind?: unknown; n?: unknown };
    const kind = KINDS.includes(o?.kind as TicketKind) ? (o.kind as TicketKind) : null;
    return kind && int(o.n, 1, kind === 'coins' ? 100_000 : 20) ? { kind, n: o.n } : DEFAULTS.tickets[i];
  });
  return out as Ticket[];
}

function chests(v: unknown): ChestDef[] {
  if (!Array.isArray(v) || !v.length) return DEFAULTS.chests;
  const out: ChestDef[] = [];
  for (const x of v.slice(0, 3)) {
    const o = x as Partial<Record<keyof ChestDef, unknown>>;
    if (!o || !TIERS.includes(o.tier as ChestTier) || !int(o.from, 1, 52)) continue;
    const r = (k: keyof Reward, hi: number) => (int(o[k], 0, hi) ? (o[k] as number) : 0);
    out.push({ tier: o.tier as ChestTier, from: o.from as number, coins: r('coins', 100_000), crane: r('crane', 20), sorter: r('sorter', 20), dock: r('dock', 20) });
  }
  return out.length ? out : DEFAULTS.chests;
}

let memo: { src: unknown; val: Settings12 } | null = null;

/** The 1.2.0 settings now in force (panel's, else the defaults). */
export function settings12(): Settings12 {
  const live = liveSettings() as Record<string, unknown>;
  const s = live.streak as Record<string, unknown> | undefined;
  const p = live.dp as Record<string, unknown> | undefined;
  const r = live.records as Record<string, unknown> | undefined;
  const src = [s, p, r];
  if (memo && memo.src instanceof Array && memo.src.every((x, i) => x === src[i])) return memo.val;
  const ok = (o: unknown): o is Record<string, unknown> => !!o && typeof o === 'object';
  const rs = ok(s) && ok(s.rescue) ? (s.rescue as Record<string, unknown>) : {};
  const val: Settings12 = {
    tickets: ok(s) ? tickets(s.tickets) : DEFAULTS.tickets,
    ticketAd: ok(s) ? bool(s.ticketAd, DEFAULTS.ticketAd) : DEFAULTS.ticketAd,
    chestAd: ok(s) ? bool(s.chestAd, DEFAULTS.chestAd) : DEFAULTS.chestAd,
    chests: ok(s) ? chests(s.chests) : DEFAULTS.chests,
    rescue: {
      price: int(rs.price, 0, 100_000) ? rs.price : DEFAULTS.rescue.price,
      coins: bool(rs.coins, DEFAULTS.rescue.coins),
      ad: bool(rs.ad, DEFAULTS.rescue.ad),
    },
    puzzle: ok(p) ? {
      on: bool(p.on, DEFAULTS.puzzle.on),
      reward: int(p.reward, 0, 100_000) ? p.reward : DEFAULTS.puzzle.reward,
      mult: int(p.mult, 1, 10) ? p.mult : DEFAULTS.puzzle.mult,
      from: int(p.from, 1, 10_000) ? p.from : DEFAULTS.puzzle.from,
      hour: int(p.hour, 0, 23) ? p.hour : DEFAULTS.puzzle.hour,
    } : DEFAULTS.puzzle,
    recordMin: ok(r) && int(r.min, 0, 1000) ? r.min : DEFAULTS.recordMin,
  };
  memo = { src, val };
  return val;
}

// ---------------------------------------------------------------- daily puzzle data

/** One day's puzzle as the panel publishes it in /levels.json (`daily`). */
export interface Puzzle { id: number; date: string; level: Packed; reward: number | null }

/** Same check as remoteLevels' for published levels. */
export function validPacked(p: unknown): p is Packed {
  const q = p as Packed;
  return !!q && typeof q === 'object' && typeof q.t === 'string' && /^[enhs]$/.test(q.t) && Number.isInteger(q.c) && Number.isInteger(q.r)
    && q.c >= 2 && q.c <= 9 && q.r >= 2 && q.r <= 12 && Number.isInteger(q.b) && Number.isInteger(q.d) && q.d >= 1 && q.d <= 7
    && Array.isArray(q.f) && Array.isArray(q.g) && q.g.length > 0 && q.g.every((c) => Array.isArray(c) && c.length >= 8)
    && typeof q.q === 'string' && /^[0-7]+$/.test(q.q);
}

function puzzleOf(v: unknown): Puzzle | null {
  const o = v as { id?: unknown; date?: unknown; level?: unknown; reward?: unknown };
  if (!o || typeof o !== 'object' || !int(o.id, 1, 1e9) || typeof o.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.date)) return null;
  if (!validPacked(o.level)) return null;
  return { id: o.id as number, date: o.date, level: o.level, reward: int(o.reward, 0, 100_000) ? (o.reward as number) : null };
}

/**
 * The puzzle published for the calendar date `iso` (the player's local puzzle day). The panel may
 * send one day or a few (so a time zone ahead or behind the server still finds its own day).
 */
export function puzzleFor(iso: string): Puzzle | null {
  const d = (liveSettings() as Record<string, unknown>).daily;
  const list = Array.isArray(d) ? d : d ? [d] : [];
  for (const x of list.slice(0, 7)) {
    const p = puzzleOf(x);
    if (p && p.date === iso) return p;
  }
  return null;
}
