import type { TrailId } from '../game/decor.ts';
import { drawKzTap, KZ_PREVIEW_TAPS, KZ_PREVIEW_TRAILS, KZ_PREVIEW_WINS, KzTrailPreview, KzWinPreview } from './kz/preview.ts';

/**
 * Live preview of a departure trail for the shop (a card in the grid and the item's big view):
 * a cart drives along the apron (the camera follows it) and leaves the trail behind it. The particles use
 * the same numbers as the game's `Trail` (game/decor.ts), so what the shop shows is what a level
 * shows, in slow motion (SLOW); sizes are scaled to the preview. Plain canvas, no Phaser: the shop opens on the home
 * screen too, where no game scene is running.
 *
 * One animation loop drives every preview on screen; a preview stops by itself once its canvas has
 * left the page (tab switched, sheet closed) and waits while it is scrolled out of view. With "reduce
 * motion" on, it draws one still frame. The 1.2.0 set's effects are drawn by ui/kz/preview.ts.
 * Previews draw at most 30 times a second and at most two move at once (taking turns when more are
 * on screen; the others show a still frame), at up to 2× pixel density. A preview started with a time
 * limit (the Showcase) stops after that much time on screen and plays again when it comes back; there
 * only one moves at a time.
 */

const BAG = ['#E5533C', '#3D8BF2', '#F4C430', '#2FB37A', '#9B6BF0', '#FF8A1F', '#F27CB4', '#2CC5D6'];
const DARK = ['#9E2F1E', '#1F55AB', '#A9820F', '#1C7A52', '#6339AE', '#B35A0C', '#B4457C', '#16838F'];
/** Cart colour per trail, so the cards do not all look the same. */
const CART: Record<TrailId, number> = { none: 3, confetti: 0, stars: 2, contrail: 1, fireworks: 4, hearts: 6, sakura: 4, leaves: 5, snow: 1, bubbles: 7, rainbow: 2, flaps: 0, tags: 6, runway: 1 };
const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

type Tex = 'conf' | 'star' | 'dot' | 'heart' | 'petal' | 'leaf' | 'flake' | 'bubble';
interface P { x: number; y: number; vx: number; vy: number; age: number; life: number; g: number; rot: number; vrot: number; s0: number; s1: number; a0: number; a1: number; color: string; tex: Tex }
interface Emit { tex: Tex; speed: [number, number]; life: number; gravity?: number; quantity: number; every: number; spin?: number; randRot?: boolean; scale: [number, number]; alpha: [number, number]; tint: string[] }

/** Same as game/decor.ts `Trail` (Phaser emitter settings), in game pixels and milliseconds. */
const EMIT: Partial<Record<TrailId, Emit>> = {
  confetti: { tex: 'conf', speed: [140, 260], life: 1100, gravity: 220, quantity: 3, every: 22, spin: 720, scale: [1.35, 0.7], alpha: [1, 0], tint: BAG },
  stars: { tex: 'star', speed: [40, 110], life: 1200, quantity: 1, every: 22, randRot: true, scale: [1.25, 0.15], alpha: [1, 0], tint: ['#FFC72C', '#FFE08A', '#FFFFFF'] },
  contrail: { tex: 'dot', speed: [0, 14], life: 1600, quantity: 1, every: 9, scale: [0.75, 2], alpha: [0.6, 0], tint: ['#EEF4FF'] },
  // Same as EMIT2 in game/decor.ts.
  hearts: { tex: 'heart', speed: [40, 100], life: 1300, gravity: -40, quantity: 1, every: 30, scale: [1.1, 0.5], alpha: [1, 0], tint: ['#FF5E9C', '#FF8AC2', '#FFD1E6'] },
  sakura: { tex: 'petal', speed: [60, 150], life: 1400, gravity: 70, quantity: 1, every: 24, spin: 540, scale: [1.1, 0.7], alpha: [1, 0], tint: ['#FFB7D0', '#FFD6E4', '#FF9EC0'] },
  leaves: { tex: 'leaf', speed: [70, 160], life: 1400, gravity: 120, quantity: 1, every: 28, spin: 600, scale: [1, 0.75], alpha: [1, 0], tint: ['#E5533C', '#FF8A1F', '#F4C430', '#C2421F'] },
  snow: { tex: 'flake', speed: [30, 90], life: 1500, gravity: 40, quantity: 1, every: 22, spin: 240, scale: [1, 0.45], alpha: [1, 0], tint: ['#FFFFFF', '#BFE3FF'] },
  bubbles: { tex: 'bubble', speed: [20, 60], life: 1300, gravity: -60, quantity: 1, every: 40, scale: [0.55, 1.25], alpha: [0.95, 0], tint: ['#BFE8FF', '#FFFFFF', '#D9C8FF'] },
};
/** Rainbow beam (game/decor.ts RAINBOW, RIBBON_LIFE). */
const RAINBOW = ['#E5533C', '#FF8A1F', '#F4C430', '#2FB37A', '#3D8BF2', '#9B6BF0'];
const RIBBON_LIFE = 900;
const SPREAD = (28 * Math.PI) / 180;
/**
 * The cart's top speed in game px per second (GameScene: about 1700). It never stops, but it slows
 * down and speeds up again in a loop of SPEED_LOOP ms (real time), as a cart does when it pulls
 * away: while it is slow, the smoke behind it has time to billow inside the small card.
 */
