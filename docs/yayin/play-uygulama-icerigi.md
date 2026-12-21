# Play Console: Uygulama içeriği bildirimleri

*İlk hâli Baggage Belt'in ilk Play incelemesi için yazıldı; 1.3.0'da uygulamanın adı Tug & Tag. Play Console'daki uygulama adı değişince menü yolları aynıdır.*

Play Console → Tug & Tag (eski adıyla Baggage Belt) → sol menü **Politika ve programlar** → **Uygulama içeriği**. Sayfada iki liste var: "Eylem gerekli" ve "Ele alındı". Aşağıdaki sırayla her kartı aç, **Başlat** ya da **Yönet** düğmesine bas ve cevapları gir. Her kartın sonunda **Kaydet**, varsa **Gönder** düğmesine bas.

İşaretler:
- ⚠ **Emin değilim:** kontrol et. Ya Play Console'daki Türkçe ad farklı olabilir ya da cevap bir karara bağlı.
- Seçeneklerin adları Play Console'un Türkçe arayüzünden; Google adları zaman zaman değiştiriyor. Bir seçenek birebir aynı adla yoksa en yakın anlamdakini seç.

Oyunla ilgili sabit bilgiler (cevaplar bunlara dayanıyor):
- **Hesap ve iletişim:** Hesap yok, giriş yok. Kullanıcılar birbiriyle konuşamaz, içerik paylaşamaz. "Paylaş" düğmesi yalnızca telefonun kendi paylaşım menüsünü açar.
- **Reklam:** AdMob ve ortak ağlar (Unity Ads, Liftoff, Mintegral). Ödüllü ve bölüm arası reklamlar var.
- **Satın alma:** Google Play Faturalandırma ile jeton paketleri, Kurtarma paketi, Yalnızca reklamları kaldır, Reklamsız Paket ve Başlangıç Paketi (1.3.0).
- **Rastgele ödül yok:** Seri sandıklarının içeriği sabit ve ücretsiz kazanılıyor. Para ya da jetonla satılan rastgele ödül (ganimet kutusu) yok.
- **Sunucu ve izinler:** Sunucu `baggagebelt-api.sixfinstudio.com`. İzinler: İnternet, bildirim (POST_NOTIFICATIONS), açılışta hatırlatmaları yeniden kurma (RECEIVE_BOOT_COMPLETED), titreşim. Ayrıca AdMob SDK'sı reklam kimliği iznini (AD_ID) ekliyor.

---

## 1. Gizlilik politikası

1. **Gizlilik politikası** kartı → **Başlat**.
2. "Gizlilik politikası URL'si" alanına: `https://sixfinstudio.com/tug-tag/privacy/` (eski `/baggage-belt/privacy/` adresi yeni adrese yönlendirir).
3. **Kaydet**.

⚠ **Emin değilim:** Sitenin Cloudflare Pages'e konmuş ve bu adresin tarayıcıda açılıyor olması gerekir. Google adresi kontrol eder; sayfa açılmazsa bildirim reddedilir. Kaydetmeden önce adresi bir tarayıcıda aç.

## 2. Reklamlar

1. **Reklamlar** kartı → **Başlat**.
2. "Uygulamanız reklam içeriyor mu?" → **Evet, uygulamam reklam içeriyor**.
3. **Kaydet**.

## 3. Uygulama erişimi

1. **Uygulama erişimi** kartı → **Başlat**.
2. **Tüm işlevler özel erişim gerektirmeden kullanılabilir** seçeneğini işaretle. Giriş, şifre, üyelik ya da konum kısıtı yok.
3. **Kaydet**.

## 4. İçerik derecelendirmesi (IARC anketi)

1. **İçerik derecelendirmesi** kartı → **Başlat** → **Anketi başlat**.
2. **Kategori:**
   - E-posta adresi: Play Console hesabının iletişim adresi. Derecelendirme belgesi buraya gelir.
   - Kategori: **Oyun**.
   - IARC kullanım koşullarını kabul et ve **İleri**.
3. **Anket.** Her soruya aşağıdaki cevabı ver. Sorular gruplar hâlinde gelir; anket kısa sürümünde bazıları hiç çıkmayabilir.

