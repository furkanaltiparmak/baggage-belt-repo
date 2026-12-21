// Bot playtest: ten kinds of simulated players play the shipped levels with the game's real rules
// (src/core/sim.ts) and the same economy as the app: stars, coins, continues, boosters, help packs,
// daily rewards, rewarded and interstitial ads. Each player also decides when to quit for good.
//
// Usage:
//   node --experimental-strip-types scripts/playtest.ts [players per type] [levels]
//   (defaults: 1000 players, 300 levels). Writes docs/playtest/results.json.
// Each type runs in its own process. Results are deterministic for the same arguments.
//
// What the bots are not: real people. The numbers compare types and levels with each other; real
// pass and quit rates come from the analytics server after release (docs/gelir/analitik.md).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { CAP, type LevelDef, type Tier } from '../src/core/types.ts';
import { Sim } from '../src/core/sim.ts';
import { unpack } from '../src/core/pack.ts';
import { makeRng, type Rng } from '../src/core/rng.ts';

// ------------------------------------------------------------------ rules copied from the app
// Keep in step with src/config.ts (ECONOMY), src/ui/ui.ts and src/ui/airport.ts. They are copied
// because those files import Capacitor and the DOM, which Node cannot load.
const ECON = {
  startCoins: 200,
  winCoins: { easy: 15, normal: 18, hard: 30, super: 45 } as Record<Tier, number>,
  price: { crane: 300, sorter: 350, dock: 400 },
  continueCoins: [450, 700, 950],
  unlock: { crane: 6, sorter: 9, dock: 13 },
  interstitialFromLevel: 8,
  interstitialEveryWins: 2,
  interstitialMinGapSec: 120,
  daily: [30, 40, 60, 'crane', 80, 'sorter', 150] as (number | 'crane' | 'sorter')[],
  helpTries: [4, 6],
  adContinuesPerTry: 2,
  cityReward: 150,
};
const airportCost = (b: number) => [3, 4, 5, 6, 8][b % 5] + Math.floor(b / 5);
const isFinale = (level: number) => level % 20 === 0;

// ------------------------------------------------------------------ player types
export interface Persona {
  id: string;
  name: string;
  desc: string;
  /** Chance a move is the best-looking one (otherwise a random open cart). */
  greed: number;
  /** 0: judges a cart by the belt only. 1: tries each tap in its head. 2: also the next tap when one dock is left. */
  look: 0 | 1 | 2;
  /** Chance to take a rewarded ad when one is offered (continue, 2x coins, booster). */
  adWill: number;
  /** Chance to pay coins for a continue it can afford. */
  spend: number;
  /** Uses and buys boosters from its own stock when stuck (everyone uses free help pack gifts). */
  boosters: boolean;
  /** Gives up on the game after this many lost tries at one level. */
  maxTries: number;
  /** After a lost try, chance to quit the game for good. */
  failQuit: number;
  /** Tries per day it plays. */
  perDay: number;
  /** Chance it opens the game on a given day. */
  playP: number;
  /** Chance per day that it stops playing for good. */
  dailyChurn: number;
}

