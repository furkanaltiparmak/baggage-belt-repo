// The designer draws moving parts as SMIL inside the theme's SVG (<animate> and <animateTransform>, written
// by hand or by the kit's twinkle / drift / fall / sway). The game shows the SVG as a still texture, so here
// every element that carries an animation is cut out of the picture (with its animation tags taken off)
// and described, to become a sprite that the scene moves the same way (v3/motion.ts). No DOM here.

export type Anim =
  | { kind: 'opacity'; values: number[][]; dur: number; begin: number; ease: boolean; once: boolean }
  | { kind: 'translate' | 'rotate' | 'scale'; values: number[][]; dur: number; begin: number; ease: boolean; once: boolean };

export interface Piece {
  /** The element's markup without its animation tags (and without its own opacity when that is animated). */
  markup: string;
  anims: Anim[];
}

const attr = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? m[1] : null;
};
const secs = (v: string | null) => (v ? parseFloat(v) * (v.endsWith('ms') ? 0.001 : 1) : 0);
const nums = (v: string) => v.trim().split(/[\s,]+/).map(Number);

function parseAnim(tag: string): Anim | null {
  const isT = tag.startsWith('<animateTransform');
  const kind = isT ? (attr(tag, 'type') ?? 'translate') : attr(tag, 'attributeName');
  if (!isT && kind !== 'opacity') return null;
  if (isT && kind !== 'translate' && kind !== 'rotate' && kind !== 'scale') return null;
  const vs = attr(tag, 'values');
  const from = attr(tag, 'from'), to = attr(tag, 'to');
  const values = vs ? vs.split(';').filter((s) => s.trim()).map(nums) : from !== null && to !== null ? [nums(from), nums(to)] : null;
  if (!values || values.length < 2) return null;
  const dur = secs(attr(tag, 'dur'));
  if (!(dur > 0)) return null;
  return { kind: kind as 'opacity', values, dur, begin: secs(attr(tag, 'begin')), ease: attr(tag, 'calcMode') === 'spline', once: attr(tag, 'repeatCount') !== 'indefinite' };
}

const TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|<!--[\s\S]*?-->/g;
const ANIM = /<animate(?:Transform)?\b(?:[^>"']|"[^"]*"|'[^']*')*?\/>/g;

/**
 * Splits an SVG fragment into its still part and its moving pieces. An animated element inside another
 * animated element moves with the outer one only (its own animation is dropped).
 */
export function splitSmil(svg: string): { still: string; pieces: Piece[] } {
  const stack: { name: string; start: number; anims: string[] }[] = [];
  const cuts: { start: number; end: number; anims: string[] }[] = [];
  let m: RegExpExecArray | null;
  TAG.lastIndex = 0;
  while ((m = TAG.exec(svg))) {
    if (m[0].startsWith('<!--')) continue;
    const [all, close, name, , self] = m;
    if (name === 'animate' || name === 'animateTransform') {
      if (stack.length) stack[stack.length - 1].anims.push(all);
      continue;
    }
    if (close) {
      const top = stack.pop();
      if (top && top.anims.length) cuts.push({ start: top.start, end: m.index + all.length, anims: top.anims });
    } else if (!self) stack.push({ name, start: m.index, anims: [] });
  }
  // Outermost cuts only.
  cuts.sort((a, b) => a.start - b.start);
  const outer: typeof cuts = [];
  for (const c of cuts) if (!outer.length || c.start >= outer[outer.length - 1].end) outer.push(c);
  const pieces: Piece[] = [];
  let still = '', at = 0;
  for (const c of outer) {
    still += svg.slice(at, c.start);
    at = c.end;
    const anims = c.anims.map(parseAnim).filter((a): a is Anim => !!a);
    let markup = svg.slice(c.start, c.end).replace(ANIM, '');
    // An animated opacity replaces the element's own.
    if (anims.some((a) => a.kind === 'opacity')) markup = markup.replace(/^(<[^>]*?)\sopacity="[^"]*"/, '$1');
    if (anims.length) pieces.push({ markup, anims });
    else still += markup;
  }
  still += svg.slice(at);
  return { still: still.replace(ANIM, ''), pieces };
}

const easeInOut = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * u);

/** An animation's value at time t (seconds since the level started), as SMIL plays it. */
export function sample(a: Anim, t: number): number[] {
  let local = t - a.begin;
  if (local < 0) return a.values[0];
  if (a.once && local >= a.dur) return a.values[a.values.length - 1];
  local %= a.dur;
  const n = a.values.length - 1;
  const p = (local / a.dur) * n;
  const i = Math.min(n - 1, Math.floor(p));
  let u = p - i;
  if (a.ease) u = easeInOut(u);
  const v0 = a.values[i], v1 = a.values[i + 1];
  return v0.map((v, k) => v + ((v1[k] ?? v) - v) * u);
}
