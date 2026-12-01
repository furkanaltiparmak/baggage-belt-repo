import { unpack, type Packed } from './pack.ts';
import type { LevelDef, Tier } from './types.ts';
import { levelsVersion, remoteChunk, remoteLevel } from '../services/remoteLevels.ts';
import { tierFor } from './tier.ts';

/**
 * Levels come in files of 100. Only the first file ships in the app, so a first launch plays
 * offline; later files are downloaded from the server as far as the panel has opened them
 * (remoteChunk), and kept on the device.
 */
export const CHUNK = 100;
const chunks = import.meta.glob<Packed[]>('../levels/chunk-000.json', { import: 'default' });
const loaded = new Map<number, (Packed | null)[]>();
export const BUNDLED_LEVELS = Object.keys(chunks).length * CHUNK;

async function chunk(i: number): Promise<(Packed | null)[] | null> {
  const hit = loaded.get(i);
  if (hit) return hit;
  const load = chunks[`../levels/chunk-${String(i).padStart(3, '0')}.json`];
  if (load) {
    const data = await load();
    loaded.set(i, data);
    return data;
  }
  return remoteChunk(i);
}

/** Thrown when a level is not on the device and the server cannot be reached. */
export class LevelUnavailable extends Error {}

/**
 * A level published from the panel first, then the shipped one. The app does not make levels
 * itself: new cities past the shipped ones are generated in the panel and published. Should a
 * number have neither (it cannot be opened then), a shipped level stands in rather than failing.
 */
export async function getLevel(n: number): Promise<LevelDef> {
  // A level published from the admin panel wins over the shipped one.
  const r = remoteLevel(n);
  if (r) return unpack(n, r);
  const c = await chunk(Math.floor((n - 1) / CHUNK));
  const p = c?.[(n - 1) % CHUNK];
  if (p) {
    // Fetch the next file a few levels before it is needed.
    if ((n - 1) % CHUNK >= CHUNK - 10) void chunk(Math.floor(n / CHUNK));
    return unpack(n, p);
  }
  throw new LevelUnavailable(`level ${n} (set ${levelsVersion()})`);
}

/** Downloads the file holding level n ahead of time (called on the home screen). */
export function prefetchLevel(n: number) {
  void chunk(Math.floor((n - 1) / CHUNK));
}

const TIER_OF: Record<string, Tier> = { e: 'easy', n: 'normal', h: 'hard', s: 'super' };
/** Tier of a level without loading it: a published level may have its own. */
export function tierOf(n: number): Tier {
  const r = remoteLevel(n);
  return (r && TIER_OF[r.t]) || tierFor(n);
}