| Konu | Soru (özet) | Cevap |
|---|---|---|
| Şiddet | Uygulamada şiddet, kan, ölüm ya da silah var mı? | **Hayır** |
| Korku | Korkutucu içerik var mı? | **Hayır** |
| Cinsellik ve çıplaklık | Cinsel içerik ya da çıplaklık var mı? | **Hayır** |
| Dil | Küfür ya da kaba dil var mı? | **Hayır** |
| Uyuşturucu, alkol, tütün | Bunlara gönderme var mı? | **Hayır** |
| Kaba mizah | Tuvalet mizahı, kaba şaka var mı? | **Hayır** |
| Kumar | Gerçek parayla kumar var mı? | **Hayır** |
| Kumar | Simüle kumar (kumarhane oyunları, slot, rulet) var mı? | **Hayır** |
| Kullanıcı etkileşimi | Kullanıcılar birbiriyle iletişim kurabiliyor ya da içerik paylaşabiliyor mu (sohbet, mesaj, sesli konuşma, kullanıcı içeriği)? | **Hayır** |
| Konum paylaşımı | Uygulama kullanıcının konumunu başka kullanıcılarla paylaşıyor mu? | **Hayır** |
| Dijital satın alma | Uygulama dijital ürün satın almaya izin veriyor mu? | **Evet** |
| Rastgele öğeler | Satın alınabilen rastgele öğeler (ganimet kutusu) var mı? | **Hayır**. Seri sandıkları sabit içerikli ve ücretsiz. |
| İnternet | Kısıtsız internet erişimi (yerleşik tarayıcı, arama motoru) var mı? | **Hayır**. Bağlantılar yalnızca mağazayı ya da sitemizi açar. |

4. **Kaydet** → **Özet** sayfasında beklenen sonuç: PEGI 3 / ESRB Everyone ya da IARC 3+ civarı. "Uygulama içi satın almalar" etiketi eklenir. **Derecelendirmeyi gönder**.

⚠ **Emin değilim:** Anketin güncel sürümünde "kullanıcıların içerik paylaşması" sorusu çıkarsa cevap yine **Hayır**. Günün bulmacası sonucunu paylaşma telefonun paylaşım menüsüyle yapılır; oyun içinde kullanıcıdan kullanıcıya içerik gitmez.

## 5. Hedef kitle ve içerik

1. **Hedef kitle ve içerik** kartı → **Başlat**.
2. **Hedef yaş grupları:** **13–15**, **16–17** ve **18 yaş ve üzeri** kutularını işaretle. **5 yaş ve altı**, **6–8** ve **9–12** boş kalsın.
   - Neden 13+: Gizlilik politikası "oyun 13 yaş altı çocuklara yönelik değil" diyor.
   - Oyunda kişiselleştirilmiş reklam olabilen AdMob, ortak reklam ağları ve satın alma var. 13 yaş altını seçmek Aileler politikasını devreye sokar: yalnızca Aileler sertifikalı reklam SDK'ları, kişiselleştirilmemiş reklam, ek inceleme. Unity, Liftoff ve Mintegral bu yapılandırmada kullanılamaz.
   - Seçim mağaza sayfasındaki yaş derecelendirmesini değiştirmez; o, IARC anketinden gelir. Bu seçim yalnızca kime yönelik olduğunu bildirir.
3. **Uygulamanız çocukların ilgisini çekebilir mi?** sorusu çıkarsa: **Hayır** öneriyorum. ⚠ **Emin değilim, bir karar.**
   - Oyun renkli ama bir bulmaca oyunu: karakter, çizgi film kahramanı ya da çocuk hedefli dil yok, mağaza metinleri yetişkin dilinde.
   - Google kendi incelemesinde "çocukları çekebilir" derse ek bilgi isteyebilir. O durumda cevabı değiştirip "Mağaza girişi çocuklara yönelik değil" açıklamasını ekle.
4. **Mağaza girişi:** "Uygulamanızın mağaza girişi çocukları istemeden çekebilir mi?" benzeri bir soru çıkarsa yine **Hayır**.
5. **Kaydet**.

## 6. Veri güvenliği

Cevaplar `docs/yayin/gizlilik-etiketleri.md` → "Google Play, Veri güvenliği cevapları" bölümünden. Burada formun gerçek sırasıyla açıldı.

1. **Veri güvenliği** kartı → **Başlat**.
2. **Genel bakış** sayfası → **İleri**.

