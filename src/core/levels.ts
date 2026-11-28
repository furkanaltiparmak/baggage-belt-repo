import { unpack, type Packed } from './pack.ts';
import type { LevelDef } from './types.ts';

/** Shipped levels come in files of 100 (src/levels/chunk-NNN.json), loaded only when needed. */
export const CHUNK = 100;
const chunks = import.meta.glob<Packed[]>('../levels/chunk-*.json', { import: 'default' });
const loaded = new Map<number, Packed[]>();
export const BUNDLED_LEVELS = Object.keys(chunks).length * CHUNK;

async function chunk(i: number): Promise<Packed[] | null> {
  const hit = loaded.get(i);
  if (hit) return hit;
  const load = chunks[`../levels/chunk-${String(i).padStart(3, '0')}.json`];
  if (!load) return null;
  const data = await load();
  loaded.set(i, data);
  return data;
}

/** Shipped levels first; past the end, deterministic generation (loaded lazily). */
export async function getLevel(n: number): Promise<LevelDef> {
  const c = await chunk(Math.floor((n - 1) / CHUNK));
  const p = c?.[(n - 1) % CHUNK];
  if (p) {
    // Warm the next file shortly before it is needed.
    if ((n - 1) % CHUNK >= CHUNK - 3) void chunk(Math.floor(n / CHUNK));
    return unpack(n, p);
  }
  const { generateLevel } = await import('./generator.ts');
  return generateLevel(n);
}
