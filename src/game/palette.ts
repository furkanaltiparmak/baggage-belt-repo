/**
 * Bag colours, by colour index in the level data: red, blue, yellow, green, purple, orange, pink,
 * turquoise. Matching is by colour alone, so the eight are kept far apart (closest pair ΔE2000 ≈ 28;
 * red sits on the crimson side and orange on the amber side, blue is a light azure and purple a
 * deep violet). "Colour-blind mode" in the settings puts each colour's symbol back on bags, carts
 * and barriers (`symbolsOn`).
 *
 * No Phaser here: the HTML side (icons.ts, trailPreview.ts) reads the same colours.
 */
export const COLORS = [0xdc2f45, 0x3592f6, 0xffdd45, 0x43bd4f, 0x9440e2, 0xff8616, 0xffa3d4, 0x26d0e0];
/** Darker edge of each colour. */
export const DARK = [0x8f1a2b, 0x1b5bb0, 0xb38f0f, 0x237a2f, 0x5a2196, 0xb3540a, 0xc0628f, 0x13878f];

const hex = (c: number) => `#${c.toString(16).padStart(6, '0').toUpperCase()}`;
export const BAG_HEX = COLORS.map(hex);
export const BAG_DARK_HEX = DARK.map(hex);

let symbols = false;
/** Colour-blind mode: each colour's symbol is drawn on bags, carts and barriers. */
export const symbolsOn = () => symbols;
export function setSymbols(on: boolean) {
  symbols = on;
}
