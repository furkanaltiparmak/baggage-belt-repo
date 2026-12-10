# Yayın kontrol listesi (2026-11-29)

`npm run release-check` yer tutucu kalan ayarları otomatik listeler. Aşağıdaki liste ayrıca senin yapman ve karar vermen gerekenleri de içeriyor. Ayrıntılı adımlar: `RELEASE.md`, kurallar: `COMPLIANCE.md`.

## Hazır olanlar

- **Oyun:** 2000 bölüm (100 şehir), hepsi çözülebilir ve kendi zorluk aralığında (`npm test`, `FULL=1`).
- **Bölüm yükleme:** Bölümler 100'lük dosyalar halinde, gerektiğinde yükleniyor.
- **Dil:** 11 dil.
- **Yeni tasarım:** Simge ve açılış ekranı da yeni tasarıma uygun.
- **Mağaza kuralları:**
  - Satın alma, geri yükleme, ATT, GDPR onayı ve gizlilik manifesti kodda hazır (`COMPLIANCE.md`).
  - Ödüllü reklamlar isteğe bağlı, oyun sırasında reklam çıkmıyor.
- **Derleme:** Geliştirme derlemesi kendi iPhone'unda çalışıyor.

## Senin yapman gerekenler (hesap ve hukuki)

| # | İş | Nerede |
|---|---|---|
| 1 | Apple Developer Program üyeliği aktif mi kontrol et (geliştirici hesabın var, mağazaya göndermek için ücretli üyelik şart). | developer.apple.com |
| 2 | App Store Connect'te uygulamayı oluştur. "Baggage Belt" adının boş olduğunu kontrol et. | App Store Connect |
| 3 | 5 uygulama içi satın alma ürününü aynı kimliklerle oluştur, fiyatlarını seç, her birine inceleme görseli ekle. | `src/config.ts` → `PRODUCTS` |
| 4 | AdMob'da uygulamayı ve 2 reklam birimini (ödüllü, geçiş) oluştur. GDPR ve IDFA mesajlarını yayınla. | admob.google.com |
| 5–6 | ✅ Sayfalar yayında: <https://furkanaltiparmak.github.io/baggage-belt/> · gizlilik `…/privacy.html` · destek `…/support.html`. Oyunun ayarlarına girildi. Güncellemek için `site/` klasöründeki dosyaları depoya yeniden yükle. | `site/` |
| 7 | `.env.production` dosyasını doldur: reklam birimleri, gizlilik ve destek adresleri. | `.env.example` |
| 8 | AdMob uygulama kimliğini gir. | `scripts/ios-setup.py` → `GAD_APP_ID` |
| 9 | ✅ İstatistik sunucusu Railway'de kurulu, oyuna eklendi (derleme 2'den itibaren veri gönderir). Pano: `…/dash`. | `server/railway`, `ANALYTICS.md` |
| 10 | App Store Connect'te gizlilik etiketleri, yaş anketi (13+, reklamlar T seviyesinde), telif satırı, inceleme notu. | `COMPLIANCE.md` |

## Kararını bekleyenler

- **Fiyatlar:** Önerilen fiyatlar `RELEASE.md` dosyasında ($1.99–$9.99), değiştirmek istersen söyle.
- **Yayın ülkeleri:** Bütün ülkeler mi, önce birkaç ülkede deneme yayını mı? Önerim, önce birkaç ülkede yumuşak yayın yapıp gerçek kazanma oranlarına ve reklam izleme oranına bakmak.
- **Çeviriler:** 10 dil makine düzeyinde, anadili konuşan biri okumadı. En azından İngilizcenin okunmasını öneririm.

## Benim yapabileceklerim (istersen)

