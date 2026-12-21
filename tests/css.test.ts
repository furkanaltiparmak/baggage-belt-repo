// Every class the markup uses (class="…" in src/**/*.ts) has a rule in the style sheets, unless it is listed
// below as a hook that only scripts or a parent's rule read. Catches a rule deleted while another screen still
// uses the class: in 1.3.0 the old Levels grid's rules (.lvcity, .lvgrid, .lv) left with the Levels screen,
// and the weekly challenge, which shares them, showed bare numbers and stars.
// Run: node --experimental-strip-types tests/css.test.ts (part of `npm test`).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { paletteVars } from '../src/game/palette.ts';

/** Classes with no rule of their own on purpose: script hooks, or styled through a parent or an attribute. */
const HOOKS = new Set([
  'cd', 'coins', 'dphero', 'giftpanel', 'inf', 'kztried', 'look', 'noads', 'p', 'pc-title', 'pcsky', 'pt-badge',
  'segrow', 'sharehero', 'shopbody', 'std', 'trailfx', 'two',
]);

const files = (dir: string, ext: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p, ext) : p.endsWith(ext) ? [p] : [];
});

const styled = new Set<string>();
for (const f of files('src', '.css')) {
  const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const sel of css.match(/[^{}]+(?=\{)/g) ?? []) for (const m of sel.matchAll(/\.([a-zA-Z_][\w-]*)/g)) styled.add(m[1]);
}

const used = new Map<string, string>();
for (const f of files('src', '.ts')) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/class="([^"]*)"/g)) {
    for (const c of m[1].replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)) if (/^[a-zA-Z][\w-]*$/.test(c) && !used.has(c)) used.set(c, f);
  }
}

let failures = 0;
for (const [c, f] of used) {
  if (styled.has(c) || HOOKS.has(c)) continue;
  failures++;
  console.log(`FAIL .${c} (used in ${f}) has no rule in the style sheets`);
}
// A hook that gained a rule or left the markup should leave the list too.
for (const h of HOOKS) {
  if (!used.has(h)) { failures++; console.log(`FAIL hook "${h}" is no longer used: take it off HOOKS`); }
  else if (styled.has(h)) { failures++; console.log(`FAIL hook "${h}" has a rule now: take it off HOOKS`); }
}
// The weekly challenge's grid (1.2.0 look).
for (const c of ['lvcity', 'lvgrid', 'lv', 'lvst', 'x2']) if (!styled.has(c)) { failures++; console.log(`FAIL challenge grid: .${c} has no rule`); }

// Bag-palette variables (palette.ts paletteVars, set on :root by main.ts): every --c-* the sheet reads exists,
// and the challenge grid and the open booster bubble take their colours from them, never a hex of their own.
const vars = paletteVars();
const sheet = readFileSync('src/style.css', 'utf8');
for (const m of sheet.matchAll(/var\((--c-[\w-]+)/g)) if (!(m[1] in vars)) { failures++; console.log(`FAIL ${m[1]} is not made by paletteVars`); }
for (const rule of sheet.match(/^(?:\.chal \.lv[^{]*|#boosters\.open \.bubble[^{]*)\{[^}]*\}/gm) ?? []) {
  if (/#[0-9a-fA-F]{3,8}\b/.test(rule)) { failures++; console.log(`FAIL hard-coded colour, use the palette: ${rule.slice(0, 80)}`); }
}

console.log(`css: ${used.size} classes, ${failures} failures`);
if (failures) process.exit(1);
