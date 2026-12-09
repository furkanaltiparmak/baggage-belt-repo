import { InAppReview } from '@capacitor-community/in-app-review';
import { IS_NATIVE } from '../config.ts';
import { track } from './analytics.ts';
import { commit, save } from './save.ts';

/**
 * Apple's rating prompt (SKStoreReviewController), asked at a happy moment: a first-time,
 * three-star win, at most three times in all, from these levels on. Apple decides whether the
 * prompt actually appears (at most three times a year) and never says; the game only asks.
 */
const ASK_FROM = [15, 45, 100];
/** At least this long between two asks. */
const MIN_GAP_MS = 30 * 24 * 3600 * 1000;

export function maybeAskReview(level: number, stars: number, first: boolean) {
  if (!first || stars < 3) return;
  const n = save.reviewAsks;
  if (n >= ASK_FROM.length || level < ASK_FROM[n]) return;
  if (save.reviewAskedAt && Date.now() - save.reviewAskedAt < MIN_GAP_MS) return;
  save.reviewAsks = n + 1;
  save.reviewAskedAt = Date.now();
  commit();
  track('review_ask', { lv: level, n: n + 1 });
  // After the stars have landed on the win screen.
  if (IS_NATIVE) setTimeout(() => void InAppReview.requestReview().catch(() => {}), 1800);
}
