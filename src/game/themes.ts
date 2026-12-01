import type { Tier } from '../core/types.ts';

/**
 * Colours of the play screen ("Night Apron"): asphalt surfaces, a dark belt and signage yellow.
 * Every level looks the same so the eye learns where things are; only the accent changes:
 * red for hard and very hard levels, yellow for a city's big departure.
 */
export interface Palette {
  /** Ground around everything. */
  ground: number;
  /** Belt: outer edge, surface, inner track and slats. */
  beltEdge: number; belt: number; beltIn: number; slat: number;
  /** Covers at the belt ends. */
  hood: number;
  /** Dock bays. */
  bay: number; bayLocked: number;
  /** Service road between docks and garage. */
  road: number; roadLine: number;
  /** Garage floor, parking bays and their edge. */
  garage: number; cell: number; cellEdge: number;
  /** Accent of this level (frame of the garage, danger glow). */
  accent: number;
  name: string;
}

/** The last level of every city (20, 40, …) is a "big departure": its own accent and a bigger reward. */
export const isFinale = (level: number) => level % 20 === 0;

const BASE: Palette = {
  ground: 0x161b26,
  beltEdge: 0x0e1219, belt: 0x2a3243, beltIn: 0x202737, slat: 0x323c50,
  hood: 0x0e1219,
  bay: 0xffc72c, bayLocked: 0x4a5468,
  road: 0x10141c, roadLine: 0x4a5468,
  garage: 0x1c2230, cell: 0x1f2633, cellEdge: 0x2e3748,
  accent: 0x39445a,
  name: 'apron',
};

export function themeFor(level: number, tier: Tier, _city: number): Palette {
  if (isFinale(level)) return { ...BASE, accent: 0xffc72c, name: 'finale' };
  if (tier === 'hard' || tier === 'super') return { ...BASE, accent: 0xe5533c, name: tier };
  return BASE;
}
