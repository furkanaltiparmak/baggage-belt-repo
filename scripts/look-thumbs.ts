// Thumbnails of the 1.3.0 looks for the panel's shop page: each look's shop-card picture (src/ui/lookArt.ts
// paintLook, the game's own drawings) drawn into a square with a transparent background, as <id>.png
// (256 px) and <id>@2x.png (512 px). No browser: the drawing goes through a small SVG stand-in for the
// 2D canvas and sharp (already in node_modules through @capacitor/assets) turns it into PNG.
// Run again whenever a look changes: npm run look-thumbs [-- --out <folder>]
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { LOOKS } from '../src/core/cosmetics.ts';
import { CanvasPen, paintLook, SIZES } from '../src/ui/lookArt.ts';

const require = createRequire(import.meta.url);
const sharp = require('sharp') as (b: Buffer, o?: object) => { png: () => { toBuffer: () => Promise<Buffer> } };

const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const OUT = resolve(arg('--out') ?? 'server/railway/play/assets/looks');
const PX = 256;

type M = [number, number, number, number, number, number];
const mul = (m: M, n: M): M => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const f = (v: number) => (Math.round(v * 1000) / 1000).toString();

/** A colour as SVG paint and opacity ("rgba(…)", "#rrggbb", or a gradient). */
function paint(v: string | SvgGradient): [string, number] {
  if (typeof v !== 'string') return [`url(#${v.id})`, 1];
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (!m) return [v, 1];
  const [r, g, b, a = '1'] = m[1].split(',').map((x) => x.trim());
  return [`rgb(${r},${g},${b})`, Number(a)];
}

class SvgGradient {
  stops: string[] = [];
  id: string; x0: number; y0: number; x1: number; y1: number;
  constructor(id: string, x0: number, y0: number, x1: number, y1: number) { this.id = id; this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1; }
  addColorStop(o: number, c: string) { const [col, a] = paint(c); this.stops.push(`<stop offset="${o}" stop-color="${col}" stop-opacity="${a}"/>`); }
}

