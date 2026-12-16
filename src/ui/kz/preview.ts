// Shop previews of the 1.2.0 trails, tap effects and win celebrations, drawn in the same loop and on the
// same canvases as the older ones (ui/trailPreview.ts) and with the game's own pictures (game/kz/fxArt.ts).
// Times are game milliseconds as in game/kz/fx.ts; sizes are game px times S (preview px per game px).
import { CODES, drawCorner, drawFlap, drawGlow, drawRing, drawStamp, drawTag, rrect } from '../../game/kz/fxArt.ts';

export const KZ_PREVIEW_TRAILS = ['flaps', 'tags', 'runway'];
export const KZ_PREVIEW_TAPS = ['stamp', 'focus'];
export const KZ_PREVIEW_WINS = ['fireworks', 'boarding', 'tags'];

/** Each picture drawn once at twice its size (sharp on phones), then reused. */
const cache = new Map<string, HTMLCanvasElement>();
function pic(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  let cv = cache.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = w * 2;
    cv.height = h * 2;
    const c = cv.getContext('2d')!;
    c.scale(2, 2);
    draw(c, w, h);
    cache.set(key, cv);
  }
  return cv;
}
const flap = (ch: string) => pic(`f${ch}`, 44, 56, (c, w, h) => drawFlap(c, w, h, ch));
const tag = (i: number) => pic(`t${i}`, 92, 44, (c, w, h) => drawTag(c, w, h, i));
const glow = () => pic('glow', 64, 64, drawGlow);
const stamp = () => pic('stamp', 150, 150, drawStamp);
const ring = () => pic('ring', 150, 150, drawRing);
const corner = () => pic('corner', 40, 40, drawCorner);

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const backOut = (u: number) => { const c = 1.70158; const v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; };
const cubicOut = (u: number) => 1 - (1 - u) ** 3;

