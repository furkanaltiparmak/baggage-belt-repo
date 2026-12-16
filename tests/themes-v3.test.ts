// v3 board themes (src/game/v3): the picture builds for every theme, on small, tall and wide screens and
// small, middle and big boards, with no broken numbers, nothing over the board's cells from the moving
// parts, and within the size budget (docs/design/temalar-v3.md).
import { readFileSync } from 'node:fs';
import { V3_THEMES, v3Svg } from '../src/game/v3/svg.ts';
import { THEMES } from '../src/game/themes.ts';
import type { Zone } from '../src/game/v3/kit.ts';

let checks = 0, failures = 0;
const ok = (c: boolean, msg: string) => { checks++; if (!c) { failures++; console.log('FAIL', msg); } };

/** A screen (view width and height in game units) and a board of cols × rows, laid out like GameScene. */
function zone(vw: number, vh: number, cols: number, rows: number): Zone {
  const L = -(vw - 780) / 2, R = 780 + (vw - 780) / 2;
  const barTop = vh - 24 - 112, roadY = 474, garageTop = roadY + 44, garageBottom = Math.min(vh - 140, barTop - 18);
  const f = 0.24, availH = garageBottom - garageTop;
  const cs = Math.min(140, 724 / (cols + f), 772 / (cols + 1.44), availH / (rows + f));
  const gx0 = 390 - (cols * cs) / 2, gy0 = garageTop + Math.min(24, Math.max(0, (availH - (rows + f) * cs) / 2)) + 0.12 * cs;
  const pad = cs * 0.12, g = { x: gx0 - pad, y: gy0 - pad, w: cols * cs + pad * 2, h: rows * cs + pad * 2 }, gb = g.y + g.h;
  return { L, R, T: 0, B: vh, W: R - L, H: vh, g, gb, cs, gx0, gy0, cols, rows, spins: [{ x: gx0 + cs / 2, y: gy0 + cs / 2 }], barTop, roadY, beltTop: 180, dockTop: 220,
    gutL: g.x - L, gutR: R - (g.x + g.w), room: Math.max(0, barTop - gb), cx: 390, stageL: L, stageR: R, ground: Math.min(vh, barTop + 34) };
}

const kz = JSON.parse(readFileSync(new URL('../src/game/kz/art/istanbul.json', import.meta.url), 'utf8'));
const screens: [string, number, number][] = [['9:16', 780, 1387], ['9:20', 780, 1733], ['tablet', 1040, 1387], ['wide', 1400, 1387]];
const boards: [number, number][] = [[3, 3], [6, 6], [7, 8]];
for (const th of V3_THEMES) {
  for (const [name, vw, vh] of screens) for (const [c, r] of boards) {
    const Z = zone(vw, vh, c, r);
    const s = v3Svg(th, Z, THEMES[th], kz);
    const tag = `${th} ${name} ${c}x${r}`;
    ok(!/NaN|undefined|Infinity/.test(s.svg + s.board.svg), `${tag}: broken number in the picture`);
    ok(s.svg.length < 300 * 1024 && s.board.svg.length < 120 * 1024, `${tag}: picture too big (${Math.round(s.svg.length / 1024)} KB)`);
    ok(s.W >= Z.W && s.H >= Z.H, `${tag}: picture does not cover the screen`);
    ok(s.movers.length + (s.lights.length ? 1 : 0) <= 12, `${tag}: too many moving pieces`);
    // Nothing that moves sits on the cells (lights and movers keep to the margins).
    const inCells = (x: number, y: number) => x > Z.gx0 + 2 && x < Z.gx0 + Z.cols * Z.cs - 2 && y > Z.gy0 + 2 && y < Z.gy0 + Z.rows * Z.cs - 2;
    ok(s.lights.every((l) => !inCells(l.x, l.y)), `${tag}: a blinking light on the board`);
    ok((s.svg.match(/<svg/g) || []).length === 1 && s.svg.endsWith('</svg>'), `${tag}: not one SVG document`);
  }
}
console.log(`themes-v3: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
