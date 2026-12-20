// The game's vehicles, bags and covers, drawn through a small "pen" so the same code makes the Phaser
// textures (textures.ts: a Phaser Graphics is a pen as it is) and the shop's previews (ui/lookArt.ts: a
// 2D canvas pen). No Phaser here. Sizes are in a 64 × 64 sketch (long vehicles 64 × 128) drawn at
// K px per unit; the front points up.
//
// 1.3.0 looks (core/cosmetics.ts): a vehicle look changes the body's shape and trim, a bag pattern
// the case's surface, never the colour, the headlights or the colour-blind badge (same place in
// every look). No faces anywhere.
import type { BagId, CarId } from '../core/cosmetics.ts';
import { COLORS, DARK } from './palette.ts';

export interface Pt { x: number; y: number }
type Radius = number | { tl: number; tr: number; bl: number; br: number };
/** What the drawings use of Phaser's Graphics (and the canvas pen copies). */
export interface Pen {
  fillStyle(color: number, alpha?: number): unknown;
  lineStyle(width: number, color: number, alpha?: number): unknown;
  fillRect(x: number, y: number, w: number, h: number): unknown;
  fillRoundedRect(x: number, y: number, w: number, h: number, r?: Radius): unknown;
  strokeRoundedRect(x: number, y: number, w: number, h: number, r?: Radius): unknown;
  fillCircle(x: number, y: number, r: number): unknown;
  strokeCircle(x: number, y: number, r: number): unknown;
  fillEllipse(x: number, y: number, w: number, h: number): unknown;
  fillTriangle(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): unknown;
  fillPoints(points: Pt[], closeShape?: boolean): unknown;
  lineBetween(x1: number, y1: number, x2: number, y2: number): unknown;
}

export const K = 2;
/** Bag texture: 80 × 80. */
export const BAG_W = 80, BAG_H = 80;
export const CART_W = 128, CART_H = 128;
export const LONG_W = 128, LONG_H = 256;

export function shade(c: number, f: number): number {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const m = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return (m(r) << 16) | (m(g) << 8) | m(b);
}

/** Symbol colour on each bag (colour-blind mode): dark on the light colours, white on the others. */
const SYM_FILL = [0xffffff, 0xffffff, 0x111318, 0xffffff, 0xffffff, 0x111318, 0x111318, 0x111318];
export const symFill = (i: number) => SYM_FILL[i % 8];

const P = (x: number, y: number): Pt => ({ x, y });
function star(g: Pen, x: number, y: number, r: number) {
  const pts: Pt[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(P(x + Math.cos(a) * rr, y + Math.sin(a) * rr));
  }
  g.fillPoints(pts, true);
}

/**
 * The symbol of colour `i` centred at x,y with radius r in the current fill colour: red circle, blue
 * square, yellow triangle, green plus, purple diamond, orange hexagon, pink heart, turquoise star.
 */
export function symbol(g: Pen, i: number, x: number, y: number, r: number) {
  switch (i % 8) {
    case 0: g.fillCircle(x, y, r); break;
    case 1: g.fillRect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); break;
    case 2: g.fillTriangle(x, y - r * 1.05, x + r * 1.05, y + r * 0.8, x - r * 1.05, y + r * 0.8); break;
    case 3: g.fillRect(x - r, y - r * 0.36, r * 2, r * 0.72); g.fillRect(x - r * 0.36, y - r, r * 0.72, r * 2); break;
    case 4: g.fillPoints([P(x, y - r * 1.15), P(x + r * 1.05, y), P(x, y + r * 1.15), P(x - r * 1.05, y)], true); break;
    case 5: {
      const pts: Pt[] = [];
      for (let k = 0; k < 6; k++) pts.push(P(x + Math.cos(((k + 0.5) * Math.PI) / 3) * r, y + Math.sin(((k + 0.5) * Math.PI) / 3) * r));
      g.fillPoints(pts, true);
      break;
    }
    case 6:
      g.fillCircle(x - r * 0.48, y - r * 0.25, r * 0.55);
      g.fillCircle(x + r * 0.48, y - r * 0.25, r * 0.55);
      g.fillTriangle(x - r * 1.0, y - r * 0.05, x + r * 1.0, y - r * 0.05, x, y + r * 0.95);
      break;
    case 7: star(g, x, y, r * 1.2); break;
  }
}

