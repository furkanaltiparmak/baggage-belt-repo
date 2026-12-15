// Daily streak, missed days, chest tiers and records (src/core/streak.ts).
// Run: node --experimental-strip-types tests/streak.test.ts (part of `npm test`).
import {
  announce, beats, breakStreak, canRescue, chestFor, cycleDay, dayEnds, dayIso, dayNum, isoDay, freshStreak, rescue, streakDay, streakNow,
  streakWeek, topRecord, winToday, type ChestDef,
} from '../src/core/streak.ts';

let failures = 0;
let checks = 0;
const eq = (what: string, got: unknown, want: unknown) => {
  checks++;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures++;
    console.log(`FAIL ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
};

// ---- days
const D = 20_437; // any day number
{
  const noon = new Date(2026, 11, 15, 12).getTime();
  const late = new Date(2026, 11, 15, 23, 59).getTime();
  const next = new Date(2026, 11, 16, 0, 1).getTime();
  eq('same local day', dayNum(noon), dayNum(late));
  eq('midnight starts a new day', dayNum(next), dayNum(noon) + 1);
  eq('iso of the day', dayIso(dayNum(noon)), '2026-12-15');
  eq('iso back to the day', isoDay('2026-12-15'), dayNum(noon));
  eq('day hour shifts the start', dayNum(new Date(2026, 11, 16, 5).getTime(), 6), dayNum(noon));
  eq('day ends at next local midnight', dayEnds(dayNum(noon)), new Date(2026, 11, 16).getTime());
  eq('day ends at the panel hour', dayEnds(dayNum(noon), 6), new Date(2026, 11, 16, 6).getTime());
  eq('day ends at the panel minute (at = 90)', dayEnds(dayNum(noon), 90 / 60), new Date(2026, 11, 16, 1, 30).getTime());
  eq('puzzle day before the panel time is yesterday', dayNum(new Date(2026, 11, 16, 1, 0).getTime(), 90 / 60), dayNum(noon));
  // Daylight saving (March in Europe): still one day apart.
  eq('DST spring', dayNum(new Date(2026, 2, 30, 12).getTime()) - dayNum(new Date(2026, 2, 29, 12).getTime()), 1);
}

// ---- streak: one win a day, losses do not count (only wins call winToday)
{
  const s = freshStreak();
  eq('fresh: nothing', streakNow(s, D), { n: 0, won: false, missed: 0 });
  eq('first win counts', winToday(s, D), { counted: true, broke: false });
  eq('n=1', s.n, 1);
  eq('second win same day does not count', winToday(s, D).counted, false);
  eq('still 1', s.n, 1);
  winToday(s, D + 1);
  winToday(s, D + 2);
  eq('three days in a row', s.n, 3);
  eq('best follows', s.best, 3);
  eq('won today', streakNow(s, D + 2), { n: 3, won: true, missed: 0 });
  eq('next day: alive, not won yet', streakNow(s, D + 3), { n: 3, won: false, missed: 0 });
}

// ---- missing days
{
  const s = { n: 5, best: 5, last: D };
  eq('one day missed', streakNow(s, D + 2), { n: 0, won: false, missed: 1 });
  eq('rescue offered after one missed day', canRescue(s, D + 2), true);
  eq('no rescue after two missed days', canRescue(s, D + 3), false);
  eq('no rescue while alive', canRescue(s, D + 1), false);
  // Rescue: yesterday counts, today's win makes day 6.
  const r = { ...s };
  eq('rescue works', rescue(r, D + 2), true);
  eq('rescued: alive with 5', streakNow(r, D + 2), { n: 5, won: false, missed: 0 });
  winToday(r, D + 2);
  eq('rescued then won: 6', r.n, 6);
  eq('rescue only once', rescue(r, D + 2), false);
  // Not rescued: a win starts again at 1, the best stays.
  const w = { ...s };
  eq('win without rescue breaks', winToday(w, D + 2), { counted: true, broke: true });
  eq('starts at 1', w.n, 1);
  eq('best kept', w.best, 5);
  // Two days or more: reset.
  const b = { ...s };
  eq('two missed days', streakNow(b, D + 3).missed, 2);
  eq('break returns the length lost', breakStreak(b), 5);
  eq('after break', streakNow(b, D + 3), { n: 0, won: false, missed: 0 });
  eq('best kept after break', b.best, 5);
}

// ---- ticket day and chest week follow the streak
{
  eq('no streak: day 1', streakDay(freshStreak(), D), 1);
  eq('alive 4, not won today: day 5', streakDay({ n: 4, best: 4, last: D - 1 }, D), 5);
  eq('won today with 5: day 5', streakDay({ n: 5, best: 5, last: D }, D), 5);
  eq('broken: day 1', streakDay({ n: 9, best: 9, last: D - 4 }, D), 1);
  eq('cycle 1..7', [1, 6, 7, 8, 14, 15, 21, 22].map(cycleDay), [1, 6, 7, 1, 7, 1, 7, 1]);
  eq('weeks', [1, 7, 8, 14, 15, 21, 22, 70].map(streakWeek), [1, 1, 2, 2, 3, 3, 4, 10]);
}

// ---- chest grows bronze → silver → gold, then stays gold
{
  const chests: ChestDef[] = [
    { tier: 'gold', from: 3, coins: 400, crane: 1, sorter: 1, dock: 1 },
    { tier: 'bronze', from: 1, coins: 150, crane: 1, sorter: 0, dock: 0 },
    { tier: 'silver', from: 2, coins: 250, crane: 1, sorter: 1, dock: 0 },
  ];
  eq('week 1 bronze', chestFor(1, chests).tier, 'bronze');
  eq('week 2 silver', chestFor(2, chests).tier, 'silver');
  eq('week 3 gold', chestFor(3, chests).tier, 'gold');
  eq('week 9 still gold, same reward', chestFor(9, chests), chestFor(3, chests));
  eq('day 7 is week 1', chestFor(streakWeek(7), chests).tier, 'bronze');
  eq('day 21 is gold', chestFor(streakWeek(21), chests).tier, 'gold');
  eq('panel: gold from week 2', chestFor(2, [{ ...chests[1] }, { ...chests[0], from: 2 }]).tier, 'gold');
  eq('after a break: back to bronze', chestFor(streakWeek(streakDay({ n: 0, best: 30, last: -1 }, D)), chests).tier, 'bronze');
}

// ---- records
{
  eq('higher is better', beats('winStreak', 11, 12), true);
  eq('equal is no record', beats('winStreak', 12, 12), false);
  eq('fewest moves: first solve', beats('dpMoves', 0, 18), true);
  eq('fewest moves: lower is better', beats('dpMoves', 20, 18), true);
  eq('fewest moves: higher is not', beats('dpMoves', 18, 22), false);
  eq('not announced below min', announce({ k: 'winStreak', from: 1, to: 2 }, 3), false);
  eq('announced from min', announce({ k: 'winStreak', from: 3, to: 4 }, 3), true);
  eq('first moves record not announced', announce({ k: 'dpMoves', from: 0, to: 18 }, 3), false);
  const hits = [{ k: 'dpSolved' as const, from: 9, to: 10 }, { k: 'streak' as const, from: 5, to: 6 }, { k: 'winStreak' as const, from: 11, to: 12 }];
  eq('most important first', topRecord(hits, 3)?.k, 'winStreak');
  eq('skips one not announced', topRecord([{ k: 'winStreak', from: 1, to: 2 }, { k: 'streak', from: 5, to: 6 }], 3)?.k, 'streak');
  eq('none', topRecord([{ k: 'winStreak', from: 0, to: 1 }], 3), null);
  // Contract v2: no threshold, only a first value of 0 is never "a new record".
  eq('any real record announced (min 1)', topRecord([{ k: 'winStreak', from: 1, to: 2 }], 1)?.k, 'winStreak');
  eq('first-ever value not announced', topRecord([{ k: 'streak', from: 0, to: 1 }], 1), null);
  eq('first-try count never announced', topRecord([{ k: 'dpFirstTry', from: 3, to: 4 }], 1), null);
}

console.log(`streak: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
