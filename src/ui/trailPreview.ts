import type { TrailId } from '../game/decor.ts';

/**
 * Live preview of a departure trail for the shop (a card in the grid and the item's big view):
 * a cart drives a figure of eight on a dark apron and leaves the trail behind it. The particles use
 * the same numbers as the game's `Trail` (game/decor.ts), so what the shop shows is what a level
 * shows; sizes are scaled to the preview. Plain canvas, no Phaser: the shop opens on the home
 * screen too, where no game scene is running.
 *
 * One animation loop drives every preview on screen; a preview stops by itself once its canvas has
 * left the page (tab switched, sheet closed). With "reduce motion" on, it draws one still frame.
 */

const BAG = ['#E5533C', '#3D8BF2', '#F4C430', '#2FB37A', '#9B6BF0', '#FF8A1F', '#F27CB4', '#2CC5D6'];
const DARK = ['#9E2F1E', '#1F55AB', '#A9820F', '#1C7A52', '#6339AE', '#B35A0C', '#B4457C', '#16838F'];
/** Cart colour per trail, so the cards do not all look the same. */
const CART: Record<TrailId, number> = { none: 3, confetti: 0, stars: 2, contrail: 1, fireworks: 4 };
const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

type Tex = 'conf' | 'star' | 'dot';
interface P { x: number; y: number; vx: number; vy: number; age: number; life: number; g: number; rot: number; vrot: number; s0: number; s1: number; a0: number; a1: number; color: string; tex: Tex }
interface Emit { tex: Tex; speed: [number, number]; life: number; gravity?: number; quantity: number; every: number; spin?: number; randRot?: boolean; scale: [number, number]; alpha: [number, number]; tint: string[] }

/** Same as game/decor.ts `Trail` (Phaser emitter settings), in game pixels and milliseconds. */
const EMIT: Partial<Record<TrailId, Emit>> = {
  confetti: { tex: 'conf', speed: [140, 260], life: 1100, gravity: 220, quantity: 3, every: 22, spin: 720, scale: [1.35, 0.7], alpha: [1, 0], tint: BAG },
  stars: { tex: 'star', speed: [40, 110], life: 1200, quantity: 1, every: 22, randRot: true, scale: [1.25, 0.15], alpha: [1, 0], tint: ['#FFC72C', '#FFE08A', '#FFFFFF'] },
  contrail: { tex: 'dot', speed: [0, 14], life: 1600, quantity: 1, every: 9, scale: [0.75, 2], alpha: [0.6, 0], tint: ['#EEF4FF'] },
};
const SPREAD = (28 * Math.PI) / 180;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pickOf = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)];

class Preview {
  private ctx: CanvasRenderingContext2D;
  private parts: P[] = [];
  private t: number;
  private acc = 0;
  private burst = 0;
  private w = 0;
  private h = 0;
  constructor(readonly canvas: HTMLCanvasElement, private kind: TrailId) {
    this.ctx = canvas.getContext('2d')!;
    // Each trail starts at its own point of the loop.
    this.t = { none: 0.4, confetti: 1.1, stars: 2.3, contrail: 3.4, fireworks: 4.6 }[kind];
  }

  /** Game pixels to preview pixels: a cart about a quarter of the preview's height. */
  private get S() { return this.h / 236; }

  private fit(): boolean {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return false;
    if (w !== this.w || h !== this.h) {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.w = w;
      this.h = h;
    }
    return true;
  }

  /** Where the cart is at loop time t: a figure of eight filling the preview. */
  private at(t: number) {
    const ax = this.w * 0.36, ay = this.h * 0.3;
    return { x: this.w / 2 + Math.sin(t) * ax, y: this.h / 2 + Math.sin(2 * t) * ay };
  }

