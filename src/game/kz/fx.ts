// Trails and tap effects of the 1.2.0 cosmetics set (docs/tasarim/kozmetik-seti.md, "İzler", "Dokunma"),
// from the design prototype. Textures are drawn once on canvases; every motion is a short finite tween
// (the cart is moving or was just tapped, so the game runs at 60 fps then anyway).
import Phaser from 'phaser';
import { CODES, drawCorner, drawFlap, drawGlow, drawRing, drawStamp, drawTag } from './fxArt.ts';

export type KzTrailId = 'flaps' | 'tags' | 'runway';
export type KzTapId = 'stamp' | 'focus';
export const KZ_TRAILS: KzTrailId[] = ['flaps', 'tags', 'runway'];
export const KZ_TAPS: KzTapId[] = ['stamp', 'focus'];
export const isKzTrail = (k: string): k is KzTrailId => (KZ_TRAILS as string[]).includes(k);
export const isKzTap = (k: string): k is KzTapId => (KZ_TAPS as string[]).includes(k);

const rint = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

function canvasTex(s: Phaser.Scene, key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  if (s.textures.exists(key)) return key;
  const t = s.textures.createCanvas(key, w, h);
  if (!t) return key;
  draw(t.getContext(), w, h);
  t.refresh();
  return key;
}

/** Split-flap tile with one letter (made when first needed; at most a city name's letters). */
const flapTex = (s: Phaser.Scene, ch: string) => canvasTex(s, `kzf-${ch}`, 44, 56, (c, w, h) => drawFlap(c, w, h, ch));
/** Luggage tags with airport codes (also the win screen's tag rain uses these codes and colours). */
const tagKeys = (s: Phaser.Scene) => CODES.map((code, i) => canvasTex(s, `kzt-${code}`, 92, 44, (c, w, h) => drawTag(c, w, h, i)));
/** Soft light dot (runway lights, the focus effect's centre). */
const glowTex = (s: Phaser.Scene) => canvasTex(s, 'kz-glow', 64, 64, drawGlow);

/** Textures the chosen trail and tap need, made while the level opens. */
export function makeKzFx(s: Phaser.Scene, trail: string, tap: string) {
  if (trail === 'tags') tagKeys(s);
  if (trail === 'runway' || tap === 'focus') glowTex(s);
  if (tap === 'stamp') {
    canvasTex(s, 'kz-stamp', 150, 150, drawStamp);
    canvasTex(s, 'kz-ring', 150, 150, drawRing);
  }
  if (tap === 'focus') canvasTex(s, 'kz-corner', 40, 40, drawCorner);
}

const BEAM_LIFE = 900;

/** The trail behind one moving cart (same interface as decor.ts Trail). */
export class KzTrail {
  private px = NaN;
  private py = NaN;
  private dist = 0;
  private i = 0;
  private name = '';
  private path: { x: number; y: number; t: number }[] = [];
  private beam: Phaser.GameObjects.Graphics | null = null;
  private fading = false;
  constructor(private s: Phaser.Scene, private kind: KzTrailId, private slow: number, private dest: () => string) {}

  /** Each frame while the cart moves: its centre and heading (radians, 0 = up). */
  update(x: number, y: number, rotation: number, now: number) {
    const back = rotation + Math.PI / 2;
    const bx = x + Math.cos(back) * 40, by = y + Math.sin(back) * 40;
    const d = Number.isNaN(this.px) ? 0 : Math.hypot(x - this.px, y - this.py);
    this.px = x; this.py = y;
    if (d > 80) return;
    this.dist += d;
    const s = this.s;
    const ms = (v: number) => v / this.slow;
    if (this.kind === 'flaps') {
      if (this.i === 0 && this.dist < 30) return;
      if (this.dist < 46 && this.i > 0) return;
      this.dist = 0;
      if (!this.name) this.name = [...this.dest().toLocaleUpperCase(document.documentElement.lang || undefined)].join('') || 'TUG & TAG';
      const chars = [...this.name];
      const ch = chars[this.i % chars.length];
      this.i++;
      if (!ch.trim()) return;
      const o = s.add.image(bx, by, flapTex(s, ch)).setDepth(3).setScale(0.95, 0);
      s.tweens.add({ targets: o, scaleY: 0.95, duration: ms(170), ease: 'Back.out' });
      s.tweens.add({ targets: o, alpha: 0, scale: 0.55, y: by + 14, delay: ms(620), duration: ms(420), ease: 'Quad.in', onComplete: () => o.destroy() });
    } else if (this.kind === 'tags') {
      if (this.dist < 34) return;
      this.dist = 0;
      this.i++;
      const keys = tagKeys(s);
      const side = this.i % 2 ? 1 : -1;
      // Heading of travel: opposite to "back".
      const ang = back + Math.PI;
      const nx = -Math.sin(ang) * side, ny = Math.cos(ang) * side;
      const o = s.add.image(bx, by, keys[(this.i * 3) % keys.length]).setDepth(3).setScale(0.62).setAngle(rint(-30, 30));
      const far = rint(46, 86);
      s.tweens.add({ targets: o, x: bx + nx * far - Math.cos(ang) * 20, y: by + ny * far - Math.sin(ang) * 20 + 10, angle: o.angle + side * rint(140, 260), duration: ms(900), ease: 'Cubic.out' });
      s.tweens.add({ targets: o, alpha: 0, scale: 0.45, delay: ms(520), duration: ms(380), onComplete: () => o.destroy() });
    } else {
      const p = this.path[this.path.length - 1];
      if (!p || Math.hypot(bx - p.x, by - p.y) > 4) this.path.push({ x: bx, y: by, t: now });
      if (!this.beam) this.beam = s.add.graphics().setDepth(3).setBlendMode(Phaser.BlendModes.ADD);
      this.drawBeam(this.beam, now);
      if (this.dist >= 26) {
        this.dist = 0;
        const ang = back + Math.PI;
        for (const side of [-1, 1]) {
          const lx = bx - Math.sin(ang) * 16 * side, ly = by + Math.cos(ang) * 16 * side;
          const o = s.add.image(lx, ly, glowTex(s)).setDepth(3).setScale(0).setBlendMode(Phaser.BlendModes.ADD).setTint(side < 0 ? 0xdcecff : 0x9fd0ff);
          s.tweens.add({ targets: o, scale: 0.42, duration: ms(120), ease: 'Back.out' });
          s.tweens.add({ targets: o, alpha: 0, scale: 0.2, delay: ms(380), duration: ms(520), onComplete: () => o.destroy() });
        }
      }
    }
  }