export const PERSONAS: Persona[] = [
  { id: 'novice', name: 'Acemi', desc: 'Çoğu hamleyi rastgele yapar, çabuk vazgeçer.', greed: 0.45, look: 0, adWill: 0.3, spend: 0.3, boosters: false, maxTries: 5, failQuit: 0.2, perDay: 6, playP: 0.7, dailyChurn: 0.15 },
  { id: 'casual', name: 'Sıradan', desc: 'Zorluk ölçen botumuz: çoğunlukla bandaki valizlere en uygun arabayı seçer.', greed: 0.75, look: 0, adWill: 0.5, spend: 0.5, boosters: false, maxTries: 10, failQuit: 0.1, perDay: 10, playP: 0.8, dailyChurn: 0.08 },
  { id: 'impatient', name: 'Sabırsız', desc: 'İyi oynar ama iki üç kayıpta oyunu bırakır.', greed: 0.8, look: 0, adWill: 0.15, spend: 0.2, boosters: false, maxTries: 3, failQuit: 0.3, perDay: 8, playP: 0.7, dailyChurn: 0.12 },
  { id: 'planner', name: 'Planlayıcı', desc: 'Her hamleyi kafasında dener, sabırlı.', greed: 0.9, look: 1, adWill: 0.4, spend: 0.5, boosters: false, maxTries: 12, failQuit: 0.06, perDay: 12, playP: 0.85, dailyChurn: 0.05 },
  { id: 'expert', name: 'Usta', desc: 'Her hamleyi dener, son rampada iki hamle ileriyi düşünür.', greed: 1, look: 2, adWill: 0.2, spend: 0.3, boosters: false, maxTries: 15, failQuit: 0.04, perDay: 20, playP: 0.9, dailyChurn: 0.04 },
  { id: 'adwatcher', name: 'Reklamcı', desc: 'Sıradan oyun, ama her ödüllü reklamı izler.', greed: 0.7, look: 0, adWill: 1, spend: 0.3, boosters: false, maxTries: 12, failQuit: 0.07, perDay: 12, playP: 0.8, dailyChurn: 0.06 },
  { id: 'boosterfan', name: 'Güçlendiricici', desc: 'Sıkışınca hemen güçlendirici kullanır, jetonla satın alır.', greed: 0.75, look: 0, adWill: 0.5, spend: 0.9, boosters: true, maxTries: 10, failQuit: 0.1, perDay: 10, playP: 0.8, dailyChurn: 0.07 },
  { id: 'saver', name: 'Biriktirici', desc: 'Jeton harcamaz, yalnızca hediye yardımları kullanır.', greed: 0.75, look: 0, adWill: 0.3, spend: 0, boosters: false, maxTries: 10, failQuit: 0.1, perDay: 10, playP: 0.8, dailyChurn: 0.07 },
  { id: 'weekend', name: 'Hafta sonu', desc: 'Haftada iki gün açar, az oynar, kolay kopmaz.', greed: 0.7, look: 0, adWill: 0.4, spend: 0.4, boosters: false, maxTries: 8, failQuit: 0.08, perDay: 5, playP: 0.3, dailyChurn: 0.03 },
  { id: 'stubborn', name: 'İnatçı', desc: 'Hiç bırakmaz, reklam izlemez, jeton harcamaz: nerede takıldığını gösterir.', greed: 0.7, look: 0, adWill: 0, spend: 0, boosters: false, maxTries: Infinity, failQuit: 0, perDay: 15, playP: 1, dailyChurn: 0 },
];

// ------------------------------------------------------------------ move choice

/** Same measure as the difficulty bot (src/core/solver.ts): how well a cart fits the belt now. */
function fit(sim: Sim, id: number): number {
  const color = sim.lvl.carts[id].color;
  let onBelt = 0;
  for (const it of sim.belt) if (it && it.color === color) onBelt++;
  let waiting = 0;
  for (let d = 0; d < sim.dockCount; d++) {
    const ds = sim.docks[d];
    if (ds && ds.color === color) waiting += ds.cap - ds.filled;
  }
  return Math.min(onBelt - waiting, CAP) * 10 - waiting * 3;
}

/** How good a position looks to a thinking player: fewer carts left, free docks, options. */
function value(s: Sim): number {
  if (s.status === 'win') return 1e6;
  if (s.status === 'fail') return -1e6;
  return -s.cartsLeft() * 6 + s.freeDocks() * 9 + Math.min(s.movableCarts().length, 4);
}

function lookValue(s: Sim, depth: number): number {
  const v = value(s);
  if (depth <= 0 || s.status !== 'play') return v;
  let best = -1e6;
  for (const id of s.movableCarts()) {
    const c = s.clone();
    if (c.send(id)) best = Math.max(best, value(c));
  }
  return best;
}

/** On a retry a player tries other ideas: each lost try makes the next one a little less set in its ways. */
const greedOn = (p: Persona, tryNo: number) => Math.max(Math.min(p.greed, 0.6), p.greed - 0.07 * (tryNo - 1));

function chooseMove(sim: Sim, p: Persona, rng: Rng, greed: number): number {
  const open = sim.movableCarts();
  if (rng.next() >= greed) return rng.pick(open);
  let best = -Infinity;
  let pick = open[0];
  for (const id of open) {
    let v: number;
    if (p.look === 0) v = fit(sim, id);
    else {
      const c = sim.clone();
      if (!c.send(id)) continue;
      const deep = p.look === 2 && sim.freeDocks() <= 1 ? 1 : 0;
      v = lookValue(c, deep) + fit(sim, id) * 0.3;
    }
    v += rng.next();
    if (v > best) {
      best = v;
      pick = id;
    }
  }
  return pick;
}

