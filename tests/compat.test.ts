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

// Android below WebView 80: Capacitor opens server.errorPath (no page of its own), so that page must run in
// an old WebView: plain ES5, no module, nothing else to load; one text per game language.
{
  const cap = readFileSync('capacitor.config.ts', 'utf8');
  ok('capacitor: minWebViewVersion 80 and errorPath', /minWebViewVersion: 80/.test(cap) && /errorPath: 'webview-update\.html'/.test(cap));
  const page = readFileSync('public/webview-update.html', 'utf8');
  const js = page.slice(page.indexOf('<script>') + 8, page.indexOf('</script>'));
  ok('error page script is ES5 (no let/const, =>, `…`, class)', !/\b(let|const|class)\s|=>|`/.test(js));
  ok('error page: no module, no other file', !/type="module"|<script src=|<link /.test(page));
  ok('error page: dark, edge to edge', /viewport-fit=cover/.test(page) && /html, body \{[^}]*background: #181A2E/.test(page));
  for (const l of ['en', 'tr', 'de', 'fr', 'es', 'pt', 'it', 'ru', 'ja', 'ko', 'zh', 'zh-Hant', 'id', 'pl', 'nl', 'ar']) ok(`error page in ${l}`, new RegExp(`\\n    '?${l}'?: \\[`).test(js));
}

// Privacy and support (1.3.0): the studio site under /tug-tag/; the old addresses (1.2.0's links, the App Store
// field) send there. No github.io left in the game.
{
  const P = 'https://sixfinstudio.com/tug-tag/privacy/', S = 'https://sixfinstudio.com/tug-tag/support/';
  const config = readFileSync('src/config.ts', 'utf8');
  ok('config: privacy and support on /tug-tag/', config.includes(`?? '${P}'`) && config.includes(`?? '${S}'`) && !/github\.io/.test(config));
  const st = readFileSync('.env.staging', 'utf8');
  ok('.env.staging: privacy and support on /tug-tag/', st.includes(`VITE_PRIVACY_URL=${P}`) && st.includes(`VITE_SUPPORT_URL=${S}`));
  const policy = readFileSync('studio-site/tug-tag/privacy/index.html', 'utf8');
  ok('the policy on /tug-tag/privacy/: 11 languages, Tug & Tag', (policy.match(/<section lang=/g) ?? []).length === 11 && policy.includes('Tug &amp; Tag (formerly Baggage Belt)'));
  ok('the support page exists in 11 languages', (readFileSync('studio-site/tug-tag/support/index.html', 'utf8').match(/<section lang=/g) ?? []).length === 11);
  for (const [f, to] of [['studio-site/baggage-belt/privacy/index.html', P], ['studio-site/baggage-belt/support/index.html', S], ['site/privacy.html', P], ['site/support.html', S]] as const)
    ok(`${f} sends to ${to}`, readFileSync(f, 'utf8').includes(`<meta http-equiv="refresh" content="0; url=${to}">`));
}

console.log(`compat: ${checks} checks, ${failures} failures`);
if (failures) process.exit(1);
