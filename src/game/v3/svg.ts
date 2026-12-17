// The v3 themes (the designer's code in nt/, imported by scripts/v3-import.mjs) and the pictures they make
// for one screen and one board: the wallpaper, the board (a picture of its own, drawn over the wallpaper's
// moving parts) and the moving pieces cut out of both. No Phaser here: tests and scripts use it too.
import type { Palette, ThemeId } from '../themes.ts';
import { DECOR_ART } from '../decorArt.ts';
import { DECOR_ART2 } from '../decorArt2.ts';
import { NT_KIT } from './nt/kit.ts';
import { NT3_THEMES } from './nt/themes.ts';
import { splitSmil, type Piece } from './smil.ts';
import { cells, type Zone } from './zone.ts';

export interface V3Spec {
  base?: number; kzUpper?: boolean; roadAlpha?: number; hideContainers?: boolean; hideParticles?: boolean; keep?: string[];
  draw(K: unknown, Z: Zone, pal: Palette, s: unknown): string;
  boardFn(K: unknown, Z: Zone, s: unknown, C: ReturnType<typeof cells>): string;
  over?(K: unknown, Z: Zone, pal: Palette, s: unknown): string;
  road?(g: unknown, y: number, L: number, R: number): void;
}

const THEMES = NT3_THEMES as Record<string, V3Spec>;
/** Themes drawn the new way (the rest keep their 1.1 / 1.2.0 look until their design comes). */
export const V3_THEMES = Object.keys(THEMES) as ThemeId[];
export const isV3 = (t: ThemeId) => !!THEMES[t];
export const v3Spec = (t: ThemeId) => THEMES[t];

const ART = { ...DECOR_ART, ...DECOR_ART2 };
const hex = (n: number) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);

export interface KzArt { defs: string; clip?: string; upper: string; geo: { dtop: number } }

export interface V3Picture {
  /** Wallpaper SVG over the whole screen (x from L, W wide, H high). */
  wall: string; L: number; W: number; H: number;
  /** Board SVG and the box it covers. */
  board: string; box: [number, number, number, number];
  /** Every gradient, filter and clip the pieces may use (the kit's and the theme's inline ones). */
  defs: string;
  /** Moving pieces: behind the board (layer 0) or over it (layer 1). */
  pieces: (Piece & { layer: 0 | 1 })[];
  base: number;
}

export function v3Picture(theme: ThemeId, Z: Zone, pal: Palette, kzArt?: KzArt): V3Picture {
  const spec = THEMES[theme];
  const K = (NT_KIT as (...a: unknown[]) => { defs(): string; grain(op?: number): string })(Z, ART, hex, pal);
  // Film grain as a 128-unit noise tile repeated: the kit's full-screen noise filter was most of the time
  // the wallpaper took to draw on a phone, and the grain looks the same.
  let grains = 0;
  K.grain = (op = 0.06) => {
    const f = `ntgf${++grains}`, p = `ntgp${grains}`;
    return `<defs><filter id="${f}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/></filter>`
      + `<pattern id="${p}" width="128" height="128" patternUnits="userSpaceOnUse"><rect width="128" height="128" filter="url(#${f})"/></pattern></defs>`
      + `<rect x="${Z.L}" y="${Z.T}" width="${Z.W}" height="${Z.H}" fill="url(#${p})" opacity="${op}" style="mix-blend-mode:overlay"/>`;
  };
  const s = { themeId: theme, pal, lvl: { cols: Z.cols, rows: Z.rows } };
  let body = spec.draw(K, Z, pal, s);
  let kzDefs = '';
  if (spec.kzUpper && kzArt) {
    kzDefs = kzArt.defs + (kzArt.clip || '');
    body = body.replace('<!--UPPER-->', `<g transform="translate(0 ${Math.round(Z.dockTop - kzArt.geo.dtop)})">${kzArt.upper}</g>`);
  }
  const boardBody = spec.boardFn(K, Z, s, cells(Z)) + (spec.over ? spec.over(K, Z, pal, s) : '');
  // Gradients, filters and clips the theme writes inline, next to what uses them: the moving pieces need
  // them too once they are cut out into the atlas.
  const inline = (body + boardBody).match(/<(linearGradient|radialGradient|filter|pattern|clipPath|mask)\b[\s\S]*?<\/\1>/g) ?? [];
  const defs = K.defs() + kzDefs;
  const pieceDefs = defs + inline.join('');
  const w = splitSmil(body), b = splitSmil(boardBody);
  const L = Math.floor(Z.L), W = Math.ceil(Z.R) - L, H = Math.ceil(Z.H);
  // The board's own picture reaches a little beyond the frame (its ornaments: snow, icicles, lashings).
  const P = Math.ceil(Math.max(60, Z.cs * 0.5));
  const box: [number, number, number, number] = [Math.floor(Z.g.x - P), Math.floor(Z.g.y - P), Math.ceil(Z.g.w + P * 2), Math.ceil(Z.g.h + P * 2)];
  const doc = (vb: string, ww: number, hh: number, inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${ww}" height="${hh}" viewBox="${vb}"><defs>${defs}</defs>${inner}</svg>`;
  return {
    wall: doc(`${L} 0 ${W} ${H}`, W, H, w.still), L, W, H,
    board: doc(box.join(' '), box[2], box[3], b.still), box,
    defs: pieceDefs,
    pieces: [...w.pieces.map((p) => ({ ...p, layer: 0 as const })), ...b.pieces.map((p) => ({ ...p, layer: 1 as const }))],
    base: spec.base ?? pal.ground,
  };
}
