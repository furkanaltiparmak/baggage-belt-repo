// The covered vehicle never shows its way (src/game/coverRules.ts): the tarp lies the same on screen for
// opposite headings, and a tap on a blocked covered vehicle only rocks it (no nudge along its arrow, no flash
// on what stands in front, no wobble of a gate or barrier). A player found the old nudge gave the way away.
// Run: node --experimental-strip-types tests/cover.test.ts (part of `npm test`).
import { readFileSync } from 'node:fs';
import { blockedCue, tarpOnScreen } from '../src/game/coverRules.ts';
import type { Dir } from '../src/core/types.ts';

let failures = 0;
let checks = 0;
const eq = (what: string, got: unknown, want: unknown) => {
  checks++;
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures++;
    console.log(`FAIL ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
};

// Opposite headings: up/down, right/left and the two diagonal pairs.
const OPP: [Dir, Dir][] = [[0, 2], [1, 3], [4, 6], [5, 7]];
for (const [a, b] of OPP) eq(`tarp ${a} and ${b} alike`, tarpOnScreen(a), tarpOnScreen(b));
eq('tarp follows the axis', [0, 1, 4, 5].map((d) => tarpOnScreen(d as Dir)), [0, 90, 45, 135]);

eq('covered cue', blockedCue(true), { move: 'rock', flashBlocker: false, wobbleFixture: false });
eq('uncovered cue', blockedCue(false), { move: 'nudge', flashBlocker: true, wobbleFixture: true });

// The scene goes through those rules: the blocked tap asks blockedCue, the flash and the fixture wobble
// wait on it, the nudge checks it first, and the tarp is turned with tarpTurnDeg (also after a turntable).
const scene = readFileSync('src/game/GameScene.ts', 'utf8');
const has = (what: string, re: RegExp) => { checks++; if (!re.test(scene)) { failures++; console.log(`FAIL GameScene: ${what}`); } };
has('blocked tap asks blockedCue', /const cue = blockedCue\(this\.isCovered\(id\)\)/);
has('blocker flash waits on the cue', /cue\.flashBlocker \? this\.carts\.get\(blocker\)/);
has('fixture wobble waits on the cue', /!cue\.wobbleFixture \? null/);
has('nudge checks the cue first', /blockedCue\(this\.isCovered\(cid\)\)\.move === 'rock'/);
has('tarp turned on build', /tarp\.setRotation\(tarpTurn\(def\.dir\)\)/);
has('tarp turned after a turntable', /getData\('tarp'\)[^\n]*setRotation\(tarpTurn\(this\.sim\.dirs\[id\]/);

console.log(`cover: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