### 6a. Veri toplama ve güvenlik

| Soru | Cevap |
|---|---|
| Uygulamanız gerekli kullanıcı veri türlerinden herhangi birini topluyor veya paylaşıyor mu? | **Evet** |
| Uygulamanızın topladığı kullanıcı verilerinin tamamı aktarım sırasında şifreleniyor mu? | **Evet** (bütün istekler https) |
| Uygulamanız hangi hesap oluşturma yöntemlerini destekliyor? | **Uygulamam kullanıcıların hesap oluşturmasına izin vermiyor** |
| Kullanıcıların, hesaplarını silmelerine gerek kalmadan verilerinin bir kısmının veya tamamının silinmesini istemelerine olanak tanıyor musunuz? | **Evet**. Kullanıcı Ayarlar'daki oyuncu kimliğini destek e-postasına gönderir. URL istenirse: `https://sixfinstudio.com/tug-tag/privacy/#delete` |
| Bağımsız güvenlik incelemesi / diğer rozetler | İşaretleme (yok) |

**İleri**.

### 6b. Veri türleri

Yalnızca şu kutuları işaretle; gerisi boş kalsın:

- **Konum** → **Yaklaşık konum**
- **Uygulama etkinliği** → **Uygulama etkileşimleri**
- **Uygulama etkinliği** → **Diğer işlemler** (kurulum kaynağı, reklam kazancı)
- **Uygulama bilgileri ve performans** → **Kilitlenme günlükleri**
- **Uygulama bilgileri ve performans** → **Teşhis**
- **Cihaz veya diğer kimlikler**
- **Finansal bilgiler** → **Satın alma geçmişi**

Boş kalacaklar: Kişisel bilgiler (ad, e-posta, adres, telefon vb.), Kesin konum, Mesajlar, Fotoğraf ve videolar, Ses dosyaları, Dosyalar ve dokümanlar, Takvim, Kişiler, Web'de gezinme, Sağlık ve fitness, Finansal bilgilerden ödeme bilgileri, kredi puanı ve diğerleri.

**İleri**.

### 6c. Veri kullanımı ve işleme

Her işaretlenen türün yanında **Başlat** düğmesi çıkar. Her biri için dört soru sorulur:
- Bu veri toplanıyor mu, paylaşılıyor mu, ikisi de mi?
- Bu veri geçici olarak mı işleniyor?
- Bu veri toplama zorunlu mu, kullanıcı seçebilir mi?
- Bu veri neden toplanıyor (amaçlar)?

