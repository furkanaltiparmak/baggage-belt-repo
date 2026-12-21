// Shop pictures of the 1.3.0 looks: drawn with the game's own drawings (game/art.ts) on a 2D canvas, so a
// card shows exactly what the level will. Each picture is made once (cached as an image URL) and is
// still: nothing here runs per frame.
import { CART_H, CART_W, drawBag, drawVehicle, type Pen, type Pt } from '../game/art.ts';
import { beltLook } from '../game/beltLooks.ts';
import { BOARD } from '../game/board.ts';
import { isBag, isBelt, isCar, isSet, SET_PARTS, type BagId, type BeltId, type CarId } from '../core/cosmetics.ts';
import { symbolsOn } from '../game/palette.ts';

const css = (c: number, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

/** Phaser's Graphics calls on a canvas. */
export class CanvasPen implements Pen {
  private fill = 'rgba(0,0,0,1)';
  private stroke = 'rgba(0,0,0,1)';
  private lw = 1;
  private c: CanvasRenderingContext2D;
  constructor(c: CanvasRenderingContext2D) { this.c = c; }
  fillStyle(color: number, alpha = 1) { this.fill = css(color, alpha); }
  lineStyle(width: number, color: number, alpha = 1) { this.lw = width; this.stroke = css(color, alpha); }
  fillRect(x: number, y: number, w: number, h: number) { this.c.fillStyle = this.fill; this.c.fillRect(x, y, w, h); }
  private rpath(x: number, y: number, w: number, h: number, r: number | { tl: number; tr: number; bl: number; br: number } = 20) {
    const q = typeof r === 'number' ? { tl: r, tr: r, bl: r, br: r } : r;
    const m = Math.min(w, h) / 2;
    const tl = Math.min(q.tl, m), tr = Math.min(q.tr, m), bl = Math.min(q.bl, m), br = Math.min(q.br, m);
    const c = this.c;
    c.beginPath();
    c.moveTo(x + tl, y);
    c.lineTo(x + w - tr, y); c.arcTo(x + w, y, x + w, y + tr, tr);
    c.lineTo(x + w, y + h - br); c.arcTo(x + w, y + h, x + w - br, y + h, br);
    c.lineTo(x + bl, y + h); c.arcTo(x, y + h, x, y + h - bl, bl);
    c.lineTo(x, y + tl); c.arcTo(x, y, x + tl, y, tl);
    c.closePath();
  }
  fillRoundedRect(x: number, y: number, w: number, h: number, r?: number | { tl: number; tr: number; bl: number; br: number }) { this.rpath(x, y, w, h, r); this.c.fillStyle = this.fill; this.c.fill(); }
  strokeRoundedRect(x: number, y: number, w: number, h: number, r?: number | { tl: number; tr: number; bl: number; br: number }) { this.rpath(x, y, w, h, r); this.c.strokeStyle = this.stroke; this.c.lineWidth = this.lw; this.c.stroke(); }
  fillCircle(x: number, y: number, r: number) { this.c.beginPath(); this.c.arc(x, y, r, 0, Math.PI * 2); this.c.fillStyle = this.fill; this.c.fill(); }
  strokeCircle(x: number, y: number, r: number) { this.c.beginPath(); this.c.arc(x, y, r, 0, Math.PI * 2); this.c.strokeStyle = this.stroke; this.c.lineWidth = this.lw; this.c.stroke(); }
  fillEllipse(x: number, y: number, w: number, h: number) { this.c.beginPath(); this.c.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2); this.c.fillStyle = this.fill; this.c.fill(); }
  fillTriangle(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) { this.fillPoints([{ x: x1, y: y1 }, { x: x2, y: y2 }, { x: x3, y: y3 }]); }
  fillPoints(points: Pt[]) {
    const c = this.c;
    c.beginPath();
    points.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.closePath();
    c.fillStyle = this.fill;
    c.fill();
  }
  lineBetween(x1: number, y1: number, x2: number, y2: number) { const c = this.c; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = this.stroke; c.lineWidth = this.lw; c.stroke(); }
}

/** A canvas of w × h css px at the screen's density (at most 2×), with a pen and the 2D context. */
function surface(w: number, h: number) {
  const k = Math.min(2, Math.max(1, Math.round(globalThis.devicePixelRatio || 1)));
  const cv = document.createElement('canvas');
  cv.width = w * k;
  cv.height = h * k;
  const c = cv.getContext('2d')!;
  c.scale(k, k);
  return { cv, c, pen: new CanvasPen(c) };
}

