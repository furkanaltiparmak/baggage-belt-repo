import type { Tier } from '../core/types.ts';
import { isFinale } from '../core/cities.ts';
import { KZ_PALETTES, type KzThemeId } from './kz/palettes.ts';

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
export type ThemeId = 'apron' | 'sunrise' | 'tropic' | 'snow' | 'retro' | 'neon' | 'xmas'
  // Second set (seasonal and evergreen): in the app from the next version, switched on from the panel.
  | 'lunar' | 'valentine' | 'ramadan' | 'sakura' | 'spring' | 'beach' | 'autumn' | 'halloween' | 'aurora' | 'space'
  // 1.2.0 cosmetics set (kz/palettes.ts).
  | KzThemeId;
export const THEMES: Record<ThemeId, Palette> = {
  apron: BASE,
  ...KZ_PALETTES,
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
  lunar: {
    ground: 0x3a0f14, beltEdge: 0x22070a, belt: 0x5e1c22, beltIn: 0x4c161b, slat: 0x7a2a30, hood: 0x22070a, bay: 0xffcf4d, bayLocked: 0x7a4a40, road: 0x2a0a0e, roadLine: 0xe8b23a, garage: 0x46131a, cell: 0x50171f, cellEdge: 0x6e2630, accent: 0xffcf4d, name: 'lunar',
  },
  valentine: {
    ground: 0x3a1730, beltEdge: 0x230c1c, belt: 0x5e2a4c, beltIn: 0x4e223f, slat: 0x7a3a62, hood: 0x230c1c, bay: 0xff8ac2, bayLocked: 0x7a4a68, road: 0x2a0f22, roadLine: 0xffb3d6, garage: 0x46203a, cell: 0x502544, cellEdge: 0x6e3460, accent: 0xff5e9c, name: 'valentine',
  },
  ramadan: {
    ground: 0x0f1838, beltEdge: 0x080e24, belt: 0x22305e, beltIn: 0x1c2850, slat: 0x33447a, hood: 0x080e24, bay: 0xffd36b, bayLocked: 0x4a5478, road: 0x0b122c, roadLine: 0xc9a13a, garage: 0x152048, cell: 0x182452, cellEdge: 0x2a3a72, accent: 0xffd36b, name: 'ramadan',
  },
  sakura: {
    ground: 0x2b2436, beltEdge: 0x1a1522, belt: 0x4a3c5a, beltIn: 0x3e324c, slat: 0x5c4c70, hood: 0x1a1522, bay: 0xffc2d8, bayLocked: 0x6a5a78, road: 0x211b2a, roadLine: 0xe89ab8, garage: 0x342b42, cell: 0x3a304a, cellEdge: 0x544468, accent: 0xff9ec0, name: 'sakura',
  },
  spring: {
    ground: 0x1e3a2c, beltEdge: 0x12251b, belt: 0x3a5e48, beltIn: 0x30503d, slat: 0x4c7258, hood: 0x12251b, bay: 0xf9e27a, bayLocked: 0x5a7464, road: 0x162c21, roadLine: 0xbfe3a8, garage: 0x244636, cell: 0x284d3b, cellEdge: 0x3c6650, accent: 0xbfe3a8, name: 'spring',
  },
  beach: {
    ground: 0x174866, beltEdge: 0x0e2f44, belt: 0x2c6a8a, beltIn: 0x255c78, slat: 0x3c7e9e, hood: 0x0e2f44, bay: 0xffd166, bayLocked: 0x4c7890, road: 0xd9be86, roadLine: 0xffffff, garage: 0x1b5574, cell: 0x1f5c7c, cellEdge: 0x2f7494, accent: 0xffd166, name: 'beach',
  },
  autumn: {
    ground: 0x2e1d12, beltEdge: 0x1c110a, belt: 0x523624, beltIn: 0x452d1e, slat: 0x664430, hood: 0x1c110a, bay: 0xffa94d, bayLocked: 0x6a5444, road: 0x22150d, roadLine: 0xd9a066, garage: 0x38241a, cell: 0x3e281c, cellEdge: 0x5a3e2c, accent: 0xff8a3d, name: 'autumn',
  },
  halloween: {
    ground: 0x1a1026, beltEdge: 0x0e0816, belt: 0x3a2452, beltIn: 0x301e46, slat: 0x4c3068, hood: 0x0e0816, bay: 0xff8c1a, bayLocked: 0x5a4470, road: 0x120a1c, roadLine: 0x9b6bf0, garage: 0x221432, cell: 0x26163a, cellEdge: 0x3e2860, accent: 0xff8c1a, name: 'halloween',
  },
  aurora: {
    ground: 0x0a1522, beltEdge: 0x050c14, belt: 0x1c3448, beltIn: 0x172c3e, slat: 0x28465e, hood: 0x050c14, bay: 0x7cf5d0, bayLocked: 0x3c5a6e, road: 0x08111c, roadLine: 0x7cf5d0, garage: 0x0f1f30, cell: 0x122436, cellEdge: 0x24405a, accent: 0x9b8cff, name: 'aurora',
  },
  space: {
    ground: 0x0b0d1a, beltEdge: 0x05060e, belt: 0x2a3048, beltIn: 0x22283e, slat: 0x3a425e, hood: 0x05060e, bay: 0x9ad0ff, bayLocked: 0x3e4664, road: 0x14182a, roadLine: 0x9ad0ff, garage: 0x161a2c, cell: 0x1a1f34, cellEdge: 0x30385a, accent: 0x9ad0ff, name: 'space',
  },
};

export function themeFor(level: number, tier: Tier, _city: number, theme: ThemeId = 'apron', finale = isFinale(level)): Palette {
  const base = THEMES[theme] ?? BASE;
  // The accent still says how hard the level is: yellow for a big departure, red for hard ones.
  if (finale) return { ...base, accent: 0xffc72c, name: `${base.name}-finale` };
  if (tier === 'hard' || tier === 'super') return { ...base, accent: 0xe5533c, name: `${base.name}-${tier}` };
  return base;
}
