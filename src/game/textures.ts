import Phaser from 'phaser';

/**
 * Bag colours, by colour index in the level data: red, blue, yellow, green, purple, orange, pink,
 * turquoise. Each colour always comes with its own symbol (see `symbol`), so colour is never the
 * only cue.
 */
export const COLORS = [0xe5533c, 0x3d8bf2, 0xf4c430, 0x2fb37a, 0x9b6bf0, 0xff8a1f, 0xf27cb4, 0x2cc5d6];
/** Darker edge of each colour. */
export const DARK = [0x9e2f1e, 0x1f55ab, 0xa9820f, 0x1c7a52, 0x6339ae, 0xb35a0c, 0xb4457c, 0x16838f];
/** Symbol colour on each bag: dark on the light colours, white on the others. */
const SYM_FILL = [0xffffff, 0xffffff, 0x111318, 0xffffff, 0xffffff, 0x111318, 0x111318, 0x111318];
export const FONT = '"Barlow Condensed", "Arial Narrow", system-ui, -apple-system, sans-serif';

function shade(c: number, f: number): number {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const m = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return (m(r) << 16) | (m(g) << 8) | m(b);
}
export { shade };

const V = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

function star(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number) {
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(V(x + Math.cos(a) * rr, y + Math.sin(a) * rr));
  }
  g.fillPoints(pts, true);
}

/**
 * Draws the symbol of colour `i` centred at x,y with radius r in the current fill colour:
 * red circle, blue square, yellow triangle, green plus, purple diamond, orange hexagon,
 * pink heart, turquoise star.
 */
