import type { Tier } from './types.ts';

/** Ten-level rhythm: mostly relaxed levels, a "hard" twice, a "super hard" to close each set. */
const RHYTHM: Tier[] = ['easy', 'normal', 'normal', 'hard', 'easy', 'normal', 'normal', 'hard', 'normal', 'super'];

export function tierFor(level: number): Tier {
  if (level <= 3) return 'easy';
  const t = RHYTHM[(level - 1) % 10];
  if (level <= 10) return t === 'super' ? 'hard' : t === 'hard' ? 'normal' : t;
  return t;
}
