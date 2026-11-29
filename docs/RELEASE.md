# Yayın rehberi (iOS)

## Günlük geliştirme

```bash
npm install
npm run dev          # tarayıcıda http://localhost:5190 (sahte reklam ve satın almayla)
npm test             # 60 bölümü üretir; gönderilen bölümlerin çözülebilirliğini ve zorluğunu denetler (FULL=1: 2000'inin hepsi)
npm run levels       # src/levels/chunk-*.json içindeki 2000 bölümü paralel yeniden üretir (~bilgisayara göre 15–30 dk)
npm run release-check # yayın öncesi yer tutucu kalan ayarları listeler
```

iPhone simülatöründe çalıştırmak için:

```bash
npm run build && npx cap sync ios && python3 scripts/ios-setup.py
```

Ardından `ios/App/App.xcodeproj` projesini Xcode'da aç ve ▶︎ ile çalıştır. Satın almaları yerelde denemek için: Xcode → Product → Scheme → Edit Scheme → Run → Options → **StoreKit Configuration: Products.storekit**.

> `npx cap sync` veya `npx cap add ios` komutundan sonra `scripts/ios-setup.py` dosyasını her zaman yeniden çalıştır. Info.plist ayarları, gizlilik manifesti ve TR/EN metinler bu script'le geliyor.

## İlk yayın: adım adım

1. **Apple Developer Program** üyeliği (yıllık ücretli) ve Xcode'da hesabınla oturum.
2. **Paket kimliği.** `com.sixfin.bagajbandi` sana uygun değilse üç yerde değiştir: `capacitor.config.ts`, `src/config.ts` (`BUNDLE_ID`) ve `ios/App/Products.storekit`. Sonra `npx cap sync ios` çalıştır.
3. **Xcode → Signing & Capabilities:** Team'i seç. "In-App Purchase" yeteneğini ekle.
4. **App Store Connect → Yeni uygulama.** Ad: "Baggage Belt" (doluysa "Baggage Belt: Sort Puzzle" gibi bir alternatif), **birincil dil İngilizce**. Oyun 11 dilde: diğer dillerin alt başlığı ve tanıtım metni `docs/store-listing.md` dosyasında. Paket kimliği `com.sixfin.bagajbandi` olarak kalabilir, oyunculara görünmez.
5. **IAP ürünleri** (`src/config.ts` → `PRODUCTS`):
   | Ürün kimliği | Tür | Önerilen fiyat |
   |---|---|---|
   | `…coins.small` | Tüketilebilir | $1.99 |
   | `…coins.medium` | Tüketilebilir | $4.99 |
   | `…coins.large` | Tüketilebilir | $9.99 |
   | `…rescue` | Tüketilebilir | $2.99 |
   | `…noads` | Tüketilemez | $3.99 |
6. **AdMob:** uygulamayı ve 2 reklam birimini oluştur, GDPR ve IDFA mesajlarını yayınla (bkz. `COMPLIANCE.md`).
7. **`.env.production`** dosyasını `.env.example` dosyasından kopyalayıp doldur. AdMob uygulama kimliğini `scripts/ios-setup.py` içindeki `GAD_APP_ID` alanına yaz.
8. **Gizlilik ve destek sayfalarını** yayınla (`docs/privacy-policy.html`).
   - **Ölçüm sunucusu:** `server/railway` klasöründeki sunucuyu Railway'e kur ve adresini `VITE_ANALYTICS_URL` olarak `.env.production` dosyasına yaz (`docs/ANALYTICS.md`). Boş bırakırsan oyun hiçbir istatistik göndermez.
9. **Sürüm numarası:** Xcode'da Version (ör. 1.0.0) ve her yüklemede bir artan Build.
10. **Son kontrol:** `npm run release-check` hiçbir eksik göstermemeli.
11. **Release build:**
    ```bash
    npm run build && npx cap sync ios && python3 scripts/ios-setup.py
    ```
    Xcode'da cihaz olarak "Any iOS Device" seç, ardından Product → Archive → Distribute App → App Store Connect.
12. **TestFlight:** önce kendin dene. Gerçek reklam birimleriyle kendi reklamına **tıklama**, AdMob hesabını kapatabilir. Test için cihazını AdMob'da test cihazı olarak ekle.
13. **Mağaza sayfası:** `docs/store-listing.md` dosyasındaki metinler. 6,9" iPhone ekran görüntüleri (1320×2868) gerekiyor. Simülatörde "iPhone 17 Pro Max" ile alabilirsin.
14. **Uygulama Gizliliği, yaş derecelendirmesi, inceleme notu:** `COMPLIANCE.md` dosyasına bak. Gönder.

## Reddedilme riskini azaltan alışkanlıklar

- Her güncellemede ödüllü reklamın isteğe bağlı kalmasına ve geçiş reklamlarının oyun sırasında çıkmamasına dikkat et.
- Mağaza açıklamasında başka oyunların adını kullanma.
- Yeni bir SDK eklersen gizlilik etiketlerini ve manifesti güncelle.
