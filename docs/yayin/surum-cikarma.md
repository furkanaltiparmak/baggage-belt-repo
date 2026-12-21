# Sürüm çıkarma (iOS ve Android)

*Güncel: 1.3.0 (Tug & Tag). Yayın, push ve canlı deploy yalnızca kullanıcı onayıyla.*

## Günlük geliştirme

```bash
npm install
npm run dev          # tarayıcıda http://localhost:5190 (sahte reklam ve satın almayla)
npm test             # birim testleri; ayrıca 60 bölümü üretir, gönderilen bölümlerin çözülebilirliğini ve zorluğunu denetler (FULL=1: hepsi)
npm run levels       # uygulamayla gelen 100 bölümü (src/levels/chunk-000.json) yeniden üretir; sonraki bölümler panelde üretilip yayınlanır
npm run release-check # yayın öncesi yer tutucu kalan ayarları listeler
npm run build:test   # test yapısı (TestFlight / Play test): test paneli + Google test reklamları
npm run build:prod   # canlı yapı (mağaza): canlı panel + gerçek reklamlar
```

`npm run build` bilerek çalışmaz, iki yapıdan birini seçmeni ister.

iPhone simülatöründe çalıştırmak için:

```bash
npm run build:test && npx cap sync ios && python3 scripts/ios-setup.py
```

Ardından `ios/App/App.xcodeproj` projesini Xcode'da aç ve ▶︎ ile çalıştır. Satın almaları yerelde denemek için: Xcode → Product → Scheme → Edit Scheme → Run → Options → **StoreKit Configuration: Products.storekit**.

> `npx cap sync` veya `npx cap add ios` komutundan sonra `scripts/ios-setup.py` dosyasını her zaman yeniden çalıştır. Info.plist ayarları, gizlilik manifesti ve TR/EN metinler bu script'le geliyor.

## Test build / canlı build

Her sürümün iki ayrı yapısı var. Web kodu aynı, ayarları farklı:

| | Test build | Canlı build |
|---|---|---|
| Komut | `npm run build:test` | `npm run build:prod` |
| Ayar dosyası | `.env.staging` (repoda, gizli bilgi yok) | `.env.production` (repoda yok, `.env.example` ile aynı biçimde) |
| Panel | test paneli `https://baggagebelt-api-staging.sixfinstudio.com/e` | canlı panel `https://baggagebelt-api.sixfinstudio.com/e` (eski `…up.railway.app` adresleri yapıda olursa release-check durdurur) |
| Reklamlar | Google'ın resmî test birimleri, `isTesting` açık | gerçek AdMob birimleri |
| Görünüm | ekranın en sol alt kenarında, düğmelerin altındaki boş şeritte ince kırmızı "TEST" yazısı; Ayarlar'daki sürüm satırı "Sürüm 1.3.0-b18 · TEST" biçiminde (b sonrası o yapının build numarası) | iz yok |
| Nereye | TestFlight, Play dahili / kapalı test | App Store, Play üretim |

Yanlış yapıyı zorlaştıran üç kilit var:

- **`npm run build` çalışmaz.** İki komuttan birini seçmen gerekir.
- **Yapı başlamadan ayar kontrolü.** `vite.config.ts` ayar dosyasını yapıdan önce denetler. Test yapısında dört reklam biriminin de Google test birimi, panel adresinin test panelinin `/e` adresi olması gerekir. Canlı yapıda dört gerçek reklam birimi gerekir ve test paneli adresi kabul edilmez. Uymayan ayarla yapı hiç başlamaz.
- **Yapıdan sonra `dist/` taraması.** `scripts/release-check.ts --dist test|live` iki komutun sonunda kendiliğinden çalışır. Test yapısında canlı panel adresi ya da gerçek reklam kimliği, canlı yapıda test kimliği, staging adresi ya da TEST etiketi kalmışsa hata verir. Elle de çalıştırılabilir:

  ```bash
  node --experimental-strip-types scripts/release-check.ts --dist live
  ```