/** True when every tap left loses at once (a player sees this with one dock left). */
function stuck(sim: Sim): boolean {
  if (sim.freeDocks() > 1) return false;
  const open = sim.movableCarts();
  if (!open.length) return true;
  for (const id of open) {
    const c = sim.clone();
    if (c.send(id) && c.status !== 'fail') return false;
  }
  return true;
}

// ------------------------------------------------------------------ one player

type Booster = 'crane' | 'sorter' | 'dock';
interface Player {
  coins: number;
  stock: Record<Booster, number>;
  unlocked: Set<Booster>;
  stars: number;
  airport: number;
  dailyIndex: number;
  clock: number;
  lastInterstitial: number;
  winsSinceAd: number;
}

interface TryResult {
  win: boolean;
  continues: number;
  boosters: number;
  sec: number;
}

function useBooster(sim: Sim, b: Booster, rng: Rng): boolean {
  if (b === 'sorter') return sim.sortBelt();
  if (b === 'dock') return sim.addDock();
  // Crane: lift the best-fitting cart out of the garage, even a blocked one.
  let best = -Infinity;
  let pick = -1;
  for (let id = 0; id < sim.lvl.carts.length; id++) {
    const c = sim.lvl.carts[id];
    if (!sim.inGarage[id] || c.role === 2 || sim.isLocked(id)) continue;
    const probe = sim.clone();
    if (!probe.send(id, true) || probe.status === 'fail') continue;
    const v = fit(sim, id) + rng.next();
    if (v > best) {
      best = v;
      pick = id;
    }
  }
  return pick >= 0 && sim.send(pick, true);
}

function playTry(lvl: LevelDef, p: Persona, pl: Player, gift: Record<Booster, number>, giftDock: boolean, tryNo: number, rng: Rng, out: Stats): TryResult {
  const sim = new Sim(lvl, false);
  const greed = greedOn(p, tryNo);
  let continues = 0, boosters = 0, adCont = 0, moves = 0;
  if (giftDock && sim.addDock()) boosters++;
  for (let guard = 0; guard < 800; guard++) {
    if (sim.status === 'win') break;
    if (sim.status === 'fail') {
      if (continues >= 6) break;
      const price = ECON.continueCoins[Math.min(continues, ECON.continueCoins.length - 1)];
      if (adCont < ECON.adContinuesPerTry && rng.next() < p.adWill) {
        adCont++;
        out.adsRewarded++;
        out.adContinues++;
      } else if (pl.coins >= price && rng.next() < p.spend) {
        pl.coins -= price;
        out.coinsSpent += price;
        out.coinContinues++;
      } else break;
      if (!sim.rescue()) break;
      continues++;
      continue;
    }
    if (stuck(sim)) {
      // Gifts first, then own stock (booster fans only), then buy (booster fans only).
      const order: Booster[] = ['sorter', 'dock', 'crane'];
      let used = false;
      for (const b of order) {
        if (!pl.unlocked.has(b) && !gift[b]) continue;
        const fromGift = gift[b] > 0;
        const fromStock = !fromGift && p.boosters && pl.stock[b] > 0;
        let bought = false;
        if (!fromGift && !fromStock && p.boosters) {
          if (pl.coins >= ECON.price[b] + 100) bought = true;
          else if (rng.next() < p.adWill) bought = true;
        }
        if (!fromGift && !fromStock && !bought) continue;
        const probe = sim.clone();
        if (!useBooster(probe, b, rng)) continue;
        useBooster(sim, b, rng);
        if (fromGift) gift[b]--;
        else if (fromStock) pl.stock[b]--;
        else if (pl.coins >= ECON.price[b] + 100) {
          pl.coins -= ECON.price[b];
          out.coinsSpent += ECON.price[b];
        } else out.adsRewarded++;
        boosters++;
        out.boostersUsed[b]++;
        used = true;
        break;
      }
      if (used) continue;
    }
    const open = sim.movableCarts();
    if (!open.length) break;
    sim.send(chooseMove(sim, p, rng, greed));
    moves++;
  }
  // Seconds: a tap every 2 s on average, plus menus.
  return { win: sim.status === 'win', continues, boosters, sec: 12 + moves * 2 };
}

