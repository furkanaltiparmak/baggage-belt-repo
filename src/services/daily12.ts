import type { BoosterId } from './save.ts';
import { commit, freshDp, save } from './save.ts';
import { track } from './analytics.ts';
import { puzzleFor, settings12, type Puzzle, type Ticket } from './live12.ts';
import {
  beats, breakStreak, isoDay, canRescue, chestFor, cycleDay, dayEnds, dayIso, dayNum, rescue, streakDay, streakNow, streakWeek, topRecord, winToday,
  type ChestDef, type RecordHit, type RecordKey, type Reward,
} from '../core/streak.ts';

/**
 * The 1.2.0 daily features on the player's save: streak, daily ticket and chest, rescue, the daily
 * puzzle and the records. The rules are in core/streak.ts, the numbers in services/live12.ts; the
 * screens in ui/ui.ts. Every change here is a small update of a few counters (never a scan of the
 * save), done when something happens: a win, a level's end, a ticket taken.
 */

export const today = () => dayNum(Date.now());

// ---------------------------------------------------------------- streak

/** The streak as the home screen and the ticket sheet show it today. */
export function streakInfo(day = today()) {
  const now = streakNow(save.streak, day);
  const pos = streakDay(save.streak, day);
  return { ...now, pos, cycle: cycleDay(pos), week: streakWeek(pos), best: save.streak.best };
}

/** The streak can be rescued today (one day missed and at least one way to pay switched on). */
export function rescueOffered(day = today()): boolean {
  const r = settings12().rescue;
  return canRescue(save.streak, day) && (r.coins || r.ad);
}

/**
 * Once per app start and day change: a streak that can no longer be saved (two days or more missed,
 * or a missed day with the rescue switched off) is ended here, so the home screen shows 0.
 */
export function settleStreak(day = today()): void {
  const now = streakNow(save.streak, day);
  if (save.streak.n <= 0 || now.missed === 0) return;
  if (now.missed === 1 && rescueOffered(day)) return;
  const lost = breakStreak(save.streak);
  track('streak', { n: lost, act: 'break' });
  commit();
}

/** Rescue paid for (coins already spent, or the ad watched): yesterday counts as won. */
export function rescueStreak(how: 'coin' | 'ad'): boolean {
  if (!rescue(save.streak, today())) return false;
  track('streak', { n: save.streak.n, act: how === 'ad' ? 'save_ad' : 'save_coin' });
  commit();
  return true;
}

/** "Start again": the rescue turned down. */
export function declineRescue(): void {
  const lost = breakStreak(save.streak);
  track('streak', { n: lost, act: 'break' });
  commit();
}

/**
 * A win today (level or puzzle) for the streak. Returns the streak day it made (0 when today had
 * already counted) and the streak record it beat, if any.
 */
export function streakWin(): { day: number; hits: RecordHit[] } {
  const before = save.streak.best;
  const r = winToday(save.streak, today());
  if (!r.counted) return { day: 0, hits: [] };
  if (r.broke) track('streak', { n: 0, act: 'break' });
  track('streak', { n: save.streak.n, act: 'count' });
  commit();
  return { day: save.streak.n, hits: bump('streak', before, save.streak.best) };
}

// ---------------------------------------------------------------- daily ticket and chest

export const ticketAvailable = () => save.dailyTaken !== today();

/** What day `pos` of the streak gives: one of the six tickets, or (every 7th day) the chest of its week. */
export function rewardOf(pos: number): { day: number; ticket: Ticket | null; chest: ChestDef | null } {
  const day = cycleDay(pos);
  const s = settings12();
  return day === 7 ? { day, ticket: null, chest: chestFor(streakWeek(pos), s.chests) } : { day, ticket: s.tickets[day - 1], chest: null };
}

export const asReward = (t: Ticket): Reward => ({ coins: 0, crane: 0, sorter: 0, dock: 0, [t.kind]: t.n });

function give(r: Reward, times: number) {
  save.coins += r.coins * times;
  for (const k of ['crane', 'sorter', 'dock'] as BoosterId[]) save.boosters[k] += r[k] * times;
}

/** Takes today's ticket (or chest). Returns what was given, to show it. */
export function claimTicket(): { pos: number; reward: Reward; chest: ChestDef | null } | null {
  if (!ticketAvailable()) return null;
  const pos = streakInfo().pos;
  const { ticket, chest } = rewardOf(pos);
  const reward = chest ?? asReward(ticket!);
  give(reward, 1);
  save.dailyTaken = today();
  track('streak', { n: save.streak.n, act: 'claim', day: cycleDay(pos), chest: chest?.tier ?? '' });
  commit();
  return { pos, reward, chest };
}

