// The covered vehicle never shows its way (src/game/coverRules.ts): the tarp lies the same on screen for
// opposite headings, and a tap on a blocked covered vehicle only rocks it (no nudge along its arrow, no flash
// on what stands in front, no wobble of a gate or barrier). A player found the old nudge gave the way away.
// Run: node --experimental-strip-types tests/cover.test.ts (part of `npm test`).
import { readFileSync } from 'node:fs';
import { blockedCue, rock, tarpOnScreen, underTarp } from '../src/game/coverRules.ts';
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
has('tarp turned after a turntable', /tp\?\.setRotation\(tarpTurn\(this\.sim\.dirs\[id\] as Dir\)\)\.setData\('rest'/);

// Nothing of the vehicle shows under its tarp: no body (its lights stuck out past the tarp's ends), no
// headlight beam, no glow; the scene hides them when it builds a covered vehicle and shows the body on reveal.
eq('under the tarp', underTarp, { body: false, beam: false, halo: false, tarp: true });
has('covered body hidden', /body\.setVisible\(underTarp\.body\)/);
has('covered beam hidden', /beam\.setVisible\(underTarp\.beam\)/);
has('body back on reveal', /setData\('tarp', null\);\s*\(c\.getData\('body'\) as Phaser\.GameObjects\.Image\)\.setVisible\(true\)/);

// 20 quick taps: each rock starts about the resting turn whatever turn the last one had reached, and the
// tarp ends at rest (a player tapping fast made the tarp turn round).
for (const rest of [0, Math.PI / 2, -Math.PI / 4]) {
  let angle = rest;
  for (let k = 0; k < 20; k++) {
    const mid = angle + Math.sin(k * 1.7) * 0.06; // wherever the last rock had got to
    const r = rock(rest, 0.06, mid);
    angle = r.from + (k % 3) * 0.01; // the next tap comes mid-rock
    if (k === 19) angle = r.end;
  }
  eq(`20 taps end at rest ${rest.toFixed(2)}`, Math.abs(angle - rest) < 1e-9, true);
}
has('rocks never read the turn they are at', /const rest = \(target\.getData\('rest'\) as number \| undefined\) \?\? 0;/);
has('a new rock stops the last', /private wobble\([^)]*\) \{\s*this\.stopWobble\(o, rest\);/);
has('padlock rocks about its own turn', /this\.wobble\(ui, -headingOf\(this\.sim\.dirs\[lead\.id\] as Dir\)/);

console.log(`cover: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
