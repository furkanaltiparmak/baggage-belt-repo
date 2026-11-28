import type { Tier } from '../core/types.ts';
import { shade } from './textures.ts';

/** Colours of the play screen. Every level picks one by fixed rules, so the game keeps changing look. */
export interface Palette {
  hall: number; apron: number; apronTop: number; road: number;
  rim: number; band: number; inner: number; core: number; slat: number;
  chute: number; chuteIn: number;
  dock: number; dockIn: number; dockLocked: number; dockLockedIn: number;
  garage: number; cell: number; green: number;
  /** Floor pattern of the hall: 0 tiles, 1 diagonal stripes, 2 dots. */
  floor: 0 | 1 | 2;
  /** Soft glow colour behind the belt. */
  glow: number;
  name: string;
}

interface Base { name: string; hall: number; deep: number; rim: number; inner: number }

/** Eight vivid bases; a city moves through four of them, five levels each. */
const BASES: Base[] = [
  { name: 'indigo', hall: 0x1b2a6e, deep: 0x2a2f6b, rim: 0x6c7cff, inner: 0xffc93c },
  { name: 'sunset', hall: 0x3a1a52, deep: 0x4a1f5e, rim: 0xff6fb5, inner: 0xffb347 },
  { name: 'violet', hall: 0x2a1a6b, deep: 0x33207a, rim: 0xb47cff, inner: 0x5ef0ff },
  { name: 'lagoon', hall: 0x0c3d4f, deep: 0x0f4a5c, rim: 0x2fe0c8, inner: 0xffd23f },
  { name: 'desert', hall: 0x3d2a12, deep: 0x4a3216, rim: 0xffb02e, inner: 0xff6b4a },
  { name: 'crimson', hall: 0x45162c, deep: 0x521a35, rim: 0xff5470, inner: 0xffd23f },
  { name: 'ocean', hall: 0x10306e, deep: 0x153a80, rim: 0x48a8ff, inner: 0x7cf59a },
  { name: 'jungle', hall: 0x173d22, deep: 0x1c4a2a, rim: 0x7ee05a, inner: 0xffcf3c },
];
const GOLD: Base = { name: 'gold', hall: 0x2e2108, deep: 0x3b2a0c, rim: 0xffd23f, inner: 0xff8f1f };

/** The last level of every city (20, 40, …) is a "big departure": its own look and a bigger reward. */
export const isFinale = (level: number) => level % 20 === 0;

function build(b: Base, floor: 0 | 1 | 2): Palette {
  return {
    name: b.name,
    hall: b.hall, apron: b.deep, apronTop: shade(b.deep, 0.08), road: 0xffd23f,
    rim: b.rim, band: shade(b.deep, -0.25), inner: b.inner, core: 0xf1f4ff, slat: shade(b.deep, 0.12),
    chute: b.rim, chuteIn: shade(b.rim, -0.35),
    dock: shade(b.rim, -0.2), dockIn: shade(b.rim, -0.35), dockLocked: shade(b.rim, 0.45), dockLockedIn: shade(b.rim, 0.65),
    garage: shade(b.deep, -0.15), cell: shade(b.deep, 0.12), green: 0x2ee86a,
    floor, glow: b.rim,
  };
}

export function themeFor(level: number, tier: Tier, city: number): Palette {
  if (isFinale(level)) return build(GOLD, 2);
  const block = Math.floor(((level - 1) % 20) / 5);
  const b = { ...BASES[(city + block * 3) % BASES.length] };
  if (tier === 'hard') {
    // Hard: pink neon on a slightly darker hall.
    b.rim = 0xff4fa3;
    b.hall = shade(b.hall, -0.15);
  } else if (tier === 'super') {
    // Very hard: a red storm.
    b.rim = 0xff3b5c;
    b.hall = shade(b.hall, -0.35);
    b.deep = shade(b.deep, -0.2);
  }
  return build(b, ((city + block) % 3) as 0 | 1 | 2);
}
