// Lists what still has to be filled in before an App Store build. Exit code 1 if anything is left.
// With --dist test|live it instead checks a finished bundle in dist/ (npm run build:test / build:prod run it).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { compatIssues } from './compat.ts';
const root = new URL('..', import.meta.url);
const read = (p: string) => (existsSync(new URL(p, root)) ? readFileSync(new URL(p, root), 'utf8') : '');
const issues: string[] = [];

const distAt = process.argv.indexOf('--dist');
if (distAt >= 0) checkDist(process.argv[distAt + 1]);

/**
 * A test bundle must hold no live panel address and no real ad unit; a live bundle no Google test unit,
 * no test panel address and no TEST label. Greps every text file in dist/.
 */
function checkDist(kind: string | undefined) {
  if (kind !== 'test' && kind !== 'live') {
    console.log('Kullanım: release-check.ts --dist test|live');
    process.exit(2);
  }
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(new URL(dir, root), { withFileTypes: true })) {
      if (e.isDirectory()) walk(`${dir}${e.name}/`);
      else if (/\.(js|mjs|html|css|json|txt|webmanifest|svg)$/.test(e.name)) files.push(`${dir}${e.name}`);
    }
  };
  if (!existsSync(new URL('dist/index.html', root))) {
    console.log('dist/index.html yok: önce yapıyı al.');
    process.exit(1);
  }
  walk('dist/');
  const text = files.map((f) => [f, read(f)] as const);
  const host = (envFile: string, fallback: string) => {
    const v = read(envFile).match(/^VITE_ANALYTICS_URL=(.*)$/m)?.[1]?.trim();
    try {
      return new URL(v || fallback).host;
    } catch {
      return '';
    }
  };
  // The live fallback in src/config.ts (`BUILD_KIND === 'live' ? '…/e'`).
  const liveHost = host('.env.production', read('src/config.ts').match(/BUILD_KIND === 'live' \? '(https:\/\/[^']+)'/)?.[1] ?? '');
  // Railway's own addresses still answer; a build should use our domain (baggagebelt-api.sixfinstudio.com, baggagebelt-api-staging.…).
  const OLD_HOSTS = /analytics-(production|staging)-[0-9a-f]+\.up\.railway\.app/;
  const testHost = host('.env.staging', '');
  const TEST_PUB = '3940256099942544';
  const found = (what: string | RegExp) => text.filter(([, t]) => (typeof what === 'string' ? t.includes(what) : what.test(t))).map(([f]) => f);
  const bad = (msg: string, where: string[]) => where.length && issues.push(`${msg}: ${where.join(', ')}`);
  const pubs = new Set(text.flatMap(([, t]) => [...t.matchAll(/ca-app-pub-(\d{16})[/~]\d+/g)].map((m) => m[1])));
  if (!liveHost || !testHost) issues.push('Panel adresleri okunamadı (.env.staging, src/config.ts)');
  if (kind === 'test') {
    if (liveHost) bad(`Canlı panel adresi (${liveHost})`, found(liveHost));
    bad('Eski Railway adresi', found(OLD_HOSTS));
    for (const p of pubs) if (p !== TEST_PUB) issues.push(`Gerçek reklam kimliği (ca-app-pub-${p.slice(0, 4)}…)`);
    if (testHost && !found(testHost).length) issues.push(`Test paneli adresi (${testHost}) yapıda yok`);
    if (!pubs.has(TEST_PUB)) issues.push('Google test reklam birimleri yapıda yok');
    // A test build says so only in Settings ("1.3.0-b18 · TEST"); no badge on the screen.
    if (!found('· TEST').length) issues.push('Ayarlar\'daki "· TEST" sürüm yazısı yapıda yok');
    bad('Ekranda TEST etiketi', found('test-build-badge'));
  } else {
    bad('Google test reklam kimliği', found(TEST_PUB));
    if (testHost) bad(`Test paneli adresi (${testHost})`, found(testHost));
    bad('Test paneli (staging) izi', found(/analytics-staging|api-staging\./));
    bad('Eski Railway adresi', found(OLD_HOSTS));
    bad('TEST etiketi', found('test-build-badge'));
    bad('"· TEST" sürüm yazısı', found('· TEST'));
    if (liveHost && !found(liveHost).length) issues.push(`Canlı panel adresi (${liveHost}) yapıda yok`);
    if (![...pubs].some((p) => p !== TEST_PUB)) issues.push('Gerçek reklam birimleri yapıda yok');
  }
  // Privacy and support pages (1.3.0): on the studio site, never the old GitHub Pages address.
  bad('Eski github.io adresi', found(/github\.io/));
  for (const [what, url] of [['Gizlilik', 'https://sixfinstudio.com/tug-tag/privacy/'], ['Destek', 'https://sixfinstudio.com/tug-tag/support/']])
    if (!found(url).length) issues.push(`${what} sayfası adresi (${url}) yapıda yok`);
  // iOS 15 and Android's WebView: no syntax or built-in API they lack (scripts/compat.ts).
  for (const [f, t] of text) if (/\.m?js$/.test(f)) for (const why of compatIssues(t)) issues.push(`iOS 15 / Chrome 80'de yok: ${why} — ${f}`);
  if (issues.length) {
    console.log(`dist/ ${kind === 'test' ? 'TEST' : 'CANLI'} yapısına uymuyor:\n` + issues.map((i) => ' • ' + i).join('\n'));
    process.exit(1);
  }
  console.log(`dist/ ${kind === 'test' ? 'TEST' : 'CANLI'} yapısı temiz (${files.length} dosya tarandı; panel: ${kind === 'test' ? testHost : liveHost}).`);
  process.exit(0);
}

