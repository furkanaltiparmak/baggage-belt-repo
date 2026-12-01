import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import pkg from './package.json' with { type: 'json' };

// Build number of the iOS app (scripts/ios-setup.py), so statistics tell TestFlight builds apart.
const build = /^BUILD_NUMBER = (\d+)/m.exec(readFileSync(new URL('./scripts/ios-setup.py', import.meta.url), 'utf8'))?.[1];

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(build ? `${pkg.version}-b${build}` : pkg.version) },
  build: { target: 'es2020', chunkSizeWarningLimit: 2000 },
  server: { port: 5190 },
});
