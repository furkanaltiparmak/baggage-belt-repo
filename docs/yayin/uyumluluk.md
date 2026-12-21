# App Store uyum kontrol listesi

*1.3.0'a (Tug & Tag) göre güncellendi.*

Bu liste, App Store İnceleme Yönergeleri'nin bu oyunu ilgilendiren maddelerini ve her birinin kodda nasıl karşılandığını gösterir. Göndermeden önce **"Sende kalan"** maddelerini tamamla.

## Kodda hazır olanlar

| Konu | Yönerge | Bu projede |
|---|---|---|
| Uygulama içi satın alma | 3.1.1 | Jeton paketleri, kurtarma paketleri, "Yalnızca reklamları kaldır", Reklamsız Paket ve Başlangıç Paketi yalnızca Apple In-App Purchase (StoreKit 2, `@capgo/native-purchases`) ile satılıyor. Harici ödeme bağlantısı yok. |
| Satın alımları geri yükleme | 3.1.1 | Hem Mağaza'da hem Ayarlar'da "Satın alımları geri yükle" butonu var (`src/services/iap.ts` → `restore`). |
| Fiyat gösterimi | 3.1.1 | Fiyatlar StoreKit'ten alınıp yerel para biriminde gösteriliyor (`priceString`). Kodda sabit fiyat yok. Mağazaya ulaşılamazsa satın alma butonu kapalı kalıyor. |
| Satın alma güvenliği | 3.1.1 | Ödül önce veriliyor ve kaydediliyor, işlem (`finishTransaction`) ondan sonra kapatılıyor. Yarıda kalan satın alımlar açılışta teslim ediliyor. Doğrulanmamış işlemler ödül vermiyor. İade edilen "Reklamları kaldır" geri alınıyor. |
| Rastgele ödül / ganimet kutusu | 3.1.1 | Satın alınan bir şey rastgele değil. Günlük ödül sabit 7 günlük döngü. Bu yüzden olasılık açıklaması gerekmiyor. |
| Ödüllü reklamlar | 3.1.1, 5.6 | Her zaman isteğe bağlı. Yalnızca oyuncu "Reklam izle" yazan butona basınca açılıyor. Reklamsız devam etmenin her zaman bir yolu var (jeton, ücretsiz yardım paketi, sınırsız tekrar deneme; can sistemi yok). |
| Geçiş reklamları | 5.6, 4.0 | Yalnızca bölüm kazanıldıktan sonra, ilk kez 9. bölüm kazanılınca, sonra en az iki galibiyet ve iki dakika arayla çıkıyor. Oyun sırasında hiçbir zaman çıkmıyor. "Yalnızca reklamları kaldır" ve Reklamsız Paket bunları kalıcı olarak kapatıyor; panel tek bir oyuncu için de kapatabilir (1.3.0, `noInt`). Sıklık panelden gelir (`docs/panel/panel.md`), yukarıdaki sayılar varsayılan; doğrulanmalı. |
| App Tracking Transparency | 5.1.2 | IDFA yalnızca ATT izniyle kullanılıyor. İzin metni TR/EN (`InfoPlist.strings`). İzin isteğini teşvik eden bir ödül veya yanıltıcı bir ön ekran yok. Reddedilirse oyun aynı şekilde çalışıyor. |
| AB/İngiltere onayı (GDPR) | 5.1.1 | İlk reklam isteğinden önce Google UMP onay formu çalışıyor. Gerekliyse Ayarlar'da "Gizlilik tercihleri" butonu çıkıyor (`showPrivacyOptionsForm`). Onay isteği hata verirse son başarılı onay durumu (`canRequestAds`, kayıtta `adConsent`) kullanılır; hiç alınmamışsa reklam başlamaz ve oyun öne gelince istek yeniden denenir. |
| Gizlilik manifesti | 5.1.1 | `ios/App/App/PrivacyInfo.xcprivacy`: UserDefaults için gerekçe kodu CA92.1. Kendi kodumuz yalnızca anonim oyun istatistiği topluyor (Ürün etkileşimi, kullanıcıya bağlı değil, takip yok, amaç Analiz) ve takip etmiyor. Google Mobile Ads SDK kendi manifestini getiriyor. |
| Oyun istatistikleri | 5.1.1, 5.1.2 | Kimlik, reklam kimliği veya konum gönderilmiyor; sunucu IP saklamıyor. Ayarlar'da "Oyun istatistiklerini paylaş" ile kapatılabiliyor. Gizlilik politikasında anlatıldı. Ayrıntı: `docs/gelir/analitik.md`. |
| Yerelleştirme | 2.3.7 | Oyun 16 dilde (Arapça sağdan sola). Ana ekran adı ve ATT metni her dilde `InfoPlist.strings` ile veriliyor. Mağaza sayfası metni girilmeyen dillerde App Store İngilizce sayfayı gösterir. |
| Gizlilik politikası bağlantısı | 5.1.1 | Ayarlar → Gizlilik politikası. Adres `.env.production` dosyasındaki `VITE_PRIVACY_URL`. |
| Hesap silme | 5.1.1(v) | Hesap sistemi yok, bu yüzden gerekmiyor. Veriler cihazda tutuluyor. Ayarlar → "İlerlemeyi sıfırla" hepsini siliyor. |
| Çocuklar | 1.3 | "Çocuklar" kategorisinde değil. Reklam içeriği en fazla T, gençler (`maxAdContentRating: Teen`; AdMob hesabında da T). Mağaza yaşı buna uygun olarak 13+. |
| Şifreleme beyanı | Export | `ITSAppUsesNonExemptEncryption = NO`. Yalnızca Apple'ın standart HTTPS'i kullanılıyor. |
| Tamlık | 2.1 | Yer tutucu ekran, "beta" yazısı ya da test butonu yok. Tarayıcıdaki sahte reklam ve satın alma yalnızca web önizlemesinde çalışıyor (`IS_NATIVE` kontrolü). Geliştirici kancası yalnızca geliştirme build'inde var. |
| Minimum işlev / web sarmalayıcı | 4.2 | Oyun ve ilk 100 bölüm uygulamanın içinde; sonraki bölümler veri olarak iner (kod değil). İnternet olmadan da oynanıyor (reklam ve mağaza hariç). Uzaktan web sitesi yüklenmiyor. |
| İndirilen içerik | 2.5.2 | Yönetim panelinden yayınlanan bölümler yalnızca **veri** olarak (`/levels.json`: garaj düzeni, valiz sırası) indirilir; kod indirilmez, oyunun işlevi değişmez. İnternet yoksa uygulamadaki bölümler kullanılır (`src/services/remoteLevels.ts`). |
| Özgünlük / kopya | 4.1, 4.3, 5.2 | Konusu (havalimanı bagaj bandı), adı, görselleri, sesleri ve bölümleri bu projede sıfırdan üretildi. Başka oyunun adı veya görseli kullanılmıyor. |
| Erişilebilirlik | — | Her renge ayrı bir sembol var, renk körleri de oynayabiliyor. "Hareketi azalt" ayarına uyuluyor. Titreşim ve ses kapatılabiliyor. |
| Cihaz ve yön | 2.4.1 | iPhone ve iPad, yalnızca dikey (`TARGETED_DEVICE_FAMILY = "1,2"`, `scripts/ios-setup.py`). |
| Eski sürümler | 2.5 | iOS 15+ (`IPHONEOS_DEPLOYMENT_TARGET 15.0`). Derleme hedefi Safari 15 ve Android WebView 80 (`vite.config.ts`); `npm run release-check --dist` paketi iOS 15'te olmayan sözdizimi ve API'lere karşı tarar (`scripts/compat.ts`). Android'de WebView 80'den eskiyse güncelleme sayfası (`public/webview-update.html`). |
| Durum çubuğu, çentik, ana ekran çubuğu | 4.0 | Güvenli alan boşlukları CSS'te `env(safe-area-inset-*)` ile ayarlı. |