/** The same reward once more (the "2 KATI AL" ad). */
export function doubleTicket(reward: Reward) {
  give(reward, 1);
  commit();
}

// ---------------------------------------------------------------- daily puzzle

/** Local day of the puzzle: it changes at the panel's hour (midnight by default). */
export const puzzleDay = () => dayNum(Date.now(), settings12().puzzle.hour);
/** When the next puzzle comes (ms). */
export const nextPuzzleAt = () => dayEnds(puzzleDay(), settings12().puzzle.hour);

/** Today's puzzle, when it is switched on, published and the player has passed its opening level. */
export function puzzleToday(): Puzzle | null {
  const s = settings12().puzzle;
  if (!s.on || save.level <= s.from) return null;
  return puzzleFor(dayIso(puzzleDay()));
}

/** This device's progress on puzzle `p` (a new puzzle starts afresh; the records stay). */
export function puzzleProgress(p: Puzzle) {
  if (save.dp.id !== p.id) save.dp = { ...freshDp(), solved: save.dp.solved, firstTry: save.dp.firstTry, bestMoves: save.dp.bestMoves, id: p.id };
  return save.dp;
}

export const puzzleReward = (p: Puzzle) => p.reward ?? settings12().puzzle.reward;

export function puzzleStart(p: Puzzle) {
  const pr = puzzleProgress(p);
  pr.tries++;
  commit();
  track('dp', { id: p.id, act: 'start', try: pr.tries });
}

/**
 * The puzzle won with `stars` stars in `moves` cart taps. Pays once: the first solve, ×mult when no
 * help was used (3 stars). A later better solve only improves the stars kept.
 */
export function puzzleWin(p: Puzzle, stars: number, moves: number, sec: number) {
  const pr = puzzleProgress(p);
  const first = pr.stars === 0;
  const s = settings12().puzzle;
  const clean = stars === 3;
  const coins = first ? puzzleReward(p) * (clean ? s.mult : 1) : 0;
  const hits: RecordHit[] = [];
  if (first) {
    hits.push(...bump('dpSolved', pr.solved, pr.solved + 1));
    pr.solved++;
    if (pr.tries <= 1) pr.firstTry++;
    save.dpDays = [...save.dpDays.filter((d) => d !== isoDay(p.date)), isoDay(p.date)].slice(-14);
    pr.paid = true;
    save.coins += coins;
  }
  if (stars > pr.stars) pr.stars = stars;
  if (!pr.moves || moves < pr.moves) pr.moves = moves;
  hits.push(...bump('dpMoves', pr.bestMoves, moves));
  if (beats('dpMoves', pr.bestMoves, moves)) pr.bestMoves = moves;
  commit();
  track('dp', { id: p.id, act: 'win', try: pr.tries, stars, moves, sec, coins });
  return { first, coins, clean, hits, tries: pr.tries };
}

export function puzzleFail(p: Puzzle) {
  track('dp', { id: p.id, act: 'fail', try: puzzleProgress(p).tries });
}

// ---------------------------------------------------------------- records

/** A record beaten: marks it new (star button dot, YENİ tag) and reports it. */
function bump(k: RecordKey, before: number, after: number): RecordHit[] {
  if (!beats(k, before, after)) return [];
  if (!save.recNew.includes(k)) save.recNew.push(k);
  track('record', { k, v: after });
  return [{ k, from: before, to: after }];
}

/**
 * A level (or the puzzle) ended: totals of bags loaded and carts sent off grow by what this attempt
 * did; a win adds to the wins in a row, a loss resets them. Returns the records a win beat.
 */
export function levelEnded(win: boolean, bags: number, cars: number): RecordHit[] {
  save.bags += Math.max(0, bags);
  save.cars += Math.max(0, cars);
  if (!win) {
    save.winStreak = 0;
    commit();
    return [];
  }
  save.winStreak++;
  const hits = bump('winStreak', save.bestWinStreak, save.winStreak);
  save.bestWinStreak = Math.max(save.bestWinStreak, save.winStreak);
  return hits;
}

/** The one record to show on a win screen, if any. */
export const recordToShow = (hits: RecordHit[]) => topRecord(hits, settings12().recordMin);

/** The records screen was opened: nothing is new any more. */
export function recordsSeen() {
  if (!save.recNew.length) return;
  save.recNew = [];
  commit();
}