interface Stats {
  players: number;
  reached: number[];
  passed: number[];
  firstTry: number[];
  tries: number[];
  quitAt: number[];
  coinsAt: number[];
  helpedWins: number[];
  stars3: number;
  stars2: number;
  stars1: number;
  quitReason: { stuck: number; frustrated: number; drifted: number; finished: number };
  activeOnDay: number[];
  levelOnDay: number[];
  adsRewarded: number;
  adContinues: number;
  coinContinues: number;
  interstitials: number;
  coinsSpent: number;
  boostersUsed: Record<Booster, number>;
  finalLevels: number[];
}

const DAYS = 60;

function newStats(levels: number): Stats {
  const z = () => new Array(levels + 1).fill(0);
  return {
    players: 0, reached: z(), passed: z(), firstTry: z(), tries: z(), quitAt: z(), coinsAt: z(), helpedWins: z(),
    stars3: 0, stars2: 0, stars1: 0, quitReason: { stuck: 0, frustrated: 0, drifted: 0, finished: 0 },
    activeOnDay: new Array(DAYS + 1).fill(0), levelOnDay: new Array(DAYS + 1).fill(0),
    adsRewarded: 0, adContinues: 0, coinContinues: 0, interstitials: 0, coinsSpent: 0,
    boostersUsed: { crane: 0, sorter: 0, dock: 0 }, finalLevels: [],
  };
}

function runPersona(p: Persona, players: number, levels: LevelDef[], seed: number): Stats {
  const N = levels.length;
  const st = newStats(N);
  st.players = players;
  for (let i = 0; i < players; i++) {
    const rng = makeRng(seed * 100003 + i);
    const pl: Player = {
      coins: ECON.startCoins, stock: { crane: 0, sorter: 0, dock: 0 }, unlocked: new Set(), stars: 0, airport: 0,
      dailyIndex: 0, clock: 0, lastInterstitial: -1e9, winsSinceAd: 0,
    };
    let level = 1;
    let triesHere = 0;
    let helpStage = 0;
    let reachedMarked = 0;
    let quit: keyof Stats['quitReason'] | null = null;
    let day = 0;
    for (; day < DAYS && !quit; day++) {
      st.activeOnDay[day]++;
      st.levelOnDay[day] += level;
      if (day > 0 && rng.next() < p.dailyChurn) {
        quit = 'drifted';
        break;
      }
      if (day > 0 && rng.next() >= p.playP) continue;
      const r = ECON.daily[pl.dailyIndex++ % ECON.daily.length];
      if (typeof r === 'number') pl.coins += r;
      else pl.stock[r]++;
      const todayTries = Math.max(1, Math.round(p.perDay * (0.5 + rng.next())));
      for (let t = 0; t < todayTries && !quit; t++) {
        if (level > N) {
          quit = 'finished';
          break;
        }
        const lvl = levels[level - 1];
        if (reachedMarked < level) {
          reachedMarked = level;
          st.reached[level]++;
          st.coinsAt[level] += pl.coins;
          for (const [b, at] of Object.entries(ECON.unlock) as [Booster, number][]) {
            if (level >= at && !pl.unlocked.has(b)) {
              pl.unlocked.add(b);
              pl.stock[b] += 1;
            }
          }
        }
        triesHere++;
        st.tries[level]++;
        // Help pack at the start of the 4th and 6th try: crane and sorter, then also a free dock.
        const gift: Record<Booster, number> = { crane: 0, sorter: 0, dock: 0 };
        let giftDock = false;
        const stage = ECON.helpTries.filter((x) => triesHere >= x).length;
        if (stage > helpStage) {
          helpStage = stage;
          const items = (['crane', 'sorter'] as Booster[]).filter((b) => pl.unlocked.has(b));
          for (const b of items) gift[b]++;
          giftDock = stage >= 2 || items.length === 0;
        }
        const res = playTry(lvl, p, pl, gift, giftDock, triesHere, rng, st);
        pl.clock += res.sec;
        if (res.win) {
          const helps = res.continues + res.boosters;
          const stars = helps === 0 ? 3 : helps === 1 ? 2 : 1;
          if (stars === 3) st.stars3++;
          else if (stars === 2) st.stars2++;
          else st.stars1++;
          if (helps) st.helpedWins[level]++;
          st.passed[level]++;
          if (triesHere === 1) st.firstTry[level]++;
          let reward = Math.round((ECON.winCoins[lvl.tier] * stars) / 3) * (isFinale(level) ? 2 : 1);
          if (rng.next() < p.adWill * 0.6) {
            reward *= 2;
            st.adsRewarded++;
          }
          pl.coins += reward;
          pl.stars += stars;
          while (pl.stars >= airportCost(pl.airport)) {
            pl.stars -= airportCost(pl.airport);
            pl.airport++;
            if (pl.airport % 5 === 0) pl.coins += ECON.cityReward;
          }
          if (level >= ECON.interstitialFromLevel) {
            pl.winsSinceAd++;
            if (pl.winsSinceAd >= ECON.interstitialEveryWins && pl.clock - pl.lastInterstitial >= ECON.interstitialMinGapSec) {
              st.interstitials++;
              pl.winsSinceAd = 0;
              pl.lastInterstitial = pl.clock;
            }
          }
          level++;
          triesHere = 0;
          helpStage = 0;
        } else if (triesHere >= p.maxTries) quit = 'stuck';
        else if (rng.next() < p.failQuit) quit = 'frustrated';
      }
    }
    for (let d = day + 1; d <= DAYS && quit === 'finished'; d++) {
      st.activeOnDay[d]++;
      st.levelOnDay[d] += level;
    }
    if (quit && quit !== 'finished' && level <= N) st.quitAt[level]++;
    st.quitReason[quit ?? 'drifted']++;
    st.finalLevels.push(Math.min(level, N + 1));
  }
  return st;
}

