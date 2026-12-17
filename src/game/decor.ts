// Shop cosmetics drawn by the game scene (version 1.1): apron theme decorations and the trail a
// cart leaves while it drives from the garage to its dock and off the map. Nothing here touches the rules or covers
// what the player reads: decorations sit on the ground, the road, the belt covers and the garage
// frame; falling snow is faint and lets every tap through.
import Phaser from 'phaser';
import { bake } from './bake.ts';
import type { ThemeId } from './themes.ts';
import { ART_FOR, DECOR_ART } from './decorArt.ts';
import { ART_FOR2, DECOR_ART2 } from './decorArt2.ts';
import { decorAbove2, decorBelow2, isNewTheme } from './decor2.ts';
import { isKzTheme, kzAbove, kzBelow, kzPreload } from './kz/themes.ts';
import { isKzTrail, KZ_TAPS, KZ_TRAILS, KzTrail, type KzTapId, type KzTrailId } from './kz/fx.ts';

export type TrailId = 'none' | 'confetti' | 'stars' | 'contrail' | 'fireworks'
  // Second set (next version, switched on from the panel).
  | 'hearts' | 'sakura' | 'leaves' | 'snow' | 'bubbles' | 'rainbow'
  // 1.2.0 set (kz/fx.ts).
  | KzTrailId;
export const TRAILS: TrailId[] = ['none', 'confetti', 'stars', 'contrail', 'fireworks', 'hearts', 'sakura', 'leaves', 'snow', 'bubbles', 'rainbow', ...KZ_TRAILS];

/** Where things are on screen, from the scene's layout. */
export interface DecorGeo {
  /**
   * The screen's left and right edges and its height, in game units. The board's stage runs from
   * x 0 to 780 (centre 390); a wider screen shows more ground on both sides (L below 0, W above 780).
   */
  L: number;
  W: number;
  H: number;
  /** Top of the booster buttons. */
  barTop: number;
  roadY: number;
  beltTop: number;
  beltEnd: number;
  dockTop: number;
  hoods: number[];
  hoodW: number;
  hoodH: number;
  belt: { x0: number; x1: number; w: number; r: number };
  /** The garage with its frame. */
  garage: { x: number; y: number; w: number; h: number };
}

const BAG = [0xe5533c, 0x3d8bf2, 0xf4c430, 0x2fb37a, 0x9b6bf0, 0xff8a1f, 0xf27cb4, 0x2cc5d6];

/** Queues the theme's artwork (decorArt.ts); call from the scene's preload. lite: a v3 theme draws the ground, frame and moving parts itself (v3/engine.ts). */
export function preloadDecor(s: Phaser.Scene, theme: ThemeId, geo: DecorGeo, lite = false) {
  if (isKzTheme(theme)) return kzPreload(s, theme, geo, lite);
  const keys = [...(ART_FOR[theme] ?? []), ...(ART_FOR2[theme] ?? []), ...(theme === 'beach' ? ['dc-waves'] : [])];
  for (const key of keys) {
    if (s.textures.exists(key)) continue;
    const a = DECOR_ART[key] ?? DECOR_ART2[key];
    s.load.svg(key, a.url, { width: a.w * 2, height: a.h * 2 });
  }
}