## Sende kalan (göndermeden önce)

1. **Gizlilik politikası:** https://sixfinstudio.com/tug-tag/privacy/ (`studio-site/tug-tag/privacy/index.html`). Aynı adres App Store Connect'te (Privacy Policy URL) ve `.env.production` → `VITE_PRIVACY_URL`. Eski `/baggage-belt/privacy/` ve GitHub Pages adresi yönlendirir.
2. **Destek sayfası:** https://sixfinstudio.com/tug-tag/support/ (`studio-site/tug-tag/support/index.html`, 11 dil). App Store Connect'te Support URL ve `VITE_SUPPORT_URL`.
3. **AdMob.** Uygulamayı oluştur, iki reklam birimini al (ödüllü ve geçiş). Uygulama kimliğini `scripts/ios-setup.py` içindeki `GAD_APP_ID` alanına, birim kimliklerini `.env.production` dosyasına gir. AdMob → Gizlilik ve mesajlaşma bölümünde **GDPR mesajını** ve **IDFA açıklama mesajını** oluştur, Oyunun dillerinde yayınla (en azından Türkçe ve İngilizce).
4. **App Store Connect → Uygulama Gizliliği.** Aşağıdaki "Gizlilik etiketleri" bölümünü kullan.
5. **Yaş derecelendirmesi.** Anketi dürüstçe doldur (sonuç 4+ çıkar), sonra "Override to Higher Age Rating" ile **13+** seç: reklam içeriği T seviyesinde (kullanıcının kararı, 2026-12-10; PG gelirin yaklaşık yarısını kesiyordu).
6. **Son kontrol.** `npm run release-check` yer tutucu kalan her şeyi listeler; boş çıkmadan arşiv alma.
7. **IAP ürünleri.** `PRODUCTS` listesindeki 5 ürünü (`src/config.ts`) aynı kimliklerle oluştur, her birine inceleme ekran görüntüsü ekle ve ilk sürümle birlikte gönder.
8. **İnceleme notu.** "Hesap gerekmiyor. Ödüllü reklamlar isteğe bağlıdır. Joker ve rampa tekliflerinin hepsi oyun içi jetonla da alınabilir." gibi kısa bir not yeterli.

