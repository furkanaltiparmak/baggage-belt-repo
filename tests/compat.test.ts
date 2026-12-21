// The game runs from iOS 15 (Safari 15.0) and on Android's WebView (floor Chrome 80). The bundle check
// (scripts/compat.ts, run by release-check --dist) must find what those lack; the source must not use it.
// Run: node --experimental-strip-types tests/compat.test.ts (part of `npm test`).
import { readFileSync, readdirSync } from 'node:fs';
import { compatIssues } from '../scripts/compat.ts';

let failures = 0;
let checks = 0;
const ok = (what: string, cond: boolean) => {
  checks++;
  if (!cond) {
    failures++;
    console.log(`FAIL ${what}`);
  }
};

// The checker finds each kind (one line of bundle-like code each) and leaves the safe ones alone.
const finds: Record<string, string> = {
  'RegExp lookbehind': 's.replace(/(?<!a)b/g, "")',
  'lookbehind in new RegExp': 'new RegExp("(?<=x)y")',
  'RegExp v flag': '/[a]/v.test(s)',
  'class static block': 'class A { static { x() } }',
  'logical assignment': 'a ??= 1',
  structuredClone: 'structuredClone(o)',
  'Object.hasOwn': 'Object.hasOwn(o, "k")',
  'Array.prototype.at': 'list.at(-1)',
  findLast: 'list.findLast(f)',
  replaceAll: 's.replaceAll("a", "b")',
  'Promise.any': 'Promise.any([p])',
};
for (const [what, code] of Object.entries(finds)) ok(`finds ${what}`, compatIssues(code).length === 1);
const safe: Record<string, string> = {
  'the game’s own this.at()': 'class B { at(){} f(){ this.at(1) } }',
  'named groups (Safari 11.1)': 's.replace(/(?<name>x)/, "")',
  'last item by index': 'a[a.length - 1]',
  'optional chaining, ?? (Safari 13.1, Chrome 80)': 'a?.b ?? c',
  'x.any() on something else': 'x.any(1)',
};
for (const [what, code] of Object.entries(safe)) ok(`allows ${what}`, compatIssues(code).length === 0);

// The source: what the build cannot lower must not be written at all.
// Not in the game's bundle (the level tools behind play.html, run in Chrome on a desktop): left out here; the
// bundle check in release-check covers what ships.
const TOOLS = new Set(['play.ts', 'core/generator.ts', 'core/judged.ts']);
const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.ts$/.test(f) && !TOOLS.has(f));
const src = files.map((f) => [f, readFileSync(`src/${f}`, 'utf8')] as const);
const where = (re: RegExp) => src.filter(([, t]) => re.test(t)).map(([f]) => f);
const none = (what: string, re: RegExp) => {
  const w = where(re);
  ok(`no ${what} in src (${w.join(', ')})`, w.length === 0);
};
none('RegExp lookbehind', /\(\?<[!=]/);
none('Array/String .at()', /(?<!this)\.at\(/);
none('structuredClone', /\bstructuredClone\(/);
none('Object.hasOwn', /\bObject\.hasOwn\(/);
none('findLast', /\.findLast(Index)?\(/);
none('toSorted / toReversed / toSpliced', /\.to(Sorted|Reversed|Spliced)\(/);
none('replaceAll (Chrome 85)', /\.replaceAll\(/);
none('Object/Map.groupBy', /\b(Object|Map)\.groupBy\(/);
none('Promise.any / withResolvers', /\bPromise\.(any|withResolvers)\(/);

// The build lowers syntax to where the game runs.
ok('vite build.target: es2020, safari15, chrome80', /target: \['es2020', 'safari15', 'chrome80'\]/.test(readFileSync('vite.config.ts', 'utf8')));
ok('release-check runs the bundle check', /compatIssues\(t\)/.test(readFileSync('scripts/release-check.ts', 'utf8')));

console.log(`compat: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