**AdMob uygulama kimliği** (iOS'ta `Info.plist` `GADApplicationIdentifier`, `scripts/ios-setup.py` → `GAD_APP_ID`; Android'de `strings.xml` → `admob_app_id`) iki yapıda da gerçek kimlik olarak kalabilir. Gerçek uygulama kimliğinin altında Google test birimleri kullanmak Google'ın önerdiği güvenli yoldur. Native projede test ve canlı için ayrı bir ayar gerekmez, fark yalnızca web yapısındadır.

### iOS

1. **Test:** `npm run build:test && npx cap sync ios && python3 scripts/ios-setup.py`. Ardından Xcode'da Archive al ve TestFlight'a yükle (kısayolu: `npm run ios:test`).
2. **Canlı** (yalnızca kullanıcı onayından sonra): `npm run build:prod && npx cap sync ios && python3 scripts/ios-setup.py`. Ardından Archive al ve App Store Connect'e yükle. Bu yapı da önce TestFlight'a düşer. Kısa bir göz kontrolü yap: TEST etiketi olmamalı ve gerçek reklamlara **tıklanmamalı**. Sonra incelemeye gönder.

#### Swift paket sürümleri sabit kalır

`ios/App/App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved` dosyası, test edilmiş paket sürümlerini tutar. AdMob eklentisinin `webview-native-ui/engine` bağımlılığı **1.1.0**'da sabittir; build 15 ve QA testi bu sürümle yapıldı. Eklenti bu paketi yalnızca "1.0.10 ve üstü" diye ister. Bu yüzden Xcode paketleri yeniden çözerse daha yeni bir sürüm alabilir: build 16'nın ilk yapısında 1.2.1 gelmişti.

- **Archive'ı komut satırından şu bayrakla al.** Xcode böylece yalnızca `Package.resolved` içindeki sürümleri kullanır. Dosyayla uyuşmayan bir durumda sürüm yükseltmez, hata verir:

  ```bash
  cd ios/App
  xcodebuild -project App.xcodeproj -scheme App -configuration Release \
    -destination 'generic/platform=iOS' -onlyUsePackageVersionsFromResolvedFile \
    -allowProvisioningUpdates \
    -archivePath ~/Library/Developer/Xcode/Archives/<tarih>/"TugTag 1.3.0 (<build>) TEST.xcarchive" archive
  xcodebuild -exportArchive -archivePath <archive yolu> -exportPath <çıktı klasörü> \
    -exportOptionsPlist <ExportOptions.plist: method app-store-connect, destination export> -allowProvisioningUpdates
  ```

  `-disableAutomaticPackageResolution` paket çözümünü tümden kapatır. Paketler daha önce indirilmemişse yapı başarısız olur. Yukarıdaki bayrak yeterlidir.
