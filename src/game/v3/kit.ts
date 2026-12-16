// Drawing kit for the board-shaped themes (v3, docs/design/temalar-v3.md). Everything is an SVG string in
// game units; the engine (v3/engine.ts) turns the whole picture into one texture while the level loads.
// Moving parts are not drawn here: K.light, K.mover and the theme's particles are collected and become a
// few sprites with slow tweens (v3/motion.ts), so the static picture never animates.
import { DECOR_ART } from '../decorArt.ts';
import { DECOR_ART2 } from '../decorArt2.ts';

/** Where everything is on this screen, in game units (the stage is 780 wide; the view may be wider). */
export interface Zone {
  /** The whole screen: left, right, top, bottom, width, height (top is 0, bottom the view's height). */
  L: number; R: number; T: number; B: number; W: number; H: number;
  /** The board with its frame. */
  g: { x: number; y: number; w: number; h: number };
  /** Bottom of the board. */
  gb: number;
  /** Cell size, grid origin (top-left of cell 0,0), columns and rows. */
  cs: number; gx0: number; gy0: number; cols: number; rows: number;
  /** Centres of the cells with a turntable. */
  spins: { x: number; y: number }[];
  barTop: number; roadY: number; beltTop: number; dockTop: number;
  /** Room left and right of the board, and between the board and the booster bar. */
  gutL: number; gutR: number; room: number;
  /** Middle of the screen; the stage's own left and right edges. */
  cx: number; stageL: number; stageR: number;
  /** Line things stand on: a little above the booster bar (the ground under it is the same colour). */
  ground: number;
}

export const cellAt = (Z: Zone, x: number, y: number) => ({ x: Z.gx0 + (x + 0.5) * Z.cs, y: Z.gy0 + (y + 0.5) * Z.cs });

export type Stop = [number, string, number?];

/** A light that blinks slowly (one of three groups, each with its own phase). */
export interface Light { x: number; y: number; r: number; c: string; a: number }
/** A piece of the picture that drifts to dx, dy and back in dur seconds. body is drawn in screen units. */
export interface Mover { body: string; box: [number, number, number, number]; dx: number; dy: number; dur: number; delay: number }

const ART: Record<string, { url: string; w: number; h: number }> = { ...DECOR_ART, ...DECOR_ART2 };

/** Deterministic noise (same picture every time). */
export const rand = (seed: number) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
};
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Numbers in the SVG with at most one decimal (the strings stay small). */
export const n1 = (v: number) => Math.round(v * 10) / 10;

export class Kit {
  private D: string[] = [];
  private n = 0;
  private bl: Record<number, string> = {};
  readonly lights: Light[] = [];
  readonly movers: Mover[] = [];
  readonly Z: Zone;
  private prefix: string;
  constructor(Z: Zone, prefix: string) {
    this.Z = Z;
    this.prefix = prefix;
  }

