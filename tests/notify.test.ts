// Local notification plan: daily gift / puzzle text, miss-you, evening streak reminder (src/core/notifyPlan.ts).
// Run: node --experimental-strip-types tests/notify.test.ts (part of `npm test`).
import { buildPlan, type NotifyRules, type NotifyState } from '../src/core/notifyPlan.ts';
import { dayNum, type Streak } from '../src/core/streak.ts';

let failures = 0;
let checks = 0;
const eq = (what: string, got: unknown, want: unknown) => {
  checks++;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures++;
    console.log(`FAIL ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
};

const RULES: NotifyRules = {
  daily: { hour: 19, text: 'gift', puzzleText: 'gift+puzzle' },
  missed: { days: [3, 7], hour: 18, text: 'miss' },
  streak: { hour: 20, min: 2, text: '{n} days, keep it' },
};
const at = (d: number, h: number) => new Date(2026, 11, 15 + d, h).getTime();
const NOON = at(0, 12);
const TODAY = dayNum(NOON);
const st = (o: Partial<NotifyState> & { s?: Partial<Streak> } = {}): NotifyState => ({
  giftWaiting: true, puzzleOpen: false, streakOn: true, ...o,
  streak: { n: 0, best: 0, last: -1, ...o.s },
});
const ids = (r: NotifyRules | null, s: NotifyState, now = NOON) => buildPlan(r, s, now).map((n) => n.id);
const find = (r: NotifyRules, s: NotifyState, id: string, now = NOON) => buildPlan(r, s, now).find((n) => n.id === id);

// ---- no rules, old behaviour
eq('no rules, nothing', ids(null, st()), []);
eq('gift waiting: today, then up to the first miss day', ids(RULES, st()), ['daily-0', 'daily-1', 'daily-2', 'missed-3', 'missed-7']);
eq('gift taken: not today', ids(RULES, st({ giftWaiting: false })).includes('daily-0'), false);
eq('daily hour passed: not today', ids(RULES, st(), at(0, 19) + 30_000).includes('daily-0'), false);
eq('plan is in time order', buildPlan(RULES, st(), NOON).every((n, i, a) => !i || a[i - 1].at <= n.at), true);

// ---- puzzle text
eq('puzzle closed: gift text', find(RULES, st(), 'daily-1')!.body, 'gift');
eq('puzzle open: puzzle text', find(RULES, st({ puzzleOpen: true }), 'daily-1')!.body, 'gift+puzzle');
eq('puzzle open: still one daily notification a day', ids(RULES, st({ puzzleOpen: true })).filter((i) => i.startsWith('daily')).length, 3);
eq('puzzle open, no puzzle text: gift text', find({ ...RULES, daily: { ...RULES.daily!, puzzleText: '' } }, st({ puzzleOpen: true }), 'daily-1')!.body, 'gift');
eq('puzzle text keeps the daily kind', find(RULES, st({ puzzleOpen: true }), 'daily-1')!.kind, 'daily');

// ---- streak reminder
const alive = (n: number) => ({ n, best: n, last: TODAY - 1 }); // won yesterday, not yet today
const wonToday = (n: number) => ({ n, best: n, last: TODAY });
{
  const p = buildPlan(RULES, st({ s: alive(4) }), NOON).filter((n) => n.kind === 'streak');
  eq('alive, no win today: one reminder today', p.map((n) => n.id), ['streak-0']);
  eq('at the panel hour', p[0].at, at(0, 20));
  eq('{n} is the streak', p[0].body, '4 days, keep it');
}
eq('won today: tonight none, tomorrow evening one', buildPlan(RULES, st({ s: wonToday(4) }), NOON).filter((n) => n.kind === 'streak').map((n) => [n.id, n.at]), [['streak-1', at(1, 20)]]);
eq('a win today takes tonight away', ids(RULES, st({ s: wonToday(4) })).includes('streak-0'), false);
eq('below min: none', ids(RULES, st({ s: alive(1) })).some((i) => i.startsWith('streak')), false);
eq('exactly min: yes', ids(RULES, st({ s: alive(2) })).includes('streak-0'), true);
eq('min 5 needs 5 days', ids({ ...RULES, streak: { ...RULES.streak!, min: 5 } }, st({ s: alive(4) })).some((i) => i.startsWith('streak')), false);
eq('waiting for a rescue (one day missed): none', ids(RULES, st({ s: { n: 6, best: 6, last: TODAY - 2 } })).some((i) => i.startsWith('streak')), false);
eq('broken (two days missed): none', ids(RULES, st({ s: { n: 6, best: 6, last: TODAY - 3 } })).some((i) => i.startsWith('streak')), false);
eq('streak hidden by the panel: none', ids(RULES, st({ s: alive(4), streakOn: false })).some((i) => i.startsWith('streak')), false);
eq('streak reminder off: none', ids({ ...RULES, streak: null }, st({ s: alive(4) })).some((i) => i.startsWith('streak')), false);
eq('reminder hour passed today: none', ids(RULES, st({ s: alive(4) }), at(0, 20) + 5_000).some((i) => i.startsWith('streak')), false);
eq('just before the hour: still set', ids(RULES, st({ s: alive(4) }), at(0, 19) + 30 * 60_000).includes('streak-0'), true);

// ---- at most two a day; same time: only the streak
{
  const same: NotifyRules = { ...RULES, daily: { ...RULES.daily!, hour: 20 } };
  const p = buildPlan(same, st({ s: alive(4) }), NOON);
  eq('same hour today: daily dropped, streak kept', p.filter((n) => n.at === at(0, 20)).map((n) => n.id), ['streak-0']);
  eq('same hour: other days keep the daily', p.filter((n) => n.kind === 'daily').map((n) => n.id), ['daily-1', 'daily-2']);
  const q = buildPlan(same, st({ s: wonToday(4) }), NOON);
  eq('same hour tomorrow: only the streak', q.filter((n) => n.at === at(1, 20)).map((n) => n.id), ['streak-1']);
}
{
  const p = buildPlan(RULES, st({ s: alive(4) }), NOON);
  const perDay = new Map<number, number>();
  for (const n of p) perDay.set(dayNum(n.at), (perDay.get(dayNum(n.at)) ?? 0) + 1);
  eq('never more than two a day', Math.max(...perDay.values()) <= 2, true);
  eq('different hours: daily and streak both today', p.filter((n) => dayNum(n.at) === TODAY).map((n) => n.id), ['daily-0', 'streak-0']);
}
{
  // Miss-you on day 1 and the streak tomorrow at the same hour: the streak only.
  const r: NotifyRules = { ...RULES, missed: { days: [1], hour: 20, text: 'miss' } };
  eq('miss-you at the same time as the streak: streak only', buildPlan(r, st({ s: wonToday(3) }), NOON).filter((n) => n.at === at(1, 20)).map((n) => n.id), ['streak-1']);
}

// ---- only the streak rule (no daily, no miss-you)
eq('streak alone', ids({ daily: null, missed: null, streak: RULES.streak }, st({ s: alive(3) })), ['streak-0']);

console.log(`${checks} notification checks, ${failures} failures`);
if (failures) process.exit(1);
