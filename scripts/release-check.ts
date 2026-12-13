// Lists what still has to be filled in before an App Store build. Exit code 1 if anything is left.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const root = new URL('..', import.meta.url);
const read = (p: string) => (existsSync(new URL(p, root)) ? readFileSync(new URL(p, root), 'utf8') : '');
const issues: string[] = [];

const env = read('.env.production');
if (!env) issues.push('.env.production yok (.env.example dosyasından kopyala ve doldur)');
const val = (k: string) => env.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1]?.trim() ?? '';
for (const k of ['VITE_ADMOB_REWARDED_IOS', 'VITE_ADMOB_INTERSTITIAL_IOS']) {
  const v = val(k);
  if (!v || v.includes('XXXX') || v.startsWith('ca-app-pub-3940256099942544')) issues.push(`${k}: gerçek AdMob reklam birimi değil`);
}
const config = read('src/config.ts');
for (const k of ['VITE_PRIVACY_URL', 'VITE_SUPPORT_URL']) {
  // .env.production wins; otherwise the default written in src/config.ts.
  const v = val(k) || (config.match(new RegExp(`${k} as string \\| undefined\\) \\?\\? '([^']+)'`))?.[1] ?? '');
  if (!/^https:\/\//.test(v) || /example/.test(v)) issues.push(`${k}: herkese açık gerçek bir https adresi değil`);
}
const analytics = val('VITE_ANALYTICS_URL');
if (analytics && /your-service|your-account|example/.test(analytics)) issues.push('VITE_ANALYTICS_URL: yer tutucu adres (boş bırakılabilir ya da gerçek Worker adresi girilmeli)');

if (/ca-app-pub-3940256099942544/.test(read('scripts/ios-setup.py'))) issues.push('scripts/ios-setup.py: GAD_APP_ID hâlâ Google test uygulama kimliği');
if (/CONTACT_EMAIL/.test(read('docs/privacy.html'))) issues.push('docs/privacy.html: CONTACT_EMAIL doldurulmadı');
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
