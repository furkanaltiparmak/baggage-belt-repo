import type { LevelDef, Tier, Dir } from './types.ts';

/** Compact level format for the bundled level file. */
export interface Packed { t: string; c: number; r: number; k: number; b: number; d: number; f: number[]; g: number[][]; q: string }
const TIERS: Tier[] = ['easy', 'normal', 'hard', 'super'];

export function pack(l: LevelDef): Packed {
  return {
    t: l.tier[0], c: l.cols, r: l.rows, k: l.colors, b: l.beltCap, d: l.docks, f: l.flights,
    g: l.carts.map((c) => [c.x, c.y, c.dir, c.color, c.hidden ? 1 : 0, c.lock, c.role, c.link]),
    q: l.queue.join(''),
  };
}

export function unpack(id: number, p: Packed): LevelDef {
  const carts = p.g.map(([x, y, dir, color, hidden, lock, role, link], id) => ({
    id, x, y, dir: dir as Dir, color, hidden: hidden === 1, lock, role: role as 0 | 1 | 2, link,
  }));
  return {
    id, tier: TIERS.find((t) => t[0] === p.t)!, cols: p.c, rows: p.r, colors: p.k, beltCap: p.b, docks: p.d,
    flights: p.f, carts, queue: [...p.q].map(Number),
  };
}
