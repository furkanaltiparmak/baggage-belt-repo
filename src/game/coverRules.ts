// The covered vehicle (1.3.0) keeps its way secret until its way out is clear. Kept apart from GameScene
// (no Phaser) so the tests can check it: what a tap on a blocked vehicle shows, and how its tarp lies.
import { DIR_DEG, type Dir } from '../core/types.ts';

/** The tarp's turn inside its vehicle, in degrees: along the vehicle's axis but the same way round on screen
 * for opposite headings, so its light and shadow never show which end is the front. */
export const tarpTurnDeg = (d: Dir) => (DIR_DEG[d] % 180) - DIR_DEG[d];

/** How the tarp lies on screen (degrees, 0–359) for a vehicle facing `d`. */
export const tarpOnScreen = (d: Dir) => (((DIR_DEG[d] + tarpTurnDeg(d)) % 360) + 360) % 360;

/**
 * What a tap on a vehicle that cannot go shows. An uncovered one is nudged along its arrow and what
 * stands in its way flashes (a cart, a gate or a barrier). A covered one only rocks in place: nothing
 * that points somewhere, and its sound and haptic are the same as any blocked tap.
 */
export function blockedCue(covered: boolean) {
  return covered
    ? { move: 'rock' as const, flashBlocker: false, wobbleFixture: false }
    : { move: 'nudge' as const, flashBlocker: true, wobbleFixture: true };
}

/**
 * One "no" rock (a tarp, a padlock, a gate): it always swings about the object's resting turn and ends
 * there, whatever turn a rock still running had reached. `current` is ignored on purpose: reading it was
 * how quick taps in a row stacked rocks and turned the tarp round.
 */
export function rock(rest: number, amp: number, _current?: number) {
  return { from: rest - amp, to: rest + amp, end: rest };
}

/** What shows of a vehicle under its tarp: only the tarp (no body, lights, headlight beam or glow). */
export const underTarp = { body: false, beam: false, halo: false, tarp: true } as const;