export interface Seat { x: number; y: number; w: number; h: number }
const seat = (x: number, y: number, w: number, h: number): Seat => ({ x: (x + w / 2 - 32) * 2, y: (y + h / 2 - 32) * 2, w: w * 2, h: h * 2 });
const seatL = (x: number, y: number, w: number, h: number): Seat => ({ x: (x + w / 2 - 32) * 2, y: (y + h / 2 - 64) * 2, w: w * 2, h: h * 2 });
/** Seat slots in texture-local coordinates (centre = 0,0, front pointing up), with their size. */
export const SEATS = [26.5, 35.6, 44.7].map((y) => seat(17, y, 30, 7.6));
export const SEATS_MINI = [31.5, 41].map((y) => seat(19.5, y, 25, 7.5));
export const SEATS_VAN = [[14.5, 26.5], [33, 26.5], [14.5, 40.5], [33, 40.5]].map(([x, y]) => seat(x, y, 16.5, 12));
export const SEATS_LONG = [28, 57.5, 87].flatMap((y) => [seatL(16.5, y, 14.5, 27), seatL(33, y, 14.5, 27)]);
export const SEATS_TRAILER = [15, 29, 43].map((y) => seat(17, y, 30, 12));

const GLASS = 0x1b2236, BED = 0x121826, SLOT = 0x283044, LAMP = 0xfff3c4, SHADOW = 0x03050b;
const TYRE = 0x2a2f3d, HUB = 0x6f788c, BEACON = 0xffb52e;
const CREAM = 0xf4ecd8, CHROME = 0xd6dce6, GOLD = 0xf2c94c, GOLD_D = 0xa8801c;
export const GREY = 0x8a94a6, GREY_D = 0x5b6578;

/** Filled rounded rect in sketch units. */
const rr = (g: Pen, x: number, y: number, w: number, h: number, r: number) => g.fillRoundedRect(x * K, y * K, w * K, h * K, Math.max(0, Math.min(r, w / 2, h / 2)) * K);
const circ = (g: Pen, x: number, y: number, r: number) => g.fillCircle(x * K, y * K, r * K);

/** A soft shadow all round (no offset, so it reads the same whichever way a vehicle points). */
function softShadow(g: Pen, x: number, y: number, w: number, h: number, r: number) {
  for (const [s, a] of [[3.4, 0.07], [2.4, 0.09], [1.4, 0.12], [0.5, 0.16]]) {
    g.fillStyle(SHADOW, a);
    rr(g, x - s, y - s + 0.8, w + 2 * s, h + 2 * s, r + s);
  }
}

// ---------------------------------------------------------------- bags

/**
 * A suitcase (side view): soft shadow, little wheels, a handle, a darker bottom edge, a light top and
 * its look's surface (two straps on the standard one). Colour-blind mode: the colour's symbol in the
 * middle (on a plain disc of the bag's colour when the bag has a pattern).
 */
