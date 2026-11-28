import type { LevelDef, Tier, Dir } from './types.ts';

/** Compact level format for the bundled level file. */
export interface Packed { t: string; c: number; r: number; k: number; b: number; d: number; f: number[]; g: string; q: string }
const TIERS: Tier[] = ['easy', 'normal', 'hard', 'super'];

export function pack(l: LevelDef): Packed {
  return {
    t: l.tier[0], c: l.cols, r: l.rows, k: l.colors, b: l.beltCap, d: l.docks, f: l.flights,
    g: l.carts.map((c) => `${c.x}${c.y}${c.dir}${c.color}${c.hidden ? 1 : 0}`).join(''),
    q: l.queue.join(''),
  };
}

export function unpack(id: number, p: Packed): LevelDef {
  const carts = [];
  for (let i = 0; i < p.g.length; i += 5) {
    const s = p.g.slice(i, i + 5);
    carts.push({ id: i / 5, x: +s[0], y: +s[1], dir: +s[2] as Dir, color: +s[3], hidden: s[4] === '1' });
  }
  return {
    id, tier: TIERS.find((t) => t[0] === p.t)!, cols: p.c, rows: p.r, colors: p.k, beltCap: p.b, docks: p.d,
    flights: p.f, carts, queue: [...p.q].map(Number),
  };
}
