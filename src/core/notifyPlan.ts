import { dayNum, streakNow, type Streak } from './streak.ts';

/**
 * Which local notifications to set for the next days (services/notify.ts sets them on the phone).
 * Only rules and numbers here, no plugin and no save, so it can be tested on its own
 * (tests/notify.test.ts). Worked out again every time the game opens, goes to the background, a
 * daily gift is taken or a win counts for the streak.
 *
 * - daily gift: at the panel's hour on each day before the first "miss you" day (today too while
 *   the gift is still waiting). On days the player's daily puzzle is open, it says so instead
 *   (`puzzleText`); it is still one notification, never a second one.
 * - miss you: once on each of the panel's days after the last time the game was open.
 * - streak (1.2.0): one evening reminder on a day the streak (at least `min` days) is alive and has
 *   no win yet. Today when today has no win yet; tomorrow when today is already won (if the player
 *   wins tomorrow, the plan is set again and it goes away). Never while the streak waits for a
 *   rescue (it is not alive then). When it falls at the same time as another notification that day,
 *   only the streak reminder is set, so a day has at most two (daily or miss-you, and the streak).
 */

export interface NotifyRules {
  daily: { hour: number; text: string; puzzleText: string } | null;
  missed: { days: number[]; hour: number; text: string } | null;
  streak: { hour: number; min: number; text: string } | null;
}

export interface NotifyState {
  /** Today's daily gift (ticket) has not been taken yet. */
  giftWaiting: boolean;
  /** The daily puzzle is switched on and the player has won its opening level. */
  puzzleOpen: boolean;
  streak: Streak;
  /** The panel's `streak.on`: off hides the streak, its reminder too. */
  streakOn: boolean;
}

export interface Note { id: string; at: number; body: string; kind: 'daily' | 'missed' | 'streak' }

/** The moment `days` local days after `nowMs`, at `hour` o'clock. */
function at(nowMs: number, days: number, hour: number) {
  const d = new Date(nowMs);
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}

/** Too close to now (or past) to be worth setting. */
const SOON = 60_000;

export function buildPlan(rules: NotifyRules | null, st: NotifyState, nowMs: number): Note[] {
  if (!rules) return [];
  const out: Note[] = [];
  const missDays = rules.missed?.days ?? [];
  if (rules.daily) {
    const until = missDays.length ? missDays[0] : 3;
    const body = st.puzzleOpen && rules.daily.puzzleText ? rules.daily.puzzleText : rules.daily.text;
    for (let day = 0; day < until; day++) {
      if (day === 0 && !st.giftWaiting) continue;
      const t = at(nowMs, day, rules.daily.hour);
      if (t > nowMs + SOON) out.push({ id: `daily-${day}`, at: t, body, kind: 'daily' });
    }
  }
  if (rules.missed) for (const day of missDays) out.push({ id: `missed-${day}`, at: at(nowMs, day, rules.missed.hour), body: rules.missed.text, kind: 'missed' });

  if (rules.streak && st.streakOn) {
    const now = streakNow(st.streak, dayNum(nowMs));
    // Won today: the streak is alive tomorrow with no win yet. Not won: alive today (n is 0 when it
    // has broken or waits for a rescue).
    const day = now.won ? 1 : 0;
    const t = at(nowMs, day, rules.streak.hour);
    if (now.n >= Math.max(1, rules.streak.min) && t > nowMs + SOON) {
      const same = out.findIndex((n) => n.at === t);
      if (same >= 0) out.splice(same, 1);
      out.push({ id: `streak-${day}`, at: t, body: rules.streak.text.replaceAll('{n}', String(now.n)), kind: 'streak' });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