export function drawBag(g: Pen, i: number, look: BagId | '', syms: boolean) {
  const c = COLORS[i], d = DARK[i];
  const metal = look === 'bag-metal';
  g.fillStyle(SHADOW, 0.16); g.fillEllipse(20 * K, 36.6 * K, 34 * K, 6 * K);
  g.fillStyle(SHADOW, 0.22); g.fillEllipse(20 * K, 36.4 * K, 27 * K, 3.6 * K);
  g.fillStyle(TYRE, 1); circ(g, 10.5, 35.6, 1.9); circ(g, 29.5, 35.6, 1.9);
  // Handle: chrome on the metal case, the colour's dark tone on the others.
  g.lineStyle(2.6 * K, metal ? CHROME : d, 1);
  g.strokeRoundedRect(15 * K, 5 * K, 10 * K, 10 * K, 3.5 * K);
  g.fillStyle(d, 1); rr(g, 5.5, 10, 29, 25.5, look === 'bag-metal' ? 5 : 7);
  g.fillStyle(c, 1); rr(g, 6.6, 10.9, 26.8, 22.4, look === 'bag-metal' ? 4.2 : 6.2);
  // The case's face, inside x 6.6…33.4, y 10.9…33.3.
  const X0 = 6.6, X1 = 33.4, Y0 = 10.9, Y1 = 33.3;
  const light = shade(c, 0.28), deep = shade(c, -0.22);
  switch (look) {
    case 'bag-leather':
      // Fine stitching all round, two straps and cream corners.
      g.fillStyle(light, 0.9);
      for (let x = X0 + 2.4; x < X1 - 2.4; x += 2.2) { rr(g, x, Y0 + 1.3, 1.1, 0.5, 0.2); rr(g, x, Y1 - 1.8, 1.1, 0.5, 0.2); }
      for (let y = Y0 + 2.6; y < Y1 - 2.4; y += 2.2) { rr(g, X0 + 1.2, y, 0.5, 1.1, 0.2); rr(g, X1 - 1.7, y, 0.5, 1.1, 0.2); }
      g.fillStyle(d, 1); rr(g, 12.2, Y0 - 0.6, 2.6, 23.6, 0.8); rr(g, 25.2, Y0 - 0.6, 2.6, 23.6, 0.8);
      g.fillStyle(CREAM, 1); rr(g, 12.6, 21, 1.8, 1.8, 0.4); rr(g, 25.6, 21, 1.8, 1.8, 0.4);
      for (const [x, y] of [[X0 + 0.4, Y0 + 0.4], [X1 - 2.8, Y0 + 0.4], [X0 + 0.4, Y1 - 2.8], [X1 - 2.8, Y1 - 2.8]]) { g.fillStyle(CREAM, 0.95); rr(g, x, y, 2.4, 2.4, 0.9); }
      break;
    case 'bag-plaid':
      g.fillStyle(deep, 0.55);
      for (const x of [11, 20, 29]) rr(g, x - 1, Y0, 2, Y1 - Y0, 0);
      for (const y of [15.5, 24.5]) rr(g, X0, y - 1, X1 - X0, 2, 0);
      g.fillStyle(light, 0.7);
      for (const x of [15.5, 24.5]) rr(g, x - 0.35, Y0, 0.7, Y1 - Y0, 0);
      for (const y of [20, 29]) rr(g, X0, y - 0.35, X1 - X0, 0.7, 0);
      break;
    case 'bag-sticker':
      g.fillStyle(shade(c, 0.14), 1); rr(g, 8.4, 12, 23.2, 10, 4.6);
      g.fillStyle(CREAM, 1); rr(g, 9, 13.4, 9, 4.6, 1.2);
      g.fillStyle(d, 0.7); rr(g, 10.2, 14.8, 6.4, 0.8, 0.3); rr(g, 10.2, 16.2, 4.2, 0.8, 0.3);
      g.fillStyle(0xffffff, 1); star(g, 26.5 * K, 15.8 * K, 3 * K);
      g.fillStyle(0xffffff, 1); rr(g, 9.4, 24.6, 7, 4.4, 1.4);
      g.fillStyle(CREAM, 1); circ(g, 26.5, 27, 3.4);
      g.fillStyle(d, 1); circ(g, 26.5, 27, 1.9);
      g.fillStyle(CREAM, 1); circ(g, 26.5, 27, 1);
      break;
    case 'bag-metal':
      for (let y = Y0 + 2.4; y < Y1 - 1; y += 2.6) {
        g.fillStyle(deep, 0.6); rr(g, X0 + 1, y, X1 - X0 - 2, 0.8, 0.4);
        g.fillStyle(light, 0.55); rr(g, X0 + 1, y + 0.8, X1 - X0 - 2, 0.5, 0.25);
      }
      g.fillStyle(CHROME, 1);
      for (const [x, y] of [[X0 + 1.6, Y0 + 1.4], [X1 - 1.6, Y0 + 1.4], [X0 + 1.6, Y1 - 1.4], [X1 - 1.6, Y1 - 1.4]]) circ(g, x, y, 0.8);
      break;
    case 'bag-straw':
      for (let y = Y0 + 1.4, row = 0; y < Y1 - 1.2; y += 2.2, row++)
        for (let x = X0 + 1.4 + (row % 2) * 1.6; x < X1 - 2.2; x += 3.2) {
          g.fillStyle(row % 2 ? deep : light, 0.55); rr(g, x, y, 2.2, 1.3, 0.6);
        }
      g.lineStyle(1.3 * K, shade(d, -0.15), 1); g.strokeRoundedRect(X0 * K, Y0 * K, (X1 - X0) * K, (Y1 - Y0) * K, 6 * K);
      break;
    case 'bag-dots':
      g.fillStyle(shade(c, 0.14), 1); rr(g, 8.4, 12, 23.2, 10, 4.6);
      g.fillStyle(0xffffff, 0.92);
      for (let row = 0; row < 4; row++)
        for (let col = 0; col < 5; col++) {
          const x = X0 + 3.2 + col * 5.1 + (row % 2) * 2.5, y = Y0 + 3 + row * 5.4;
          if (x < X1 - 2) circ(g, x, y, 1.05);
        }
      break;
    default:
      g.fillStyle(shade(c, 0.14), 1); rr(g, 8.4, 12, 23.2, 10, 4.6);
      if (!syms) { g.fillStyle(d, 0.45); rr(g, 12.6, 13, 2.3, 19, 1.15); rr(g, 25.1, 13, 2.3, 19, 1.15); }
  }
  g.fillStyle(0xffffff, look === 'bag-metal' ? 0.4 : 0.3); rr(g, 9, 12.4, 22, 3.4, 1.7);
  if (syms) {
    if (look) { g.fillStyle(d, 1); circ(g, 20, 22.6, 8.4); g.fillStyle(c, 1); circ(g, 20, 22.6, 7.4); }
    g.fillStyle(SYM_FILL[i], 1);
    symbol(g, i, 20 * K, 22.6 * K, 6.2 * K);
  }
}

