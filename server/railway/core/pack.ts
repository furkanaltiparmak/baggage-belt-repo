import type { LevelDef, Tier, Dir } from './types.ts';

/**
 * Compact level format for the bundled level file. Cart: [x, y, dir, color, hidden, lock, role,
 * link, flags?] with flags bit 1 = turntable, 2 = fog, 4 = mini cart (2 seats), 8 = van (4 seats). Optional: w = barriers [x, y, color],
 * o = gates [x, y, open].
 */
export interface Packed {
  t: string; c: number; r: number; k: number; b: number; d: number; f: number[]; g: number[][]; q: string;
  w?: number[][]; o?: number[][];
}
const TIERS: Tier[] = ['easy', 'normal', 'hard', 'super'];

export function pack(l: LevelDef): Packed {
  const p: Packed = {
    t: l.tier[0], c: l.cols, r: l.rows, k: l.colors, b: l.beltCap, d: l.docks, f: l.flights,
    g: l.carts.map((c) => {
      const flags = (c.spin ? 1 : 0) | (c.fog ? 2 : 0) | (c.seats === 2 ? 4 : 0) | (c.seats === 4 ? 8 : 0);
      const row = [c.x, c.y, c.dir, c.color, c.hidden ? 1 : 0, c.lock, c.role, c.link];
      if (flags) row.push(flags);
      return row;
    }),
    q: l.queue.join(''),
  };
  if (l.barriers?.length) p.w = l.barriers.map((b) => [b.x, b.y, b.color]);
  if (l.gates?.length) p.o = l.gates.map((g) => [g.x, g.y, g.open ? 1 : 0]);
  return p;
}

export function unpack(id: number, p: Packed): LevelDef {
  const carts = p.g.map(([x, y, dir, color, hidden, lock, role, link, flags = 0], id) => {
    const c: LevelDef['carts'][number] = { id, x, y, dir: dir as Dir, color, hidden: hidden === 1, lock, role: role as 0 | 1 | 2 | 3, link };
    if (flags & 1) c.spin = true;
    if (flags & 2) c.fog = true;
    if (flags & 4) c.seats = 2;
    if (flags & 8) c.seats = 4;
    return c;
  });
  const l: LevelDef = {
    id, tier: TIERS.find((t) => t[0] === p.t)!, cols: p.c, rows: p.r, colors: p.k, beltCap: p.b, docks: p.d,
    flights: p.f, carts, queue: [...p.q].map(Number),
  };
  if (p.w) l.barriers = p.w.map(([x, y, color]) => ({ x, y, color }));
  if (p.o) l.gates = p.o.map(([x, y, open]) => ({ x, y, open: open === 1 }));
  return l;
}