/** A vehicle at (x, y) (its centre), `size` css px tall, front up, with its headlight beam. */
function vehicle(c: CanvasRenderingContext2D, pen: Pen, look: CarId | '', color: number, x: number, y: number, size: number, beam = false) {
  const s = size / CART_H;
  c.save();
  c.translate(x - (CART_W * s) / 2, y - (CART_H * s) / 2);
  c.scale(s, s);
  if (beam) {
    const g = c.createLinearGradient(0, -40, 0, 18);
    g.addColorStop(0, 'rgba(255,243,196,0)');
    g.addColorStop(1, 'rgba(255,243,196,.42)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(22, 18); c.lineTo(106, 18); c.lineTo(122, -40); c.lineTo(6, -40); c.closePath(); c.fill();
  }
  drawVehicle(pen, 'cart', color, look, symbolsOn());
  c.restore();
}
function bag(c: CanvasRenderingContext2D, pen: Pen, look: BagId | '', color: number, x: number, y: number, size: number) {
  const s = size / 80;
  c.save();
  c.translate(x - 40 * s, y - 40 * s);
  c.scale(s, s);
  drawBag(pen, color, look, symbolsOn());
  c.restore();
}

/** A straight piece of belt from x0 to x1 at y (`bw` wide), with its slats, and a dock bay under it. */
function belt(c: CanvasRenderingContext2D, look: BeltId | '', x0: number, x1: number, y: number, bw: number, bays = 0, bayH = 0) {
  const L = beltLook(look);
  const p = { ...BOARD, ...L.pal };
  const band = (w: number, col: number, a = 1) => { c.fillStyle = css(col, a); c.fillRect(x0, y - w / 2, x1 - x0, w); };
  if (L.bay.glow) { band(bw + 12, p.beltEdge, 0.1); band(bw + 8, p.beltEdge, 0.14); }
  band(bw + 6, p.beltEdge);
  band(bw, p.belt);
  band(bw * 0.72, p.beltIn);
  // Slats across the belt.
  const gap = L.slatGap * (bw / 58);
  for (let x = x0 + gap / 2; x < x1; x += gap) {
    const h = bw * 0.78;
    if (L.slat === 'slat-plank') { c.fillStyle = '#A8743F'; c.fillRect(x - bw * 0.12, y - h / 2, bw * 0.24, h); c.fillStyle = '#5E3A1C'; c.fillRect(x + bw * 0.1, y - h / 2, bw * 0.03, h); }
    else if (L.slat === 'slat-roller') { c.fillStyle = '#8C95A3'; c.fillRect(x - bw * 0.09, y - h / 2, bw * 0.18, h); c.fillStyle = '#DFE4EC'; c.fillRect(x - bw * 0.06, y - h / 2, bw * 0.05, h); }
    else if (L.slat === 'slat-tie') { c.fillStyle = '#6A4A30'; c.fillRect(x - bw * 0.07, y - bw * 0.47, bw * 0.14, bw * 0.94); }
    else if (L.slat === 'slat-chevron') {
      c.strokeStyle = css(L.slatTint); c.lineWidth = bw * 0.08;
      c.beginPath(); c.moveTo(x + bw * 0.08, y - h / 2); c.lineTo(x - bw * 0.08, y); c.lineTo(x + bw * 0.08, y + h / 2); c.stroke();
    } else { c.fillStyle = css(L.slatTint); c.fillRect(x - 1, y - h / 2, 2, h); }
  }
  if (L.rails) for (const off of [-0.22, 0.22]) { c.fillStyle = '#8E96A3'; c.fillRect(x0, y + off * bw - 2, x1 - x0, 4); c.fillStyle = '#DFE4EC'; c.fillRect(x0, y + off * bw - 2, x1 - x0, 1.2); }
  if (!bays) return;
  // Bays under the belt: the hazard stripe and the frames in the look's style.
  const top = y + bw / 2 + 10, w = (x1 - x0 - 12) / bays;
  for (let x = x0 + 6, i = 0; x < x1 - 6; x += 10, i++) { c.fillStyle = css(L.bay.stripe[i % 2]); c.fillRect(x, top - 4, Math.min(10, x1 - 6 - x), 4); }
  for (let d = 0; d < bays; d++) {
    const bx = x0 + 6 + d * w + 3, bwid = w - 6, r = 8;
    c.beginPath(); c.moveTo(bx, top); c.lineTo(bx, top + bayH - r); c.arcTo(bx, top + bayH, bx + r, top + bayH, r); c.lineTo(bx + bwid - r, top + bayH); c.arcTo(bx + bwid, top + bayH, bx + bwid, top + bayH - r, r); c.lineTo(bx + bwid, top);
    if (L.bay.glow) { c.strokeStyle = css(L.bay.color, 0.15); c.lineWidth = 7; c.stroke(); }
    c.strokeStyle = css(L.bay.color); c.lineWidth = 2.5; c.setLineDash(L.bay.dash ? [6, 4] : []); c.stroke(); c.setLineDash([]);
    if (L.bay.rivets) { c.fillStyle = '#8C95A3'; for (let yy = top + 6; yy < top + bayH - 6; yy += 11) { c.beginPath(); c.arc(bx, yy, 1.6, 0, 7); c.arc(bx + bwid, yy, 1.6, 0, 7); c.fill(); } }
    if (L.bay.bumpers) { c.fillStyle = '#111318'; c.fillRect(bx - 3.5, top - 1, 7, 6); c.fillRect(bx + bwid - 3.5, top - 1, 7, 6); c.fillStyle = '#E5533C'; c.fillRect(bx - 2.5, top, 5, 2.5); c.fillRect(bx + bwid - 2.5, top, 5, 2.5); }
  }
}

const cache = new Map<string, string>();
/** Picture sizes: a shop card, the product sheet's big look, the win screen's hint row. */
export type ArtSize = 'card' | 'big' | 'hint';
export const SIZES: Record<ArtSize, [number, number]> = { card: [150, 96], big: [330, 210], hint: [64, 64] };

/**
 * A look's picture as an image URL: three vehicles (red, blue, yellow) for a vehicle look, four bags
 * for a pattern, a belt with bags and bays for a belt look, all three for a set. `color` turns the
 * big picture's middle vehicle to that colour (the product sheet's colour dots).
 */
export function lookUrl(id: string, size: ArtSize, color = 1): string {
  const key = `${id}|${size}|${color}|${symbolsOn() ? 1 : 0}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const [w, h] = SIZES[size];
  const { cv, c, pen } = surface(w, h);
  c.fillStyle = '#1C1F33';
  c.fillRect(0, 0, w, h);
  paintLook(c, pen, id, size, color);
  const url = cv.toDataURL('image/png');
  cache.set(key, url);
  return url;
}

/**
 * Draws a look's picture of `size` (SIZES, css px) on `c` from its top left, with no background: the
 * shop's pictures and the panel's thumbnails (scripts/look-thumbs.ts) are the same drawing.
 */
export function paintLook(c: CanvasRenderingContext2D, pen: Pen, id: string, size: ArtSize, color = 1) {
  const [w, h] = SIZES[size];
  // "std-car", "std-bag", "std-belt": the standard look of that slot (the Look tab's first card).
  if (id.startsWith('std-')) id = id === 'std-car' ? 'car-' : id === 'std-bag' ? 'bag-' : 'belt-';
  const parts = isSet(id) ? SET_PARTS[id] : null;
  const car = (parts ? parts[0] : isCar(id) ? id : '') as CarId | '';
  const bg = (parts ? parts[1] : isBag(id) ? id : '') as BagId | '';
  const bt = (parts ? parts[2] : isBelt(id) ? id : '') as BeltId | '';
  if (size === 'hint') {
    if (isCar(id) || parts) vehicle(c, pen, car, 0, w / 2, h / 2, h * 0.9);
    else if (isBag(id)) bag(c, pen, bg, 0, w / 2, h / 2, h * 0.95);
    else { belt(c, bt, 0, w, h * 0.4, h * 0.36); bag(c, pen, '', 0, w * 0.35, h * 0.38, h * 0.34); bag(c, pen, '', 1, w * 0.7, h * 0.38, h * 0.34); }
  } else if (size === 'big' || parts) {
    // A small piece of the play screen: belt with bags, bays, vehicles below.
    const bw = h * 0.13;
    belt(c, bt, 0, w, h * 0.16, bw, 4, h * 0.3);
    [0, 1, 2, 3, 5].forEach((col, i) => bag(c, pen, bg, col, w * (0.12 + i * 0.19), h * 0.15, bw * 1.25));
    const cy = h * 0.76, sz = h * 0.4;
    vehicle(c, pen, car, 0, w * 0.2, cy, sz);
    vehicle(c, pen, car, color, w * 0.5, cy, sz, true);
    vehicle(c, pen, car, 2, w * 0.8, cy, sz);
  } else if (isCar(id) || id === 'car-') {
    vehicle(c, pen, car, 0, w * 0.2, h * 0.58, h * 0.72);
    vehicle(c, pen, car, 1, w * 0.5, h * 0.58, h * 0.72, true);
    vehicle(c, pen, car, 2, w * 0.8, h * 0.58, h * 0.72);
  } else if (isBag(id) || id === 'bag-') {
    [0, 1, 2, 3].forEach((col, i) => bag(c, pen, bg, col, w * (0.14 + i * 0.24), h * 0.52, h * 0.62));
  } else {
    belt(c, bt, 0, w, h * 0.24, h * 0.22, 3, h * 0.44);
    [0, 1, 2, 4].forEach((col, i) => bag(c, pen, '', col, w * (0.15 + i * 0.24), h * 0.23, h * 0.26));
  }
}

/** The picture as markup for a card, the product sheet or the hint row. */
export const lookArt = (id: string, size: ArtSize = 'card') => `<img class="lookimg ${size}" src="${lookUrl(id, size)}" alt="" draggable="false">`;
/** Draws the big picture again in another colour (the product sheet's colour dots). */
export function drawLookArt(img: HTMLImageElement, id: string, color: number) {
  img.src = lookUrl(id, 'big', color);
}
