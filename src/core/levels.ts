import data from '../levels/levels.json';
import { unpack, type Packed } from './pack.ts';
import type { LevelDef } from './types.ts';

const packed = data as Packed[];
export const BUNDLED_LEVELS = packed.length;

/** Bundled levels first; past the end, deterministic generation (loaded lazily). */
export async function getLevel(n: number): Promise<LevelDef> {
  if (n <= packed.length) return unpack(n, packed[n - 1]);
  const { generateLevel } = await import('./generator.ts');
  return generateLevel(n);
}