| Veri türü | Toplanıyor / paylaşılıyor | Geçici işleme | Zorunlu / isteğe bağlı | Amaçlar |
|---|---|---|---|---|
| Yaklaşık konum | **Toplanıyor** + **Paylaşılıyor** | **Hayır** | **Zorunlu** (reklam SDK'ları) | Toplama: **Reklam veya pazarlama**, **Analiz**, **Sahtekarlığı önleme, güvenlik ve uygunluk**. Paylaşma: **Reklam veya pazarlama** |
| Uygulama etkileşimleri | **Toplanıyor** + **Paylaşılıyor** | **Hayır** | **Zorunlu**. Bizim istatistik kapatılabiliyor ama reklam SDK'larınınki kapatılamıyor; tür için tek cevap verildiğinden zorunlu en doğrusu | Toplama: **Analiz**, **Uygulama işlevleri**, **Reklam veya pazarlama**. Paylaşma: **Reklam veya pazarlama** |
| Diğer işlemler | **Toplanıyor** (paylaşılmıyor) | **Hayır** | **İsteğe bağlı** (istatistik kapatılınca gitmez) | **Analiz** |
| Kilitlenme günlükleri | **Toplanıyor** + **Paylaşılıyor** | **Hayır** | **Zorunlu** (SDK tarafı) | Toplama: **Analiz**, **Uygulama işlevleri**. Paylaşma: **Analiz** |
| Teşhis | **Toplanıyor** + **Paylaşılıyor** | **Hayır** | **Zorunlu** | Toplama: **Analiz**, **Reklam veya pazarlama**. Paylaşma: **Analiz** |
| Cihaz veya diğer kimlikler | **Toplanıyor** + **Paylaşılıyor** | **Hayır** | **Zorunlu** (AAID ve App Set ID, reklam SDK'ları). Oyuncu kimliği bizim. | Toplama: **Reklam veya pazarlama**, **Analiz**, **Sahtekarlığı önleme, güvenlik ve uygunluk**, **Uygulama işlevleri** (hediye kontrolü). Paylaşma: **Reklam veya pazarlama** |
| Satın alma geçmişi | **Toplanıyor** (paylaşılmıyor) | **Hayır** | **İsteğe bağlı** | **Analiz** |

- ⚠ **Emin değilim:** reklam ağlarının "teşhis" ve "kilitlenme günlükleri"ni paylaşım sayıp saymadığı. Google'ın AdMob Veri güvenliği sayfası (https://developers.google.com/admob/android/privacy/play-data-disclosure) ile Unity, Liftoff ve Mintegral'in sayfalarına bak. Bir tür orada "paylaşılmaz" diyorsa "paylaşılıyor"u kaldır.
- "Paylaşma" Google'ın tanımına göre: veri, kendi amaçları için kullanan üçüncü tarafa gidiyorsa paylaşılıyordur. Reklam ağları veriyi kendi reklam ağları için de kullanır.

**İleri** → **Önizleme**. Mağaza sayfasında görünecek özet açılır. "Veri şifreleniyor", "Verilerin silinmesini isteyebilirsiniz" ve türler doğru mu, bak → **Gönder** (ya da **Kaydet**).

## 7. Reklam kimliği

1. **Reklam kimliği** kartı → **Başlat**.
2. "Uygulamanız reklam kimliği kullanıyor mu?" → **Evet**.
3. Amaçlar: **Reklam veya pazarlama**, **Analiz** ve **Sahtekarlığı önleme, güvenlik ve uygunluk**.
   - Neden: AdMob ve ortak ağların SDK'ları reklam kimliğini bu amaçlarla kullanır.
   - Oyunun kendi kodu reklam kimliğini okumuyor ve sunucumuza göndermiyor.
4. **Kaydet**.

Not: Android 13 ve üstü için `com.google.android.gms.permission.AD_ID` izni AdMob SDK'sıyla birleştirilmiş manifeste giriyor. Bu bildirimin "Evet" olması bununla uyumlu.

## 8. Finansal özellikler

1. **Finansal özellikler** kartı → **Başlat**.
2. **Uygulamam finansal özellik sunmuyor** seçeneğini işaretle. Uygulama içi satın almalar finansal özellik sayılmaz; bu bildirim bankacılık, kredi, kripto ve benzerleri içindir.
3. **Kaydet**.

## 9. Sağlık

1. **Sağlık uygulamaları** kartı (görünüyorsa) → **Başlat**.
2. **Uygulamam sağlık özelliği içermiyor** ya da listede hiçbir şeyi işaretleme → **Kaydet**.

## 10. Haber uygulamaları

1. **Haber uygulamaları** kartı → **Başlat**.
2. "Uygulamanız haber uygulaması mı?" → **Hayır**.
3. **Kaydet**.

## 11. Devlet uygulamaları

1. **Devlet uygulamaları** kartı → **Başlat**.
2. "Uygulamanız bir devlet kurumu tarafından veya onun adına mı geliştirildi?" → **Hayır**.
3. **Kaydet**.

## Bu listede olmayan bir kart çıkarsa

- **Hesap silme:** Yalnızca hesap oluşturulabilen uygulamalarda zorunlu. Burada çıkarsa "Uygulamam hesap oluşturmaya izin vermiyor" de.
- **COVID-19 temaslı takibi ve durum uygulamaları:** **Uygulamam bu tür bir uygulama değil**.
- **Kişisel kredi / ön kayıt / tam ekran amaç izni / ön plan hizmeti / fotoğraf ve video izinleri:** Oyun bu izinleri istemiyor. Kart görünürse izin olmadığını belirten seçeneği işaretle.
- ⚠ **Kesin alarm (SCHEDULE_EXACT_ALARM / USE_EXACT_ALARM):** Manifestte yok. Hatırlatmalar bu izni kullanmıyor; kart görünmemeli. Görünürse Android geliştiricisine sor.

Hepsi bitince Uygulama içeriği sayfasında "Eylem gerekli" listesi boş olmalı. Sonra **Yayın** → **Yayına genel bakış** sayfasında değişiklikleri incelemeye gönder.
