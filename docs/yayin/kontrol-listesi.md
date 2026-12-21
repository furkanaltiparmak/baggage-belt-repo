# Yayın kontrol listesi

*İlk hâli 2026-11-29 (ilk yayından önce); 1.3.0'a (Tug & Tag) göre güncellendi. ✅ işaretliler yapıldı; işaretsizler açık ya da doğrulanmalı.*

`npm run release-check` yer tutucu kalan ayarları otomatik listeler. Aşağıdaki liste ayrıca senin yapman ve karar vermen gerekenleri de içeriyor. Ayrıntılı adımlar: `docs/yayin/surum-cikarma.md`, kurallar: `docs/yayin/uyumluluk.md`.

## Hazır olanlar

- **Oyun:** uygulamayla 100 bölüm gelir (`src/levels/chunk-000.json`), hepsi çözülebilir ve kendi zorluk aralığında (`npm test`, `FULL=1`). Sonraki bölümler, durakların uzunluğu ve adları panelden yayınlanır (`docs/panel/panel.md`).
- **Bölüm yükleme:** Bölümler 100'lük dosyalar halinde, gerektiğinde yükleniyor.
- **Dil:** 16 dil (1.3.0: Endonezce, Lehçe, Felemenkçe, Geleneksel Çince, Arapça eklendi).
- **Tasarım:** 1.3.0 Tug & Tag kimliği; simge ve açılış ekranı yeni ada uygun.
- **Mağaza kuralları:**
  - Satın alma, geri yükleme, ATT, GDPR onayı ve gizlilik manifesti kodda hazır (`docs/yayin/uyumluluk.md`).
  - Ödüllü reklamlar isteğe bağlı, oyun sırasında reklam çıkmıyor.
- **Uyumluluk:** iOS 15+ ve Android WebView 80+ (derleme hedefi ve release-check taraması, `docs/yayin/uyumluluk.md`).

## Senin yapman gerekenler (hesap ve hukuki)

| # | İş | Nerede |
|---|---|---|
| 1 | ✅ Apple Developer Program üyeliği (oyun 1.0'dan beri App Store'da). Yıllık yenileme tarihini kontrol et. | developer.apple.com |
| 2 | ✅ Uygulama App Store Connect'te var. 1.3.0 ile ad **Tug & Tag** (ad alınmışsa yedek önerileri `docs/magaza/metinler.md`). | App Store Connect |
| 3 | Uygulama içi ürünler: 8 kimlik (`coins.small/medium/large`, `rescue`, `rescue2`, `noads`, `noadsplus`, `starter`). 1.3.0'da yeni: `starter`; fiyat değişen: `noads` 5,99 $, `noadsplus` 8,99 $. Metinler ve inceleme görselleri `docs/gelir/uygulama-ici-urunler.md`. | `src/config.ts` → `PRODUCTS` |
| 4 | ✅ AdMob uygulaması ve 2 reklam birimi (ödüllü, geçiş) canlıda kullanılıyor. GDPR ve IDFA mesajları: aşağıdaki "Dünya geneline açılıştan önce" maddeleri. | admob.google.com |
| 5–6 | Gizlilik ve destek: <https://sixfinstudio.com/tug-tag/privacy/> ve <https://sixfinstudio.com/tug-tag/support/> (`studio-site/tug-tag/`). Oyunda 1.3.0 build 19'dan itibaren bu adresler. Eski adresler (`/baggage-belt/…` ve GitHub Pages `furkanaltiparmak/baggage-belt`, `site/`) yeni adrese yönlendirir. Yayın: GitHub Pages deposunun `main` kökü; sixfinstudio.com Cloudflare Pages (Git bağlantısı mı elle yükleme mi, Cloudflare panelinde doğrulanmalı). | `studio-site/`, `site/` |
| 7 | ✅ `.env.production` dolu (ana checkout; git dışında). Gizlilik ve destek adresleri sixfinstudio.com/tug-tag/ olmalı; `npm run release-check` denetler. | `.env.example` |
| 8 | ✅ AdMob uygulama kimliği girildi. | `scripts/ios-setup.py` → `GAD_APP_ID` |
| 9 | ✅ İstatistik sunucusu ve panel Railway'de: canlı `https://baggagebelt-api.sixfinstudio.com`, test `https://baggagebelt-api-staging.sixfinstudio.com`. | `server/railway`, `docs/gelir/analitik.md`, `docs/panel/panel.md` |
| 10 | App Store Connect'te gizlilik etiketleri, yaş anketi (13+, reklamlar T seviyesinde), telif satırı, inceleme notu. 1.3.0'da gizlilik etiketlerini yeni verilere göre gözden geçir. | `docs/yayin/uyumluluk.md`, `docs/yayin/gizlilik-etiketleri.md` |

## Kararını bekleyenler

