import type { BoosterId } from './save.ts';
import { commit, freshDp, save } from './save.ts';
import { track } from './analytics.ts';
import { reschedule } from './notify.ts';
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

/** The panel's `streak.on`: when off, nothing of the streak shows (it is still counted quietly). */
export const streakShown = () => settings12().streakOn;

/** The streak as the home screen and the ticket sheet show it today. */
export function streakInfo(day = today()) {
  const now = streakNow(save.streak, day);
  const pos = streakDay(save.streak, day);
  return { ...now, pos, cycle: rewardOf(pos).day, week: streakWeek(pos), best: save.streak.best };
}

/** The streak can be rescued today (one day missed and at least one way to pay switched on). */
export function rescueOffered(day = today()): boolean {
  const r = settings12().rescue;
  return streakShown() && canRescue(save.streak, day) && (r.coins || r.ad);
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
  track('streak', { n: 0, act: 'break', was: lost });
  commit();
}

/** Rescue paid for (coins already spent, or the ad watched): yesterday counts as won; the notifications are set again. */
export function rescueStreak(how: 'coin' | 'ad'): boolean {
  if (!rescue(save.streak, today())) return false;
  track('streak', { n: save.streak.n, act: how === 'ad' ? 'save_ad' : 'save_coin' });
  commit();
  // The streak is alive again with no win today: tonight's reminder is set right away.
  void reschedule();
  return true;
}

/** "Start again": the rescue turned down. */
export function declineRescue(): void {
  const lost = breakStreak(save.streak);
  track('streak', { n: 0, act: 'break', was: lost });
  commit();
}

/**
 * A win today (level or puzzle) for the streak. Returns the streak day it made (0 when today had
 * already counted) and the streak record it beat, if any (none while the streak is hidden). The
 * day's first win sets the notifications again: tonight's streak reminder is no longer needed.
 */
export function streakWin(): { day: number; hits: RecordHit[] } {
  const before = save.streak.best;
  const was = save.streak.n;
  const r = winToday(save.streak, today());
  if (!r.counted) return { day: 0, hits: [] };
  if (r.broke && was > 0) track('streak', { n: 0, act: 'break', was });
  track('streak', { n: save.streak.n, act: 'count' });
  commit();
  void reschedule();
  return { day: save.streak.n, hits: streakShown() ? bump('streak', before, save.streak.best) : [] };
}

// ---------------------------------------------------------------- daily ticket and chest

export const ticketAvailable = () => save.dailyTaken !== today();

/**
 * What day `pos` of the streak gives: one of the six tickets, or (every 7th day) the chest of its
 * week. While the streak is hidden the strip has the six tickets only and turns every six days
 * (a missed day still starts it again at the first ticket).
 */
export function rewardOf(pos: number): { day: number; ticket: Ticket | null; chest: ChestDef | null } {
  const s = settings12();
  if (!s.streakOn) {
    const d = ((Math.max(1, pos) - 1) % 6) + 1;
    return { day: d, ticket: s.tickets[d - 1], chest: null };
  }
  const day = cycleDay(pos);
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
  // A chest's claim is reported when its screen closes (with x2 if the ad doubled it).
  if (!chest) track('streak', { n: save.streak.n, act: 'claim', k: 'ticket' });
  commit();
  return { pos, reward, chest };
}

/** The chest once more (its "2 KATI AL" ad; the ticket has no such button). */
export function doubleChest(reward: Reward) {
  give(reward, 1);
  commit();
}

/** The chest screen closed. */
export const chestClaimed = (x2: boolean) => track('streak', { n: save.streak.n, act: 'claim', k: 'chest', x2: x2 ? 1 : 0 });

// ---------------------------------------------------------------- daily puzzle

/** Local day of the puzzle: it changes at the panel's time (`at`, minutes after midnight; 00:00 by default). */
export const puzzleDay = () => dayNum(Date.now(), settings12().puzzle.at / 60);
/** When the next puzzle comes (ms). */
export const nextPuzzleAt = () => dayEnds(puzzleDay(), settings12().puzzle.at / 60);

/** Today's puzzle, when it is switched on, published and the player has won its opening level. */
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

/** Coins for solving (×mult without help, rounded). */
export const puzzleReward = (clean = false) => Math.round(settings12().puzzle.reward * (clean ? settings12().puzzle.mult : 1));

export function puzzleStart(p: Puzzle) {
  const pr = puzzleProgress(p);
  pr.tries++;
  commit();
  track('dp', { id: p.id, act: 'start', tries: pr.tries });
}

/**
 * The puzzle won with `stars` stars in `moves` cart taps. Pays once: the first solve, ×mult when no
 * help was used (3 stars). A later better solve only improves the stars kept.
 */
export function puzzleWin(p: Puzzle, stars: number, moves: number, sec: number) {
  const pr = puzzleProgress(p);
  const first = pr.stars === 0;
  const clean = stars === 3;
  const coins = first ? puzzleReward(clean) : 0;
  const hits: RecordHit[] = [];
  if (first) {
    hits.push(...bump('dpSolved', pr.solved, pr.solved + 1));
    pr.solved++;
    if (pr.tries <= 1) {
      hits.push(...bump('dpFirstTry', pr.firstTry, pr.firstTry + 1));
      pr.firstTry++;
    }
    save.dpDays = [...save.dpDays.filter((d) => d !== isoDay(p.date)), isoDay(p.date)].slice(-14);
    pr.paid = true;
    save.coins += coins;
  }
  if (stars > pr.stars) pr.stars = stars;
  if (!pr.moves || moves < pr.moves) pr.moves = moves;
  hits.push(...bump('dpMoves', pr.bestMoves, moves));
  if (beats('dpMoves', pr.bestMoves, moves)) pr.bestMoves = moves;
  commit();
  track('dp', { id: p.id, act: 'win', clean: clean ? 1 : 0, tries: pr.tries, moves, stars, sec, coins });
  return { first, coins, clean, hits, tries: pr.tries };
}

export function puzzleFail(p: Puzzle) {
  track('dp', { id: p.id, act: 'fail', tries: puzzleProgress(p).tries });
}

// ---------------------------------------------------------------- records

/** The records screen and the win screen's "new record" are open once the panel's level is won. */
export const recordsOpen = () => save.level > settings12().recordsFrom;

/**
 * A record beaten: reported, and (once records are open) marked new for the star button's dot and
 * the YENİ tag. Before that the counters only run, quietly.
 */
function bump(k: RecordKey, before: number, after: number): RecordHit[] {
  if (!beats(k, before, after)) return [];
  if (recordsOpen() && !save.recNew.includes(k)) save.recNew.push(k);
  track('record', { k, val: after });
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
export const recordToShow = (hits: RecordHit[]) => (recordsOpen() ? topRecord(hits, 1) : null);

/** The records screen was opened: nothing is new any more. */
export function recordsSeen() {
  if (!save.recNew.length) return;
  save.recNew = [];
  commit();
}
