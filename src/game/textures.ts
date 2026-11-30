import Phaser from 'phaser';

/** Colour palette: bright, distinct, each paired with a symbol so colour is never the only cue. */
export const COLORS = [0xff3b4f, 0x2f7bff, 0xffcf1f, 0x1fcf5e, 0xa64dff, 0xff7a1a, 0xff4fa8, 0x12c7b4];
export const FONT = '"SF Pro Rounded", ui-rounded, "Nunito", system-ui, -apple-system, sans-serif';

function shade(c: number, f: number): number {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const m = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return (m(r) << 16) | (m(g) << 8) | m(b);
}
export { shade };

function star(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number) {
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(new Phaser.Math.Vector2(x + Math.cos(a) * rr, y + Math.sin(a) * rr));
  }
  g.fillPoints(pts, true);
}

/** Draws symbol `i` (0..7) centred at x,y with radius r in the current fill colour. */
export function symbol(g: Phaser.GameObjects.Graphics, i: number, x: number, y: number, r: number) {
  switch (i % 8) {
    case 0: g.fillCircle(x, y, r); break;
    case 1: g.fillRect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); break;
    case 2: g.fillTriangle(x, y - r, x + r, y + r * 0.8, x - r, y + r * 0.8); break;
    case 3: g.fillPoints([new Phaser.Math.Vector2(x, y - r * 1.1), new Phaser.Math.Vector2(x + r, y), new Phaser.Math.Vector2(x, y + r * 1.1), new Phaser.Math.Vector2(x - r, y)], true); break;
    case 4: star(g, x, y, r * 1.15); break;
    case 5: g.fillRect(x - r, y - r * 0.33, r * 2, r * 0.66); g.fillRect(x - r * 0.33, y - r, r * 0.66, r * 2); break;
    case 6: { // heart
      g.fillCircle(x - r * 0.48, y - r * 0.25, r * 0.55);
      g.fillCircle(x + r * 0.48, y - r * 0.25, r * 0.55);
      g.fillTriangle(x - r * 1.0, y - r * 0.05, x + r * 1.0, y - r * 0.05, x, y + r * 0.95);
      break;
    }
    case 7: { // hexagon
      const pts: Phaser.Math.Vector2[] = [];
      for (let k = 0; k < 6; k++) pts.push(new Phaser.Math.Vector2(x + Math.cos((k * Math.PI) / 3) * r, y + Math.sin((k * Math.PI) / 3) * r));
      g.fillPoints(pts, true);
      break;
    }
  }
}

export const BAG_W = 56, BAG_H = 52;
export const CART_W = 84, CART_H = 96;
/** Seat positions in cart-local coordinates (texture centre = 0,0, front pointing up). */
export const SEATS = [-24, 0, 24].map((x) => ({ x, y: 18 }));
/** Long cart: twice the length, two rows of three seats. */
export const LONG_W = 84, LONG_H = 180;
export const SEATS_LONG = [-8, 42].flatMap((y) => [-24, 0, 24].map((x) => ({ x, y })));
/** Mini cart: two seats side by side. Van: two rows of two. */
export const SEATS_MINI = [-13, 13].map((x) => ({ x, y: 20 }));
export const SEATS_VAN = [8, 32].flatMap((y) => [-14, 14].map((x) => ({ x, y: y - 6 })));