// ---------------------------------------------------------------- vehicles

export type VehicleKind = 'mini' | 'cart' | 'van' | 'trailer' | 'long';
export const VEHICLE_KINDS: VehicleKind[] = ['mini', 'cart', 'van', 'trailer', 'long'];
/** The kind's body box in sketch units (x, y, w, h, corner), its axles, and where the cab's roof marks sit. */
interface Geo { x: number; y: number; w: number; h: number; r: number; axles: number[]; roofY: number; badgeY: number; badgeR: number; bed: [number, number, number, number]; cab: boolean }
const GEO: Record<VehicleKind, Geo> = {
  mini: { x: 13, y: 11, w: 38, h: 43, r: 11, axles: [20, 46], roofY: 25.8, badgeY: 20, badgeR: 5.2, bed: [17, 29, 30, 22], cab: true },
  cart: { x: 10, y: 5, w: 44, h: 52, r: 11, axles: [17, 47], roofY: 20.3, badgeY: 14.5, badgeR: 5.6, bed: [14, 24, 36, 30], cab: true },
  van: { x: 8, y: 5, w: 48, h: 52, r: 11, axles: [17, 47], roofY: 20.3, badgeY: 14.5, badgeR: 5.6, bed: [12, 24, 40, 30], cab: true },
  trailer: { x: 10, y: 9, w: 44, h: 50, r: 10, axles: [20, 48], roofY: 0, badgeY: 0, badgeR: 0, bed: [14, 12, 36, 44], cab: false },
  long: { x: 10, y: 5, w: 44, h: 116, r: 12, axles: [17, 62, 108], roofY: 20.8, badgeY: 14.5, badgeR: 5.6, bed: [14, 25, 36, 92], cab: true },
};
const SEATS_OF: Record<VehicleKind, Seat[]> = { mini: SEATS_MINI, cart: SEATS, van: SEATS_VAN, trailer: SEATS_TRAILER, long: SEATS_LONG };
export const seatsOf = (kind: VehicleKind) => SEATS_OF[kind];

/**
 * A vehicle (top view, front up): soft shadow, wheels at the sides, a body with a darker rim, a
 * windscreen and headlights, an amber beacon on the roof (or, in colour-blind mode, a badge with the
 * colour's symbol), and a dark bed with seat slots. `color` null: the grey "?" vehicle.
 */
