import { defineConfig, loadEnv } from 'vite';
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

// Two app builds (docs/yayin/surum-cikarma.md): npm run build:test (--mode staging, .env.staging) and npm run build:prod
// (--mode production, .env.production). A build whose .env file points the wrong way stops here, before
// anything is written; scripts/release-check.ts --dist then checks the finished bundle as well.
const TEST_AD = 'ca-app-pub-3940256099942544/';
const AD_KEYS = ['VITE_ADMOB_REWARDED_IOS', 'VITE_ADMOB_INTERSTITIAL_IOS', 'VITE_ADMOB_REWARDED_ANDROID', 'VITE_ADMOB_INTERSTITIAL_ANDROID'];
function checkEnv(mode: string) {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const bad: string[] = [];
  const panel = env.VITE_ANALYTICS_URL ?? '';
  if (mode === 'production') {
    for (const k of AD_KEYS) if (!/^ca-app-pub-\d+\/\d+$/.test(env[k] ?? '') || env[k].startsWith(TEST_AD)) bad.push(`${k}: gerçek reklam birimi değil`);
    if (/staging/.test(panel)) bad.push('VITE_ANALYTICS_URL: test paneli');
  } else if (mode === 'staging') {
    for (const k of AD_KEYS) if (!(env[k] ?? '').startsWith(TEST_AD)) bad.push(`${k}: Google test birimi değil`);
    if (!/^https:\/\/.*staging.*\/e$/.test(panel)) bad.push('VITE_ANALYTICS_URL: test panelinin /e adresi değil');
  } else return;
  if (bad.length) throw new Error(`.env.${mode} bu yapıya uymuyor:\n • ${bad.join('\n • ')}\nBkz. docs/yayin/surum-cikarma.md`);
}

export default defineConfig(({ command, mode }) => {
  if (command === 'build') checkEnv(mode);
  return {
    base: './',
    define: { __APP_VERSION__: JSON.stringify(pkg.version), __APP_BUILDS__: JSON.stringify(builds) },
    // Where the game runs: iOS 15 (IPHONEOS_DEPLOYMENT_TARGET 15.0, Safari 15) and Android's WebView. The
    // Android floor stays where es2020 put it (Chrome 80; Capacitor itself opens from WebView 60). Syntax newer
    // than these is lowered here; what cannot be lowered (RegExp lookbehind, new APIs) release-check finds in dist.
    build: { target: ['es2020', 'safari15', 'chrome80'], chunkSizeWarningLimit: 2000 },
    server: { port: 5190 },
  };
});