const CART_SPEED = 1700;
const SPEED_LOOP = 5000;
const SPEED_MIN = 0.06;
/**
 * The preview is the game in slow motion: the cart, and every particle (speed, life, fall), run
 * at this share of real time, so the trail looks exactly like a level's, only slower.
 */
const SLOW = 0.25;
const TRAIL_ORDER: TrailId[] = ['none', 'confetti', 'stars', 'contrail', 'fireworks', 'hearts', 'sakura', 'leaves', 'snow', 'bubbles', 'rainbow'];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pickOf = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)];

class Preview {
  private ctx: CanvasRenderingContext2D;
  private parts: P[] = [];
  /** The cart's distance along the road (world x, in preview px); the camera follows it. */
  private t: number;
  /** Left edge of the view in world x. */
  private cam = 0;
  /** Real time into the slow-down / speed-up loop. */
  private clock = Math.random() * SPEED_LOOP;
  private acc = 0;
  private burst = 0;
  /** Where the last smoke puff or firework burst went, as in game/decor.ts `Trail`. */
  private last: { x: number; y: number } | null = null;
  private w = 0;
  private h = 0;
  /** Rainbow: points of the beam (world coordinates) with their age, in game ms. */
  private beam: { x: number; y: number; age: number }[] = [];
  /** A 1.2.0 trail (split-flap letters, tags, runway lights). */
  private kz: KzTrailPreview | null;
  constructor(readonly canvas: HTMLCanvasElement, private kind: TrailId) {
    this.kz = KZ_PREVIEW_TRAILS.includes(kind) ? new KzTrailPreview(kind) : null;
    this.ctx = canvas.getContext('2d')!;
    // Each card starts at its own point of the road, so the cards do not weave in step.
    this.t = (TRAIL_ORDER.indexOf(kind) + 0.4) * 113;
  }

  /** Game pixels to preview pixels: a cart about a quarter of the preview's height. */
  private get S() { return this.h / 236; }

