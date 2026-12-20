// 1.3.0 bags (Tug & Tag): every stop has a bag. Its label (tag) is earned by passing the stop's big
// departure; its postcard has 5 pieces bought with stars. Either can be finished first. With both done
// the bag is finished and pays coins once (panel `bagReward`). The bags of passed stops, the current
// stop and the next one are open (the next one's card can be built ahead); later bags are closed.
// No UI here, so the rules can be tested under Node.
import { cityFirst, cityLast, cityLen, cityOf } from './cities.ts';

export const PIECES = 5;

export interface BagSave { level: number; cards: number[]; bagsPaid: number[] }

export interface BagState {
  stop: number;
  /** Open: name and card shown (passed, current or next stop). */
  open: boolean;
  /** The stop's levels: first, last, how many, how many passed. */
  first: number;
  last: number;
  len: number;
  done: number;
  /** Label earned (the big departure passed). */
  label: boolean;
  pieces: number;
  cardDone: boolean;
  /** Label and card both done. */
  complete: boolean;
  paid: boolean;
}

/** The stop the player is at (the stop of the next level to play). */
export const currentStop = (s: Pick<BagSave, 'level'>) => cityOf(s.level);

export function bagState(stop: number, s: BagSave): BagState {
  const first = cityFirst(stop), len = cityLen(stop), last = cityLast(stop);
  const done = Math.max(0, Math.min(len, s.level - first));
  const label = s.level > last;
  const pieces = Math.max(0, Math.min(PIECES, s.cards[stop] ?? 0));
  const cardDone = pieces >= PIECES;
  return {
    stop, open: stop <= currentStop(s) + 1, first, last, len, done, label, pieces, cardDone,
    complete: label && cardDone, paid: s.bagsPaid.includes(stop),
  };
}

/** Bags finished but not paid yet (a label just earned, or the last piece just built). */
export function unpaidBags(s: BagSave): number[] {
  const out: number[] = [];
  for (let c = 0; c <= currentStop(s); c++) {
    const b = bagState(c, s);
    if (b.complete && !b.paid) out.push(c);
  }
  return out;
}

/** Stars for the next piece of a stop's card: grows slowly card by card, then levels off (as 1.2's costOf). */
export function pieceCost(stop: number, piece: number) {
  return [3, 4, 5, 6, 8][piece % PIECES] + Math.min(stop, 12);
}

/** Can the next piece of this stop's card be built now? (open bag, card not done, published, enough stars). */
export function canBuild(stop: number, s: BagSave & { stars: number }, published: number): boolean {
  const b = bagState(stop, s);
  return b.open && !b.cardDone && stop < published && s.stars >= pieceCost(stop, b.pieces);
}

/** Colour of a stop's luggage label (a fixed round of eight, never one of the bag colours' symbols). */
export const TAG_COLORS = ['#E5533C', '#2F7BFF', '#2FB37A', '#9B6BF0', '#FF8A1F', '#12A8B4', '#E0569B', '#B8862E'];
export const tagColor = (stop: number) => TAG_COLORS[stop % TAG_COLORS.length];
