# App Store Connect: 1.2.0 sürümünü incelemeye gönderme

Kontrol listesi, ekran ekran. Arayüz adları App Store Connect'in Türkçe arayüzünden. ⚠ işareti ya bir karar gerektiğini ya da Apple'ın arayüzde adı değiştirmiş olabileceğini gösterir.

Önce:
- **Yapı (build) 17 hazır olmalı.** Xcode'dan yüklenmiş ve TestFlight'ta "İşleniyor" bitmiş olmalı. Yapı bu sayfaya otomatik gelmez, 4. adımda seçilir.
- **Gizlilik politikası sitesi açılıyor olmalı:** `https://sixfinstudio.com/baggage-belt/privacy/` tarayıcıda açılmalı. Site henüz Cloudflare'de değilse 1.1.0'ın adresi (GitHub Pages) geçici olarak kalabilir. Ama o sayfa eski: ortak reklam ağlarını ve yeni veri türlerini anlatmıyor.

---

## 1. Yeni sürümü oluştur

1. App Store Connect → **Uygulamalar** → **Baggage Belt**.
2. Sol üstte **iOS Uygulaması** başlığının yanındaki **+** düğmesi (ya da **Sürüm veya Platform Ekle**) → **iOS**.
3. Sürüm numarası: `1.2.0` → **Oluştur**.
4. Sol menüde "1.2.0 Göndermeye Hazırlanıyor" satırı çıkar. Sonraki adımlar bu sayfada.

## 2. Bu sürümdeki yenilikler (11 dil)

Metinler: `docs/store-1.2.0.md` → "1. Yenilikler (What's New)".

1. Sayfanın sağ üstündeki dil menüsünden sırayla her dili seç.
2. **Bu Sürümdeki Yenilikler** kutusuna o dilin metnini yapıştır. Kod bloğunun içi, ilk satır dahil.
3. Her dilden sonra sağ üstte **Kaydet**.

| App Store Connect dili | `store-1.2.0.md` başlığı |
|---|---|
| İngilizce (ABD), birincil | English (U.S.) |
| Türkçe | Türkçe |
| Almanca | Deutsch |
| Fransızca, Fransızca (Kanada) | Français |
| İspanyolca (İspanya), İspanyolca (Meksika) | Español |
| Portekizce (Brezilya), Portekizce (Portekiz) | Português |
| İtalyanca | Italiano |
| Rusça | Русский |
| Japonca | 日本語 |
| Korece | 한국어 |
| Çince (Basitleştirilmiş) | 简体中文 |

- Fransızca, İspanyolca ve Portekizce'nin iki sayfası var; ikisine de aynı metni koy. Toplam 14 sayfa.
- Bu sürümde mağaza açıklaması, anahtar kelimeler ve ekran görüntüleri değişmiyorsa onlara dokunma.
- ⚠ Açıklamada "5 şehirde 100 bölüm" gibi artık eski kalan bir bilgi varsa, ayrı bir iş olarak güncellenebilir. Bu kontrol listesinin kapsamında değil.

## 3. URL'ler

Aynı sürüm sayfasında, **İngilizce (ABD)** seçiliyken:

| Alan | Değer |
|---|---|
| **Destek URL'si** | `https://sixfinstudio.com` |
| **Pazarlama URL'si** | `https://sixfinstudio.com` |

- Bu alanlar her dil sayfasında ayrı durur. Diğer dillerde boşsa İngilizce olan kullanılır. Doluysa (eski GitHub adresi) her dilde değiştir.
- **Gizlilik Politikası URL'si** sürüm sayfasında değil: Sol menü → **Uygulama Gizliliği** → **Gizlilik Politikası** bölümünde → **Düzenle** → `https://sixfinstudio.com/baggage-belt/privacy/` → **Kaydet**. Bu alan da dil başına; 11 dilin hepsine aynı adres. Sayfa tek adreste 11 dili içeriyor.
- ⚠ Destek URL'si bir iletişim yolu göstermeli. Ana sayfada destek e-postası var, yani yeterli.

## 4. Yapı seçimi

1. Sürüm sayfasında aşağı in, **Yapı** bölümü → **Yapı Ekle** (ya da **+**).
2. **1.2.0 (17)** seç → **Bitti**.
3. **Dışa aktarma uyumluluğu** sorusu çıkmamalı: Info.plist'te `ITSAppUsesNonExemptEncryption = false` var. Çıkarsa: "Uygulamanız şifreleme kullanıyor mu?" → **Hayır** (yalnızca https).