  /** One light beam along the last stretch of road, three lines, fading with age. */
  private drawBeam(g: Phaser.GameObjects.Graphics, now: number) {
    const life = BEAM_LIFE / this.slow;
    this.path = this.path.filter((p) => now - p.t < life);
    g.clear();
    const P = this.path;
    for (let i = 1; i < P.length; i++) {
      const a = 1 - (now - P[i].t) / life;
      g.lineStyle(18, 0x6fa8ff, 0.1 * a).lineBetween(P[i - 1].x, P[i - 1].y, P[i].x, P[i].y);
      g.lineStyle(7, 0xbfdcff, 0.28 * a).lineBetween(P[i - 1].x, P[i - 1].y, P[i].x, P[i].y);
      g.lineStyle(2.5, 0xffffff, 0.9 * a).lineBetween(P[i - 1].x, P[i - 1].y, P[i].x, P[i].y);
    }
  }

  /** The cart has parked: the beam fades where it was; tiles and tags finish their own tweens. */
  stop() {
    this.name = '';
    this.i = 0;
    this.dist = 0;
    this.px = NaN;
    const g = this.beam;
    if (!g || this.fading) return;
    this.fading = true;
    this.beam = null;
    const tick = () => {
      this.drawBeam(g, this.s.time.now);
      if (!this.path.length) {
        this.s.events.off('update', tick);
        g.destroy();
        this.fading = false;
      }
    };
    this.s.events.on('update', tick);
    this.s.events.once('shutdown', () => this.s.events.off('update', tick));
  }
}

/** Tap effect on a cart; it rides with the cart for its short life. */
export function kzTap(s: Phaser.Scene, kind: KzTapId, cart: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject) {
  const box = s.add.container(cart.x, cart.y).setDepth(30);
  const follow = () => { if (cart.active) box.setPosition(cart.x, cart.y); };
  s.events.on('update', follow);
  const done = () => { s.events.off('update', follow); s.events.off('shutdown', done); box.destroy(); };
  s.events.once('shutdown', done);
  if (kind === 'stamp') {
    const ring = s.add.image(0, 0, 'kz-ring').setScale(0.5).setAlpha(0);
    const o = s.add.image(0, 0, 'kz-stamp').setScale(1.25).setAlpha(0).setAngle(-24);
    box.add([ring, o]);
    s.tweens.add({
      targets: o, scale: 0.56, alpha: 0.95, angle: -12, duration: 120, ease: 'Cubic.in', onComplete: () => {
        ring.setAlpha(0.9);
        s.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: 320, ease: 'Cubic.out' });
        s.tweens.add({ targets: o, scale: 0.54, duration: 60, yoyo: true });
        s.tweens.add({ targets: o, alpha: 0, delay: 180, duration: 180, onComplete: done });
      },
    });
  } else {
    const R0 = 68, R1 = 46;
    const dot = s.add.image(0, 0, 'kz-glow').setScale(0.2).setTint(0xffd75a).setBlendMode(Phaser.BlendModes.ADD);
    box.add(dot);
    s.tweens.add({ targets: dot, scale: 0.9, alpha: 0, duration: 300, ease: 'Cubic.out' });
    ([[-1, -1, 0], [1, -1, 90], [1, 1, 180], [-1, 1, 270]] as const).forEach(([sx, sy, a], i) => {
      const o = s.add.image(sx * R0, sy * R0, 'kz-corner').setAngle(a).setAlpha(0).setScale(0.9);
      box.add(o);
      s.tweens.add({ targets: o, x: sx * R1, y: sy * R1, alpha: 1, duration: 150, ease: 'Back.out' });
      s.tweens.add({ targets: o, alpha: 0, x: sx * (R1 - 4), y: sy * (R1 - 4), delay: 260, duration: 120, onComplete: i === 3 ? done : undefined });
    });
  }
}
