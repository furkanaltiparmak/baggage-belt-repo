import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import pkg from './package.json' with { type: 'json' };

// Build numbers, so statistics tell store builds apart: the iOS one (scripts/ios-setup.py) and
// Android's versionCode (android/app/build.gradle). One web bundle serves both apps, so both go in
// and the app picks its own at run time (config.ts APP_VERSION_FULL).
const num = (file: string, re: RegExp) => {
  try {
    const m = re.exec(readFileSync(new URL(file, import.meta.url), 'utf8'));
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
};
const builds = { ios: num('./scripts/ios-setup.py', /^BUILD_NUMBER = (\d+)/m), android: num('./android/app/build.gradle', /^\s*versionCode (\d+)/m) };

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version), __APP_BUILDS__: JSON.stringify(builds) },
  build: { target: 'es2020', chunkSizeWarningLimit: 2000 },
  server: { port: 5190 },
});
