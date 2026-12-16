// Trails and tap effects of the 1.2.0 cosmetics set (docs/design/kozmetik-seti.md, "İzler", "Dokunma"),
// from the design prototype. Textures are drawn once on canvases; every motion is a short finite tween
// (the cart is moving or was just tapped, so the game runs at 60 fps then anyway).
import Phaser from 'phaser';
import { FONT } from '../textures.ts';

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

function rrect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/** Split-flap tile with one letter (made when first needed; at most a city name's letters). */
function flapTex(s: Phaser.Scene, ch: string) {
  return canvasTex(s, `kzf-${ch}`, 44, 56, (c, w, h) => {
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 6; c.shadowOffsetY = 3;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2a2f3a'); g.addColorStop(0.5, '#1a1e26'); g.addColorStop(0.5, '#13161c'); g.addColorStop(1, '#0c0e12');
    rrect(c, 4, 3, w - 8, h - 9, 6); c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#FFC72C'; c.font = `700 40px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(ch, w / 2, h / 2 - 1, w - 12);
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(4, h / 2 - 2, w - 8, 2);
    c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(4, h / 2, w - 8, 1);
    c.fillStyle = '#3a404c'; c.fillRect(2, h / 2 - 4, 3, 6); c.fillRect(w - 5, h / 2 - 4, 3, 6);
  });
}

const CODES = ['IST', 'CDG', 'AMS', 'JFK', 'NRT', 'FCO', 'DXB'];
const PAPER = [['#F3E7C9', '#E2CFA0'], ['#E9D7A8', '#D4BC82'], ['#F6F1E4', '#E3DACB']];
const BAND = ['#E5533C', '#3D8BF2', '#2FB37A', '#9B6BF0', '#FF8A1F', '#F27CB4', '#2CC5D6'];

/** Luggage tags with airport codes (also the win screen's tag rain uses these codes and colours). */
function tagKeys(s: Phaser.Scene) {
  return CODES.map((code, i) => canvasTex(s, `kzt-${code}`, 92, 44, (c, w, h) => {
    c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 5; c.shadowOffsetY = 2;
    const [p0, p1] = PAPER[i % 3];
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, p0); g.addColorStop(1, p1);
    c.beginPath(); c.moveTo(22, 6); c.lineTo(w - 6, 6); c.lineTo(w - 6, h - 6); c.lineTo(22, h - 6); c.lineTo(8, h / 2 + 7); c.lineTo(8, h / 2 - 7); c.closePath();
    c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = BAND[i]; c.fillRect(w - 20, 6, 8, h - 12);
    c.beginPath(); c.arc(17, h / 2, 4, 0, Math.PI * 2); c.fillStyle = '#8a7a5a'; c.fill();
    c.beginPath(); c.arc(17, h / 2, 2.4, 0, Math.PI * 2); c.fillStyle = '#1b1b1b'; c.fill();
    c.strokeStyle = '#6b5a3a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(17, h / 2); c.quadraticCurveTo(4, h / 2 - 18, 2, h / 2 - 2); c.stroke();
    c.fillStyle = '#1d222c'; c.font = `700 25px ${FONT}`; c.textBaseline = 'middle'; c.fillText(code, 28, h / 2 + 1);
    c.fillStyle = 'rgba(29,34,44,.35)'; for (let k = 0; k < 6; k++) c.fillRect(30 + k * 6, h - 11, 3, 3);
  }));
}

/** Soft light dot (runway lights, the focus effect's centre). */
const glowTex = (s: Phaser.Scene) => canvasTex(s, 'kz-glow', 64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(220,236,255,.9)'); g.addColorStop(0.45, 'rgba(140,190,255,.25)'); g.addColorStop(1, 'rgba(120,170,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
});

/** Textures the chosen trail and tap need, made while the level opens. */
export function makeKzFx(s: Phaser.Scene, trail: string, tap: string) {
  if (trail === 'tags') tagKeys(s);
  if (trail === 'runway' || tap === 'focus') glowTex(s);
  if (tap === 'stamp') {
    canvasTex(s, 'kz-stamp', 150, 150, (c, w, h) => {
      const cx = 75, cy = 75, ink = '#FFC72C';
      c.strokeStyle = ink; c.fillStyle = ink;
      c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, 62, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 52, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(cx, cy, 33, 0, Math.PI * 2); c.stroke();
      c.font = `700 15px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const txt = 'BAGGAGE BELT ★ BİNİŞ ★ ';
      for (let i = 0; i < txt.length; i++) {
        const a = -Math.PI / 2 + (i / txt.length) * Math.PI * 2;
        c.save(); c.translate(cx + Math.cos(a) * 42.5, cy + Math.sin(a) * 42.5); c.rotate(a + Math.PI / 2); c.fillText(txt[i], 0, 0); c.restore();
      }
      c.lineWidth = 8; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(cx - 15, cy + 1); c.lineTo(cx - 4, cy + 12); c.lineTo(cx + 17, cy - 12); c.stroke();
      // Worn ink: knock out a few specks.
      c.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < 140; k++) { c.globalAlpha = Math.random() * 0.7; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, Math.random() * 1.8, 0, Math.PI * 2); c.fill(); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    });
    canvasTex(s, 'kz-ring', 150, 150, (c) => {
      const g = c.createRadialGradient(75, 75, 40, 75, 75, 74);
      g.addColorStop(0, 'rgba(255,199,44,0)'); g.addColorStop(0.7, 'rgba(255,199,44,.55)'); g.addColorStop(1, 'rgba(255,199,44,0)');
      c.fillStyle = g; c.fillRect(0, 0, 150, 150);
    });
  }
  if (tap === 'focus') {
    canvasTex(s, 'kz-corner', 40, 40, (c) => {
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 11; c.beginPath(); c.moveTo(8, 32); c.lineTo(8, 8); c.lineTo(32, 8); c.stroke();
      c.strokeStyle = '#FFC72C'; c.lineWidth = 6; c.beginPath(); c.moveTo(8, 32); c.lineTo(8, 8); c.lineTo(32, 8); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(7, 30); c.lineTo(7, 7); c.lineTo(30, 7); c.stroke();
    });
  }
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
      if (!this.name) this.name = [...this.dest().toLocaleUpperCase(document.documentElement.lang || undefined)].join('') || 'BAGGAGE';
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