/** The part of CanvasRenderingContext2D the shop pictures use, written out as SVG. */
class SvgCtx {
  out: string[] = [];
  defs: string[] = [];
  fillStyle: string | SvgGradient = '#000';
  strokeStyle: string | SvgGradient = '#000';
  lineWidth = 1;
  private m: M = [1, 0, 0, 1, 0, 0];
  private stack: M[] = [];
  private dash: number[] = [];
  private d = '';
  private cur = { x: 0, y: 0 };
  private grads = 0;
  save() { this.stack.push(this.m); }
  restore() { this.m = this.stack.pop() ?? [1, 0, 0, 1, 0, 0]; }
  translate(x: number, y: number) { this.m = mul(this.m, [1, 0, 0, 1, x, y]); }
  scale(x: number, y: number) { this.m = mul(this.m, [x, 0, 0, y, 0, 0]); }
  setLineDash(d: number[]) { this.dash = d; }
  createLinearGradient(x0: number, y0: number, x1: number, y1: number) { return new SvgGradient(`g${this.grads++}`, x0, y0, x1, y1); }
  beginPath() { this.d = ''; }
  moveTo(x: number, y: number) { this.d += `M${f(x)} ${f(y)}`; this.cur = { x, y }; }
  lineTo(x: number, y: number) { this.d += `L${f(x)} ${f(y)}`; this.cur = { x, y }; }
  closePath() { this.d += 'Z'; }
  arc(x: number, y: number, r: number, a0: number, a1: number) {
    const full = Math.abs(a1 - a0) >= Math.PI * 2 - 1e-6;
    const p = (a: number) => `${f(x + r * Math.cos(a))} ${f(y + r * Math.sin(a))}`;
    this.d += `${this.d ? 'L' : 'M'}${p(a0)}`;
    if (full) this.d += `A${f(r)} ${f(r)} 0 1 1 ${p(a0 + Math.PI)}A${f(r)} ${f(r)} 0 1 1 ${p(a0)}`;
    else this.d += `A${f(r)} ${f(r)} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}`;
    this.cur = { x: x + r * Math.cos(a1), y: y + r * Math.sin(a1) };
  }
  ellipse(x: number, y: number, rx: number, ry: number) {
    this.d += `M${f(x - rx)} ${f(y)}A${f(rx)} ${f(ry)} 0 1 1 ${f(x + rx)} ${f(y)}A${f(rx)} ${f(ry)} 0 1 1 ${f(x - rx)} ${f(y)}`;
    this.cur = { x: x - rx, y };
  }
  arcTo(x1: number, y1: number, x2: number, y2: number, r: number) {
    const { x: x0, y: y0 } = this.cur;
    const v1 = { x: x0 - x1, y: y0 - y1 }, v2 = { x: x2 - x1, y: y2 - y1 };
    const l1 = Math.hypot(v1.x, v1.y), l2 = Math.hypot(v2.x, v2.y);
    const cross = v1.x * v2.y - v1.y * v2.x;
    if (r <= 0 || l1 === 0 || l2 === 0 || Math.abs(cross) < 1e-9) return this.lineTo(x1, y1);
    const ang = Math.acos(Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / (l1 * l2))));
    const t = r / Math.tan(ang / 2);
    const a = { x: x1 + (v1.x / l1) * t, y: y1 + (v1.y / l1) * t }, b = { x: x1 + (v2.x / l2) * t, y: y1 + (v2.y / l2) * t };
    this.lineTo(a.x, a.y);
    this.d += `A${f(r)} ${f(r)} 0 0 ${cross < 0 ? 1 : 0} ${f(b.x)} ${f(b.y)}`;
    this.cur = b;
  }
  private emit(d: string, how: 'fill' | 'stroke') {
    const tr = `matrix(${this.m.map(f).join(' ')})`;
    const style = how === 'fill' ? this.fillStyle : this.strokeStyle;
    if (typeof style !== 'string') this.defs.push(`<linearGradient id="${style.id}" gradientUnits="userSpaceOnUse" x1="${style.x0}" y1="${style.y0}" x2="${style.x1}" y2="${style.y1}">${style.stops.join('')}</linearGradient>`);
    const [col, a] = paint(style);
    const attrs = how === 'fill'
      ? `fill="${col}" fill-opacity="${a}"`
      : `fill="none" stroke="${col}" stroke-opacity="${a}" stroke-width="${f(this.lineWidth)}"${this.dash.length ? ` stroke-dasharray="${this.dash.join(' ')}"` : ''}`;
    // Gradients are given in the drawing's own space, so the path keeps its points and takes the transform.
    this.out.push(`<path transform="${tr}" d="${d}" ${attrs}/>`);
  }
  fill() { if (this.d) this.emit(this.d, 'fill'); }
  stroke() { if (this.d) this.emit(this.d, 'stroke'); }
  fillRect(x: number, y: number, w: number, h: number) { this.emit(`M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`, 'fill'); }
}

mkdirSync(OUT, { recursive: true });
const [w, h] = SIZES.card;
for (const id of LOOKS) {
  const c = new SvgCtx();
  paintLook(c as unknown as CanvasRenderingContext2D, new CanvasPen(c as unknown as CanvasRenderingContext2D), id, 'card');
  // The card's picture (150 × 96) fills the square's width and sits in its middle.
  const k = PX / w;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX}" viewBox="0 0 ${PX} ${PX}"><defs>${c.defs.join('')}</defs><g transform="translate(0 ${f((PX - h * k) / 2)}) scale(${f(k)})">${c.out.join('')}</g></svg>`;
  for (const [name, density] of [[`${id}.png`, 72], [`${id}@2x.png`, 144]] as const) {
    const png = await sharp(Buffer.from(svg), { density }).png().toBuffer();
    writeFileSync(resolve(OUT, name), png);
  }
}
console.log(`${LOOKS.length} looks → ${OUT} (${PX} px and @2x)`);