  private fit(): boolean {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return false;
    if (w !== this.w || h !== this.h) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.w = w;
      this.h = h;
    }
    return true;
  }

  /** The road: the cart drives to the right, weaving gently from lane to lane. */
  private at(x: number) {
    const wave = this.w * 1.3;
    return { x, y: this.h / 2 + Math.sin((x / wave) * Math.PI * 2) * this.h * 0.2 };
  }

  step(realMs: number) {
    if (!this.fit()) return;
    const S = this.S;
    // Game time, slowed down: the cart drives at its game speed through it.
    const dtMs = realMs * SLOW;
    this.clock = (this.clock + realMs) % SPEED_LOOP;
    // Mostly slow, with a smooth burst of speed in each loop (the square keeps it slow for longer).
    const wave = 0.5 - 0.5 * Math.cos((this.clock / SPEED_LOOP) * Math.PI * 2);
    const pace = SPEED_MIN + (1 - SPEED_MIN) * wave * wave;
    const p0 = this.at(this.t), p1 = this.at(this.t + 0.5);
    const len = Math.hypot(p1.x - p0.x, p1.y - p0.y) / 0.5 || 1;
    this.t += ((CART_SPEED * pace * S) / len) * (dtMs / 1000);
    const c = this.at(this.t), n = this.at(this.t + 0.5);
    // The camera keeps the cart a little right of centre: the trail streams out to the left.
    this.cam = c.x - this.w * 0.64;
    const heading = Math.atan2(n.y - c.y, n.x - c.x);
    const back = heading + Math.PI;
    const bx = c.x + Math.cos(back) * 34 * S, by = c.y + Math.sin(back) * 34 * S;

    const e = EMIT[this.kind];
    if (e && this.kind === 'contrail') {
      // As in the game: a puff every 6 game px along the path, not on a timer.
      const from = this.last ?? { x: bx, y: by };
      const d = Math.hypot(bx - from.x, by - from.y);
      const n = Math.min(40, Math.max(1, Math.round(d / (6 * S))));
      for (let i = 1; i <= n; i++) {
        const a = back + rand(-SPREAD, SPREAD), sp = rand(e.speed[0], e.speed[1]) * S;
        this.parts.push({ x: from.x + ((bx - from.x) * i) / n, y: from.y + ((by - from.y) * i) / n, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: e.life, g: 0,
          rot: 0, vrot: 0, s0: e.scale[0], s1: e.scale[1], a0: e.alpha[0], a1: e.alpha[1], color: pickOf(e.tint), tex: e.tex });
      }
      this.last = { x: bx, y: by };
    } else if (e) {
      this.acc += dtMs;
      while (this.acc >= e.every) {
        this.acc -= e.every;
        for (let i = 0; i < e.quantity; i++) {
          const a = back + rand(-SPREAD, SPREAD), sp = rand(e.speed[0], e.speed[1]) * S;
          this.parts.push({ x: bx, y: by, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: e.life, g: (e.gravity ?? 0) * S,
            rot: e.randRot ? rand(0, Math.PI * 2) : 0, vrot: e.spin ? ((e.spin * Math.PI) / 180) / (e.life / 1000) : 0,
            s0: e.scale[0], s1: e.scale[1], a0: e.alpha[0], a1: e.alpha[1], color: pickOf(e.tint), tex: e.tex });
        }
      }
    }
    if (this.kind === 'fireworks') {
      // As in the game: a burst every 55 game px along the path (or every 110 ms when slow).
      this.burst += dtMs;
      const moved = this.last ? Math.hypot(bx - this.last.x, by - this.last.y) : Infinity;
      if (moved >= 55 * S || this.burst >= 110) {
        this.burst = 0;
        this.last = { x: bx, y: by };
        const col = pickOf(BAG);
        for (let i = 0; i < 20; i++) {
          const a = rand(0, Math.PI * 2), sp = rand(110, 240) * S;
          this.parts.push({ x: bx, y: by, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: 800, g: 0, rot: 0, vrot: 0,
            s0: 0.9, s1: 0, a0: 1, a1: 0, color: Math.random() < 0.67 ? col : '#FFFFFF', tex: 'dot' });
        }
      }
    }
    if (this.kind === 'rainbow') {
      for (const b of this.beam) b.age += dtMs;
      const lp = this.beam[this.beam.length - 1];
      if (!lp || Math.hypot(bx - lp.x, by - lp.y) > 2 * S) this.beam.push({ x: bx, y: by, age: 0 });
      this.beam = this.beam.filter((b) => b.age < RIBBON_LIFE && b.x > this.cam - 30 * S);
    }
    this.kz?.step(bx, by, back, dtMs, S, this.cam - 30 * S);
    const dt = dtMs / 1000;
    for (const p of this.parts) {
      p.age += dtMs;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }
    // Gone once the road has carried it out of view (or its life is over).
    const left = this.cam - 30 * S;
    this.parts = this.parts.filter((p) => p.age < p.life && p.x > left);
    this.draw(c.x, c.y, heading);
  }

  private draw(x: number, y: number, heading: number) {
    const { ctx, w, h } = this;
    const S = this.S;
    ctx.fillStyle = '#10141C';
    ctx.fillRect(0, 0, w, h);
    const cam = this.cam;
    // Apron passing by: faint concrete seams and the service road's dashed lane lines, moving with
    // the camera so the cart is seen to drive.
    ctx.strokeStyle = 'rgba(255,255,255,.035)';
    ctx.lineWidth = 1;
    const cell = 64 * S * 1.6;
    ctx.beginPath();
    for (let gx = cell - (((cam % cell) + cell) % cell); gx < w; gx += cell) { ctx.moveTo(gx, 0); ctx.lineTo(gx, h); }
    for (let gy = (h % cell) / 2; gy < h; gy += cell) { ctx.moveTo(0, gy); ctx.lineTo(w, gy); }
    ctx.stroke();
    ctx.lineWidth = Math.max(1, 3 * S);
    ctx.setLineDash([10 * S, 12 * S]);
    ctx.lineDashOffset = cam;
    ctx.beginPath();
    for (const ly of [h * 0.14, h * 0.86]) { ctx.moveTo(0, ly); ctx.lineTo(w, ly); }
    ctx.strokeStyle = 'rgba(255,199,44,.24)';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.strokeStyle = 'rgba(255,255,255,.07)';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.save();
    ctx.translate(-cam, 0);

    if (this.beam.length > 1) {
      // The beam: a soft glow, then six colour bands side by side, fading with age.
      const pts = this.beam;
      ctx.lineCap = 'round';
      for (let i = 1; i < pts.length; i++) {
        const a = 1 - pts[i].age / RIBBON_LIFE;
        ctx.strokeStyle = `rgba(255,255,255,${(0.06 * a).toFixed(3)})`;
        ctx.lineWidth = 26 * S * 1.15;
        ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
      }
      RAINBOW.forEach((c, j) => {
        const off = (j - 2.5) * 3.6 * S * 1.15;
        ctx.strokeStyle = c;
        ctx.lineWidth = 4.4 * S * 1.15;
        for (let i = 1; i < pts.length; i++) {
          const dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y, len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * off, ny = (dx / len) * off;
          ctx.globalAlpha = 0.9 * (1 - pts[i].age / RIBBON_LIFE);
          ctx.beginPath(); ctx.moveTo(pts[i - 1].x + nx, pts[i - 1].y + ny); ctx.lineTo(pts[i].x + nx, pts[i].y + ny); ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;
    }
    if (this.kind === 'fireworks') ctx.globalCompositeOperation = 'lighter';
    for (const p of this.parts) {
      const u = p.age / p.life;
      // Particles a little bigger than in a level, so they read on a small card.
      const sc = (p.s0 + (p.s1 - p.s0) * u) * S * 1.15;
      const a = p.a0 + (p.a1 - p.a0) * u;
      if (a <= 0.01 || sc <= 0.01) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(sc, sc);
      if (p.tex === 'dot') {
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.tex === 'conf') {
        rrect(ctx, -4, -6.5, 8, 13, 2);
        ctx.fill();
      } else if (p.tex !== 'star') {
        shape(ctx, p.tex);
      } else {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? 4.5 : 11, ang = -Math.PI / 2 + (i * Math.PI) / 5;
          ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.kz?.draw(ctx, S);
    this.cart(x, y, heading);
    ctx.restore();
  }

  private cart(x: number, y: number, heading: number) {
    drawCart(this.ctx, x, y, heading, CART[this.kind], this.S * 1.25);
  }
}

/** The game's baggage cart from above (game/textures.ts "cart"), front first, with three bags on; u = px per sketch unit. */
function drawCart(ctx: CanvasRenderingContext2D, x: number, y: number, heading: number, i: number, u: number) {
  {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading + Math.PI / 2);
    ctx.scale(u, u);
    ctx.translate(-32, -31);
    ctx.fillStyle = 'rgba(5,7,12,.45)'; rrect(ctx, 11, 8, 44, 52, 9); ctx.fill();
    ctx.fillStyle = BAG[i]; rrect(ctx, 10, 5, 44, 52, 9); ctx.fill();
    ctx.strokeStyle = DARK[i]; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#1A2030'; rrect(ctx, 14, 8, 36, 13, 4.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; rrect(ctx, 16, 10, 32, 2.5, 1.25); ctx.fill();
    ctx.fillStyle = '#FFF3C4'; rrect(ctx, 15, 4.4, 6, 2.6, 1.3); ctx.fill(); rrect(ctx, 43, 4.4, 6, 2.6, 1.3); ctx.fill();
    ctx.fillStyle = '#101521'; rrect(ctx, 14, 24, 36, 30, 4); ctx.fill();
    [26.5, 35.6, 44.7].forEach((sy, k) => {
      const b = (i + 2 + k * 3) % 8;
      ctx.fillStyle = BAG[b]; rrect(ctx, 17, sy - 3.6, 30, 7.4, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.22)'; rrect(ctx, 18.5, sy - 2.8, 27, 1.6, .8); ctx.fill();
    });
    ctx.restore();
  }
}

/** Fits a canvas to its box at the screen's pixel ratio; false while it has no size yet. */
function fitCanvas(cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D, size: { w: number; h: number }) {
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return false;
  if (w !== size.w || h !== size.h) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    size.w = w;
    size.h = h;
  }
  return true;
}

/**
 * Tap effect preview: a cart in its garage bay is tapped every couple of seconds and the effect
 * plays (as game/decor.ts tapEffect: a burst of stars, or rings like ripples on water).
 */
class TapPreview {
  private ctx: CanvasRenderingContext2D;
  private size = { w: 0, h: 0 };
  private clock = 0;
  private sparks: { x: number; y: number; vx: number; vy: number; age: number; rot: number; color: string }[] = [];
  private fired = false;
  constructor(readonly canvas: HTMLCanvasElement, private kind: string) {
    this.ctx = canvas.getContext('2d')!;
  }
  step(realMs: number) {
    if (!fitCanvas(this.canvas, this.ctx, this.size)) return;
    const { ctx } = this;
    const { w, h } = this.size;
    const S = h / 236;
    const LOOP = 2200;
    this.clock = (this.clock + realMs) % LOOP;
    const cx = w / 2, cy = h / 2;
    if (this.clock < realMs) this.fired = false;
    if (!this.fired && this.clock > 500) {
      this.fired = true;
      if (this.kind === 'sparkle')
        for (let k = 0; k < 12; k++) {
          const a = rand(0, Math.PI * 2), sp = rand(120, 230) * S;
          this.sparks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, rot: rand(0, 6), color: pickOf(['#FFC72C', '#FFF3C4', '#FFFFFF']) });
        }
    }
    ctx.fillStyle = '#1C2230';
    ctx.fillRect(0, 0, w, h);
    const cell = 120 * S;
    ctx.strokeStyle = '#2E3748';
    ctx.lineWidth = Math.max(1, 2 * S);
    for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) { rrect(ctx, cx - cell / 2 + gx * cell + 4, cy - cell / 2 + gy * cell + 4, cell - 8, cell - 8, 12 * S); ctx.stroke(); }
    // The tap: a little press of the cart.
    const t = this.clock - 500;
    const press = t > 0 && t < 220 ? 1 - Math.sin((t / 220) * Math.PI) * 0.1 : 1;
    drawCart(ctx, cx, cy, -Math.PI / 2, 1, S * 1.6 * press);
    if (this.kind === 'ripple' && t > 0)
      for (let k = 0; k < 3; k++) {
        const u = (t - k * 120) / 620;
        if (u <= 0 || u >= 1) continue;
        ctx.globalAlpha = 1 - u;
        ctx.strokeStyle = '#7FD4FF';
        ctx.lineWidth = 4 * S;
        ctx.beginPath();
        ctx.arc(cx, cy, 18 * S * (1 + u * 2.4), 0, Math.PI * 2);
        ctx.stroke();
      }
    ctx.globalAlpha = 1;
    if (KZ_PREVIEW_TAPS.includes(this.kind)) drawKzTap(ctx, this.kind, t, cx, cy, S * 1.3);
    const dt = realMs / 1000;
    for (const p of this.sparks) {
      p.age += realMs;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const u = p.age / 520;
      ctx.globalAlpha = Math.max(0, 1 - u);
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(S * (0.95 - 0.95 * u) * 1.2, S * (0.95 - 0.95 * u) * 1.2);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 4.5 : 11, a = -Math.PI / 2 + (i * Math.PI) / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    this.sparks = this.sparks.filter((p) => p.age < 520);
    // A fingertip comes down for the tap.
    if (t > -260 && t < 320) {
      const k = t < 0 ? 1 + t / 260 : 1 - Math.max(0, t - 120) / 200;
      ctx.globalAlpha = Math.max(0, Math.min(1, k)) * 0.85;
      ctx.fillStyle = '#F4F1E8';
      ctx.beginPath();
      ctx.arc(cx + 14 * S + (1 - Math.min(1, k)) * 30 * S, cy + 18 * S + (1 - Math.min(1, k)) * 30 * S, 16 * S, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

/** Win celebration preview: the win card's stars over the celebration (confetti, balloons or lanterns), on a loop. */
class WinPreview {
  private ctx: CanvasRenderingContext2D;
  private size = { w: 0, h: 0 };
  private bits: { x: number; y: number; v: number; sway: number; age: number; life: number; color: string; rot: number }[] = [];
  private acc = 0;
  constructor(readonly canvas: HTMLCanvasElement, private kind: string) {
    this.ctx = canvas.getContext('2d')!;
  }
  step(realMs: number) {
    if (!fitCanvas(this.canvas, this.ctx, this.size)) return;
    const { ctx } = this;
    const { w, h } = this.size;
    const S = h / 236;
    const rising = this.kind !== 'confetti';
    this.acc += realMs;
    const every = this.kind === 'confetti' ? 60 : this.kind === 'balloons' ? 360 : 420;
    while (this.acc > every) {
      this.acc -= every;
      const life = rising ? rand(3600, 5000) : rand(2400, 3400);
      this.bits.push({ x: rand(0.06, 0.94) * w, y: rising ? h + 30 * S : -14 * S, v: (h + 60 * S) / (life / 1000), sway: rand(0, 6), age: 0, life, rot: rand(0, 6),
        color: this.kind === 'lanterns' ? '#FFB347' : pickOf(['#E5533C', '#3D8BF2', '#F4C430', '#2FB37A', '#9B6BF0', '#F27CB4', '#FF8A1F']) });
    }
    ctx.fillStyle = '#0E121A';
    ctx.fillRect(0, 0, w, h);
    const draw = () => {
      for (const b of this.bits) {
        const x = b.x + Math.sin(b.age / 500 + b.sway) * 10 * S;
        if (this.kind === 'confetti') {
          ctx.save(); ctx.translate(x, b.y); ctx.rotate(b.rot + b.age / 200); ctx.fillStyle = b.color; rrect(ctx, -4 * S, -6 * S, 8 * S, 12 * S, 2 * S); ctx.fill(); ctx.restore();
        } else if (this.kind === 'balloons') {
          ctx.strokeStyle = 'rgba(201,208,220,.6)'; ctx.lineWidth = 1.2 * S; ctx.beginPath(); ctx.moveTo(x, b.y + 18 * S); ctx.quadraticCurveTo(x - 4 * S, b.y + 30 * S, x, b.y + 42 * S); ctx.stroke();
          const g = ctx.createRadialGradient(x - 5 * S, b.y - 6 * S, 1, x, b.y, 18 * S); g.addColorStop(0, '#ffffffcc'); g.addColorStop(0.3, b.color); g.addColorStop(1, b.color);
          ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, b.y, 14 * S, 18 * S, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.shadowColor = '#FFB347'; ctx.shadowBlur = 16 * S;
          const g = ctx.createRadialGradient(x, b.y + 3 * S, 1, x, b.y, 16 * S); g.addColorStop(0, '#FFF3C4'); g.addColorStop(0.45, '#FFB347'); g.addColorStop(1, '#E5633C');
          ctx.fillStyle = g; rrect(ctx, x - 11 * S, b.y - 14 * S, 22 * S, 28 * S, 8 * S); ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    };
    // Card with three stars (behind the celebration for confetti, as in the game; in front otherwise).
    const card = () => {
      ctx.fillStyle = '#1F2633'; rrect(ctx, w * 0.2, h * 0.32, w * 0.6, h * 0.36, 16 * S); ctx.fill();
      ctx.strokeStyle = '#FFC72C'; ctx.lineWidth = 2 * S; ctx.stroke();
      [-1, 0, 1].forEach((k) => {
        const sx = w / 2 + k * 32 * S, sy = h / 2 - (k ? 0 : 6 * S), r = (k ? 12 : 15) * S;
        ctx.fillStyle = '#FFC72C'; ctx.beginPath();
        for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5; ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill();
      });
    };
    card();
    draw();
    const dt = realMs / 1000;
    for (const b of this.bits) {
      b.age += realMs;
      b.y += (rising ? -1 : 1) * b.v * dt;
    }
    this.bits = this.bits.filter((b) => b.age < b.life);
  }
}

/** The second set's particle shapes, as in game/decor.ts makeDecorTextures (centred, game px). */
function shape(ctx: CanvasRenderingContext2D, tex: Tex) {
  ctx.beginPath();
  if (tex === 'heart') {
    ctx.arc(-4, -3, 5, 0, Math.PI * 2); ctx.arc(4, -3, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8.6, -1); ctx.lineTo(8.6, -1); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
  } else if (tex === 'petal') {
    ctx.ellipse(0, 0, 6.5, 4, 0, 0, Math.PI * 2); ctx.fill();
  } else if (tex === 'leaf') {
    [[0, -11], [3, -5], [8, -7], [6, -1], [11, 0], [6, 3], [7, 8], [2, 6], [0, 11], [-2, 6], [-7, 8], [-6, 3], [-11, 0], [-6, -1], [-8, -7], [-3, -5]].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath(); ctx.fill();
  } else if (tex === 'flake') {
    ctx.strokeStyle = ctx.fillStyle as string; ctx.lineWidth = 2.4;
    for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; ctx.moveTo(-Math.cos(a) * 9, -Math.sin(a) * 9); ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); }
    ctx.stroke();
  } else if (tex === 'bubble') {
    ctx.strokeStyle = ctx.fillStyle as string; ctx.lineWidth = 2;
    ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha *= 0.85; ctx.beginPath(); ctx.arc(-4, -4, 2.5, 0, Math.PI * 2); ctx.fill();
  }
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * `limit`: ms of play on screen before the preview stops (0: no limit); `left`: what is left of it.
 * `drawn`: its first frame is on the canvas (a preview waiting for its turn shows that still frame).
 */
interface Live { canvas: HTMLCanvasElement; step: (ms: number) => void; limit: number; left: number; drawn: boolean; played: number }
let live: Live[] = [];
let last = 0;
let raf = 0;
/** At most 30 frames a second: half the work of the screen's rate, and the slow-motion trails look the same. */
const FRAME_MS = 1000 / 30 - 2;
/** At most this many previews move at once, the most visible first; the others hold a still frame. */
const MAX_PLAYING = 2;
/** A page whose previews are all time-limited (the Showcase) moves only one at a time. */
const maxPlaying = () => (live.length && live.every((p) => p.limit) ? 1 : MAX_PLAYING);
/** With more previews on screen than that, the moving ones change every TURN_MS (least played first). */
const TURN_MS = 5000;
let playing: Live[] = [];
let turnLeft = 0;
/** Canvases on screen, with how much of each is visible (the others wait). */
const ratio = new Map<Element, number>();
const io = typeof IntersectionObserver !== 'undefined'
  ? new IntersectionObserver((list) => {
    for (const e of list) {
      if (e.isIntersecting && e.intersectionRatio > 0) {
        // Back on screen: a preview with a time limit plays again for that long.
        if (!ratio.has(e.target)) for (const p of live) if (p.canvas === e.target) p.left = p.limit;
        ratio.set(e.target, e.intersectionRatio);
      } else ratio.delete(e.target);
    }
    turnLeft = 0;
    wake();
  }, { threshold: [0, 0.25, 0.5, 0.75, 1] })
  : null;
/**
 * The page on top: the newest open pop-up (#modal > .mwrap.in), or none. The observer cannot see that
 * a pop-up covers a canvas, so a preview under the top pop-up (the Effects tab under an item's own
 * page) counts as off screen and the one the player looks at keeps playing.
 */
let top: Element | null | undefined;
function topLayer() {
  if (top === undefined) {
    const open = document.querySelectorAll('#modal > .mwrap.in');
    top = open.length ? open[open.length - 1] : null;
  }
  return top;
}
const onScreen = (p: Live) => {
  if (!p.canvas.isConnected || (io && !ratio.has(p.canvas))) return false;
  const layer = topLayer();
  return !layer || layer.contains(p.canvas);
};
/** Call when a pop-up opens or closes: the previews on the new top page start, the others stop. */
export function wakePreviews() {
  top = undefined;
  turnLeft = 0;
  wake();
}
const canPlay = (p: Live) => onScreen(p) && (!p.limit || p.left > 0);
/** Something to do now: a first frame to draw, or a preview that may move. */
const busy = () => live.some((p) => onScreen(p) && (!p.drawn || canPlay(p)));
function wake() {
  top = undefined;
  if (!raf && busy()) raf = requestAnimationFrame(frame);
}
function frame(now: number) {
  raf = requestAnimationFrame(frame);
  if (last && now - last < FRAME_MS) return;
  const dt = Math.min(50, last ? now - last : 16);
  last = now;
  top = undefined;
  live = live.filter((p) => p.canvas.isConnected || (io?.unobserve(p.canvas), ratio.delete(p.canvas), false));
  // Who moves: the same ones for a turn, unless one left the screen or ran out of time.
  turnLeft -= dt;
  if (turnLeft <= 0 || playing.some((p) => !canPlay(p)) || playing.length < maxPlaying()) {
    const ready = live.filter(canPlay);
    ready.sort((a, b) => a.played - b.played || (ratio.get(b.canvas) ?? 1) - (ratio.get(a.canvas) ?? 1));
    const next = ready.slice(0, maxPlaying());
    if (turnLeft <= 0 || next.some((p) => !playing.includes(p))) turnLeft = TURN_MS;
    playing = next;
  }
  for (const p of live) {
    if (!onScreen(p)) continue;
    if (playing.includes(p)) {
      p.step(dt);
      p.drawn = true;
      p.played += dt;
      if (p.limit) p.left -= dt;
    } else if (!p.drawn) {
      p.step(16);
      p.drawn = true;
    }
  }
  if (!busy()) {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    playing = [];
  }
}

/** The canvas markup for a preview of a trail, tap effect or win celebration ("trail:stars", "tap:ripple", "win:balloons"); call `startTrailPreviews` once it is on the page. */
export const fxCanvas = (id: string) => `<canvas class="trailfx" data-fx="${id}" aria-hidden="true"></canvas>`;
export const trailCanvas = (id: TrailId) => fxCanvas(`trail:${id}`);

/** Starts every preview canvas inside `root` that is not running yet; `limitMs`: stop after that long on screen. */
export function startTrailPreviews(root: ParentNode, limitMs = 0) {
  live = live.filter((p) => p.canvas.isConnected || (io?.unobserve(p.canvas), ratio.delete(p.canvas), false));
  root.querySelectorAll<HTMLCanvasElement>('canvas.trailfx:not([data-on])').forEach((cv) => {
    cv.dataset.on = '1';
    const [kind, k] = (cv.dataset.fx ?? '').split(':');
    const p = kind === 'tap' ? new TapPreview(cv, k) : kind === 'win' ? (KZ_PREVIEW_WINS.includes(k) ? new KzWinPreview(cv, k) : new WinPreview(cv, k)) : new Preview(cv, k as TrailId);
    if (REDUCED) {
      // One still frame, with the trail already behind the cart.
      requestAnimationFrame(() => { for (let k = 0; k < 240; k++) p.step(16); });
      return;
    }
    live.push({ canvas: cv, step: (ms) => p.step(ms), limit: limitMs, left: limitMs, drawn: false, played: 0 });
    io?.observe(cv);
  });
  if (live.length && !raf) raf = requestAnimationFrame(frame);
}
