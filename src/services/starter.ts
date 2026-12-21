// The starter pack offer as the game uses it (core/starter.ts has the rules): panel `shop.starter`, the saved
// state, the coin value of its look for a player who owns it, and the "offer shown" count.
import { STARTER, parseStarter, starterActive, starterLeft, starterOpen, starterSheetDue, starterStart, type StarterRules } from '../core/starter.ts';
import { LOOK_PRICES, ownsLook } from '../core/cosmetics.ts';
import { liveSettings } from './remoteLevels.ts';
import { shopState } from './panel.ts';
import { track } from './analytics.ts';
import { commit, save } from './save.ts';

/** Panel `shop.starter` ({on, from, hours}); the defaults (on, level 15, 24 hours) when the panel does not say. */
export function starterRules(): StarterRules {
  return parseStarter((liveSettings().shop as { starter?: unknown } | undefined)?.starter);
}

/** A level was won (its number on the road): the offer becomes ready at the first win of the panel's level or later. */
export function starterNoteWin(level: number, now = Date.now()) {
  const next = starterOpen(save.starter, starterRules(), level, now);
  if (next !== save.starter) {
    save.starter = next;
    commit();
  }
}

/** The offer runs now. */
export const starterOn = (now = Date.now()) => starterActive(save.starter, starterRules(), now);
/** Milliseconds left on the offer (0 when it does not run). */
export const starterTimeLeft = (now = Date.now()) => starterLeft(save.starter, starterRules(), now);
/** The home screen's one-time sheet is due. */
export const starterSheetNow = (now = Date.now()) => starterSheetDue(save.starter, starterRules(), now);

/** The home sheet was shown (it never shows again): the offer's time starts now; counted as an offer shown there. */
export function starterSheetShown(now = Date.now()) {
  save.starter = starterStart(save.starter, now);
  commit();
  starterShow('sheet');
}

/** The offer was shown (`place`: the home sheet or the shop's showcase card). */
export function starterShow(place: 'sheet' | 'showcase') {
  track('starter_show', { place, lv: save.level, left: Math.round(starterTimeLeft() / 60_000) });
}

/** The player owns the pack's look already: they get its coin value instead (panel price, else the built-in one). */
export const starterOwnsLook = () => ownsLook(save.owned, STARTER.look);
export function starterLookCoins(): number {
  return shopState(save.owned).items.find((i) => i.id === STARTER.look)?.price ?? LOOK_PRICES[STARTER.look];
}