## 5. Uygulama içi satın almaları sürüme ekle

Yeni ürünler ilk kez bir sürümle birlikte incelenir. Bunlar sürüm sayfasına eklenmezse incelenmez ve oyunda "fiyat yok" görünür.

Koddaki ürün listesi (`src/config.ts`, `PRODUCTS`):

| Ürün | Ürün kimliği | Tür | Fiyat | 1.2.0'da durum |
|---|---|---|---|---|
| 1000 Coins | `com.sixfin.bagajbandi.coins.small` | Tüketilebilir | $1.99 | Var olan, onaylı |
| 3000 Coins | `com.sixfin.bagajbandi.coins.medium` | Tüketilebilir | $4.99 | Var olan, onaylı |
| 7000 Coins | `com.sixfin.bagajbandi.coins.large` | Tüketilebilir | $9.99 | Var olan, onaylı |
| Rescue Pack (1.1.0) | `com.sixfin.bagajbandi.rescue` | Tüketilebilir | $2.99 | Var olan. Artık sunulmuyor, ama silme: yarım kalan alımlar teslim edilsin diye kodda duruyor |
| Remove Ads | `com.sixfin.bagajbandi.noads` | Tüketilemez | $3.99 | Var olan, onaylı (geri yükleme için) |
| **Rescue Pack (1.2.0)** | `com.sixfin.bagajbandi.rescue2` | Tüketilebilir | $4.99 | **YENİ, sürüme ekle** |
| **No-Ads Pack** | `com.sixfin.bagajbandi.noadsplus` | Tüketilemez | $4.99 | **YENİ, sürüme ekle** |

Önce iki yeni ürünün hazır olduğundan emin ol: Sol menü → **Para Kazanma** → **Uygulama İçi Satın Almalar** → ürün. Her birinde:
- **Durum:** "Göndermeye Hazır". "Eksik Meta Veriler" ise eksik alanı doldur.
- **Yerelleştirme:** 11 dil. Metinler `docs/iap-listing.md` → "Rescue Pack 1.2.0 (`rescue2`)" ve "No-Ads Pack (`noadsplus`)".
- **Fiyat:** $4.99. **Kullanılabilirlik:** bütün ülkeler.
- **İnceleme Bilgileri → Ekran görüntüsü:** `docs/review/iap-review-rescue2.png` ve `iap-review-noadsplus.png`.
- **İnceleme notu:** `docs/iap-listing.md` → "Review Notes" bölümündeki ilgili satır.

Sonra sürüm sayfasına dön:
1. **Uygulama İçi Satın Almalar ve Abonelikler** bölümü → **Seç** (ya da **Uygulama İçi Satın Alma Ekle**).
2. `rescue2` ve `noadsplus` kutularını işaretle → **Bitti**. Var olan onaylı ürünler listede görünmez ya da işaretlemeye gerek yok.

## 6. Uygulama gizliliği etiketi

Sol menü → **Uygulama Gizliliği** → **Veri Türleri** yanında **Düzenle** (ilk kez giriliyorsa **Başlayın**).

Karar (koordinatörün bildirdiği):
- Oyunun kendi verisi **kimliğinizle ilişkili değil (Not Linked)**.
- Reklam SDK'larının cihaz kimliği **kimliğinizle ilişkili (Linked)** ve **izleme (Tracking)** için.

Cevaplar `docs/store-1.2.0.md` → "App Store, App Privacy cevapları"ndan.

### 6a. "Siz veya üçüncü taraf ortaklarınız bu uygulamadan veri topluyor musunuz?"

**Evet, bu uygulamadan veri topluyoruz**.

### 6b. Veri türleri: yalnızca bunları işaretle

- **Konum:** Kaba Konum
- **Tanımlayıcılar:** Kullanıcı Kimliği, Cihaz Kimliği
- **Satın Alımlar:** Satın Alma Geçmişi
- **Kullanım Verileri:** Ürün Etkileşimi, Reklam Verileri, Diğer Kullanım Verileri
- **Tanılama:** Çökme Verileri, Performans Verileri, Diğer Tanılama Verileri