export function drawVehicle(g: Pen, kind: VehicleKind, color: number | null, look: CarId | '', syms: boolean) {
  const G = GEO[kind];
  const c = color === null ? GREY : COLORS[color];
  const d = color === null ? GREY_D : DARK[color];
  const { x, y, w, h } = G;
  // Corner radius and wheels by look.
  const r = look === 'car-toy' ? G.r + 4 : look === 'car-cargo' ? 5 : look === 'car-vip' ? G.r + 1 : G.r;
  if (kind === 'trailer') {
    g.fillStyle(0x5b6478, 1); rr(g, 29, 0, 6, 12, 2.5);
    g.fillStyle(0x8a93a6, 1); circ(g, 32, 2.2, 3);
  }
  softShadow(g, x - 1.6, y, w + 3.2, h, r);
  // Spare tyre at the back (off-road), under the body's edge.
  if (look === 'car-offroad' && kind !== 'trailer') {
    g.fillStyle(TYRE, 1); circ(g, 32, y + h + 1.6, 5);
    g.fillStyle(HUB, 1); circ(g, 32, y + h + 1.6, 2.2);
  }
  for (const ay of G.axles) for (const wx of [x + 0.7, x + w - 0.7]) wheel(g, wx, ay, look);
  // Round fenders over the wheels (old model), in the body's colour.
  if (look === 'car-old') for (const ay of G.axles) for (const wx of [x + 0.4, x + w - 0.4]) {
    g.fillStyle(d, 1); g.fillEllipse(wx * K, ay * K, 9 * K, 12.5 * K);
    g.fillStyle(c, 1); g.fillEllipse(wx * K, (ay - 0.4) * K, 7.4 * K, 11 * K);
    g.fillStyle(0xffffff, 0.25); g.fillEllipse((wx - 0.8) * K, (ay - 2.4) * K, 2.6 * K, 4 * K);
  }
  // Darker rim, thicker at the back, so the body looks raised.
  if (look === 'car-vip') { g.fillStyle(GOLD_D, 1); rr(g, x - 1.2, y - 1.2, w + 2.4, h + 2.4, r + 1.2); g.fillStyle(GOLD, 1); rr(g, x - 0.6, y - 0.6, w + 1.2, h + 1.6, r + 0.6); }
  g.fillStyle(d, 1); rr(g, x, y, w, h, r);
  g.fillStyle(c, 1); rr(g, x + 1.2, y + 1, w - 2.4, h - 3, r - 1);
  g.fillStyle(shade(c, look === 'car-toy' ? 0.16 : 0.05), 1); rr(g, x + 2.6, y + 2, w - 5.2, h - 6.5, r - 2.4);
  if (look === 'car-toy') { g.fillStyle(0xffffff, 0.35); rr(g, x + 4, y + 2.6, w * 0.3, 3, 1.5); }
  // Retro minibus: a cream front, the colour behind it.
  if (look === 'car-van' && G.cab) {
    g.fillStyle(CREAM, 1); rr(g, x + 1.2, y + 1, w - 2.4, 13.5, r - 1);
    g.fillStyle(shade(CREAM, -0.12), 1); rr(g, x + 1.2, y + 12.5, w - 2.4, 1.6, 0.6);
    g.fillStyle(CHROME, 0.85); rr(g, x + 2.2, y + 15, 1, h - 20, 0.5); rr(g, x + w - 3.2, y + 15, 1, h - 20, 0.5);
  }
  // Race car: two white stripes front to back.
  if (look === 'car-race') { g.fillStyle(0xffffff, 0.92); rr(g, 28.6, y + 1, 2.2, h - 3, 0.6); rr(g, 33.2, y + 1, 2.2, h - 3, 0.6); }
  if (G.cab) cab(g, G, c, d, color, look, syms);
  bed(g, ...G.bed, look);
  slots(g, SEATS_OF[kind], kind === 'long' ? 128 : 64);
  if (kind === 'long') { g.fillStyle(d, 1); rr(g, 10, 62, 44, 2, 1); }
  // Rear trim.
  const back = y + h;
  if (look === 'car-race' && kind !== 'trailer') { g.fillStyle(0x161a24, 1); rr(g, x + 2, back - 1.2, w - 4, 3.2, 1.2); g.fillStyle(c, 1); rr(g, x + 4, back - 0.6, w - 8, 1.2, 0.6); }
  if (look === 'car-toy' && kind !== 'trailer') { g.fillStyle(0xffffff, 1); rr(g, x + 3, back - 2, w - 6, 3, 1.5); }
}

function wheel(g: Pen, cx: number, cy: number, look: CarId | '') {
  if (look === 'car-toy') {
    g.fillStyle(0xf4f1e8, 1); circ(g, cx, cy, 5.4);
    g.fillStyle(0xb7bfcc, 1); circ(g, cx, cy, 2.6);
    return;
  }
  const wide = look === 'car-offroad' ? 1.8 : 0;
  g.fillStyle(TYRE, 1); rr(g, cx - 2.9 - wide / 2, cy - 5 - wide / 2, 5.8 + wide, 10 + wide, 2.6);
  if (look === 'car-offroad') { g.fillStyle(0x161a24, 1); for (let k = -4; k <= 4; k += 2.6) rr(g, cx - 3.6, cy + k - 0.5, 7.2, 1, 0.4); }
  else { g.fillStyle(look === 'car-vip' ? GOLD : HUB, 1); rr(g, cx - 1.1, cy - 3.2, 2.2, 6.4, 1.1); }
}