- **Xcode arayüzünden Archive alırsan** önce File → Packages → **Resolve Package Versions** seç. Sakın "Update to Latest Package Versions" seçme.
- **Yapıdan sonra** `git status` içinde `Package.resolved` değişmiş görünüyorsa sürüm kaymıştır. O yapıyı yükleme. Dosyayı `git checkout` ile geri al ve yapıyı bayrakla yeniden al.
- **Bir paketi bilerek yükselteceksen** önce test et. Sonra güncellenen `Package.resolved` dosyasını ayrı bir `[iOS]` commit'iyle kaydet.
- **Ortak reklam ağlarının adaptörleri** (Unity Ads, Liftoff Monetize, Mintegral; AppLovin 1.2.0'da çıkarıldı) `scripts/ios-setup.py` içindeki `ADAPTERS` listesinde, kesin sürümle durur. Çıkarılan bir adaptör `REMOVED_ADAPTERS` listesine girer, betik onu projeden siler. Betik onları Xcode projesine ekler. Sürüm değiştirirken AdMob SDK'sının sabit sürümüyle (bugün 13.11.0) uyumunu adaptörün `Package.swift` dosyasından doğrula. SKAdNetwork kimlikleri de aynı betikte: `SKAN` (Google), `SKAN_PARTNERS` (ağların kendi listeleri) ve `SKAN_LIFTOFF` ile `AAK_LIFTOFF` (Liftoff'un listesinden kalan SKAdNetwork ve AdAttributionKit kimlikleri).
- **`npx cap sync ios`**, git worktree içinde çalışınca `ios/App/CapApp-SPM/Package.swift` içindeki `node_modules` yollarını değiştirebilir. Bu fark commit'lenmez.

### Android

1. **Test:** `npm run build:test && npx cap sync android`. Ardından imzalı AAB yapısını al ve Play Console'da dahili ya da kapalı test kanalına yükle.
2. **Canlı** (yalnızca kullanıcı onayından sonra): `npm run build:prod && npx cap sync android`. Ardından imzalı AAB yapısını al ve üretim kanalına yükle (gerekirse önce dahili test kanalı üzerinden yükselt).

### Build numaralarının sırası

Test ve canlı yapı ayrı ikili dosyalardır. Mağazalar bir test yapısını canlıya "çeviremez", bu yüzden canlı yapı her zaman kendi numarasını alır.

- **Sürüm (1.3.0)** iki platformda ve iki yapıda aynıdır.

  | Sürüm | iOS build | Android versionCode | Not |
  |---|---|---|---|
  | 1.2.0 | 17 | 5 | vc4 kapalı testte; vc5 canlı 1.2.0 yapısıydı, yüklenmedi |
  | 1.3.0 | 18 | – | Tug & Tag; ilk 1.3.0 yapısı (TestFlight); gizlilik ve destek bağlantıları github.io'ydu |
  | 1.3.0 | 19 | 6 | Gizlilik ve destek bağlantıları sixfinstudio.com/tug-tag/; Android vc6 TEST AAB bu bağlantılarla yeniden üretilecek (Play'e henüz yüklenmedi) |
  | 1.3.0 | – | 7 | Play'de vc6 test yapısına verildiği için canlı 1.3.0 Android yapısı vc7 olmalı |
- **Build numarası** iOS'ta `scripts/ios-setup.py` → `BUILD_NUMBER`, Android'de `android/app/build.gradle` → `versionCode`. Test ya da canlı fark etmeksizin her yüklemede bir artar ve iki yapı aynı sayaçtan pay alır. Aynı numara asla iki kez kullanılmaz.
- **Canlı yapı her zaman o sürümün en yüksek numarasını alır.** Örnek: test yapıları b15, b16 ve b17 olarak yüklenir, onaydan sonra canlı yapı b18 olur. Böylece:
  - App Store'a gönderilen yapı, TestFlight'taki son yapıdır.
  - Play'de testçiler de en yüksek `versionCode` olan canlı yapıya geçer, test yapısında kalmaz.
- **Canlıdan sonra yeni bir test gerekirse** numara yine artar (b19, test). Testçiler bu yapıyı alır, mağazadaki b18 olduğu gibi kalır.
- **Panelde ayırt etme:** Oyunun bildirdiği sürüm `1.3.0-b18` biçimindedir, test yapıları da ayrıca test paneline yazar. Canlı panelde yalnızca mağaza yapıları görünür.

## İlk yayın: adım adım

1. **Apple Developer Program** üyeliği (yıllık ücretli) ve Xcode'da hesabınla oturum.
2. **Paket kimliği.** `com.sixfin.bagajbandi` sana uygun değilse üç yerde değiştir: `capacitor.config.ts`, `src/config.ts` (`BUNDLE_ID`) ve `ios/App/Products.storekit`. Sonra `npx cap sync ios` çalıştır.
3. **Xcode → Signing & Capabilities:** Team'i seç. "In-App Purchase" yeteneğini ekle.
4. **App Store Connect'teki uygulama** (1.0'dan beri var). 1.3.0'dan itibaren ad **Tug & Tag** (önce Baggage Belt), **birincil dil İngilizce**. Oyun 16 dilde; mağaza metinleri `docs/magaza/metinler.md` dosyasında. Paket kimliği `com.sixfin.bagajbandi` olarak kalabilir, oyunculara görünmez.
5. **IAP ürünleri** (`src/config.ts` → `PRODUCTS`):
   | Ürün kimliği | Tür | Önerilen fiyat |
   |---|---|---|
   | `…coins.small` | Tüketilebilir | $1.99 |
   | `…coins.medium` | Tüketilebilir | $4.99 |
   | `…coins.large` | Tüketilebilir | $9.99 |
   | `…rescue` | Tüketilebilir | $2.99 |
   | `…noads` | Tüketilemez | $5.99 |
   | `…noadsplus` | Tüketilemez | $8.99 |
   | `…starter` | Tüketilebilir | $1.99 |
6. **AdMob:** uygulamayı ve 2 reklam birimini oluştur, GDPR ve IDFA mesajlarını yayınla (bkz. `docs/yayin/uyumluluk.md`).
7. **`.env.production`** dosyasını `.env.example` dosyasından kopyalayıp doldur (yalnızca canlı yapı okur; test yapısı repodaki `.env.staging` dosyasını okur). AdMob uygulama kimliğini `scripts/ios-setup.py` içindeki `GAD_APP_ID` alanına yaz.
8. **Gizlilik ve destek sayfalarını** yayınla: `studio-site/tug-tag/privacy/` ve `studio-site/tug-tag/support/` (sixfinstudio.com, Cloudflare Pages; yayın yöntemi doğrulanmalı, bkz. `docs/yayin/kontrol-listesi.md`).
   - **Ölçüm sunucusu:** `server/railway` klasöründeki sunucuyu Railway'e kur ve adresini `VITE_ANALYTICS_URL` olarak `.env.production` dosyasına yaz (`docs/gelir/analitik.md`). Boş bırakırsan oyun hiçbir istatistik göndermez.
9. **Sürüm numarası:** `package.json` → `version` (1.3.0) ve `scripts/ios-setup.py` → `BUILD_NUMBER` (her yüklemede bir artar; yukarıdaki tablo). Android: `android/app/build.gradle` → `versionName`, `versionCode`.
10. **Son kontrol:** `npm run release-check` hiçbir eksik göstermemeli.
11. **Release build** (canlı yapı; test için yukarıdaki "Test build / canlı build" bölümüne bak):
    ```bash
    npm run build:prod && npx cap sync ios && python3 scripts/ios-setup.py
    ```
    Xcode'da cihaz olarak "Any iOS Device" seç, ardından Product → Archive → Distribute App → App Store Connect.
12. **TestFlight:** önce kendin dene. Gerçek reklam birimleriyle kendi reklamına **tıklama**, AdMob hesabını kapatabilir. Test için cihazını AdMob'da test cihazı olarak ekle.
13. **Mağaza sayfası:** `docs/magaza/metinler.md` dosyasındaki metinler. 6,9" iPhone ekran görüntüleri (1320×2868) gerekiyor. Simülatörde "iPhone 17 Pro Max" ile alabilirsin. 1.3.0 ekran görüntüleri depoda değil, ortak not klasöründe (`magaza-1.3.0/`); doğrulanmalı.
14. **Uygulama Gizliliği, yaş derecelendirmesi, inceleme notu:** `docs/yayin/uyumluluk.md` ve `docs/yayin/gizlilik-etiketleri.md` dosyalarına bak. Gönder.

## Reddedilme riskini azaltan alışkanlıklar

- Her güncellemede ödüllü reklamın isteğe bağlı kalmasına ve geçiş reklamlarının oyun sırasında çıkmamasına dikkat et.
- Mağaza açıklamasında başka oyunların adını kullanma.
- Yeni bir SDK eklersen gizlilik etiketlerini ve manifesti güncelle.