const env = read('.env.production');
if (!env) issues.push('.env.production yok (.env.example dosyasından kopyala ve doldur)');
const val = (k: string) => env.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1]?.trim() ?? '';
for (const k of ['VITE_ADMOB_REWARDED_IOS', 'VITE_ADMOB_INTERSTITIAL_IOS', 'VITE_ADMOB_REWARDED_ANDROID', 'VITE_ADMOB_INTERSTITIAL_ANDROID']) {
  const v = val(k);
  if (!v || v.includes('XXXX') || v.startsWith('ca-app-pub-3940256099942544')) issues.push(`${k}: gerçek AdMob reklam birimi değil`);
}
const config = read('src/config.ts');
for (const k of ['VITE_PRIVACY_URL', 'VITE_SUPPORT_URL']) {
  // .env.production wins; otherwise the default written in src/config.ts.
  const v = val(k) || (config.match(new RegExp(`${k} as string \\| undefined\\) \\?\\? '([^']+)'`))?.[1] ?? '');
  if (!/^https:\/\//.test(v) || /example/.test(v)) issues.push(`${k}: herkese açık gerçek bir https adresi değil`);
  else if (!v.startsWith('https://sixfinstudio.com/')) issues.push(`${k}: sixfinstudio.com adresi değil (github.io artık yok)`);
}
const analytics = val('VITE_ANALYTICS_URL');
if (analytics && /your-service|your-account|example/.test(analytics)) issues.push('VITE_ANALYTICS_URL: yer tutucu adres (boş bırakılabilir ya da gerçek Worker adresi girilmeli)');

if (/ca-app-pub-3940256099942544/.test(read('scripts/ios-setup.py'))) issues.push('scripts/ios-setup.py: GAD_APP_ID hâlâ Google test uygulama kimliği');
// The privacy policy lives on the studio site (studio-site/tug-tag/privacy/, the address in the stores and the app).
if (/CONTACT_EMAIL/.test(read('studio-site/tug-tag/privacy/index.html'))) issues.push('studio-site/tug-tag/privacy/index.html: CONTACT_EMAIL doldurulmadı');
if (/DEVELOPMENT_TEAM = ""|DEVELOPMENT_TEAM = ;/.test(read('ios/App/App.xcodeproj/project.pbxproj')) || !/DEVELOPMENT_TEAM/.test(read('ios/App/App.xcodeproj/project.pbxproj')))
  issues.push('Xcode: Signing & Capabilities → Team seçilmedi');
const levels = existsSync(new URL('src/levels/', root)) ? readdirSync(new URL('src/levels/', root)).filter((f) => /^chunk-\d+\.json$/.test(f)).length : 0;
// The app ships levels 1–100 (chunk-000); later levels are made in the panel and published.
if (levels < 1) issues.push('src/levels/chunk-000.json yok (oyunun ilk 100 bölümü)');

if (issues.length) {
  console.log('Yayından önce tamamlanacaklar:\n' + issues.map((i) => ' • ' + i).join('\n'));
  process.exit(1);
}
console.log('Hazır: yer tutucu kalmadı.');
