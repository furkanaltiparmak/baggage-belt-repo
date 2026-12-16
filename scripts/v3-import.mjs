// Brings the designer's v3 theme sources (side-session notes: temalar-v3-tanim/kaynak) into the game as
// they are: kit.js, lib3.js and t3/<theme>.js become src/game/v3/nt/*.ts with only their globals replaced
// by imports. The art code stays the designer's (so a new version can be copied over again); the game's
// own engine (src/game/v3/engine.ts) turns its SVG and SMIL into textures and tweens.
//   node scripts/v3-import.mjs <path to kaynak> [theme ...]
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const src = process.argv[2];
if (!src) throw new Error('usage: node scripts/v3-import.mjs <kaynak dir> [theme ...]');
const only = process.argv.slice(3);
const out = new URL('../src/game/v3/nt/', import.meta.url).pathname;
mkdirSync(join(out, 't3'), { recursive: true });

const head = (file) => `// @ts-nocheck\n// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/${file}. Do not edit by hand:\n// change the source and import it again.\n`;

const kit = readFileSync(join(src, 'kit.js'), 'utf8').replace('window.NT_KIT = ', 'export const NT_KIT = ');
writeFileSync(join(out, 'kit.ts'), head('kit.js') + kit);

const lib = readFileSync(join(src, 'lib3.js'), 'utf8').replace('window.NT3_LIB = ', 'export const NT3_LIB = ');
writeFileSync(join(out, 'lib3.ts'), head('lib3.js') + lib);

const ids = [];
for (const f of readdirSync(join(src, 't3')).filter((f) => f.endsWith('.js'))) {
  const id = f.replace(/\.js$/, '');
  ids.push(id);
  if (only.length && !only.includes(id)) continue;
  let s = readFileSync(join(src, 't3', f), 'utf8');
  s = s.replace(/\(window\.NT3_THEMES = window\.NT3_THEMES \|\| \{\}\)/g, 'NT3_THEMES').replace(/window\.NT3_LIB/g, 'NT3_LIB');
  if (s.split("\n").some((l) => !/^\s*\/\//.test(l) && /window\./.test(l))) throw new Error(`${f}: uses window.* beyond the theme registry and the library`);
  writeFileSync(join(out, 't3', `${id}.ts`), head(`t3/${f}`) + `import { NT3_LIB } from '../lib3.ts';\nimport { NT3_THEMES } from '../registry.ts';\n` + s);
}
const all = readdirSync(join(out, 't3')).filter((f) => f.endsWith('.ts')).map((f) => f.replace(/\.ts$/, '')).sort();
writeFileSync(join(out, 'themes.ts'), `// Every imported v3 theme (scripts/v3-import.mjs writes this list).\n${all.map((id) => `import './t3/${id}.ts';`).join('\n')}\nexport { NT3_THEMES } from './registry.ts';\n`);
console.log('imported', only.length ? only : ids, '· registered', all);