function cab(g: Pen, G: Geo, c: number, d: number, color: number | null, look: CarId | '', syms: boolean) {
  const { x, y, w } = G;
  const lamp = look === 'car-vip' ? 0xffe08a : LAMP;
  // Windscreen: split in two on the old model; with a streak of light.
  g.fillStyle(GLASS, 1);
  if (look === 'car-old') { rr(g, x + 4.5, y + 3.2, (w - 10) / 2, 8.6, 3.4); rr(g, x + w / 2 + 0.5, y + 3.2, (w - 10) / 2, 8.6, 3.4); }
  else if (look === 'car-van') rr(g, x + 3.6, y + 3, w - 7.2, 6.6, 3.3);
  else rr(g, x + 4.5, y + 3.2, w - 9, 8.6, look === 'car-cargo' ? 1.6 : 3.8);
  g.fillStyle(0xbfd6ff, 0.22); rr(g, x + 6.4, y + 4.4, (w - 13) * 0.55, 1.9, 0.95);
  // Cargo: a separate square cab (a dark seam behind it), side mirrors and a light bar on the roof.
  if (look === 'car-cargo') {
    g.fillStyle(d, 1); rr(g, x + 0.6, y + 15.4, w - 1.2, 2.2, 0.6);
    g.fillStyle(0x161a24, 1); rr(g, x - 3.2, y + 6, 3, 4, 1); rr(g, x + w + 0.2, y + 6, 3, 4, 1);
    g.fillStyle(0x161a24, 1); rr(g, 32 - 6.5, y + 12.6, 13, 2.6, 1.2);
    g.fillStyle(BEACON, 1); for (const bx of [28.6, 32, 35.4]) circ(g, bx, y + 13.9, 0.9);
  }
  // Off-road: a bush bar in front of the bumper.
  if (look === 'car-offroad') {
    g.fillStyle(0x161a24, 1); rr(g, x + 3, y - 3.4, w - 6, 2.2, 1);
    g.fillStyle(0x2a3040, 1); for (const bx of [x + 8, 32 - 0.7, x + w - 9.4]) rr(g, bx, y - 3.2, 1.4, 3.6, 0.5);
  }
  // Old model: a chrome grille across the front.
  if (look === 'car-old') {
    g.fillStyle(CHROME, 1); rr(g, x + w / 2 - 9, y - 2.4, 18, 3.2, 1);
    g.fillStyle(0x5b6478, 1); for (let k = 0; k < 4; k++) rr(g, x + w / 2 - 6 + k * 4, y - 2, 0.9, 2.4, 0.3);
  }
  // Race: a dark splitter at the nose.
  if (look === 'car-race') { g.fillStyle(0x161a24, 1); rr(g, x + 3, y - 1.8, w - 6, 2, 1); }
  // Toy: a white bumper.
  if (look === 'car-toy') { g.fillStyle(0xffffff, 1); rr(g, x + 4, y - 1.6, w - 8, 3, 1.5); }
  // Headlights: round ones on the old model, the toy and the minibus; with a glow in front.
  const round = look === 'car-old' || look === 'car-toy' || look === 'car-van';
  const lx = [x + 8, x + w - 8];
  g.fillStyle(lamp, 0.25); for (const px of lx) circ(g, px, y + 0.7, 3.6);
  g.fillStyle(lamp, 1);
  if (round) for (const px of lx) { g.fillStyle(look === 'car-old' ? CHROME : lamp, 1); circ(g, px, y + 0.8, 2.3); g.fillStyle(lamp, 1); circ(g, px, y + 0.8, 1.6); }
  else for (const px of lx) rr(g, px - 3, y - 0.6, 6, 2.6, 1.3);
  if (color === null) return;
  if (syms) {
    g.fillStyle(c, 1); circ(g, 32, G.badgeY, G.badgeR);
    g.lineStyle(1.2 * K, 0x0f131c, 1); g.strokeCircle(32 * K, G.badgeY * K, G.badgeR * K);
    g.fillStyle(SYM_FILL[color], 1);
    symbol(g, color, 32 * K, G.badgeY * K, G.badgeR * 0.6 * K);
  } else if (look === 'car-vip') {
    // A gold crest on the roof instead of the beacon.
    g.fillStyle(GOLD_D, 1); g.fillPoints([P(32 * K, (G.roofY - 3.4) * K), P(35.4 * K, G.roofY * K), P(32 * K, (G.roofY + 3.4) * K), P(28.6 * K, G.roofY * K)], true);
    g.fillStyle(GOLD, 1); g.fillPoints([P(32 * K, (G.roofY - 2.4) * K), P(34.4 * K, G.roofY * K), P(32 * K, (G.roofY + 2.4) * K), P(29.6 * K, G.roofY * K)], true);
  } else if (look !== 'car-cargo') {
    g.fillStyle(d, 1); circ(g, 32, G.roofY, 2.9);
    g.fillStyle(BEACON, 1); circ(g, 32, G.roofY, 2.2);
    g.fillStyle(0xffffff, 0.75); circ(g, 31.3, G.roofY - 0.7, 0.8);
  }
}

