import type { Tier } from '../core/types.ts';
import { isFinale } from '../core/cities.ts';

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

/** The last level of every city is a "big departure": its own accent and a bigger reward (core/cities.ts). */
export { isFinale };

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

/**
 * Apron themes players can pick in the shop (version 1.1). Only the surroundings change: carts,
 * bags and their colours and symbols look the same in every theme, so the game reads the same.
 */
export type ThemeId = 'apron' | 'sunrise' | 'tropic' | 'snow' | 'retro' | 'neon' | 'xmas';
export const THEMES: Record<ThemeId, Palette> = {
  apron: BASE,
  sunrise: {
    ground: 0x3a2233, beltEdge: 0x24131f, belt: 0x5a3a4a, beltIn: 0x4a2e3e, slat: 0x6e4a5c, hood: 0x24131f,
    bay: 0xffb35c, bayLocked: 0x7a5a68, road: 0x2a1824, roadLine: 0xa0707a,
    garage: 0x44283a, cell: 0x4e2f43, cellEdge: 0x6a4458, accent: 0xff8a5c, name: 'sunrise',
  },
  tropic: {
    ground: 0x0f3a3a, beltEdge: 0x082626, belt: 0x1f5a55, beltIn: 0x184a46, slat: 0x2a6c66, hood: 0x082626,
    bay: 0xf4d35e, bayLocked: 0x3f6e68, road: 0x0b2e2e, roadLine: 0x58948a,
    garage: 0x134440, cell: 0x174c48, cellEdge: 0x26625b, accent: 0x2fd4b0, name: 'tropic',
  },
  snow: {
    ground: 0x2b3a4e, beltEdge: 0x1b2533, belt: 0x4a5f7a, beltIn: 0x3e5169, slat: 0x7088a8, hood: 0x1b2533,
    bay: 0xe8f4ff, bayLocked: 0x6c809c, road: 0x223040, roadLine: 0xc9dcf0,
    garage: 0x34475d, cell: 0x3a4e66, cellEdge: 0x56708f, accent: 0x9fd3ff, name: 'snow',
  },
  retro: {
    ground: 0x2e2318, beltEdge: 0x1c150d, belt: 0x5a4430, beltIn: 0x4a3826, slat: 0x705842, hood: 0x1c150d,
    bay: 0xff9f1c, bayLocked: 0x6a5848, road: 0x231a11, roadLine: 0xc8a165,
    garage: 0x3a2c1f, cell: 0x433325, cellEdge: 0x5e4935, accent: 0xe07a2f, name: 'retro',
  },
  xmas: {
    ground: 0x10241a, beltEdge: 0x0a1610, belt: 0x23402f, beltIn: 0x1b3326, slat: 0x2f5640, hood: 0x0a1610,
    bay: 0xffd34d, bayLocked: 0x3f5a4a, road: 0x0c1b13, roadLine: 0xe5533c,
    garage: 0x16301f, cell: 0x1a3826, cellEdge: 0x2b5a3d, accent: 0xe5533c, name: 'xmas',
  },
  neon: {
    ground: 0x120a24, beltEdge: 0x0a0616, belt: 0x2a1650, beltIn: 0x1f103e, slat: 0x3c2274, hood: 0x0a0616,
    bay: 0xff4fd8, bayLocked: 0x4a3a6a, road: 0x0c0718, roadLine: 0x37e0ff,
    garage: 0x1a0e33, cell: 0x1e1240, cellEdge: 0x3c2a82, accent: 0x37e0ff, name: 'neon',
  },
};

export function themeFor(level: number, tier: Tier, _city: number, theme: ThemeId = 'apron', finale = isFinale(level)): Palette {
  const base = THEMES[theme] ?? BASE;
  // The accent still says how hard the level is: yellow for a big departure, red for hard ones.
  if (finale) return { ...base, accent: 0xffc72c, name: `${base.name}-finale` };
  if (tier === 'hard' || tier === 'super') return { ...base, accent: 0xe5533c, name: `${base.name}-${tier}` };
  return base;
}
