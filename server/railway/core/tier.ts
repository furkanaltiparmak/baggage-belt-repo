import type { Tier } from './types.ts';

/**
 * Ten-level rhythm: an easy opener, normal and hard taking turns, then an easy breather right
 * before the very hard level that closes the set.
 */
const RHYTHM: Tier[] = ['easy', 'normal', 'hard', 'normal', 'hard', 'normal', 'hard', 'normal', 'easy', 'super'];

/** The first ten levels are gentler, so new players can learn the game. */
const FIRST_TEN: Tier[] = ['easy', 'easy', 'easy', 'easy', 'normal', 'normal', 'normal', 'normal', 'normal', 'hard'];

export function tierFor(level: number): Tier {
  if (level <= 10) return FIRST_TEN[level - 1];
  // Level 20 is the first big departure: hard, not very hard, so the first city ends on a high.
  if (level === 20) return 'hard';
  return RHYTHM[(level - 1) % 10];
}