  step(dtMs: number) {
    if (!this.fit()) return;
    const S = this.S;
    // About 300 game px per second along the path, like a cart on its way to a dock.
    const p0 = this.at(this.t), p1 = this.at(this.t + 0.01);
    const len = Math.hypot(p1.x - p0.x, p1.y - p0.y) / 0.01 || 1;
    this.t += ((300 * S) / len) * (dtMs / 1000);
    const c = this.at(this.t), n = this.at(this.t + 0.01);
    const heading = Math.atan2(n.y - c.y, n.x - c.x);
    const back = heading + Math.PI;
    const bx = c.x + Math.cos(back) * 34 * S, by = c.y + Math.sin(back) * 34 * S;

    const e = EMIT[this.kind];
    if (e) {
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
      this.burst += dtMs;
      if (this.burst >= 110) {
        this.burst = 0;
        const col = pickOf(BAG);
        for (let i = 0; i < 20; i++) {
          const a = rand(0, Math.PI * 2), sp = rand(110, 240) * S;
          this.parts.push({ x: bx, y: by, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: 800, g: 0, rot: 0, vrot: 0,
            s0: 0.9, s1: 0, a0: 1, a1: 0, color: Math.random() < 0.67 ? col : '#FFFFFF', tex: 'dot' });
        }
      }
    }
    const dt = dtMs / 1000;
    for (const p of this.parts) {
      p.age += dtMs;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }
    this.parts = this.parts.filter((p) => p.age < p.life);
    this.draw(c.x, c.y, heading);
  }

  private draw(x: number, y: number, heading: number) {
    const { ctx, w, h } = this;
    const S = this.S;
    ctx.fillStyle = '#10141C';
    ctx.fillRect(0, 0, w, h);
    // Apron: faint concrete seams and the taxi line the cart follows.
    ctx.strokeStyle = 'rgba(255,255,255,.035)';
    ctx.lineWidth = 1;
    const cell = 64 * S * 1.6;
    ctx.beginPath();
    for (let gx = (w % cell) / 2; gx < w; gx += cell) { ctx.moveTo(gx, 0); ctx.lineTo(gx, h); }
    for (let gy = (h % cell) / 2; gy < h; gy += cell) { ctx.moveTo(0, gy); ctx.lineTo(w, gy); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,199,44,.22)';
    ctx.lineWidth = Math.max(1, 3 * S);
    ctx.setLineDash([10 * S, 12 * S]);
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const q = this.at((i / 120) * Math.PI * 2);
      if (i) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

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
    this.cart(x, y, heading);
  }

  /** The game's baggage cart from above (game/textures.ts "cart"), front first, with three bags on. */
  private cart(x: number, y: number, heading: number) {
    const { ctx } = this;
    const i = CART[this.kind];
    // Texture units: the game draws the 64×64 sketch at 2×, about 1 game px per unit.
    const u = this.S * 1.25;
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

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

let live: Preview[] = [];
let last = 0;
let raf = 0;
function frame(now: number) {
  const dt = Math.min(50, last ? now - last : 16);
  last = now;
  live = live.filter((p) => p.canvas.isConnected);
  for (const p of live) p.step(dt);
  raf = live.length ? requestAnimationFrame(frame) : 0;
  if (!raf) last = 0;
}

/** The canvas markup for a preview; call `startTrailPreviews` once it is on the page. */
export const trailCanvas = (id: TrailId) => `<canvas class="trailfx" data-trail="${id}" aria-hidden="true"></canvas>`;

/** Starts every preview canvas inside `root` that is not running yet. */
export function startTrailPreviews(root: ParentNode) {
  root.querySelectorAll<HTMLCanvasElement>('canvas.trailfx:not([data-on])').forEach((cv) => {
    cv.dataset.on = '1';
    const p = new Preview(cv, cv.dataset.trail as TrailId);
    if (REDUCED) {
      // One still frame, with the trail already behind the cart.
      requestAnimationFrame(() => { for (let k = 0; k < 60; k++) p.step(16); });
      return;
    }
    live.push(p);
  });
  if (live.length && !raf) raf = requestAnimationFrame(frame);
}