## Gizlilik etiketleri (App Store Connect)

Kendi istatistiklerimiz rastgele bir oyuncu kimliğiyle gider (save.pid; isim, cihaz kimliği, reklam kimliği, konum, IP yok). Reklam etiketleri Google Mobile Ads SDK'dan gelir; göndermeden önce Google'ın güncel rehberiyle karşılaştır: <https://developers.google.com/admob/ios/privacy/data-disclosure>

| Veri türü | Kaynak | Amaç | Sana bağlı | Takip |
|---|---|---|---|---|
| Konum → Yaklaşık konum | AdMob (IP'den) | Üçüncü taraf reklamcılığı, Analiz | Hayır | Hayır |
| Tanımlayıcılar → Kullanıcı kimliği | Bizim rastgele oyuncu kimliğimiz | Analiz | Hayır | Hayır |
| Tanımlayıcılar → Cihaz kimliği | AdMob (IDFA, yalnızca ATT izniyle) | Üçüncü taraf reklamcılığı, Analiz | Hayır | Evet |
| Satın alımlar → Satın alma geçmişi | Bizim istatistik (hangi ürün, tamamlandı mı) | Analiz | Hayır | Hayır |
| Kullanım verileri → Ürün etkileşimi | Bizim istatistik + AdMob | Analiz, Üçüncü taraf reklamcılığı | Hayır | Hayır |
| Kullanım verileri → Reklam verileri | AdMob | Üçüncü taraf reklamcılığı, Analiz | Hayır | Evet |
| Teşhis → Çökme, Performans, Diğer teşhis verileri | AdMob | Analiz | Hayır | Hayır |

Ödeme bilgileri Apple'dadır; uygulama görmez ve saklamaz.
