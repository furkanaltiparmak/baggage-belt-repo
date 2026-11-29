// Turns docs/playtest/results.json (scripts/playtest.ts) into the small tables the report page
// draws. Writes docs/playtest/{types,reach,levels,days}.json as {rows, meta}.
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../docs/playtest/', import.meta.url);
const r = JSON.parse(readFileSync(new URL('results.json', dir), 'utf8'));
const N: number = r.levels;
const tiers: string[] = r.tiers;
const P: any[] = r.personas;
const pct = (a: number, b: number) => (b ? Math.round((1000 * a) / b) / 10 : null);
const TIER_TR: Record<string, string> = { easy: 'Kolay', normal: 'Normal', hard: 'Zor', super: 'Çok zor' };

const types = P.map((p) => {
  const s = p.stats;
  const n = s.players;
  const byTier = (t: string) => {
    let a = 0, b = 0;
    for (let L = 1; L <= N; L++) if (tiers[L - 1] === t) { a += s.firstTry[L]; b += s.reached[L]; }
    return pct(a, b);
  };
  let wins = 0;
  for (let L = 1; L <= N; L++) wins += s.passed[L];
  const sorted = [...s.finalLevels].sort((a: number, b: number) => a - b);
  return {
    id: p.id, type: p.name, desc: p.desc,
    reach10: pct(s.reached[10], n), reach30: pct(s.reached[30], n), reach100: pct(s.reached[100], n), reach300: pct(s.reached[N], n),
    medianLevel: sorted[Math.floor(sorted.length / 2)],
    winEasy: byTier('easy'), winNormal: byTier('normal'), winHard: byTier('hard'), winSuper: byTier('super'),
    d1: pct(s.activeOnDay[1], n), d7: pct(s.activeOnDay[7], n), d30: pct(s.activeOnDay[30], n),
    winsPerPlayer: Math.round((10 * wins) / n) / 10,
    rewardedPerPlayer: Math.round((10 * s.adsRewarded) / n) / 10,
    interstitialsPerPlayer: Math.round((10 * s.interstitials) / n) / 10,
    coinsSpentPerPlayer: Math.round(s.coinsSpent / n),
    quitStuck: pct(s.quitReason.stuck, n), quitFrustrated: pct(s.quitReason.frustrated, n), quitDrifted: pct(s.quitReason.drifted, n),
  };
});

// Share of each type still playing at each level (long format, every level).
const reach = P.flatMap((p) => Array.from({ length: N }, (_, i) => ({ type: p.name, level: i + 1, reachedPct: pct(p.stats.reached[i + 1], p.stats.players) })));

// Per level, pooled over the nine types that can quit (İnatçı never does): how many who reached it quit there.
const stubborn = P.find((p) => p.id === 'stubborn').stats;
const levels = Array.from({ length: N }, (_, i) => {
  const L = i + 1;
  let quit = 0, reached = 0, first = 0;
  for (const p of P) {
    if (p.id === 'stubborn') continue;
    quit += p.stats.quitAt[L];
    reached += p.stats.reached[L];
    first += p.stats.firstTry[L];
  }
  return {
    level: L, tier: TIER_TR[tiers[i]], reachedPlayers: reached,
    quitPct: reached >= 300 ? pct(quit, reached) : null,
    firstTryPct: reached >= 300 ? pct(first, reached) : null,
    stubbornTries: stubborn.passed[L] ? Math.round((10 * stubborn.tries[L]) / stubborn.passed[L]) / 10 : null,
  };
});

const days = P.flatMap((p) => Array.from({ length: 31 }, (_, d) => ({ type: p.name, day: d, activePct: pct(p.stats.activeOnDay[d], p.stats.players) })));

const meta = [
  { label: 'playtest-report.ts', value: readFileSync(new URL(import.meta.url), 'utf8'), type: 'code', lang: 'typescript' },
  { label: 'Input', value: `docs/playtest/results.json from scripts/playtest.ts: ${r.players} bots per type, levels 1–${N}, ${r.days} days, run ${r.generated}` },
];
for (const [name, rows] of Object.entries({ types, reach, levels, days })) {
  writeFileSync(new URL(`${name}.json`, dir), JSON.stringify({ rows, meta }));
}
console.log('types', types.length, 'reach', reach.length, 'levels', levels.length, 'days', days.length);