/** The open bed: dark, with the shadow of its front wall. */
function bed(g: Pen, x: number, y: number, w: number, h: number, look: CarId | '') {
  g.fillStyle(BED, 1); rr(g, x, y, w, h, look === 'car-cargo' ? 2 : look === 'car-toy' ? 6 : 4.5);
  g.fillStyle(0x000000, 0.3); rr(g, x, y, w, 2.6, 2);
}
function slots(g: Pen, list: Seat[], cy: number) {
  g.fillStyle(SLOT, 1);
  for (const s of list) g.fillRoundedRect(64 + s.x - s.w / 2, cy + s.y - s.h / 2, s.w, s.h, 5);
}

// ---------------------------------------------------------------- covered vehicle (1.3.0)

const CANVAS = 0xd9c39a, CANVAS_D = 0xa88c5e, CANVAS_L = 0xeedfbd, ROPE = 0x6b4a2a;

/**
 * A tarp over a vehicle (the covered vehicle hides its colour and way): warm canvas, soft folds, two
 * ropes across, the same front and back (no wheels, lights or badge show). Same size and look whatever
 * the player's vehicle look; drawn in the kind's own size.
 */
export function drawCover(g: Pen, kind: VehicleKind) {
  const G = GEO[kind === 'trailer' ? 'cart' : kind];
  const x = G.x - 2.4, y = G.y - 2.4, w = G.w + 4.8, h = G.h + 4.8, r = G.r + 3;
  softShadow(g, x, y, w, h, r);
  g.fillStyle(CANVAS_D, 1); rr(g, x, y, w, h, r);
  g.fillStyle(CANVAS, 1); rr(g, x + 1, y + 1, w - 2, h - 2.4, r - 1);
  // Folds: soft lighter and darker bands across, mirrored about the middle.
  const mid = y + h / 2;
  const bands = kind === 'long' ? [-46, -30, -14, 14, 30, 46] : kind === 'mini' ? [-12, 12] : [-16, -6, 6, 16];
  for (const off of bands) {
    g.fillStyle(CANVAS_L, 0.55); rr(g, x + 3, mid + off - 1.6, w - 6, 1.6, 0.8);
    g.fillStyle(CANVAS_D, 0.35); rr(g, x + 3, mid + off, w - 6, 1.1, 0.55);
  }
  g.fillStyle(CANVAS_L, 0.6); rr(g, x + 4, y + 2.4, w - 8, 3, 1.5);
  g.fillStyle(CANVAS_D, 0.25); rr(g, x + 4, y + h - 5.4, w - 8, 3, 1.5);
  // Two ropes, each a fifth in from the ends, with knots at the sides.
  const ropes = [y + h * 0.28, y + h * 0.72];
  for (const ry of ropes) {
    g.fillStyle(ROPE, 1); rr(g, x - 0.6, ry - 1, w + 1.2, 2, 1);
    g.fillStyle(0xffffff, 0.18); rr(g, x, ry - 0.9, w, 0.6, 0.3);
    g.fillStyle(ROPE, 1); circ(g, x + 0.4, ry, 1.8); circ(g, x + w - 0.4, ry, 1.8);
  }
}