  uid(p: string) {
    return `${this.prefix}${p}${++this.n}`;
  }
  defs() {
    return this.D.join('');
  }
  def(s: string) {
    this.D.push(s);
  }
  private stops(st: Stop[]) {
    return st.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  }
  /** Vertical gradient over the whole screen. */
  bg(st: Stop[]) {
    const id = this.uid('bg'), Z = this.Z;
    this.D.push(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${this.stops(st)}</linearGradient>`);
    return `<rect x="${Z.L}" y="${Z.T}" width="${Z.W}" height="${Z.H}" fill="url(#${id})"/>`;
  }
  lin(st: Stop[], x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
    const id = this.uid('lg');
    this.D.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${this.stops(st)}</linearGradient>`);
    return `url(#${id})`;
  }
  radial(st: Stop[], cx = 0.5, cy = 0.5, r = 0.5) {
    const id = this.uid('rg');
    this.D.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${this.stops(st)}</radialGradient>`);
    return `url(#${id})`;
  }
  /** Soft light. */
  glow(x: number, y: number, r: number, c: string, a = 0.5) {
    const id = this.uid('gl');
    this.D.push(`<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`);
    return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="url(#${id})"/>`;
  }
  /** A repeating texture over the whole screen (the quiet middle). */
  tile(body: string, size: number, op = 0.08, rot = 0) {
    const id = this.uid('pt'), Z = this.Z;
    this.D.push(`<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"${rot ? ` patternTransform="rotate(${rot})"` : ''}>${body}</pattern>`);
    return `<rect x="${Z.L}" y="${Z.T}" width="${Z.W}" height="${Z.H}" fill="url(#${id})" opacity="${op}"/>`;
  }
  /** One of the game's decoration pictures (decorArt.ts) as the texture. */
  artTile(key: string, scale: number, op: number) {
    const a = ART[key];
    return this.tile(`<image href="${a.url}" width="${a.w * scale}" height="${a.h * scale}"/>`, a.w * scale, op);
  }
  /** One of the game's decoration pictures; x, y top-left, w wide; flip mirrors it. */
  art(key: string, x: number, y: number, w: number, op = 1, flip = false, rot = 0) {
    const a = ART[key];
    const h = (w * a.h) / a.w;
    const t = `${flip ? `translate(${n1(x + w)} ${n1(y)}) scale(-1 1)` : `translate(${n1(x)} ${n1(y)})`}${rot ? ` rotate(${rot} ${n1(w / 2)} ${n1(h / 2)})` : ''}`;
    return `<image href="${a.url}" width="${n1(w)}" height="${n1(h)}" transform="${t}" opacity="${op}"/>`;
  }
  artH(key: string, w: number) {
    return (w * ART[key].h) / ART[key].w;
  }
  /** A blur filter, cached by strength (use on small things only: it is the slowest part to draw). */
  blur(std: number) {
    if (!this.bl[std]) {
      const id = this.uid('bl');
      this.D.push(`<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${std}"/></filter>`);
      this.bl[std] = id;
    }
    return this.bl[std];
  }
  /**
   * Film grain: a small noise tile repeated (a full-screen noise filter took most of the drawing time on
   * a phone).
   */
  grain(op = 0.06) {
    const id = this.uid('gr'), pid = this.uid('gp'), Z = this.Z;
    this.D.push(`<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/></filter>`);
    this.D.push(`<pattern id="${pid}" width="128" height="128" patternUnits="userSpaceOnUse"><rect width="128" height="128" filter="url(#${id})"/></pattern>`);
    return `<rect x="${Z.L}" y="${Z.T}" width="${Z.W}" height="${Z.H}" fill="url(#${pid})" opacity="${op}"/>`;
  }
  /** A light that blinks (drawn dim here; the bright part is a sprite that fades in and out). */
  light(x: number, y: number, r: number, c: string, a = 0.9, still = 0.35) {
    // Behind the board it stays still: nothing blinks through the cells.
    if (inBoard(this.Z, x, y, r * 3)) return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${c}" opacity="${Math.max(still, a * 0.6)}"/>`;
    this.lights.push({ x, y, r, c, a });
    return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${c}" opacity="${still}"/>`;
  }
  /** Something that drifts slowly: left out of the picture, drawn as its own sprite. */
  mover(body: string, box: [number, number, number, number], dx: number, dy: number, dur: number, delay = 0) {
    this.movers.push({ body, box, dx, dy, dur, delay });
    return '';
  }
}

/** Mirror a drawing made for the left side onto the right side. */
export const mirror = (Z: Zone, fn: (left: boolean) => string) => `<g>${fn(true)}</g><g transform="translate(${n1(Z.L + Z.R)} 0) scale(-1 1)">${fn(false)}</g>`;

/** Height allowed for something standing on base between x0 and x1: under the board it stops below the board. */
export const limH = (Z: Zone, x0: number, x1: number, base: number, h: number) =>
  x1 > Z.g.x + 6 && x0 < Z.g.x + Z.g.w - 6 ? Math.min(h, Math.max(0, base - Z.gb - 8)) : h;

/** Width of a tree standing at cx so that, above the board's bottom edge, it never reaches under the board. */
export function fitW(Z: Zone, cx: number, base: number, h: number, w: number, left = true) {
  const hb = base - Z.gb;
  if (h <= hb) return w;
  const room = left ? Z.g.x - 8 - cx : cx - (Z.g.x + Z.g.w + 8);
  const hwAt = (w / 2) * (1 - Math.max(0, hb) / h);
  return hwAt <= room ? w : Math.max(10, (room / Math.max(0.05, 1 - Math.max(0, hb) / h)) * 2);
}

/** Inside the board (with a margin)? Stars and glints keep out of it. */
export const inBoard = (Z: Zone, x: number, y: number, m = 4) => x > Z.g.x - m && x < Z.g.x + Z.g.w + m && y > Z.g.y - m && y < Z.gb + m;
