import { noIntFrom } from '../core/revenue.ts';
import { ANALYTICS_URL } from '../config.ts';
import { commit, save, type BoosterId } from './save.ts';

/**
 * Gifts sent from the panel ("Hediye gönder") to this player, by the random player ID shown in
 * Settings (save.pid). The game asks GET /gifts.json?pid=… when it opens and when it comes back
 * to the front, shows what is waiting (ui.ts showGifts), and reports what was taken with
 * POST /gifts/claim. A gift is taken once: its id is kept in save.giftsTaken, so a report that did
 * not get through (offline) never gives it twice; it is sent again on the next check.
 */
export interface Gift { id: number; coins: number; crane: number; sorter: number; dock: number; note: string }
export type GiftTotals = Omit<Gift, 'id' | 'note'>;

/** Same server as the statistics; nothing in the browser preview unless one is set. */
const BASE = ANALYTICS_URL ? ANALYTICS_URL.replace(/\/e$/, '') : '';
const BOOSTERS: BoosterId[] = ['crane', 'sorter', 'dock'];
let waiting: Gift[] = [];
/** The player ID the list above was fetched for: after a progress reset (new ID) it no longer applies. */
let waitingFor = '';
let arrived: (() => void) | null = null;
let busy = false;

const int = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max ? (v as number) : 0);

function clean(o: unknown): Gift | null {
  const g = o as Record<string, unknown>;
  if (!g || typeof g !== 'object' || !Number.isInteger(g.id) || (g.id as number) <= 0) return null;
  const out: Gift = {
    id: g.id as number,
    coins: int(g.coins, 100_000),
    crane: int(g.crane, 99),
    sorter: int(g.sorter, 99),
    dock: int(g.dock, 99),
    note: typeof g.note === 'string' ? g.note.slice(0, 160) : '',
  };
  return out.coins || out.crane || out.sorter || out.dock ? out : null;
}

/** Gifts waiting to be taken on this device. */
export function pendingGifts(): Gift[] {
  // Gifts belong to the ID they were sent to. A reset gives a new ID and an empty taken list, so the
  // old list must not show again (it would give the same gifts twice).
  if (waitingFor !== save.pid) return [];
  return waiting.filter((g) => !save.giftsTaken.includes(g.id));
}

/** Called when gifts have arrived that the player has not seen yet. */
export function onGifts(fn: () => void) {
  arrived = fn;
}

/** Asks the server what is waiting (quietly does nothing offline). */
export async function checkGifts() {
  if (!BASE || busy) return;
  busy = true;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 6000);
    const pid = save.pid;
    const res = await fetch(`${BASE}/gifts.json?pid=${encodeURIComponent(pid)}`, { signal: ctl.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!res.ok) return;
    const data = (await res.json()) as { gifts?: unknown };
    // The ID changed while the answer was on its way (a reset): this list is not for the new one.
    if (pid !== save.pid) return;
    // The panel's quiet switch for this player's interstitials (core/revenue.ts noIntFrom): kept, nothing shown.
    const noInt = noIntFrom(data, save.noInt);
    if (noInt !== save.noInt) {
      save.noInt = noInt;
      commit();
    }
    waiting = (Array.isArray(data.gifts) ? data.gifts : []).map(clean).filter((g): g is Gift => !!g);
    waitingFor = pid;
    // Taken here but the server did not hear it: tell it again.
    const unsent = waiting.filter((g) => save.giftsTaken.includes(g.id)).map((g) => g.id);
    if (unsent.length) void report(unsent);
    if (pendingGifts().length) arrived?.();
  } catch {
    // Offline or the server is away: the gifts wait for the next check.
  } finally {
    busy = false;
  }
}

/** Adds these gifts to the player (once each) and returns what was added. */
export function takeGifts(ids: number[]): GiftTotals {
  const sum: GiftTotals = { coins: 0, crane: 0, sorter: 0, dock: 0 };
  for (const g of pendingGifts()) {
    if (!ids.includes(g.id)) continue;
    save.coins += g.coins;
    for (const b of BOOSTERS) save.boosters[b] += g[b];
    sum.coins += g.coins;
    for (const b of BOOSTERS) sum[b] += g[b];
    save.giftsTaken.push(g.id);
  }
  // Ids only grow, and a few hundred is plenty to recognise any gift the server could still send.
  if (save.giftsTaken.length > 300) save.giftsTaken = save.giftsTaken.slice(-300);
  commit();
  void report(ids);
  return sum;
}

async function report(ids: number[]) {
  if (!BASE || !ids.length) return;
  try {
    await fetch(`${BASE}/gifts/claim`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pid: save.pid, ids }), keepalive: true });
  } catch {
    // Sent again on the next check.
  }
}