/** Small textures the decorations and trails use (made once per game). */
export function makeDecorTextures(s: Phaser.Scene) {
  if (s.textures.exists('fx-dot')) return;
  const g = s.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xffffff, 1).fillCircle(8, 8, 8);
  g.generateTexture('fx-dot', 16, 16);
  g.clear().fillStyle(0xffffff, 1).fillRoundedRect(0, 0, 8, 13, 2);
  g.generateTexture('fx-conf', 8, 13);
  g.clear().fillStyle(0xffffff, 1);
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 4.5 : 11;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(new Phaser.Math.Vector2(11 + Math.cos(a) * r, 11 + Math.sin(a) * r));
  }
  g.fillPoints(pts, true);
  g.generateTexture('fx-star', 22, 22);
  // Heart (18 × 16).
  g.clear().fillStyle(0xffffff, 1).fillCircle(5, 5, 5).fillCircle(13, 5, 5).fillTriangle(0.4, 7, 17.6, 7, 9, 16);
  g.generateTexture('fx-heart', 18, 16);
  // Petal (14 × 10).
  g.clear().fillStyle(0xffffff, 1).fillEllipse(7, 5, 13, 8);
  g.generateTexture('fx-petal', 14, 10);
  // Maple leaf (22 × 22).
  const lf = [[0, -11], [3, -5], [8, -7], [6, -1], [11, 0], [6, 3], [7, 8], [2, 6], [0, 11], [-2, 6], [-7, 8], [-6, 3], [-11, 0], [-6, -1], [-8, -7], [-3, -5]];
  g.clear().fillStyle(0xffffff, 1).fillPoints(lf.map(([x, y]) => new Phaser.Math.Vector2(11 + x, 11 + y)), true);
  g.generateTexture('fx-leaf', 22, 22);
  // Snowflake (20 × 20).
  g.clear().lineStyle(2.4, 0xffffff, 1);
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3;
    g.lineBetween(10 - Math.cos(a) * 9, 10 - Math.sin(a) * 9, 10 + Math.cos(a) * 9, 10 + Math.sin(a) * 9);
  }
  g.generateTexture('fx-flake', 20, 20);
  // Soap bubble (24 × 24): a thin ring with a highlight.
  g.clear().lineStyle(2, 0xffffff, 0.95).strokeCircle(12, 12, 10).fillStyle(0xffffff, 0.18).fillCircle(12, 12, 9).fillStyle(0xffffff, 0.85).fillCircle(8, 8, 2.5);
  g.generateTexture('fx-bubble', 24, 24);
  g.destroy();
}

const rnd = (seed: number) => {
  let x = seed;
  return () => ((x = (x * 16807) % 2147483647) / 2147483647);
};

/** A horizontal strip of a tiling texture (art is drawn at 2× for sharpness). */
function strip(s: Phaser.Scene, key: string, x: number, y: number, w: number, h: number, depth: number, flipY = false) {
  const t = s.add.tileSprite(x, y, w, h, key).setOrigin(0, flipY ? 0 : 1).setDepth(depth);
  t.setTileScale(h / (DECOR_ART[key].h * 2));
  if (flipY) t.setFlipY(true);
  return t;
}
const img = (s: Phaser.Scene, key: string, x: number, y: number, scale: number, depth: number) =>
  s.add.image(x, y, key).setScale(scale / 2).setDepth(depth);

/** Snow banks along both edges of the road. */
function roadDrifts(s: Phaser.Scene, geo: DecorGeo) {
  strip(s, 'dc-drift', geo.L, geo.roadY - 14, geo.W - geo.L, 30, 0.6);
  strip(s, 'dc-drift', geo.L, geo.roadY + 14, geo.W - geo.L, 26, 0.6, true);
}

/** Falling snowflakes: slow, faint, and never in the way of a tap. */
function snowfall(s: Phaser.Scene, geo: DecorGeo, every: number) {
  s.add.particles(0, 0, 'dc-flake', {
    x: { min: geo.L - 20, max: geo.W + 20 }, y: -20, lifespan: 16000, speedY: { min: 34, max: 70 }, speedX: { min: -18, max: 18 },
    scale: { min: 0.12, max: 0.32 }, alpha: { min: 0.45, max: 0.85 }, rotate: { min: 0, max: 360 }, frequency: every, quantity: 1, advance: 14000,
  }).setDepth(40);
}

/** Points along the inner edge of the belt's horseshoe, every `step` units. */
function beltInner(geo: DecorGeo, step: number) {
  const { x0, x1, w, r } = geo.belt;
  const off = w / 2 + 7;
  const xl = x0 + off, xr = x1 - off, yt = geo.beltTop + off, ye = geo.beltEnd - 26, rr = Math.max(8, r - off + 20);
  const pts: [number, number][] = [];
  for (let y = ye; y > yt + rr; y -= step) pts.push([xl, y]);
  for (let x = xl + rr; x < xr - rr; x += step) pts.push([x, yt]);
  for (let y = yt + rr; y < ye; y += step) pts.push([xr, y]);
  return pts;
}

