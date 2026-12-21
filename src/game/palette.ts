/**
 * Bag colours, by colour index in the level data: red, blue, yellow, green, purple, orange, pink,
 * turquoise. Matching is by colour alone, so the eight are kept far apart (closest pair ΔE2000 ≈ 28;
 * red sits on the crimson side and orange on the amber side, blue is a light azure and purple a
 * deep violet). "Colour-blind mode" in the settings puts each colour's symbol back on bags, carts
 * and barriers (`symbolsOn`).
 *
 * No Phaser here: the HTML side (icons.ts, trailPreview.ts) reads the same colours.
 */
export const COLORS = [0xe8213a, 0x1677ff, 0xffcc00, 0x14c24a, 0x8f36e8, 0xff7300, 0xff3fa4, 0x00c2d6];
/** Darker edge of each colour. */
export const DARK = [0x8b1322, 0x0d4799, 0x997a00, 0x0c742c, 0x55208b, 0x994500, 0x992562, 0x007480];

const hex = (c: number) => `#${c.toString(16).padStart(6, '0').toUpperCase()}`;
export const BAG_HEX = COLORS.map(hex);
export const BAG_DARK_HEX = DARK.map(hex);

/** Colour names for the CSS variables below, in the same order as COLORS. */
export const COLOR_NAMES = ['red', 'blue', 'yellow', 'green', 'purple', 'orange', 'pink', 'cyan'] as const;

/** a·(1 − k) + b·k per channel. */
const mix = (a: number, b: number, k: number) => {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};

/**
 * The bag colours as CSS variables, so the HTML screens use the very same tones (one source: change
 * COLORS or DARK and the screens follow). For each colour: --c-<name> (COLORS), --c-<name>-l (a quarter
 * towards white), --c-<name>-m (half way to its dark edge), --c-<name>-d (DARK) and --c-<name>-dd (DARK a
 * quarter towards black). main.ts sets them on :root at start.
 */
export function paletteVars(): Record<string, string> {
  const out: Record<string, string> = {};
  COLOR_NAMES.forEach((n, i) => {
    out[`--c-${n}`] = hex(COLORS[i]);
    out[`--c-${n}-l`] = hex(mix(COLORS[i], 0xffffff, 0.25));
    out[`--c-${n}-m`] = hex(mix(COLORS[i], DARK[i], 0.5));
    out[`--c-${n}-d`] = hex(DARK[i]);
    out[`--c-${n}-dd`] = hex(mix(DARK[i], 0x000000, 0.25));
  });
  return out;
}

let symbols = false;
/** Colour-blind mode: each colour's symbol is drawn on bags, carts and barriers. */
export const symbolsOn = () => symbols;
export function setSymbols(on: boolean) {
  symbols = on;
}
