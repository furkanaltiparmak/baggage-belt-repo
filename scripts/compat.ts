// What the finished JavaScript may use: the game runs from iOS 15 (Safari 15.0) and on Android's WebView
// (floor Chrome 80, see vite.config.ts build.target). Syntax newer than that is lowered by the build; what
// cannot be lowered (RegExp features, new built-in APIs) is looked for here in the bundle's syntax tree.
// release-check.ts --dist runs it; alone: node --experimental-strip-types scripts/compat.ts <dir>.
// Versions: the first Safari / Chrome with the feature (MDN browser compatibility data).
import { readFileSync, readdirSync } from 'node:fs';
import { parseAst } from 'vite';

type Node = { type: string; start: number; [k: string]: unknown };
const own = (o: Record<string, string>, k: unknown) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

/** Built-in methods and globals newer than Safari 15.0 or Chrome 80, by the name they are called with. */
const API: Record<string, string> = {
  at: 'Array/String.prototype.at (Safari 15.4, Chrome 92)',
  findLast: 'Array.prototype.findLast (Safari 15.4, Chrome 97)',
  findLastIndex: 'Array.prototype.findLastIndex (Safari 15.4, Chrome 97)',
  hasOwn: 'Object.hasOwn (Safari 15.4, Chrome 93)',
  toSorted: 'Array.prototype.toSorted (Safari 16, Chrome 110)',
  toReversed: 'Array.prototype.toReversed (Safari 16, Chrome 110)',
  toSpliced: 'Array.prototype.toSpliced (Safari 16, Chrome 110)',
  replaceAll: 'String.prototype.replaceAll (Safari 13.1, Chrome 85)',
  isWellFormed: 'String.prototype.isWellFormed (Safari 16.4, Chrome 111)',
  fromAsync: 'Array.fromAsync (Safari 16.4, Chrome 121)',
  groupBy: 'Object/Map.groupBy (Safari 17.4, Chrome 117)',
  withResolvers: 'Promise.withResolvers (Safari 17.4, Chrome 119)',
  any: 'Promise.any (Safari 14, Chrome 85)',
};
const GLOBALS: Record<string, string> = {
  structuredClone: 'structuredClone (Safari 15.4, Chrome 98)',
  WeakRef: 'WeakRef (Safari 14.5, Chrome 84)',
  FinalizationRegistry: 'FinalizationRegistry (Safari 14.5, Chrome 84)',
  AggregateError: 'AggregateError (Safari 14, Chrome 85)',
};
/** RegExp syntax: a literal with it is a syntax error that stops the whole file on an older Safari. */
const regexIssue = (pattern: string, flags: string) =>
  /\(\?<[=!]/.test(pattern) ? 'RegExp lookbehind (Safari 16.4)'
    : flags.includes('v') ? 'RegExp v flag (Safari 17, Chrome 112)'
      : flags.includes('d') ? 'RegExp d flag (Chrome 90)' : '';

/** Problems in one file's JavaScript: "what (line N)". */
export function compatIssues(code: string): string[] {
  const out = new Set<string>();
  const line = (at: number) => code.slice(0, at).split('\n').length;
  const add = (what: string, at: number) => out.add(`${what} (satır ${line(at)})`);
  let ast: Node;
  try {
    ast = parseAst(code) as unknown as Node;
  } catch (e) {
    return [`ayrıştırılamadı: ${(e as Error).message.slice(0, 120)}`];
  }
  const visit = (n: Node, parent: Node | null) => {
    switch (n.type) {
      case 'Literal': {
        const re = n.regex as { pattern: string; flags: string } | undefined;
        const why = re && regexIssue(re.pattern, re.flags);
        if (why) add(why, n.start);
        break;
      }
      case 'NewExpression':
      case 'CallExpression': {
        // new RegExp("…(?<=…", "v"): the build turns literals it cannot lower into these; they fail when run.
        const callee = n.callee as Node;
        if (callee.type === 'Identifier' && callee.name === 'RegExp') {
          const [p, f] = (n.arguments as Node[]).map((a) => (a.type === 'Literal' && typeof a.value === 'string' ? a.value : ''));
          const why = regexIssue(p ?? '', f ?? '');
          if (why) add(why, n.start);
        }
        break;
      }
      case 'MemberExpression': {
        const prop = n.property as Node;
        const obj = n.object as Node;
        const isCall = parent?.type === 'CallExpression' && parent.callee === n;
        // this.at(…): the game's own methods (GameScene, trail previews), not Array.prototype.at.
        if (!n.computed && prop.type === 'Identifier' && isCall && own(API, prop.name) && obj.type !== 'ThisExpression') {
          if (prop.name !== 'any' || (obj.type === 'Identifier' && obj.name === 'Promise')) add(API[prop.name as string], n.start);
        }
        break;
      }
      case 'Identifier':
        if (own(GLOBALS, n.name) && !(parent?.type === 'MemberExpression' && parent.property === n && !parent.computed)) add(GLOBALS[n.name as string], n.start);
        break;
      case 'StaticBlock':
        add('class static { } (Safari 16.4, Chrome 94)', n.start);
        break;
      case 'AssignmentExpression':
        if (/^(\|\||&&|\?\?)=$/.test(n.operator as string)) add('&&= ||= ??= (Chrome 85)', n.start);
        break;
      case 'BinaryExpression':
        if (n.operator === 'in' && (n.left as Node).type === 'PrivateIdentifier') add('#x in obj (Chrome 91)', n.start);
        break;
      case 'MethodDefinition':
        if ((n.key as Node).type === 'PrivateIdentifier') add('#private method (Chrome 84)', n.start);
        break;
    }
    for (const v of Object.values(n)) {
      if (Array.isArray(v)) for (const c of v) if (c && typeof c === 'object' && typeof (c as Node).type === 'string') visit(c as Node, n);
      if (v && typeof v === 'object' && !Array.isArray(v) && typeof (v as Node).type === 'string') visit(v as Node, n);
    }
  };
  visit(ast, null);
  return [...out];
}

// Alone: every .js file under a folder.
if (process.argv[1]?.endsWith('compat.ts')) {
  const dir = process.argv[2] ?? 'dist';
  const files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => /\.m?js$/.test(f));
  let bad = 0;
  for (const f of files) {
    const found = compatIssues(readFileSync(`${dir}/${f}`, 'utf8'));
    if (found.length) {
      bad++;
      console.log(`${f}:\n` + found.map((x) => ' • ' + x).join('\n'));
    }
  }
  console.log(bad ? `${bad} dosyada iOS 15 / Chrome 80'de olmayan özellik var.` : `${files.length} JS dosyası iOS 15 ve Chrome 80 ile uyumlu.`);
  process.exit(bad ? 1 : 0);
}