/** Decorations under the belt, garage and carts. Call right after the background. */
export function decorBelow(s: Phaser.Scene, theme: ThemeId, geo: DecorGeo) {
  if (isKzTheme(theme)) return kzBelow(s, theme, geo);
  if (isNewTheme(theme)) return decorBelow2(s, theme, geo);
  const g = s.add.graphics();
  const r = rnd(7);
  const { L, W, H, roadY } = geo;
  /** First x at or left of L on a row of things every `step` units that has one at `x0`. */
  const from = (x0: number, step: number) => x0 - Math.max(0, Math.ceil((x0 - L) / step)) * step;
  if (theme === 'snow' || theme === 'xmas') {
    if (theme === 'xmas') {
      // Candy-cane road: white dashes between the red ones.
      for (let x = from(40, 68); x < W; x += 68) g.fillStyle(0xf4f1e8, 1).fillRect(x, roadY - 3, 28, 6);
    }
  } else if (theme === 'sunrise') {
    // Light rays from a low sun at the right end of the road, a skyline at the bottom, drifting clouds.
    const sx = W - 18, sy = roadY + 6;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + 0.25 + i * 0.3;
      g.fillStyle(0xffb35c, 0.07).fillTriangle(sx, sy, sx + Math.cos(a - 0.07) * 900, sy + Math.sin(a - 0.07) * 900, sx + Math.cos(a + 0.07) * 900, sy + Math.sin(a + 0.07) * 900);
    }
    for (let i = 20; i > 0; i--) g.fillStyle(0xffb35c, 0.03).fillCircle(sx, sy, 40 + i * 9);
    g.fillStyle(0xffd27a, 1).fillCircle(sx, sy, 40);
    img(s, 'dc-skyline', 390, H - 75, 1, 0).setAlpha(0.95);
    // Wider screen: the skyline goes on mirrored (its ends meet).
    if (L < 0) for (const x of [390 - 780, 390 + 780]) img(s, 'dc-skyline', x, H - 75, 1, 0).setAlpha(0.95).setFlipX(true);
    for (let i = 0; i < 3; i++) {
      const c = img(s, 'dc-cloud', 60 + i * 300, H - 190 - (i % 2) * 40, 0.9 + (i % 2) * 0.3, 0);
      s.tweens.add({ targets: c, x: c.x + 140, duration: 26000 + i * 4000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  } else if (theme === 'tropic') {
    // Sand along the road, sea waves at the bottom, flowers on the verge.
    for (const [y, dir] of [[roadY - 20, -1], [roadY + 20, 1]] as const) {
      g.fillStyle(0xd9c08a, 0.55);
      g.beginPath();
      g.moveTo(L, y);
      for (let x = from(0, 20); x <= W; x += 20) g.lineTo(x, y + dir * (8 + Math.sin(x / 37) * 4));
      g.lineTo(W, y);
      g.closePath();
      g.fillPath();
    }
    // Palm fronds behind the garage, peeking out round its corners and swaying.
    const spots: [number, number, number, number][] = [
      [L - 10, geo.garage.y + geo.garage.h + 46, -0.5, 1.15], [W + 10, geo.garage.y + geo.garage.h + 46, Math.PI + 0.5, 1.15],
      [L - 14, geo.roadY + 40, 0.15, 0.95], [W + 14, geo.roadY + 40, Math.PI - 0.15, 0.95],
    ];
    spots.forEach(([x, y, a, sc], k) => {
      const f = s.add.container(x, y).setRotation(a);
      for (let j = -1; j <= 1; j++) f.add(s.add.image(0, 0, j ? 'dc-frond2' : 'dc-frond').setOrigin(0, 0.5).setScale((sc - Math.abs(j) * 0.12) / 2).setRotation(j * 0.42));
      s.tweens.add({ targets: f, rotation: a + 0.07, duration: 2400 + k * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    const w = strip(s, 'dc-waves', L, H - 120, W - L, 60, 0);
    s.tweens.add({ targets: w, tilePositionX: 160 * 2, duration: 9000, repeat: -1 });
    for (let x = L + 26; x < W; x += 70 + r() * 30) {
      img(s, r() > 0.5 ? 'dc-hibiscus' : 'dc-hibiscus2', x, roadY - 36, 0.6, 0);
      img(s, r() > 0.5 ? 'dc-hibiscus' : 'dc-hibiscus2', x + 30, roadY + 36, 0.55, 0);
    }
  } else if (theme === 'retro') {
    const cx = geo.garage.x + geo.garage.w / 2, cy = geo.garage.y + geo.garage.h / 2;
    for (let i = 0; i < 24; i += 2) {
      const a1 = (i / 24) * Math.PI * 2, a2 = ((i + 1) / 24) * Math.PI * 2;
      g.fillStyle(0xe07a2f, 0.1).fillTriangle(cx, cy, cx + Math.cos(a1) * 1400, cy + Math.sin(a1) * 1400, cx + Math.cos(a2) * 1400, cy + Math.sin(a2) * 1400);
    }
    for (const y of [roadY - 26, roadY + 20]) for (let x = from(0, 24), k = 0; x < W; x += 12, k++) g.fillStyle(k % 2 ? 0x1c150d : 0xff9f1c, 1).fillRect(x, y, 12, 6);
  } else if (theme === 'neon') {
    g.lineStyle(1, 0x37e0ff, 0.12);
    for (let x = from(0, 52); x <= W; x += 52) g.lineBetween(x, 0, x, H);
    for (let y = 0; y <= H; y += 52) g.lineBetween(L, y, W, y);
    for (const [w, a] of [[16, 0.08], [8, 0.18]] as const) g.lineStyle(w, 0x37e0ff, a).lineBetween(L, roadY - 20, W, roadY - 20).lineBetween(L, roadY + 20, W, roadY + 20);
  }
  bake(s, g);
}

/** Decorations above the garage: belt-cover caps, frame trims, lights, weather. Call after the carts. */
export function decorAbove(s: Phaser.Scene, theme: ThemeId, geo: DecorGeo) {
  if (isKzTheme(theme)) return kzAbove(s, theme, geo);
  if (isNewTheme(theme)) return decorAbove2(s, theme, geo);
  const { L, W } = geo;
  const r = rnd(11);
  const gr = geo.garage;
  if (theme === 'snow' || theme === 'xmas') {
    roadDrifts(s, geo);
    for (const x of geo.hoods) img(s, 'dc-hoodcap', x, geo.beltEnd - geo.hoodH / 2 - 8, 1, 8);
    if (theme === 'snow') {
      strip(s, 'dc-drift', gr.x + 8, gr.y + 6, gr.w - 16, 18, 1);
      strip(s, 'dc-icicles', geo.belt.x0 + geo.belt.w / 2 + 4, geo.beltTop + geo.belt.w / 2 + 2, geo.belt.x1 - geo.belt.x0 - geo.belt.w - 8, 26, 1, true);
      snowfall(s, geo, 180);
    } else {
      // Pine garland on top of the garage, a star, gifts in the corners, blinking lights round the docks.
      strip(s, 'dc-garland', gr.x + 4, gr.y + 14, gr.w - 8, 26, 1);
      img(s, 'dc-star', gr.x + gr.w / 2, gr.y - 2, 1.1, 2);
      img(s, 'dc-gift', L + 30, gr.y + gr.h - 10, 1, 6);
      img(s, 'dc-gift2', W - 30, gr.y + gr.h - 16, 0.9, 6);
      const colors = [0xe5533c, 0xffd34d, 0x2fb37a, 0x3d8bf2];
      beltInner(geo, 34).forEach(([x, y], k) => {
        const b = img(s, 'dc-bulb', x, y, 0.8, 7).setTint(colors[k % 4]);
        s.tweens.add({ targets: b, alpha: 0.35, duration: 650, yoyo: true, repeat: -1, delay: (k % 4) * 320 });
      });
      snowfall(s, geo, 420);
    }
  } else if (theme === 'sunrise') {
    for (let i = 0; i < 3; i++) {
      const bg = s.add.graphics().setDepth(30);
      bg.lineStyle(3, 0x24131f, 0.8).beginPath();
      bg.moveTo(-10, 0).lineTo(0, 6).lineTo(10, 0).strokePath();
      bg.setPosition(L - 40 - i * 34, geo.roadY - 70 + i * 14);
      const b = bake(s, bg);
      s.tweens.add({ targets: b, x: W + 60, duration: 16000, delay: i * 600, repeat: -1, repeatDelay: 7000 });
      s.tweens.add({ targets: b, scaleY: 0.5, duration: 260, yoyo: true, repeat: -1 });
    }
  } else if (theme === 'tropic') {
    img(s, 'dc-hibiscus', L + 26, gr.y + gr.h + 8, 0.8, 7);
    img(s, 'dc-hibiscus2', W - 26, gr.y + gr.h + 4, 0.75, 7);
  } else if (theme === 'retro') {
    const g = s.add.graphics().setDepth(1);
    for (let x = gr.x + 14; x < gr.x + gr.w - 8; x += 28) for (const y of [gr.y + 6, gr.y + gr.h - 6]) g.fillStyle(0xc8a165, 0.9).fillCircle(x, y, 3);
    for (let y = gr.y + 14; y < gr.y + gr.h - 8; y += 28) for (const x of [gr.x + 6, gr.x + gr.w - 6]) g.fillStyle(0xc8a165, 0.9).fillCircle(x, y, 3);
    bake(s, g);
  } else if (theme === 'neon') {
    const glowG = s.add.graphics().setDepth(1);
    for (const [w, a] of [[22, 0.06], [12, 0.14], [5, 0.5]] as const) glowG.lineStyle(w, 0x37e0ff, a).strokeRoundedRect(gr.x - 2, gr.y - 2, gr.w + 4, gr.h + 4, 26);
    const glow = bake(s, glowG);
    s.tweens.add({ targets: glow, alpha: 0.55, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const pink = s.add.graphics().setDepth(1);
    pink.lineStyle(10, 0xff4fd8, 0.12).strokeRoundedRect(geo.hoods[0] - 40, geo.beltTop - 40, geo.hoods[1] - geo.hoods[0] + 80, geo.beltEnd - geo.beltTop + 60, 40);
    bake(s, pink);
    // A neon sign under the garage that flickers now and then.
    const sign = s.add.text(390, gr.y + gr.h + 46, 'DEPARTURES', { fontFamily: '"Barlow Condensed", sans-serif', fontSize: '44px', fontStyle: '700', color: '#ffd6f6' })
      .setOrigin(0.5).setDepth(1).setStroke('#ff4fd8', 4).setShadow(0, 0, '#ff4fd8', 18, true, true);
    s.tweens.add({ targets: sign, alpha: 0.35, duration: 90, yoyo: true, repeat: 2, repeatDelay: 60, loop: -1, loopDelay: 4200 });
  }
  void r;
}

/** Effect when a cart is tapped, and the celebration when a level is won (shop "Effects"). */
export type TapId = 'none' | 'sparkle' | 'ripple' | KzTapId;
export type WinId = 'confetti' | 'balloons' | 'lanterns' | 'fireworks' | 'boarding' | 'tags';
export const TAPS: TapId[] = ['none', 'sparkle', 'ripple', ...KZ_TAPS];
export const WINS: WinId[] = ['confetti', 'balloons', 'lanterns', 'fireworks', 'boarding', 'tags'];

/** Plays the tap effect on a cart at x, y (above everything on the board, gone in under a second). */
export function tapEffect(s: Phaser.Scene, kind: TapId, x: number, y: number) {
  if (kind === 'sparkle') {
    const em = s.add.particles(x, y, 'fx-star', {
      speed: { min: 120, max: 230 }, lifespan: 520, scale: { start: 0.95, end: 0 }, alpha: { start: 1, end: 0 },
      rotate: { min: 0, max: 360 }, tint: [0xffc72c, 0xfff3c4, 0xffffff], emitting: false,
    }).setDepth(30);
    em.explode(12);
    s.time.delayedCall(700, () => em.destroy());
  } else if (kind === 'ripple') {
    for (let k = 0; k < 3; k++) {
      const c = s.add.circle(x, y, 18).setStrokeStyle(4, 0x7fd4ff, 1).setFillStyle(0x7fd4ff, 0).setDepth(30).setAlpha(0);
      s.tweens.add({ targets: c, scale: 3.4, alpha: { from: 1, to: 0 }, duration: 620, delay: k * 120, ease: 'Quad.out', onComplete: () => c.destroy() });
    }
  }
}

/** Rainbow beam colours (outer to inner) and how long a point of it lasts, in ms. */
const RAINBOW = [0xe5533c, 0xff8a1f, 0xf4c430, 0x2fb37a, 0x3d8bf2, 0x9b6bf0];
const RIBBON_LIFE = 900;

/** Emitters of the second set of trails (textures from makeDecorTextures); kept in step with ui/trailPreview.ts. */
export const EMIT2: Partial<Record<TrailId, { tex: string; cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig }>> = {
  hearts: { tex: 'fx-heart', cfg: { speed: { min: 40, max: 100 }, lifespan: 1300, gravityY: -40, quantity: 1, frequency: 30, rotate: { min: -20, max: 20 }, scale: { start: 1.1, end: 0.5 }, alpha: { start: 1, end: 0 }, tint: [0xff5e9c, 0xff8ac2, 0xffd1e6] } },
  sakura: { tex: 'fx-petal', cfg: { speed: { min: 60, max: 150 }, lifespan: 1400, gravityY: 70, quantity: 1, frequency: 24, rotate: { start: 0, end: 540 }, scale: { start: 1.1, end: 0.7 }, alpha: { start: 1, end: 0 }, tint: [0xffb7d0, 0xffd6e4, 0xff9ec0] } },
  leaves: { tex: 'fx-leaf', cfg: { speed: { min: 70, max: 160 }, lifespan: 1400, gravityY: 120, quantity: 1, frequency: 28, rotate: { start: 0, end: 600 }, scale: { start: 1, end: 0.75 }, alpha: { start: 1, end: 0 }, tint: [0xe5533c, 0xff8a1f, 0xf4c430, 0xc2421f] } },
  snow: { tex: 'fx-flake', cfg: { speed: { min: 30, max: 90 }, lifespan: 1500, gravityY: 40, quantity: 1, frequency: 22, rotate: { start: 0, end: 240 }, scale: { start: 1, end: 0.45 }, alpha: { start: 1, end: 0 }, tint: [0xffffff, 0xbfe3ff] } },
  bubbles: { tex: 'fx-bubble', cfg: { speed: { min: 20, max: 60 }, lifespan: 1300, gravityY: -60, quantity: 1, frequency: 40, scale: { start: 0.55, end: 1.25 }, alpha: { start: 0.95, end: 0 }, tint: [0xbfe8ff, 0xffffff, 0xd9c8ff] } },
};

/** The trail for this kind: the 1.2.0 ones (kz/fx.ts) need the flight's destination for their letters. */
export function makeTrail(s: Phaser.Scene, kind: TrailId, slow: number, dest: () => string): { update(x: number, y: number, rotation: number, now: number): void; stop(): void } {
  return isKzTrail(kind) ? new KzTrail(s, kind, slow, dest) : new Trail(s, kind, slow);
}

/** The trail behind one cart: on its way from the garage to a dock, and as it drives off the map. */
export class Trail {
  private em: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private lastBurst = 0;
  private x = 0;
  private y = 0;
  /** Where the last smoke puff or firework burst went (null before the first one). */
  private last: { x: number; y: number } | null = null;
  /** Rainbow: the light beam drawn along the cart's recent path, fading with age. */
  private ribbon: Phaser.GameObjects.Graphics | null = null;
  private path: { x: number; y: number; t: number }[] = [];
  private fading = false;
  constructor(private s: Phaser.Scene, private kind: TrailId, private slow = 1) {
    if (kind === 'confetti') {
      this.em = s.add.particles(0, 0, 'fx-conf', {
        speed: { min: 140, max: 260 }, lifespan: 1100, gravityY: 220, quantity: 3, frequency: 22,
        rotate: { start: 0, end: 720 }, scale: { start: 1.35, end: 0.7 }, alpha: { start: 1, end: 0 }, tint: BAG,
      });
    } else if (kind === 'stars') {
      this.em = s.add.particles(0, 0, 'fx-star', {
        speed: { min: 40, max: 110 }, lifespan: 1200, quantity: 1, frequency: 22,
        rotate: { min: 0, max: 360 }, scale: { start: 1.25, end: 0.15 }, alpha: { start: 1, end: 0 }, tint: [0xffc72c, 0xffe08a, 0xffffff],
      });
    } else if (kind === 'contrail') {
      this.em = s.add.particles(0, 0, 'fx-dot', {
        speed: { min: 0, max: 14 }, lifespan: 1600, quantity: 1, frequency: 9,
        scale: { start: 0.75, end: 2 }, alpha: { start: 0.6, end: 0 }, tint: 0xeef4ff,
      });
    } else if (EMIT2[kind]) {
      this.em = s.add.particles(0, 0, EMIT2[kind]!.tex, EMIT2[kind]!.cfg);
    } else if (kind === 'rainbow') {
      this.ribbon = s.add.graphics().setDepth(3);
    }
    // Nothing comes out until the first update has put the start point behind the cart.
    this.em?.stop();
    this.em?.setDepth(3);
    if (this.em) this.em.timeScale = slow;
  }
  /** Each frame while the cart moves: its centre and heading (radians, 0 = up). */
  update(x: number, y: number, rotation: number, now: number) {
    // The back of the cart: half a cart behind its centre.
    const back = rotation + Math.PI / 2;
    this.x = x + Math.cos(back) * 34;
    this.y = y + Math.sin(back) * 34;
    if (this.em) {
      // Move only where new particles start (Phaser 3.60+: moving the emitter itself would drag
      // every particle already in the air along with the cart, and nothing would trail behind).
      this.em.particleX = this.x;
      this.em.particleY = this.y;
      if (this.kind === 'contrail') {
        // Smoke is laid along the path, a puff every few pixels: emitting on a timer would leave
        // a string of beads behind a fast cart (one clump per frame, far apart).
        const from = this.last ?? { x: this.x, y: this.y };
        const d = Math.hypot(this.x - from.x, this.y - from.y);
        const n = Math.min(40, Math.max(1, Math.round(d / 6)));
        for (let i = 1; i <= n; i++) this.em.emitParticleAt(from.x + ((this.x - from.x) * i) / n, from.y + ((this.y - from.y) * i) / n, 1);
        this.last = { x: this.x, y: this.y };
      } else if (!this.em.emitting) this.em.start();
      const deg = Phaser.Math.RadToDeg(back);
      this.em.setEmitterAngle({ min: deg - 28, max: deg + 28 });
    }
    if (this.ribbon) {
      const p = this.path[this.path.length - 1];
      if (!p || Math.hypot(this.x - p.x, this.y - p.y) > 4) this.path.push({ x: this.x, y: this.y, t: now });
      this.drawRibbon(this.ribbon, now);
    }
    if (this.kind === 'fireworks') {
      // A burst every so far along the path (and every so often when slow), so a fast cart leaves
      // as many as a slow one.
      const moved = this.last ? Math.hypot(this.x - this.last.x, this.y - this.last.y) : Infinity;
      if (moved >= 55 || now - this.lastBurst > 110 / this.slow) {
        this.lastBurst = now;
        this.last = { x: this.x, y: this.y };
        const c = BAG[Math.floor(Math.random() * BAG.length)];
        const b = this.s.add.particles(this.x, this.y, 'fx-dot', {
          speed: { min: 110, max: 240 }, lifespan: 800, scale: { start: 0.9, end: 0 }, alpha: { start: 1, end: 0 }, tint: [c, c, 0xffffff], emitting: false,
        }).setDepth(3).setBlendMode(Phaser.BlendModes.ADD);
        b.timeScale = this.slow;
        b.explode(20);
        this.s.time.delayedCall(950 / this.slow, () => b.destroy());
      }
    }
  }
  /** The beam: six colour bands side by side along the path, brightest near the cart, gone after RIBBON_LIFE ms. */
  private drawRibbon(g: Phaser.GameObjects.Graphics, now: number) {
    g.clear();
    this.path = this.path.filter((p) => now - p.t < RIBBON_LIFE * this.slowLife());
    const pts = this.path;
    if (pts.length < 2) return;
    // Soft glow under the bands.
    for (let i = 1; i < pts.length; i++) {
      const a = 1 - (now - pts[i].t) / (RIBBON_LIFE * this.slowLife());
      g.lineStyle(26, 0xffffff, 0.06 * a).lineBetween(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
    }
    RAINBOW.forEach((c, j) => {
      const off = (j - 2.5) * 3.6;
      for (let i = 1; i < pts.length; i++) {
        const a = 1 - (now - pts[i].t) / (RIBBON_LIFE * this.slowLife());
        const dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y, len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * off, ny = (dx / len) * off;
        g.lineStyle(4.2, c, 0.9 * a).lineBetween(pts[i - 1].x + nx, pts[i - 1].y + ny, pts[i].x + nx, pts[i].y + ny);
      }
    });
  }
  private slowLife() {
    return 1 / this.slow;
  }
  /** The cart has parked: let what is in the air fade, then clean up. */
  stop() {
    if (this.ribbon && !this.fading) {
      // Keep fading the beam where the cart left it, then remove it.
      this.fading = true;
      const g = this.ribbon;
      const tick = () => {
        // The graphics object is passed in: this.ribbon is already cleared (the cart is done with it).
        this.drawRibbon(g, this.s.time.now);
        if (!this.path.length) {
          this.s.events.off('update', tick);
          g.destroy();
        }
      };
      this.s.events.on('update', tick);
      this.s.events.once('shutdown', () => this.s.events.off('update', tick));
      this.ribbon = null;
      return;
    }
    if (!this.em) return;
    const em = this.em;
    em.stop();
    this.s.time.delayedCall(1800 / this.slow, () => em.destroy());
    this.em = null;
  }
}