Boş kalsın: İletişim bilgileri, Sağlık ve fitness, Finansal bilgiler (ödeme, kredi), Kesin konum, Hassas bilgiler, Kişiler, Kullanıcı içeriği, Gezinme geçmişi, Arama geçmişi, Diğer veriler.

**Kaydet**.

### 6c. Her veri türü için üç soru

Her işaretli tür için **Ayarla** düğmesine bas. Üç soru sorulur:
1. Amaçlar.
2. "Bu veri kullanıcının kimliğiyle ilişkilendiriliyor mu?"
3. "Bu veri izleme amacıyla kullanılıyor mu?"

| Veri türü | Amaçlar (işaretle) | Kimlikle ilişkili mi | İzleme için mi |
|---|---|---|---|
| Kaba Konum | Üçüncü Taraf Reklamcılık, Analiz | **Hayır** | **Evet** ⚠ |
| Kullanıcı Kimliği (rastgele oyuncu kimliği) | Analiz, Uygulama İşlevselliği | **Hayır** | **Hayır** |
| Cihaz Kimliği (IDFA) | Üçüncü Taraf Reklamcılık, Analiz | **Evet** | **Evet** |
| Satın Alma Geçmişi | Analiz | **Hayır** | **Hayır** |
| Ürün Etkileşimi | Analiz, Üçüncü Taraf Reklamcılık | **Hayır** | **Evet** ⚠ |
| Reklam Verileri | Üçüncü Taraf Reklamcılık, Analiz | **Hayır** | **Evet** ⚠ |
| Diğer Kullanım Verileri (kurulum kaynağı) | Analiz | **Hayır** | **Hayır** |
| Çökme Verileri | Uygulama İşlevselliği, Analiz | **Hayır** | **Hayır** |
| Performans Verileri | Analiz | **Hayır** | **Hayır** |
| Diğer Tanılama Verileri | Uygulama İşlevselliği, Analiz | **Hayır** | **Hayır** |

⚠ **Emin değilim: Kaba Konum, Ürün Etkileşimi ve Reklam Verileri.**
- Apple'ın tanımında izleme, veriyi başka şirketlerin verisiyle birleştirip reklam için kullanmaktır.
- AdMob'un iOS veri açıklama sayfası (https://developers.google.com/admob/ios/privacy/data-disclosure) bu üç türü izleme için kullanılabilir sayıyor.
- Unity, Liftoff ve Mintegral'in sayfalarına da bak. Hiçbiri "izleme" demiyorsa **Hayır** yap.
- Ama kural şu: herhangi biri "evet" diyorsa etiket **Evet** olmalı. Şüphede kalırsan **Evet** daha güvenli.

Sonuçta ürün sayfasındaki etiket üç kutuya bölünür:
- **Sizi İzlemek İçin Kullanılan Veriler:** Cihaz Kimliği, Kaba Konum, Ürün Etkileşimi, Reklam Verileri.
- **Kimliğinizle İlişkili Veriler:** Tanımlayıcılar (Cihaz Kimliği).
- **Kimliğinizle İlişkili Olmayan Veriler:** Geri kalanların hepsi.

Bitince sağ üstte **Yayımla**. Etiket sürümden bağımsız: incelemeden önce de yayımlanabilir.

Tutarlılık kontrolleri (Apple bunları karşılaştırır):
- İzleme "Evet" olduğu için uygulama ATT izni istemeli. İstiyor: Info.plist'te `NSUserTrackingUsageDescription` var, izin oyunun içinde soruluyor.
- `PrivacyInfo.xcprivacy` dosyası projede var. SDK'ların kendi gizlilik bildirimleri yapıyla gelir.

## 7. App Review bilgileri

Sürüm sayfasının altında **Uygulama İnceleme Bilgileri** bölümü:
- **Oturum açma gerekli:** kutuyu **işaretleme**. Hesap yok, giriş yok.
- **İletişim bilgileri:** ad, telefon, e-posta. Önceki sürümdeki bilgiler duruyorsa değiştirme.
- **Notlar:** Aşağıdaki İngilizce taslak.

**Günün bulmacası:** Oyuncu 10. bölümü geçince açılır (panel: `daily.from`, varsayılan 10). İncelemeci büyük olasılıkla o kadar oynamaz.
- **Karar verildi:** İnceleme süresince panelde günün bulmacasının açılış bölümü (`daily.from`) **1** olacak (panel 0 kabul etmiyor). 1 olunca bulmaca ilk bölüm kazanılınca açılır; onaydan sonra 10'a geri al.
- Notun ikinci maddesi bunu varsayıyor ("During review it opens after the first level is won.").

