// v3 board themes (src/game/v3): the picture builds for every theme, on small, tall, wide and landscape screens and
// small, middle and big boards, with no broken numbers, every animation turned into a moving piece, and
// within the size budget (docs/design/temalar-v3.md).
import { readFileSync } from 'node:fs';
import { V3_THEMES, v3Picture } from '../src/game/v3/svg.ts';
import { THEMES } from '../src/game/themes.ts';
import type { Zone } from '../src/game/v3/zone.ts';
import { FADED, isFaded, topLevel } from '../src/game/v3/clip.ts';
import { systems } from '../src/game/v3/smil.ts';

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
    gutL: g.x - L, gutR: R - (g.x + g.w), room: Math.max(0, barTop - gb), cx: 390, stageL: L, stageR: R, ground: Math.min(vh, barTop + 34), pad };
}

const kz = JSON.parse(readFileSync(new URL('../src/game/kz/art/istanbul.json', import.meta.url), 'utf8'));
const screens: [string, number, number][] = [['9:16', 780, 1387], ['9:20', 780, 1733], ['tablet', 1040, 1387], ['wide', 1400, 1387], ['landscape 1280x800', 2701, 1688]];
const boards: [number, number][] = [[3, 3], [6, 6], [7, 8]];
for (const th of V3_THEMES) {
  for (const [name, vw, vh] of screens) for (const [c, r] of boards) {
    const Z = zone(vw, vh, c, r);
    const s = v3Picture(th, Z, THEMES[th], kz);
    const tag = `${th} ${name} ${c}x${r}`;
    const all = s.wall + s.board + s.pieces.map((p) => p.markup).join('');
    ok(!/NaN|undefined|Infinity/.test(all), `${tag}: broken number in the picture`);
    ok(s.wall.length < 400 * 1024 && s.board.length < 160 * 1024, `${tag}: picture too big (${Math.round(s.wall.length / 1024)} + ${Math.round(s.board.length / 1024)} KB)`);
    ok(s.W >= Z.W && s.H >= Z.H, `${tag}: picture does not cover the screen`);
    ok(!/<animate/.test(s.wall + s.board), `${tag}: animation left in the still picture`);
    ok(s.pieces.every((p) => p.anims.length > 0 && !/<animate/.test(p.markup)), `${tag}: a moving piece without its motion`);
    const ids = new Set([...(s.defs + s.pieces.map((p) => p.markup).join('')).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    const missing = [...new Set(s.pieces.flatMap((p) => [...p.markup.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1])).filter((id) => !ids.has(id)))];
    ok(!missing.length, `${tag}: moving pieces use undefined ${missing.slice(0, 3).join(', ')}`);
    // Front pieces (houses, trees, towers) never show through the board: clipped at its rectangle, except
    // the groups the designer fades on purpose to sit behind the cells (opacity <= FADED).
    const g = Z.g;
    const clip = s.wall.match(/<clipPath id="ntOffB"><path clip-rule="evenodd" d="[^"]*M([-\d.]+) ([-\d.]+)h([-\d.]+)v([-\d.]+)h/);
    ok(!!clip && [g.x, g.y, g.w, g.h].every((v, i) => Math.abs(Number(clip[i + 1]) - v) < 0.01), `${tag}: board clip missing or not the board's rectangle`);
    const front = topLevel(s.front);
    ok(front.length > 0, `${tag}: no front pieces (the theme's farOnly / nearOnly split)`);
    const loose = front.filter((el) => !el.startsWith('<g clip-path="url(#ntOffB)">') && !isFaded(el) && !el.startsWith('<!--') && !el.startsWith('<defs'));
    ok(!loose.length, `${tag}: front piece not clipped off the board: ${loose[0]?.slice(0, 80)}`);
    ok(front.filter(isFaded).every((el) => Number(el.match(/opacity="([\d.]+)"/)![1]) <= FADED), `${tag}: faded group too strong`);
    // Motion objects in the scene: twinkle groups count once (one Blitter each, at most 3 per layer).
    const sys = systems(s.pieces);
    const objects = sys.singles.length + sys.groups.length;
    ok(objects <= 80, `${tag}: too many moving objects (${objects})`);
    ok([0, 1].every((l) => sys.groups.filter((g) => g.layer === l).length <= 3), `${tag}: more than 3 twinkle groups in a layer`);
    ok((s.wall.match(/<svg/g) || []).length === 1 && s.wall.endsWith('</svg>'), `${tag}: not one SVG document`);
  }
}
console.log(`themes-v3: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
