// Shop effects drawn by the game scene: the trail a cart leaves while it drives from the garage to
// its dock and off the map, and the effect when a cart is tapped. Nothing here touches the rules or
// covers what the player reads. (Apron themes and their decorations were removed in 1.3.0.)
import Phaser from 'phaser';
import { isKzTrail, KZ_TAPS, KZ_TRAILS, KzTrail, type KzTapId, type KzTrailId } from './kz/fx.ts';

export type TrailId = 'none' | 'confetti' | 'stars' | 'contrail' | 'fireworks'
  // Second set (next version, switched on from the panel).
  | 'hearts' | 'sakura' | 'leaves' | 'snow' | 'bubbles' | 'rainbow'
  // 1.2.0 set (kz/fx.ts).
  | KzTrailId;
export const TRAILS: TrailId[] = ['none', 'confetti', 'stars', 'contrail', 'fireworks', 'hearts', 'sakura', 'leaves', 'snow', 'bubbles', 'rainbow', ...KZ_TRAILS];

const BAG = [0xe5533c, 0x3d8bf2, 0xf4c430, 0x2fb37a, 0x9b6bf0, 0xff8a1f, 0xf27cb4, 0x2cc5d6];

/** Small textures the trails and tap effects use (made once per game). */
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
