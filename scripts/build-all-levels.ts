// Generates every shipped level file in parallel, one process per file, a few at a time.
// Usage: build-all-levels.ts <level count> (a multiple of 100). Levels are deterministic, so the
// result does not depend on how the work is split.
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
const total = Number(process.argv[2] ?? 2000);
const files = Math.ceil(total / 100);
const queue = Array.from({ length: files }, (_, i) => i);
const workers = Math.max(1, availableParallelism() - 1);
const script = new URL('./build-levels.ts', import.meta.url).pathname;
let failed = false;
async function worker() {
  for (let c = queue.shift(); c !== undefined; c = queue.shift()) {
    await new Promise<void>((done) => {
      const p = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', script, String(c), String(c)], { stdio: 'inherit' });
      p.on('exit', (code) => { if (code) failed = true; done(); });
    });
  }
}
await Promise.all(Array.from({ length: workers }, worker));
console.log(failed ? 'some files failed' : `wrote ${files} files (${files * 100} levels)`);
process.exit(failed ? 1 : 0);