```
Thank you for reviewing Baggage Belt 1.2.

No account or login is needed.

What is new and where to find it:
1. Daily streak: winning a level (or the daily puzzle) on consecutive days builds a streak shown on the home screen. Every day gives a small reward; on every 7th day the player opens a chest with a fixed, listed content (coins and boosters). Chests are earned by playing only; nothing random is sold. If a day is missed, the streak can be kept once by watching an optional rewarded ad or spending in-game coins.
2. Daily puzzle: every day all players get the same puzzle, delivered from our server as level data (no executable code). It is on the home screen. During review it opens after the first level is won. A records screen shows the player's own results.
3. New in-app purchases, both included with this version:
   - Rescue Pack (com.sixfin.bagajbandi.rescue2, consumable): offered on the fail card when all docks are full. It continues the level and adds 3000 coins plus 3 of each booster. To see it: start any level and fill all docks.
   - No-Ads Pack (com.sixfin.bagajbandi.noadsplus, non-consumable): in the Shop tab. It removes the interstitial ads between levels and adds 1500 coins plus 2 of each booster once. Restore purchases (Settings) brings back the ad-free play on another device. It is not offered to players who already own Remove Ads.
4. Music and sound fixes: the game's music no longer starts over audio from another app, and it resumes correctly after the app returns from the background.

Ads: Google AdMob with mediation (Unity Ads, Liftoff, Mintegral). The App Tracking Transparency prompt is shown before personalized ads; the game works the same if the player declines. Rewarded ads are always optional.

Level data, daily puzzles, prices of cosmetic items and short in-game messages are plain data downloaded from our server; no executable code is downloaded.

The build also contains more coin-bought cosmetics (themes, trails, tap effects, celebrations) that we will switch on later from our server; they appear in the same Shop tabs and nothing else changes.
```

- ⚠ **Kontrol et:** Ödüllü reklamla seriyi kurtarma panelde açık (`streak.save.ad`). Kapatırsan 1. maddedeki "by watching an optional rewarded ad or" kısmını sil.
- ATT cümlesi koddan doğrulandı (`src/services/ads.ts`, `consentAndStart`). Sıra şöyle: önce AEA/Birleşik Krallık onay formu, sonra ATT izni, en son reklam SDK'sı başlar. Yani hiçbir reklam izinden önce istenmez.

## 8. Sürüm yayınlama ve gönderme

1. **Sürüm yayınlama** bölümü (sürüm sayfasının altında). Önerim: **Bu sürümü manuel olarak yayınla**. Onaydan sonra panel ayarlarını (örneğin `daily.from`) geri aldıktan sonra yayınlarsın.
2. **Aşamalı yayın** sorusu çıkarsa: aşamalı yayın (7 gün) isteğe bağlı. Kullanıcı kararı.
3. Sağ üstte **İncelemeye Ekle** → açılan özet sayfasında **İncelemeye Gönder**.
4. Gönderimden sonra:
   - Durum "İnceleme Bekleniyor" olur.
   - Satın almaların durumu da "İnceleme Bekleniyor" olmalı. Sürümle birlikte gittiklerini buradan anlarsın.

## Gönderimden önce son kontrol

- [ ] 14 dil sayfasında "Bu Sürümdeki Yenilikler" dolu.
- [ ] Destek ve pazarlama URL'si `https://sixfinstudio.com`.
- [ ] Gizlilik politikası URL'si `https://sixfinstudio.com/baggage-belt/privacy/` ve tarayıcıda açılıyor.
- [ ] Yapı 1.2.0 (17) seçili.
- [ ] `rescue2` ve `noadsplus` sürüme eklenmiş, ikisi de "Göndermeye Hazır".
- [ ] Uygulama Gizliliği yayımlandı: Cihaz Kimliği izleme ve ilişkili, oyunun kendi verisi ilişkisiz.
- [ ] "Oturum açma gerekli" işaretsiz, inceleme notu yapıştırıldı.
- [ ] Panelde: sürüm kontrolündeki "en düşük sürüm" 1.1.0'ın üstüne çıkmadı (incelemeci "güncelle" ekranında kalmasın); günün bulmacası açılışı (`daily.from`) 1.