- **Fiyatlar:** `docs/yayin/surum-cikarma.md` ve `docs/gelir/uygulama-ici-urunler.md` ($1.99–$9.99).
- **Yayın ülkeleri:** Bütün ülkeler mi, önce birkaç ülkede deneme yayını mı? Önerim, önce birkaç ülkede yumuşak yayın yapıp gerçek kazanma oranlarına ve reklam izleme oranına bakmak.
- **Çeviriler:** 15 dil makine düzeyinde, anadili konuşan biri okumadı (1.3.0'da Endonezce terimler koordinatör düzeltmesiyle değişti).

## Yayından önce mutlaka denenmesi gerekenler

1. **Gerçek cihazda ilk 30 bölüm.** Bütün mekaniklerin tanıtımı (12–26), Büyük Kalkış (20) ve yükleme hattının küçük ekranda okunup okunmadığı.
2. **Eski bir iPhone'da akıcılık.** Menülerdeki bulanık cam yüzeyler eski cihazlarda yavaşlatabilir. Takılma varsa o cihazlarda bulanıklık kapatılır.
3. **TestFlight ile gerçek reklam ve satın alma.** Sandbox hesabıyla satın al, geri yükle, reklamları kaldır. Kendi gerçek reklamına tıklama, AdMob hesabını kapatabilir.
4. **İnternetsiz oyun.** Uçak modunda bölüm oynanıyor mu, reklam ve mağaza düğmeleri düzgün kapanıyor mu?
5. **Müzik ve ses.** Bölüm geçişlerinde ve reklamdan sonra müzik geri geliyor mu? Son düzeltme telefonda doğrulanmadı.

## Deneme açılışı (2026-12-10'da başladı; Baggage Belt adıyla)

*Tarihsel: dünya açılışı 7 Ocak 2027 (`docs/pazarlama/acilis-2027-01-07.md`).*

Ülkeler: Türkiye, Kanada, Avustralya, Yeni Zelanda, Filipinler. Mağaza sayfası yalnızca İngilizceydi (diğer dillerde "Baggage Belt" adı alınmış çıktı). Yaş 13+, reklam içeriği en fazla T. Panelde 100 bölüm açık.

- [ ] Oyun yayına girince AdMob'da uygulamayı App Store kaydına bağla (Uygulama ayarları → Uygulama mağazası ayrıntıları). app-ads.txt doğrulaması buna bağlı.
- [ ] Panelde test sürümlerinin kayıtlarını sil (Veri silme → Sürüme göre sil: b5–b10).
- [ ] Panelde Reklam ayarları 8 / 2 / 120 (denemeden sonra geri alındığını kontrol et).
- [ ] 2–3 hafta panelde izle: 1., 3., 7. gün geri dönüş, oyuncuların bıraktığı bölümler, oyuncu başına reklam geliri, çökmeler (App Store Connect → Analytics / Xcode Organizer).

## Dünya geneline açılıştan önce (unutma)

- [ ] **AB tüccar (DSA) beyanı:** App Store Connect → Business / App Compliance. Adres, telefon ve e-posta AB mağazasında herkese açık görünür; istersen önce sanal ofis adresi, ayrı telefon hattı ve iş e-postası ayarla. Beyan olmadan oyun AB'de görünmez.
- [ ] **AdMob GDPR mesajına "Kabul etme" düğmesi:** Gizlilik ve mesajlaşma → Avrupa tüzükleri → mesajı düzenle → "Do not consent" düğmesini aç → yayınla. Reddetmek kabul etmek kadar kolay olmalı. Kod ve build gerekmez.
- [ ] **AdMob ABD eyalet yönetmelikleri mesajı:** Gizlilik ve mesajlaşma → ABD eyalet yönetmelikleri → Oluştur → yayınla (Kaliforniya vb.). Kod ve build gerekmez.
- [ ] **Ülkeler:** Pricing and Availability → bütün ülkeler; **Çin anakarası** (oyun lisansı gerekir) ve **Vietnam** (yerel lisans gerekir) hariç. **Güney Kore** derecelendirme numarası (GRAC) isterse Kore'yi çıkar.
- [ ] **Mağaza dilleri:** 1.3.0 metinleri 16 dilde ve her dilde ad **Tug & Tag** (`docs/magaza/metinler.md`). Ad bir dilde alınmışsa yedek ekli adlar aynı belgede.
- [ ] **Apple'a öne çıkarma başvurusu (Featuring Nomination):** App Store Connect → Growth & Marketing, açılıştan en az birkaç hafta önce.
- [ ] **Reklam kampanyası ölçümü:** Google, Meta veya TikTok kampanyası yapılacaksa bir ölçüm SDK'sı (ör. Firebase) kararı; gizlilik etiketi ve politikası buna göre güncellenir. Apple Search Ads için gerekmez.
- [ ] **Mağaza metni:** 1.3.0 açıklamalarında bölüm ve durak sayısı yok (bilerek). Tanıtım metni yeni durak duyurusu için her zaman değiştirilebilir.
- [ ] **Sonra düşünülecek:** "Kendi şehrinden kalkış" (ilk durağı telefonun bölgesine göre seçmek), deneme açılışı verisine bakarak.

## Bilinen sınırlar

- 100. bölümden sonrası panelde üretilip yayınlanır ve oyuna 100'lük dosyalar halinde iner (`src/services/remoteLevels.ts`). Yayınlanmış bölüm yoksa oyun bölümü telefonda üretir (birkaç saniye sürebilir); doğrulanmalı.
- Zorluk botla ölçüldü. Gerçek oyuncuların kazanma oranı ancak istatistik sunucusuyla görülebilir.
