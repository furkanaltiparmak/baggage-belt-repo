// Copies the game's level code and shipped levels into server/railway, so the admin panel
// generates and checks levels with exactly the same rules as the game. Run before deploying:
//   node scripts/sync-server.mjs
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const core = new URL('server/railway/core/', root);
const levels = new URL('server/railway/levels/', root);
rmSync(core, { recursive: true, force: true });
rmSync(levels, { recursive: true, force: true });
mkdirSync(core, { recursive: true });
mkdirSync(levels, { recursive: true });
// levels.ts loads files through Vite and reads the device's published copy: the server does not need it.
const skip = new Set(['levels.ts']);
for (const f of readdirSync(new URL('src/core/', root))) if (f.endsWith('.ts') && !skip.has(f)) cpSync(new URL(`src/core/${f}`, root), new URL(f, core));
for (const f of readdirSync(new URL('src/levels/', root))) if (f.endsWith('.json')) cpSync(new URL(`src/levels/${f}`, root), new URL(f, levels));
// Postcard art, for the panel's previews (postcard.ts itself needs the game's languages: not copied).
const cards = new URL('server/railway/postcard/', root);
rmSync(cards, { recursive: true, force: true });
mkdirSync(cards, { recursive: true });
for (const f of ['art.ts', 'cities.ts', 'kit.ts', 'specs.ts']) cpSync(new URL(`src/ui/postcard/${f}`, root), new URL(f, cards));
console.log('server core and levels updated');