/** A picture centred at x, y, scaled (game px → preview px) and turned. */
function put(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number, sx: number, sy: number, rot = 0, alpha = 1) {
  if (alpha <= 0.01 || sx <= 0 || sy <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  const w = img.width / 2, h = img.height / 2;
  ctx.drawImage(img, (-w * sx) / 2, (-h * sy) / 2, w * sx, h * sy);
  ctx.restore();
}

const WORD = 'PARIS';

/**
 * The trail behind the preview's cart (world coordinates of ui/trailPreview.ts Preview): split-flap
 * letters, luggage tags or runway lights with a light beam, as game/kz/fx.ts KzTrail.
 */
export class KzTrailPreview {
  private dist = 0;
  private i = 0;
  private px = NaN;
  private py = NaN;
  private bits: { kind: 'flap' | 'tag' | 'lamp'; x: number; y: number; x1: number; y1: number; r0: number; r1: number; age: number; n: number; side: number }[] = [];
  private beam: { x: number; y: number; age: number }[] = [];
  constructor(private kind: string) {}

  step(bx: number, by: number, back: number, dtMs: number, S: number, left: number) {
    const d = Number.isNaN(this.px) ? 0 : Math.hypot(bx - this.px, by - this.py) / S;
    this.px = bx; this.py = by;
    this.dist += d;
    for (const b of this.bits) b.age += dtMs;
    const ang = back + Math.PI;
    if (this.kind === 'flaps' && this.dist >= 46) {
      this.dist = 0;
      const ch = WORD[this.i++ % WORD.length];
      this.bits.push({ kind: 'flap', x: bx, y: by, x1: bx, y1: by, r0: 0, r1: 0, age: 0, n: ch.charCodeAt(0), side: 0 });
    } else if (this.kind === 'tags' && this.dist >= 34) {
      this.dist = 0;
      this.i++;
      const side = this.i % 2 ? 1 : -1;
      const nx = -Math.sin(ang) * side, ny = Math.cos(ang) * side, far = rand(46, 86) * S;
      const r0 = (rand(-30, 30) * Math.PI) / 180;
      this.bits.push({ kind: 'tag', x: bx, y: by, x1: bx + nx * far - Math.cos(ang) * 20 * S, y1: by + ny * far - Math.sin(ang) * 20 * S + 10 * S,
        r0, r1: r0 + (side * rand(140, 260) * Math.PI) / 180, age: 0, n: (this.i * 3) % CODES.length, side });
    } else if (this.kind === 'runway') {
      for (const p of this.beam) p.age += dtMs;
      const lp = this.beam[this.beam.length - 1];
      if (!lp || Math.hypot(bx - lp.x, by - lp.y) > 4 * S) this.beam.push({ x: bx, y: by, age: 0 });
      this.beam = this.beam.filter((p) => p.age < 900);
      if (this.dist >= 26) {
        this.dist = 0;
        for (const side of [-1, 1]) {
          const lx = bx - Math.sin(ang) * 16 * S * side, ly = by + Math.cos(ang) * 16 * S * side;
          this.bits.push({ kind: 'lamp', x: lx, y: ly, x1: lx, y1: ly, r0: 0, r1: 0, age: 0, n: 0, side });
        }
      }
    }
    const life = { flap: 1040, tag: 900, lamp: 900 };
    this.bits = this.bits.filter((b) => b.age < life[b.kind] && b.x > left);
  }

  draw(ctx: CanvasRenderingContext2D, S: number) {
    if (this.beam.length > 1) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      const P = this.beam;
      for (const [w, col, a0] of [[18, '111,168,255', 0.1], [7, '191,220,255', 0.28], [2.5, '255,255,255', 0.9]] as const) {
        ctx.lineWidth = w * S;
        for (let i = 1; i < P.length; i++) {
          ctx.strokeStyle = `rgba(${col},${(a0 * (1 - P[i].age / 900)).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(P[i - 1].x, P[i - 1].y); ctx.lineTo(P[i].x, P[i].y); ctx.stroke();
        }
      }
      ctx.restore();
    }
    for (const b of this.bits) {
      if (b.kind === 'flap') {
        const pop = backOut(clamp01(b.age / 170));
        const u = clamp01((b.age - 620) / 420), k = u * u;
        const sc = 0.95 - 0.4 * k;
        put(ctx, flap(String.fromCharCode(b.n)), b.x, b.y + 14 * S * k, sc * S, sc * pop * S, 0, 1 - k);
      } else if (b.kind === 'tag') {
        const u = cubicOut(clamp01(b.age / 900));
        const f = clamp01((b.age - 520) / 380);
        const sc = (0.62 - 0.17 * f) * S;
        put(ctx, tag(b.n), b.x + (b.x1 - b.x) * u, b.y + (b.y1 - b.y) * u, sc, sc, b.r0 + (b.r1 - b.r0) * u, 1 - f);
      } else {
        const grow = backOut(clamp01(b.age / 120));
        const f = clamp01((b.age - 380) / 520);
        const sc = (0.42 * grow - 0.22 * f) * S;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        put(ctx, glow(), b.x, b.y, sc, sc, 0, 1 - f);
        ctx.restore();
      }
    }
  }
}

/** A tap effect `t` ms after the tap on a cart at cx, cy (k: preview px per game px). */
export function drawKzTap(ctx: CanvasRenderingContext2D, kind: string, t: number, cx: number, cy: number, k: number) {
  if (t < 0) return;
  if (kind === 'stamp') {
    if (t < 120) {
      const u = (t / 120) ** 3;
      put(ctx, stamp(), cx, cy, (1.25 - 0.69 * u) * k, (1.25 - 0.69 * u) * k, ((-24 + 12 * u) * Math.PI) / 180, 0.95 * u);
    } else {
      const r = clamp01((t - 120) / 320);
      put(ctx, ring(), cx, cy, (0.5 + 0.5 * cubicOut(r)) * k, (0.5 + 0.5 * cubicOut(r)) * k, 0, 0.9 * (1 - cubicOut(r)));
      const bump = t < 240 ? 0.56 - 0.02 * Math.sin(((t - 120) / 120) * Math.PI) : 0.56;
      put(ctx, stamp(), cx, cy, bump * k, bump * k, (-12 * Math.PI) / 180, 0.95 * (1 - clamp01((t - 300) / 180)));
    }
  } else if (kind === 'focus') {
    const d = cubicOut(clamp01(t / 300));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'sepia(1) saturate(4) hue-rotate(-10deg)';
    put(ctx, glow(), cx, cy, (0.2 + 0.7 * d) * k, (0.2 + 0.7 * d) * k, 0, 1 - d);
    ctx.restore();
    const R0 = 68, R1 = 46;
    ([[-1, -1, 0], [1, -1, 90], [1, 1, 180], [-1, 1, 270]] as const).forEach(([sx, sy, a]) => {
      const inU = backOut(clamp01(t / 150));
      const out = clamp01((t - 260) / 120);
      const r = R0 + (R1 - R0) * inU - 4 * out;
      put(ctx, corner(), cx + sx * r * k, cy + sy * r * k, 0.9 * k, 0.9 * k, (a * Math.PI) / 180, clamp01(t / 150) * (1 - out));
    });
  }
}

/** Win celebration preview: the win card's stars with fireworks over a skyline, a boarding pass or a rain of tags. */
export class KzWinPreview {
  private ctx: CanvasRenderingContext2D;
  private size = { w: 0, h: 0 };
  private clock = 0;
  private acc = 0;
  private sparks: { x: number; y: number; vx: number; vy: number; age: number; color: string }[] = [];
  private tags: { x: number; y: number; v: number; rot: number; vr: number; n: number }[] = [];
  private sky: number[] = [];
  constructor(readonly canvas: HTMLCanvasElement, private kind: string) {
    this.ctx = canvas.getContext('2d')!;
    for (let i = 0; i < 14; i++) this.sky.push(rand(0.1, 0.34));
  }

  private fit() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return false;
    if (w !== this.size.w || h !== this.size.h) {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.size = { w, h };
    }
    return true;
  }

  private stars(S: number, y: number, a = 1) {
    const { ctx } = this;
    const { w } = this.size;
    ctx.globalAlpha = a;
    [-1, 0, 1].forEach((k) => {
      const sx = w / 2 + k * 32 * S, sy = y - (k ? 0 : 6 * S), r = (k ? 12 : 15) * S;
      ctx.fillStyle = '#FFC72C';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, an = -Math.PI / 2 + (i * Math.PI) / 5; ctx.lineTo(sx + Math.cos(an) * rr, sy + Math.sin(an) * rr); }
      ctx.closePath();
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  step(realMs: number) {
    if (!this.fit()) return;
    const { ctx } = this;
    const { w, h } = this.size;
    const S = h / 236;
    const dt = realMs / 1000;
    this.clock += realMs;
    ctx.fillStyle = '#0E121A';
    ctx.fillRect(0, 0, w, h);
    if (this.kind === 'fireworks') {
      this.acc += realMs;
      if (this.acc > 700) {
        this.acc = 0;
        const x = rand(0.15, 0.85) * w, y = rand(0.12, 0.4) * h, col = ['#FFC72C', '#F27CB4', '#7FD4FF', '#9B6BF0', '#2FB37A'][Math.floor(rand(0, 5))];
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * Math.PI * 2, sp = rand(60, 90) * S;
          this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, color: col });
        }
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of this.sparks) {
        p.age += realMs;
        p.vy += 40 * S * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, 1 - p.age / 1100);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.2 * S, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      this.sparks = this.sparks.filter((p) => p.age < 1100);
      // Skyline with lit windows.
      const n = this.sky.length, bw = w / n;
      ctx.fillStyle = '#141B29';
      this.sky.forEach((v, i) => ctx.fillRect(i * bw, h * (1 - v), bw + 1, h * v));
      ctx.fillStyle = '#E8C66A';
      this.sky.forEach((v, i) => {
        for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) if ((i * 7 + r * 3 + c) % 4 === 0) ctx.fillRect(i * bw + (4 + c * 8) * S, h * (1 - v) + (8 + r * 12) * S, 3 * S, 4 * S);
      });
      this.stars(S, h * 0.42);
    } else if (this.kind === 'tags') {
      this.stars(S, h * 0.42);
      this.acc += realMs;
      while (this.acc > 160) {
        this.acc -= 160;
        this.tags.push({ x: rand(0.05, 0.95) * w, y: -20 * S, v: rand(70, 110) * S, rot: rand(-1, 1), vr: rand(-2, 2), n: Math.floor(rand(0, CODES.length)) });
      }
      for (const t of this.tags) {
        t.y += t.v * dt;
        t.rot += t.vr * dt;
        put(ctx, tag(t.n), t.x, t.y, 0.55 * S, 0.55 * S, t.rot);
      }
      this.tags = this.tags.filter((t) => t.y < h + 30 * S);
    } else {
      // Boarding pass: slides in, gets its stamp, rests, then the loop starts over.
      const LOOP = 3600;
      const t = this.clock % LOOP;
      this.stars(S, h * 0.2, 1);
      const inU = cubicOut(clamp01(t / 420));
      const out = clamp01((t - 3200) / 300);
      const pw = w * 0.84, ph = h * 0.42, px = (w - pw) / 2 + (1 - inU) * w * 0.6, py = h * 0.4;
      ctx.globalAlpha = inU * (1 - out);
      ctx.fillStyle = '#F6EEDB';
      rrect(ctx, px, py, pw, ph, 8 * S); ctx.fill();
      ctx.fillStyle = '#1F2633';
      ctx.save(); rrect(ctx, px, py, pw, ph, 8 * S); ctx.clip(); ctx.fillRect(px, py, pw, ph * 0.22); ctx.restore();
      ctx.fillStyle = '#FFC72C';
      ctx.fillRect(px, py + ph * 0.22, pw, 2 * S);
      ctx.fillRect(px + 10 * S, py + ph * 0.07, pw * 0.3, ph * 0.08);
      // Tear line and stub.
      ctx.strokeStyle = 'rgba(31,38,51,.35)'; ctx.setLineDash([3 * S, 3 * S]); ctx.lineWidth = 1.5 * S;
      ctx.beginPath(); ctx.moveTo(px + pw * 0.72, py + ph * 0.24); ctx.lineTo(px + pw * 0.72, py + ph); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#C9962A';
      ctx.font = `700 ${Math.round(22 * S)}px system-ui, sans-serif`; ctx.textBaseline = 'middle';
      ctx.fillText('→', px + 10 * S, py + ph * 0.48);
      ctx.fillStyle = '#1F2633';
      ctx.fillRect(px + 36 * S, py + ph * 0.4, pw * 0.34, ph * 0.16);
      ctx.fillStyle = 'rgba(31,38,51,.4)';
      for (let i = 0; i < 3; i++) ctx.fillRect(px + 10 * S + i * pw * 0.2, py + ph * 0.72, pw * 0.12, ph * 0.1);
      for (let i = 0; i < 10; i++) ctx.fillRect(px + pw * 0.77 + i * pw * 0.019, py + ph * 0.7, (i % 3 ? 1 : 2) * S, ph * 0.18);
      ctx.globalAlpha = 1;
      if (t > 700 && out < 1) {
        const u = clamp01((t - 700) / 140);
        put(ctx, stamp(), px + pw * 0.52, py + ph * 0.55, (0.9 - 0.4 * u) * S, (0.9 - 0.4 * u) * S, -0.2, u * (1 - out) * 0.9);
      }
    }
  }
}