export function makeTextures(scene: Phaser.Scene) {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);

  // Suitcases
  COLORS.forEach((c, i) => {
    g.clear();
    const w = BAG_W, h = BAG_H;
    g.fillStyle(0x000000, 0.18).fillRoundedRect(4, 12, w - 6, h - 12, 10);
    g.lineStyle(5, shade(c, -0.45), 1).strokeRoundedRect(w / 2 - 11, 2, 22, 16, 6);
    g.fillStyle(shade(c, -0.25), 1).fillRoundedRect(2, 10, w - 6, h - 14, 10);
    g.fillStyle(c, 1).fillRoundedRect(2, 10, w - 6, h - 20, 10);
    g.fillStyle(shade(c, 0.35), 1).fillRoundedRect(8, 14, w - 18, 6, 3);
    g.fillStyle(shade(c, -0.3), 0.6).fillRect(12, 10, 4, h - 16).fillRect(w - 20, 10, 4, h - 16);
    g.fillStyle(0xffffff, 0.92);
    symbol(g, i, (w - 4) / 2, 10 + (h - 20) / 2 + 1, 8);
    g.generateTexture(`bag-${i}`, w, h);
  });

  // Carts (top view, front up)
  const cart = (key: string, c: number, sym: number | null) => {
    g.clear();
    const w = CART_W, h = CART_H, ox = 6, oy = 4, bw = w - 12, bh = h - 10;
    g.fillStyle(0x000000, 0.25).fillRoundedRect(ox + 2, oy + 6, bw, bh, 16);
    g.fillStyle(0x1f2430, 1);
    g.fillRoundedRect(ox - 5, oy + 12, 10, 22, 4).fillRoundedRect(ox + bw - 5, oy + 12, 10, 22, 4);
    g.fillRoundedRect(ox - 5, oy + bh - 30, 10, 22, 4).fillRoundedRect(ox + bw - 5, oy + bh - 30, 10, 22, 4);
    g.fillStyle(shade(c, -0.3), 1).fillRoundedRect(ox, oy, bw, bh, 16);
    g.fillStyle(c, 1).fillRoundedRect(ox, oy, bw, bh - 5, 16);
    // cab
    g.fillStyle(shade(c, -0.15), 1).fillRoundedRect(ox + 6, oy + 5, bw - 12, 30, 11);
    g.fillStyle(0xcfe8ff, 1).fillRoundedRect(ox + 12, oy + 10, bw - 24, 13, 6);
    g.fillStyle(0xffffff, 0.7).fillRoundedRect(ox + 15, oy + 12, 14, 4, 2);
    // direction chevron
    g.fillStyle(0xffffff, 0.95);
    g.fillTriangle(w / 2, oy - 1, w / 2 + 9, oy + 8, w / 2 - 9, oy + 8);
    // cargo bed with three seats
    g.fillStyle(shade(c, -0.4), 1).fillRoundedRect(ox + 6, oy + 40, bw - 12, 42, 9);
    for (const s of SEATS) {
      g.fillStyle(shade(c, -0.55), 1).fillRoundedRect(w / 2 + s.x - 10, h / 2 + s.y - 12, 20, 22, 5);
    }
    if (sym !== null) {
      g.fillStyle(0xffffff, 0.35);
      symbol(g, sym, w / 2, oy + 29, 4);
    }
    g.generateTexture(key, w, h);
  };
  COLORS.forEach((c, i) => cart(`cart-${i}`, c, i));
  cart('cart-h', 0x8a94a6, null);

  // Mini cart: a small open buggy with two seats.
  const mini = (key: string, c: number, sym: number | null) => {
    g.clear();
    const w = CART_W, h = CART_H, bw = 58, ox = (w - bw) / 2, oy = 12, bh = h - 22;
    g.fillStyle(0x000000, 0.25).fillRoundedRect(ox + 2, oy + 6, bw, bh, 18);
    g.fillStyle(0x1f2430, 1);
    g.fillRoundedRect(ox - 6, oy + 10, 11, 20, 5).fillRoundedRect(ox + bw - 5, oy + 10, 11, 20, 5);
    g.fillRoundedRect(ox - 6, oy + bh - 28, 11, 20, 5).fillRoundedRect(ox + bw - 5, oy + bh - 28, 11, 20, 5);
    g.fillStyle(shade(c, -0.3), 1).fillRoundedRect(ox, oy, bw, bh, 18);
    g.fillStyle(c, 1).fillRoundedRect(ox, oy, bw, bh - 5, 18);
    // windscreen bar and a round headlight on each side
    g.fillStyle(shade(c, -0.15), 1).fillRoundedRect(ox + 5, oy + 5, bw - 10, 18, 9);
    g.fillStyle(0xcfe8ff, 1).fillRoundedRect(ox + 10, oy + 9, bw - 20, 8, 4);
    g.fillStyle(0xfff3b0, 1).fillCircle(ox + 8, oy + 4, 4).fillCircle(ox + bw - 8, oy + 4, 4);
    g.fillStyle(0xffffff, 0.95).fillTriangle(w / 2, oy - 9, w / 2 + 8, oy - 1, w / 2 - 8, oy - 1);
    g.fillStyle(shade(c, -0.4), 1).fillRoundedRect(ox + 5, oy + 28, bw - 10, 40, 10);
    for (const st of SEATS_MINI) g.fillStyle(shade(c, -0.55), 1).fillRoundedRect(w / 2 + st.x - 10, h / 2 + st.y - 12, 20, 22, 5);
    if (sym !== null) {
      g.fillStyle(0xffffff, 0.35);
      symbol(g, sym, w / 2, oy + 14, 3.5);
    }
    g.generateTexture(key, w, h);
  };
  COLORS.forEach((c, i) => mini(`mini-${i}`, c, i));
  mini('mini-h', 0x8a94a6, null);

  // Van: a boxy cart with a short cab and four seats.
  const van = (key: string, c: number, sym: number | null) => {
    g.clear();
    const w = CART_W, h = CART_H, ox = 4, oy = 3, bw = w - 8, bh = h - 7;
    g.fillStyle(0x000000, 0.25).fillRoundedRect(ox + 2, oy + 6, bw, bh, 12);
    g.fillStyle(0x1f2430, 1);
    g.fillRoundedRect(ox - 5, oy + 8, 10, 20, 4).fillRoundedRect(ox + bw - 5, oy + 8, 10, 20, 4);
    g.fillRoundedRect(ox - 5, oy + bh - 26, 10, 20, 4).fillRoundedRect(ox + bw - 5, oy + bh - 26, 10, 20, 4);
    g.fillStyle(shade(c, -0.3), 1).fillRoundedRect(ox, oy, bw, bh, 12);
    g.fillStyle(c, 1).fillRoundedRect(ox, oy, bw, bh - 5, 12);
    g.fillStyle(shade(c, -0.15), 1).fillRoundedRect(ox + 5, oy + 4, bw - 10, 20, 8);
    g.fillStyle(0xcfe8ff, 1).fillRoundedRect(ox + 10, oy + 8, bw - 20, 9, 4);
    g.fillStyle(0xffffff, 0.95).fillTriangle(w / 2, oy - 2, w / 2 + 9, oy + 6, w / 2 - 9, oy + 6);
    g.fillStyle(shade(c, -0.4), 1).fillRoundedRect(ox + 5, oy + 27, bw - 10, bh - 33, 8);
    for (const st of SEATS_VAN) g.fillStyle(shade(c, -0.55), 1).fillRoundedRect(w / 2 + st.x - 10, h / 2 + st.y - 11, 20, 20, 5);
    // side stripe so it reads as a different vehicle at a glance
    g.fillStyle(0xffffff, 0.35).fillRect(ox + 1, oy + 30, 3, bh - 40).fillRect(ox + bw - 4, oy + 30, 3, bh - 40);
    if (sym !== null) {
      g.fillStyle(0xffffff, 0.35);
      symbol(g, sym, w / 2, oy + 13, 3.5);
    }
    g.generateTexture(key, w, h);
  };
  COLORS.forEach((c, i) => van(`van-${i}`, c, i));
  van('van-h', 0x8a94a6, null);

  // Trailers: open bed with a tow bar at the front, no cab.
  const trailer = (key: string, c: number, sym: number | null) => {
    g.clear();
    const w = CART_W, h = CART_H, ox = 8, bw = w - 16;
    g.fillStyle(0x1f2430, 1).fillRect(w / 2 - 4, -2, 8, 22);
    g.fillStyle(0x000000, 0.25).fillRoundedRect(ox + 2, 20, bw, h - 24, 12);
    g.fillStyle(0x1f2430, 1);
    g.fillRoundedRect(ox - 5, 26, 10, 20, 4).fillRoundedRect(ox + bw - 5, 26, 10, 20, 4);
    g.fillRoundedRect(ox - 5, h - 34, 10, 20, 4).fillRoundedRect(ox + bw - 5, h - 34, 10, 20, 4);
    g.fillStyle(shade(c, -0.3), 1).fillRoundedRect(ox, 16, bw, h - 22, 12);
    g.fillStyle(c, 1).fillRoundedRect(ox, 16, bw, h - 27, 12);
    g.fillStyle(shade(c, -0.4), 1).fillRoundedRect(ox + 5, 24, bw - 10, h - 40, 8);
    for (const s of SEATS) g.fillStyle(shade(c, -0.55), 1).fillRoundedRect(w / 2 + s.x - 10, h / 2 + s.y - 12, 20, 22, 5);
    if (sym !== null) {
      g.fillStyle(0xffffff, 0.35);
      symbol(g, sym, w / 2, 33, 4);
    }
    g.generateTexture(key, w, h);
  };
  COLORS.forEach((c, i) => trailer(`trailer-${i}`, c, i));
  trailer('trailer-h', 0x8a94a6, null);

  // Long carts (top view, front up): cab plus a long bed with six seats.
  const long = (key: string, c: number, sym: number | null) => {
    g.clear();
    const w = LONG_W, h = LONG_H, ox = 6, oy = 4, bw = w - 12, bh = h - 10;
    g.fillStyle(0x000000, 0.25).fillRoundedRect(ox + 2, oy + 6, bw, bh, 16);
    g.fillStyle(0x1f2430, 1);
    for (const wy of [oy + 12, oy + bh / 2 - 11, oy + bh - 30]) g.fillRoundedRect(ox - 5, wy, 10, 22, 4).fillRoundedRect(ox + bw - 5, wy, 10, 22, 4);
    g.fillStyle(shade(c, -0.3), 1).fillRoundedRect(ox, oy, bw, bh, 16);
    g.fillStyle(c, 1).fillRoundedRect(ox, oy, bw, bh - 5, 16);
    g.fillStyle(shade(c, -0.15), 1).fillRoundedRect(ox + 6, oy + 5, bw - 12, 30, 11);
    g.fillStyle(0xcfe8ff, 1).fillRoundedRect(ox + 12, oy + 10, bw - 24, 13, 6);
    g.fillStyle(0xffffff, 0.7).fillRoundedRect(ox + 15, oy + 12, 14, 4, 2);
    g.fillStyle(0xffffff, 0.95).fillTriangle(w / 2, oy - 1, w / 2 + 9, oy + 8, w / 2 - 9, oy + 8);
    g.fillStyle(shade(c, -0.4), 1).fillRoundedRect(ox + 6, oy + 40, bw - 12, bh - 50, 9);
    for (const st of SEATS_LONG) g.fillStyle(shade(c, -0.55), 1).fillRoundedRect(w / 2 + st.x - 10, h / 2 + st.y - 12, 20, 22, 5);
    g.fillStyle(0xffffff, 0.18).fillRect(ox + 10, h / 2 + 15, bw - 20, 3);
    if (sym !== null) {
      g.fillStyle(0xffffff, 0.35);
      symbol(g, sym, w / 2, oy + 29, 4);
    }
    g.generateTexture(key, w, h);
  };
  COLORS.forEach((c, i) => long(`long-${i}`, c, i));
  long('long-h', 0x8a94a6, null);

  // Fog cloud over a cart
  g.clear();
  g.fillStyle(0xc9cfe8, 1);
  for (const [x, y, r] of [[30, 58, 26], [56, 44, 30], [80, 60, 24], [50, 70, 26], [70, 72, 22]]) g.fillCircle(x, y, r);
  g.fillStyle(0xffffff, 0.55);
  for (const [x, y, r] of [[44, 40, 14], [62, 34, 12]]) g.fillCircle(x, y, r);
  g.generateTexture('fog', 108, 100);

  // Customs padlock
  g.clear();
  g.lineStyle(7, 0x334155, 1).strokeRoundedRect(13, 4, 26, 30, 12);
  g.fillStyle(0xf8c33a, 1).fillRoundedRect(4, 22, 44, 34, 9);
  g.fillStyle(0xe0a21b, 1).fillRoundedRect(4, 46, 44, 10, { tl: 0, tr: 0, bl: 9, br: 9 });
  g.lineStyle(3, 0x92400e, 1).strokeRoundedRect(4, 22, 44, 34, 9);
  g.generateTexture('padlock', 52, 60);

  // Mystery mark
  g.clear();
  g.fillStyle(0xffffff, 1).fillCircle(20, 20, 18);
  g.fillStyle(0x5b6578, 1).fillCircle(20, 20, 14);
  g.generateTexture('qmark-bg', 40, 40);

  // Particles
  g.clear();
  g.fillStyle(0xffffff, 1).fillRect(0, 0, 12, 7);
  g.generateTexture('confetti', 12, 7);
  g.clear();
  g.fillStyle(0xffffff, 1).fillCircle(8, 8, 8);
  g.generateTexture('dot', 16, 16);

  // Plane (side view, pointing right)
  g.clear();
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(6, 22, 104, 22, 11);
  g.fillTriangle(108, 33, 126, 33, 110, 24);
  g.fillTriangle(110, 44, 126, 33, 108, 33);
  g.fillStyle(0xdbe7f5, 1);
  g.fillTriangle(40, 30, 78, 30, 50, 4);
  g.fillTriangle(40, 38, 78, 38, 52, 64);
  g.fillTriangle(6, 30, 24, 30, 6, 10);
  g.fillStyle(0x3b82f6, 1);
  for (let k = 0; k < 6; k++) g.fillCircle(30 + k * 12, 30, 3);
  g.generateTexture('plane', 128, 68);

  // Pointer hand for the tutorial
  g.clear();
  g.fillStyle(0x000000, 0.2).fillRoundedRect(22, 30, 34, 44, 14);
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(26, 2, 16, 46, 8);
  g.fillRoundedRect(18, 30, 44, 40, 16);
  g.lineStyle(3, 0x334155, 1);
  g.strokeRoundedRect(26, 2, 16, 46, 8);
  g.strokeRoundedRect(18, 30, 44, 40, 16);
  g.fillStyle(0xffffff, 1).fillRect(28, 30, 12, 6);
  g.generateTexture('hand', 66, 76);

  g.destroy();
}