| İş | Not |
|---|---|
| Mağaza ekran görüntüleri (6,9" iPhone, 1320×2868) | Simülatörde iPhone 17 Pro Max ile 5–6 ekran: ana ekran, oyun, bölüm haritası, Büyük Kalkış, havalimanı. |
| Gizlilik ve destek sayfalarını yayına hazır hale getirmek | E-postanı verirsen sayfaları doldururum, nerede yayınlanacağına sen karar verirsin. |
| Sürüm numaraları | Xcode'da Version 1.0.0, Build 1 ayarlı. Her yüklemede Build'i artırırım. |
| Yayın derlemesi (Archive) | `.env.production` ve AdMob kimliği girildikten sonra. `npm run release-check` boş çıkmalı. |

## Yayından önce mutlaka denenmesi gerekenler

1. **Gerçek cihazda ilk 30 bölüm.** Bütün mekaniklerin tanıtımı (12–26), Büyük Kalkış (20) ve yükleme hattının küçük ekranda okunup okunmadığı.
2. **Eski bir iPhone'da akıcılık.** Menülerdeki bulanık cam yüzeyler eski cihazlarda yavaşlatabilir. Takılma varsa o cihazlarda bulanıklık kapatılır.
3. **TestFlight ile gerçek reklam ve satın alma.** Sandbox hesabıyla satın al, geri yükle, reklamları kaldır. Kendi gerçek reklamına tıklama, AdMob hesabını kapatabilir.
4. **İnternetsiz oyun.** Uçak modunda bölüm oynanıyor mu, reklam ve mağaza düğmeleri düzgün kapanıyor mu?
5. **Müzik ve ses.** Bölüm geçişlerinde ve reklamdan sonra müzik geri geliyor mu? Son düzeltme telefonda doğrulanmadı.

## Deneme açılışı (2026-12-10'da başladı)

Ülkeler: Türkiye, Kanada, Avustralya, Yeni Zelanda, Filipinler. Mağaza sayfası yalnızca İngilizce (diğer dillerde "Baggage Belt" adı alınmış çıktı). Yaş 13+, reklam içeriği en fazla T. Panelde 100 bölüm açık.

- [ ] Oyun yayına girince AdMob'da uygulamayı App Store kaydına bağla (Uygulama ayarları → Uygulama mağazası ayrıntıları). app-ads.txt doğrulaması buna bağlı.
- [ ] Panelde test sürümlerinin kayıtlarını sil (Veri silme → Sürüme göre sil: b5–b10).
- [ ] Panelde Reklam ayarları 8 / 2 / 120 (denemeden sonra geri alındığını kontrol et).
- [ ] 2–3 hafta panelde izle: 1., 3., 7. gün geri dönüş, oyuncuların bıraktığı bölümler, oyuncu başına reklam geliri, çökmeler (App Store Connect → Analytics / Xcode Organizer).

## Dünya geneline açılıştan önce (unutma)

- [ ] **AB tüccar (DSA) beyanı:** App Store Connect → Business / App Compliance. Adres, telefon ve e-posta AB mağazasında herkese açık görünür; istersen önce sanal ofis adresi, ayrı telefon hattı ve iş e-postası ayarla. Beyan olmadan oyun AB'de görünmez.
- [ ] **AdMob GDPR mesajına "Kabul etme" düğmesi:** Gizlilik ve mesajlaşma → Avrupa tüzükleri → mesajı düzenle → "Do not consent" düğmesini aç → yayınla. Reddetmek kabul etmek kadar kolay olmalı. Kod ve build gerekmez.
- [ ] **AdMob ABD eyalet yönetmelikleri mesajı:** Gizlilik ve mesajlaşma → ABD eyalet yönetmelikleri → Oluştur → yayınla (Kaliforniya vb.). Kod ve build gerekmez.
- [ ] **Ülkeler:** Pricing and Availability → bütün ülkeler; **Çin anakarası** (oyun lisansı gerekir) ve **Vietnam** (yerel lisans gerekir) hariç. **Güney Kore** derecelendirme numarası (GRAC) isterse Kore'yi çıkar.
- [ ] **Mağaza dilleri:** Diğer dilleri yerel adla yeniden dene (ör. Türkçe "Bagaj Bandı: Valiz Bulmacası"); "Baggage Belt" adı diğer dillerde alınmış çıkıyordu.
- [ ] **Apple'a öne çıkarma başvurusu (Featuring Nomination):** App Store Connect → Growth & Marketing, açılıştan en az birkaç hafta önce.
- [ ] **Reklam kampanyası ölçümü:** Google, Meta veya TikTok kampanyası yapılacaksa bir ölçüm SDK'sı (ör. Firebase) kararı; gizlilik etiketi ve politikası buna göre güncellenir. Apple Search Ads için gerekmez.
- [ ] **Mağaza metni:** Açık bölüm/şehir sayısı değiştiyse açıklamadaki "100 levels across 5 cities" satırını güncelle (yeni sürümle). Tanıtım metni yeni şehir duyurusu için her zaman değiştirilebilir.
- [ ] **Sonra düşünülecek:** "Kendi şehrinden kalkış" (ilk şehri telefonun bölgesine göre seçmek), deneme açılışı verisine bakarak.

## Bilinen sınırlar

- 2000. bölümden sonrası oyun sırasında üretiliyor. Telefonda bölüm açılırken birkaç saniye bekleme olabilir. Oraya ulaşan oyuncu olursa güncellemeyle yeni bölümler eklenir.
- Zorluk botla ölçüldü. Gerçek oyuncuların kazanma oranı ancak istatistik sunucusuyla görülebilir.
