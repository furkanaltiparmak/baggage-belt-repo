// The v3 theme registry and the picture as SVG text (no Phaser here: tests and scripts use it too).
import type { Palette, ThemeId } from '../themes.ts';
import { boardSvg } from './board.ts';
import { Kit, type Zone } from './kit.ts';
import type { V3Theme } from './types.ts';
import { snow } from './themes/snow.ts';
import { sunrise } from './themes/sunrise.ts';
import { istanbul } from './themes/istanbul.ts';

export const THEMES: Partial<Record<ThemeId, V3Theme>> = { snow, sunrise, istanbul };

/** Themes drawn the new way (the rest keep their 1.1 / 1.2.0 look until their design comes). */
export const V3_THEMES = Object.keys(THEMES) as ThemeId[];
export const isV3 = (t: ThemeId) => !!THEMES[t];
export const v3Theme = (t: ThemeId) => THEMES[t];

/** The picture as an SVG document (also used by tests and the shop's preview script). */
export function v3Svg(theme: ThemeId, Z: Zone, pal: Palette, kzArt?: { defs: string; clip?: string; upper: string; geo: { dtop: number } }) {
  const spec = THEMES[theme]!;
  const K = new Kit(Z, 'v');
  let body = spec.draw(K, Z, pal);
  if (spec.kzUpper && kzArt) {
    K.def(kzArt.defs + (kzArt.clip || ''));
    body = body.replace('<!--UPPER-->', `<g transform="translate(0 ${Math.round(Z.dockTop - kzArt.geo.dtop)})">${kzArt.upper}</g>`);
  }
  // The board is a picture of its own, above the moving parts (a cloud drifts behind it, seen through it).
  const bb = boardSvg(K, Z, spec.board) + (spec.over ? spec.over(K, Z, pal) : '');
  const L = Math.floor(Z.L), W = Math.ceil(Z.R) - L, H = Math.ceil(Z.H);
  const P = Math.ceil(Z.cs * 0.3) + 16;
  const box: [number, number, number, number] = [Math.floor(Z.g.x - P), Math.floor(Z.g.y - P), Math.ceil(Z.g.w + P * 2), Math.ceil(Z.g.h + P * 2)];
  const defs = K.defs();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${L} 0 ${W} ${H}"><defs>${defs}</defs>${body}</svg>`;
  const board = { box, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${box[2]}" height="${box[3]}" viewBox="${box.join(' ')}"><defs>${defs}</defs>${bb}</svg>` };
  const movers = K.movers.map((m) => ({ ...m, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(m.box[2])}" height="${Math.ceil(m.box[3])}" viewBox="${m.box.join(' ')}"><defs>${defs}</defs>${m.body}</svg>` }));
  return { svg, board, L, W, H, lights: K.lights, movers, spec };
}

