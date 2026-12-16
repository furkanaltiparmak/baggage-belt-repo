// The board of a v3 theme, drawn into the wallpaper picture: a translucent floor (the scene behind shows
// through, more of it as carts leave), cells with their own light fill, the theme's line colour, a small
// ornament where four cells meet, the frame with the theme's corner ornaments, and the turntables.
// Carts, barriers and gates stay on the canvas above it.
import { cellAt, n1, type Kit, type Stop, type Zone } from './kit.ts';

export interface BoardSpec {
  /** Floor opacity (about .6) and its colours (top of the floor a little lighter). */
  alpha?: number; fill: string; fillTop?: string;
  /** Cell fill and its opacity (about .3). */
  cell: string; cellTop?: string; cellAlpha?: number;
  /** Cell outline. */
  line: string; lineAlpha?: number; lineW?: number;
  /** Frame colour, or a top-to-bottom gradient for it; inner fine line. */
  frame: string; frameGrad?: Stop[]; frameW?: number; inner?: string; innerAlpha?: number;
  glow?: boolean; cellGloss?: boolean;
  /** Ornament where four cells meet (x, y is the meeting point). */
  junction?: (x: number, y: number, cs: number) => string;
  /** Ornament at each corner of the frame; sx, sy point into the board. */
  corner?: (x: number, y: number, sx: number, sy: number, cs: number) => string;
  /** Something on the frame's top edge (a snow cap); stays inside the frame's padding. */
  top?: (g: Zone['g'], cs: number) => string;
}

export function boardSvg(K: Kit, Z: Zone, B: BoardSpec) {
  const g = Z.g, cs = Z.cs;
  const a = B.alpha ?? 0.6;
  const fill = B.fill, cell = B.cell, line = B.line;
  const fg = K.lin([[0, B.fillTop || fill, a * 0.92], [1, fill, a]]);
  const ca = B.cellAlpha ?? 0.3;
  const cg = K.lin([[0, B.cellTop || cell, Math.min(1, ca * 1.25)], [1, cell, ca]]);
  // A soft shadow under the board: a few widening rounded rectangles (a blur filter here was slow).
  let o = '';
  for (let i = 4; i >= 1; i--) o += `<rect x="${n1(g.x - i * 2)}" y="${n1(g.y + 6 - i)}" width="${n1(g.w + i * 4)}" height="${n1(g.h + i * 3)}" rx="${24 + i * 2}" fill="#000" opacity=".07"/>`;
  o += `<rect x="${n1(g.x)}" y="${n1(g.y)}" width="${n1(g.w)}" height="${n1(g.h)}" rx="24" fill="${fg}"/>`;
  const ins = 3, r = n1(cs * 0.14), w = n1(cs - ins * 2);
  let cells = '', gloss = '';
  for (let yy = 0; yy < Z.rows; yy++) for (let xx = 0; xx < Z.cols; xx++) {
    const p = cellAt(Z, xx, yy);
    const x0 = n1(p.x - cs / 2 + ins), y0 = n1(p.y - cs / 2 + ins);
    cells += `<rect x="${x0}" y="${y0}" width="${w}" height="${w}" rx="${r}"/>`;
    if (B.cellGloss !== false) gloss += `M${n1(x0 + r)} ${n1(y0 + 1.2)}H${n1(x0 + w - r)}`;
  }
  o += `<g fill="${cg}" stroke="${line}" stroke-opacity="${B.lineAlpha ?? 0.8}" stroke-width="${B.lineW ?? 1.6}">${cells}</g>`;
  if (gloss) o += `<path d="${gloss}" stroke="#fff" stroke-opacity=".10" stroke-width="1.2"/>`;
  if (B.junction) {
    for (let yy = 1; yy < Z.rows; yy++) for (let xx = 1; xx < Z.cols; xx++) {
      const p = cellAt(Z, xx, yy);
      o += B.junction(n1(p.x - cs / 2), n1(p.y - cs / 2), cs);
    }
  }
  // Turntables (in the old garage drawing too): a disc with two curved arrows.
  for (const p of Z.spins) {
    const R = cs * 0.43, pt = (t: number) => `${n1(p.x + R * Math.cos(t))} ${n1(p.y + R * Math.sin(t))}`;
    o += `<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="${n1(cs * 0.47)}" fill="#2b3446"/>`;
    o += `<path d="M${pt(-2.6)} A${n1(R)} ${n1(R)} 0 0 1 ${pt(-0.6)} M${pt(0.55)} A${n1(R)} ${n1(R)} 0 0 1 ${pt(2.55)}" stroke="#ffc72c" stroke-width="4" fill="none" opacity=".9"/>`;
    const tri = (pts: number[]) => `<path d="M${n1(pts[0])} ${n1(pts[1])}L${n1(pts[2])} ${n1(pts[3])}L${n1(pts[4])} ${n1(pts[5])}Z" fill="#ffc72c"/>`;
    o += tri([p.x + cs * 0.38, p.y - cs * 0.3, p.x + cs * 0.48, p.y - cs * 0.12, p.x + cs * 0.28, p.y - cs * 0.14]);
    o += tri([p.x - cs * 0.38, p.y + cs * 0.3, p.x - cs * 0.48, p.y + cs * 0.12, p.x - cs * 0.28, p.y + cs * 0.14]);
  }
  // Frame: soft outer glow, main line, fine inner line, corner ornaments.
  const fr = B.frame;
  if (B.glow !== false) o += `<rect x="${n1(g.x - 2)}" y="${n1(g.y - 2)}" width="${n1(g.w + 4)}" height="${n1(g.h + 4)}" rx="26" fill="none" stroke="${fr}" stroke-width="9" opacity=".16"/>`;
  o += `<rect x="${n1(g.x - 2)}" y="${n1(g.y - 2)}" width="${n1(g.w + 4)}" height="${n1(g.h + 4)}" rx="26" fill="none" stroke="${B.frameGrad ? K.lin(B.frameGrad) : fr}" stroke-width="${B.frameW ?? 3.5}"/>`;
  o += `<rect x="${n1(g.x + 5)}" y="${n1(g.y + 5)}" width="${n1(g.w - 10)}" height="${n1(g.h - 10)}" rx="20" fill="none" stroke="${B.inner || '#ffffff'}" stroke-opacity="${B.innerAlpha ?? 0.2}" stroke-width="1.1"/>`;
  if (B.corner) for (const [x, y, sx, sy] of [[g.x, g.y, 1, 1], [g.x + g.w, g.y, -1, 1], [g.x, g.y + g.h, 1, -1], [g.x + g.w, g.y + g.h, -1, -1]]) o += B.corner(n1(x), n1(y), sx, sy, cs);
  if (B.top) o += B.top(g, cs);
  return o;
}