export function symbol(g: Phaser.GameObjects.Graphics, i: number, x: number, y: number, r: number) {
  switch (i % 8) {
    case 0: g.fillCircle(x, y, r); break;
    case 1: g.fillRect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); break;
    case 2: g.fillTriangle(x, y - r * 1.05, x + r * 1.05, y + r * 0.8, x - r * 1.05, y + r * 0.8); break;
    case 3: g.fillRect(x - r, y - r * 0.36, r * 2, r * 0.72); g.fillRect(x - r * 0.36, y - r, r * 0.72, r * 2); break;
    case 4: g.fillPoints([V(x, y - r * 1.15), V(x + r * 1.05, y), V(x, y + r * 1.15), V(x - r * 1.05, y)], true); break;
    case 5: {
      const pts: Phaser.Math.Vector2[] = [];
      for (let k = 0; k < 6; k++) pts.push(V(x + Math.cos(((k + 0.5) * Math.PI) / 3) * r, y + Math.sin(((k + 0.5) * Math.PI) / 3) * r));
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

export const symFill = (i: number) => SYM_FILL[i % 8];

/** Bag texture: 80 × 80. Drawn on the belt at BAG_SCALE (48 game units). */
export const BAG_W = 80, BAG_H = 80, BAG_SCALE = 0.6;
/** Vehicle textures are drawn at 2 px per unit of a 64 × 64 sketch (long: 64 × 128). */
export const CART_W = 128, CART_H = 128;
export const LONG_W = 128, LONG_H = 256;

export interface Seat { x: number; y: number; w: number; h: number }
const seat = (x: number, y: number, w: number, h: number): Seat => ({ x: (x + w / 2 - 32) * 2, y: (y + h / 2 - 32) * 2, w: w * 2, h: h * 2 });
const seatL = (x: number, y: number, w: number, h: number): Seat => ({ x: (x + w / 2 - 32) * 2, y: (y + h / 2 - 64) * 2, w: w * 2, h: h * 2 });
/** Seat slots in texture-local coordinates (centre = 0,0, front pointing up), with their size. */
export const SEATS = [26.5, 35.6, 44.7].map((y) => seat(17, y, 30, 7.6));
export const SEATS_MINI = [31.5, 41].map((y) => seat(19.5, y, 25, 7.5));
export const SEATS_VAN = [[14.5, 26.5], [33, 26.5], [14.5, 40.5], [33, 40.5]].map(([x, y]) => seat(x, y, 16.5, 12));
export const SEATS_LONG = [28, 57.5, 87].flatMap((y) => [seatL(16.5, y, 14.5, 27), seatL(33, y, 14.5, 27)]);
export const SEATS_TRAILER = [15, 29, 43].map((y) => seat(17, y, 30, 12));

const GLASS = 0x1a2030, BED = 0x101521, SLOT = 0x252d3d, LAMP = 0xfff3c4, SHADOW = 0x05070c;
const GREY = 0x8a94a6, GREY_D = 0x5b6578;

export function makeTextures(scene: Phaser.Scene) {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const k = 2;
  /** Filled rounded rect in sketch units. */
  const rr = (x: number, y: number, w: number, h: number, r: number) => g.fillRoundedRect(x * k, y * k, w * k, h * k, r * k);

  // ---- Suitcases: body, handle, a light band and the colour's symbol.
  COLORS.forEach((c, i) => {
    g.clear();
    g.fillStyle(SHADOW, 0.4); rr(7, 12.5, 28, 25, 6);
    g.lineStyle(2.6 * k, DARK[i], 1);
    g.strokeRoundedRect(15 * k, 5 * k, 10 * k, 10 * k, 2.5 * k);
    g.fillStyle(c, 1); rr(5.5, 10, 29, 25.5, 6);
    g.lineStyle(1.6 * k, DARK[i], 1); g.strokeRoundedRect(5.5 * k, 10 * k, 29 * k, 25.5 * k, 6 * k);
    g.fillStyle(0xffffff, 0.22); rr(8, 12, 24, 3, 1.5);
    g.fillStyle(SYM_FILL[i], 1);
    symbol(g, i, 20 * k, 23.3 * k, 6.2 * k);
    g.generateTexture(`bag-${i}`, BAG_W, BAG_H);
  });

  // ---- Vehicles (top view, front up): cab with lights and a colour badge, a dark bed with seat slots.
  const cab = (x: number, y: number, w: number, c: number, sym: number | null, badgeY: number, badgeR: number) => {
    g.fillStyle(GLASS, 1); rr(x + 4, y + 3, w - 8, 13, 4.5);
    g.fillStyle(0xffffff, 0.18); rr(x + 6, y + 5, w - 12, 2.5, 1.25);
    g.fillStyle(LAMP, 1); rr(x + 5, y - 0.6, 6, 2.6, 1.3); rr(x + w - 11, y - 0.6, 6, 2.6, 1.3);
    g.fillStyle(c, 1); g.fillCircle(32 * k, badgeY * k, badgeR * k);
    g.lineStyle(1.2 * k, 0x0f131c, 1); g.strokeCircle(32 * k, badgeY * k, badgeR * k);
    if (sym !== null) {
      g.fillStyle(SYM_FILL[sym], 1);
      symbol(g, sym, 32 * k, badgeY * k, badgeR * 0.6 * k);
    }
  };
  const body = (x: number, y: number, w: number, h: number, r: number, c: number, d: number) => {
    g.fillStyle(SHADOW, 0.45); rr(x + 1, y + 3, w, h, r);
    g.fillStyle(c, 1); rr(x, y, w, h, r);
    g.lineStyle(2 * k, d, 1); g.strokeRoundedRect(x * k, y * k, w * k, h * k, r * k);
  };
  const slots = (list: Seat[], cy = 64) => {
    g.fillStyle(SLOT, 1);
    for (const s of list) g.fillRoundedRect(64 + s.x - s.w / 2, cy + s.y - s.h / 2, s.w, s.h, 4);
  };
  type Draw = (c: number, d: number, sym: number | null) => void;
  const kinds: [string, Draw, number, number][] = [
    ['mini', (c, d, sym) => {
      body(13, 11, 38, 43, 9, c, d);
      cab(13, 11, 38, c, sym, 20, 5.2);
      g.fillStyle(BED, 1); rr(17, 29, 30, 22, 3.5);
      slots(SEATS_MINI);
    }, CART_W, CART_H],
    ['cart', (c, d, sym) => {
      body(10, 5, 44, 52, 9, c, d);
      cab(10, 5, 44, c, sym, 14.5, 5.6);
      g.fillStyle(BED, 1); rr(14, 24, 36, 30, 4);
      slots(SEATS);
    }, CART_W, CART_H],
    ['van', (c, d, sym) => {
      body(8, 5, 48, 52, 9, c, d);
      cab(8, 5, 48, c, sym, 14.5, 5.6);
      g.fillStyle(BED, 1); rr(12, 24, 40, 30, 4);
      slots(SEATS_VAN);
    }, CART_W, CART_H],
    ['trailer', (c, d) => {
      g.fillStyle(0x5b6478, 1); rr(29, 0, 6, 12, 2);
      g.fillStyle(0x8a93a6, 1); g.fillCircle(32 * k, 2 * k, 3 * k);
      body(10, 9, 44, 50, 8, c, d);
      g.fillStyle(BED, 1); rr(14, 12, 36, 44, 4);
      slots(SEATS_TRAILER);
    }, CART_W, CART_H],
    ['long', (c, d, sym) => {
      body(10, 5, 44, 116, 10, c, d);
      cab(10, 5, 44, c, sym, 14.5, 5.6);
      g.fillStyle(BED, 1); rr(14, 25, 36, 92, 4);
      slots(SEATS_LONG, 128);
      g.fillStyle(d, 1); rr(10, 62, 44, 2, 0);
    }, LONG_W, LONG_H],
  ];
  for (const [name, draw, w, h] of kinds) {
    COLORS.forEach((c, i) => {
      g.clear();
      draw(c, DARK[i], i);
      g.generateTexture(`${name}-${i}`, w, h);
    });
    g.clear();
    draw(GREY, GREY_D, null);
    g.generateTexture(`${name}-h`, w, h);
  }

  // ---- Headlight beam: a soft cone in front of a vehicle, so its heading reads at a glance.
  // Drawn pointing up (towards y = 0), the near edge at the bottom; brighter close to the lamps.
  g.clear();
  const BW = 120, BH = 46;
  for (let i = 0; i < 8; i++) {
    const t0 = i / 8;
    const yTop = BH * (1 - (i + 1) / 8), yBot = BH * (1 - t0);
    const half = (y: number) => 34 + (26 * (BH - y)) / BH;
    g.fillStyle(0xfff3c4, 0.42 * (1 - t0) ** 1.4);
    g.fillPoints([V(BW / 2 - half(yBot), yBot), V(BW / 2 + half(yBot), yBot), V(BW / 2 + half(yTop), yTop), V(BW / 2 - half(yTop), yTop)], true);
  }
  g.generateTexture('beam', BW, BH);

  // ---- One belt slat: white, tinted with the theme colour; moved along the belt every frame.
  g.clear();
  g.fillStyle(0xffffff, 1).fillRect(0, 0, 34, 3);
  g.generateTexture('slat', 34, 3);

  // ---- A filled seat: white, tinted with the bag colour when it is used.
  g.clear();
  g.fillStyle(0xffffff, 1).fillRoundedRect(0, 0, 64, 32, 6);
  g.fillStyle(0x000000, 0.18).fillRoundedRect(0, 22, 64, 10, { tl: 0, tr: 0, bl: 6, br: 6 });
  g.generateTexture('slot', 64, 32);

  // ---- Fog cloud over a cart
  g.clear();
  g.fillStyle(0xc3cad6, 1);
  for (const [x, y, r] of [[30, 58, 26], [56, 44, 30], [80, 60, 24], [50, 70, 26], [70, 72, 22]]) g.fillCircle(x, y, r);
  g.fillStyle(0xffffff, 0.5);
  for (const [x, y, r] of [[44, 40, 14], [62, 34, 12]]) g.fillCircle(x, y, r);
  g.generateTexture('fog', 108, 100);

  // ---- Customs padlock
  g.clear();
  g.lineStyle(7, 0x283142, 1).strokeRoundedRect(13, 4, 26, 30, 12);
  g.fillStyle(0xffc72c, 1).fillRoundedRect(4, 22, 44, 34, 9);
  g.fillStyle(0xb88a00, 1).fillRoundedRect(4, 46, 44, 10, { tl: 0, tr: 0, bl: 9, br: 9 });
  g.lineStyle(3, 0x111318, 1).strokeRoundedRect(4, 22, 44, 34, 9);
  g.generateTexture('padlock', 52, 60);

  // ---- Mystery mark
  g.clear();
  g.fillStyle(0xf4f1e8, 1).fillCircle(20, 20, 18);
  g.fillStyle(0x283142, 1).fillCircle(20, 20, 14);
  g.generateTexture('qmark-bg', 40, 40);

  // ---- Particles
  g.clear();
  g.fillStyle(0xffffff, 1).fillRect(0, 0, 12, 7);
  g.generateTexture('confetti', 12, 7);
  g.clear();
  g.fillStyle(0xffffff, 1).fillCircle(8, 8, 8);
  g.generateTexture('dot', 16, 16);

  // ---- Plane (side view, pointing right) for a flight leaving
  g.clear();
  g.fillStyle(0xf4f1e8, 1);
  g.fillRoundedRect(6, 22, 104, 22, 11);
  g.fillTriangle(108, 33, 126, 33, 110, 24);
  g.fillTriangle(110, 44, 126, 33, 108, 33);
  g.fillStyle(0xc3cad6, 1);
  g.fillTriangle(40, 30, 78, 30, 50, 4);
  g.fillTriangle(40, 38, 78, 38, 52, 64);
  g.fillTriangle(6, 30, 24, 30, 6, 10);
  g.fillStyle(0x283142, 1);
  for (let n = 0; n < 6; n++) g.fillCircle(30 + n * 12, 30, 3);
  g.generateTexture('plane', 128, 68);

  // ---- Pointer hand
  g.clear();
  g.fillStyle(0x000000, 0.2).fillRoundedRect(22, 30, 34, 44, 14);
  g.fillStyle(0xf4f1e8, 1);
  g.fillRoundedRect(26, 2, 16, 46, 8);
  g.fillRoundedRect(18, 30, 44, 40, 16);
  g.lineStyle(3, 0x111318, 1);
  g.strokeRoundedRect(26, 2, 16, 46, 8);
  g.strokeRoundedRect(18, 30, 44, 40, 16);
  g.fillStyle(0xf4f1e8, 1).fillRect(28, 30, 12, 6);
  g.generateTexture('hand', 66, 76);

  g.destroy();
}
