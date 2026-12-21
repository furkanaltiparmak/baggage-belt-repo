import { Preferences } from '@capacitor/preferences';
import type { Packed } from '../core/pack.ts';
import { dayNum, isoDay } from '../core/streak.ts';

/**
 * The daily puzzles kept on the device (docs/panel/seri-ve-bulmaca.md, "Cihazın saklaması ve dph"). Every
 * /levels.json answer lists the days of its window with their `rev`; a day comes with its level only
 * when it is new to the device or changed in the panel (`dph` tells the server what is here). Days
 * older than a week are dropped. No imports from remoteLevels, so it can feed this store.
 */

export interface PuzzleDay { id: number; date: string; n: number; rev: number; level: Packed; title?: Record<string, string> }

const KEY = 'bagaj-bandi-dp-days';
let days: PuzzleDay[] = [];
let daysChanged: (() => void) | null = null;
/** Called when an answer brought a new or changed day (the home screen redraws only its puzzle row). */
export const onDaysChange = (fn: () => void) => (daysChanged = fn);

const int = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

/** Same check as remoteLevels' for published levels. */
export function validPacked(p: unknown): p is Packed {
  const q = p as Packed;
  return !!q && typeof q === 'object' && typeof q.t === 'string' && /^[enhs]$/.test(q.t) && Number.isInteger(q.c) && Number.isInteger(q.r)
    && q.c >= 2 && q.c <= 9 && q.r >= 2 && q.r <= 12 && Number.isInteger(q.b) && Number.isInteger(q.d) && q.d >= 1 && q.d <= 7
    && Array.isArray(q.f) && Array.isArray(q.g) && q.g.length > 0 && q.g.every((c) => Array.isArray(c) && c.length >= 8)
    && typeof q.q === 'string' && /^[0-7]+$/.test(q.q);
}

function title(v: unknown): Record<string, string> | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const out: Record<string, string> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) if (typeof x === 'string' && x.trim() && /^[a-z]{2}(-[A-Z][a-z]{3})?$/.test(k)) out[k] = x.trim().slice(0, 60);
  return Object.keys(out).length ? out : undefined;
}

/** The head of a day in the answer (id, date, n, rev), or null when broken. */
function head(v: unknown) {
  const o = v as Record<string, unknown>;
  if (!o || typeof o !== 'object' || !int(o.id, 20_000_101, 29_991_231) || !int(o.rev, 0, 1e9) || !int(o.n, 1, 1e6)) return null;
  if (typeof o.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.date) || Number(o.date.replace(/-/g, '')) !== o.id) return null;
  return { id: o.id, date: o.date, n: o.n, rev: o.rev, o };
}

export async function loadDays() {
  try {
    const { value } = await Preferences.get({ key: KEY });
    const list = value ? (JSON.parse(value) as unknown[]) : [];
    days = list.flatMap((x) => {
      const h = head(x);
      return h && validPacked(h.o.level) ? [{ id: h.id, date: h.date, n: h.n, rev: h.rev, level: h.o.level, title: title(h.o.title) }] : [];
    });
  } catch {
    days = [];
  }
}

/** A /levels.json answer's `daily`: keeps new and changed days, drops old ones. */
export async function mergeDays(daily: unknown) {
  const list = daily && typeof daily === 'object' ? (daily as { days?: unknown }).days : null;
  let changed = false;
  if (Array.isArray(list)) {
    for (const x of list.slice(0, 16)) {
      const h = head(x);
      if (!h || !validPacked(h.o.level)) continue; // no level: the same id.rev as here (or broken)
      const i = days.findIndex((d) => d.id === h.id);
      const d: PuzzleDay = { id: h.id, date: h.date, n: h.n, rev: h.rev, level: h.o.level, title: title(h.o.title) };
      if (i < 0) days.push(d);
      else if (days[i].rev !== h.rev || JSON.stringify(days[i]) !== JSON.stringify(d)) days[i] = d;
      else continue;
      changed = true;
    }
  }
  const old = dayNum(Date.now()) - 7;
  const kept = days.filter((d) => isoDay(d.date) >= old).sort((a, b) => a.id - b.id);
  if (kept.length !== days.length) changed = true;
  days = kept;
  if (!changed) return;
  await Preferences.set({ key: KEY, value: JSON.stringify(days) }).catch(() => {});
  daysChanged?.();
}

/** `dph` for the next request: the days here as id.rev (at most 16, newest kept). */
export const dph = () => days.slice(-16).map((d) => `${d.id}.${d.rev}`).join(',');

/** The puzzle kept for calendar date `iso`. */
export const dayFor = (iso: string) => days.find((d) => d.date === iso) ?? null;