// ------------------------------------------------------------------ driver

const levelDir = new URL('../src/levels/', import.meta.url);
function loadLevels(n: number): LevelDef[] {
  const packed = readdirSync(levelDir).filter((f) => /^chunk-\d+\.json$/.test(f)).sort()
    .flatMap((f) => JSON.parse(readFileSync(new URL(f, levelDir), 'utf8')));
  return packed.slice(0, n).map((p, i) => unpack(i + 1, p));
}

const [arg1, arg2, arg3] = process.argv.slice(2);
if (arg1 === '--one') {
  // Child process: one persona.
  const p = PERSONAS.find((x) => x.id === arg2)!;
  const [players, n] = arg3.split(',').map(Number);
  const st = runPersona(p, players, loadLevels(n), PERSONAS.indexOf(p) + 1);
  process.stdout.write(JSON.stringify(st));
} else {
  const players = Number(arg1 ?? 1000);
  const n = Number(arg2 ?? 300);
  const t0 = performance.now();
  const results = await Promise.all(PERSONAS.map((p) => new Promise<Stats>((done, fail) => {
    const child = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', new URL(import.meta.url).pathname, '--one', p.id, `${players},${n}`]);
    let buf = '';
    child.stdout.on('data', (c) => (buf += c));
    child.stderr.on('data', (c) => process.stderr.write(c));
    child.on('exit', (code) => {
      if (code) return fail(new Error(`${p.id} exited ${code}`));
      console.log(`${p.name.padEnd(15)} done in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
      done(JSON.parse(buf));
    });
  })));
  const tiers = loadLevels(n).map((l) => l.tier);
  const outDir = new URL('../docs/playtest/', import.meta.url);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(new URL('results.json', outDir), JSON.stringify({
    generated: new Date().toISOString().slice(0, 10), players, levels: n, days: DAYS, tiers,
    personas: PERSONAS.map((p, i) => ({ ...p, maxTries: Number.isFinite(p.maxTries) ? p.maxTries : null, stats: results[i] })),
  }));
  // Short console summary.
  const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '–');
  console.log('\ntype             L10    L30    L100   L300   win1st  D1     D7     D30');
  PERSONAS.forEach((p, i) => {
    const s = results[i];
    const at = (L: number) => pct(s.reached[Math.min(L, n)], s.players).padEnd(7);
    let ft = 0, rc = 0;
    for (let L = 1; L <= n; L++) { ft += s.firstTry[L]; rc += s.reached[L]; }
    console.log(`${p.name.padEnd(17)}${at(10)}${at(30)}${at(100)}${at(300)}${pct(ft, rc).padEnd(8)}${pct(s.activeOnDay[1], s.players).padEnd(7)}${pct(s.activeOnDay[7], s.players).padEnd(7)}${pct(s.activeOnDay[30], s.players)}`);
  });
  console.log(`\nwrote docs/playtest/results.json in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
}
