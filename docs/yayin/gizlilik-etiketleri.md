# Gizlilik etiketleri: App Store App Privacy ve Play Veri güvenliği

*Güncel: 1.3.0 (Tug & Tag). İlk hâli 1.2.0 mağaza metinlerindeydi (`docs/arsiv/magaza-metinleri-1.2.0.md`). Gizlilik politikası: `studio-site/tug-tag/privacy/index.html` (https://sixfinstudio.com/tug-tag/privacy/).*

Bu bölüm oyunun ne gönderdiğini koddan ve gizlilik politikasından çıkarır. Reklam ağlarının topladıkları ağların kendi açıklamalarından gelir: gönderimden önce her ağın güncel sayfasıyla karşılaştır.
- AdMob: https://developers.google.com/admob/ios/privacy/data-disclosure (iOS) ve https://developers.google.com/admob/android/privacy/play-data-disclosure (Android).
- Unity Ads, Liftoff (Vungle) ve Mintegral: aynı türden "App Store privacy / Data safety" sayfaları var.
- Formun son hâlini kullanıcı App Store Connect ve Play Console'da girer.

### Oyunun kendisinin topladıkları (bizim sunucumuz: baggagebelt-api.sixfinstudio.com)

| Ne | Neden | Ne zaman |
|---|---|---|
| Rastgele oyuncu kimliği (cihazda üretilir; reklam kimliği ya da cihaz kimliği değil) | Olayları bir arada saymak, silme talebi, hediye kontrolü | İstatistik açıkken olaylarla; hediye kontrolü istatistik kapalıyken de |
| Oyun içi etkileşim: bölüm, kazanma, süre, dokunuş, joker, ekranlar, seri, günün bulmacası, görünümler ve efektler, kartpostal ve çanta ilerlemesi, Başlangıç Paketi teklifinin gösterilmesi (1.3.0), bildirim izni | Bölümleri ve oyunu iyileştirmek (analiz) | İstatistik açıkken (varsayılan açık, Ayarlar'dan kapanır) |
| Satın alma olayları: hangi ürüne dokunuldu, satın alma tamamlandı mı (tutar ya da ödeme bilgisi yok) | Analiz | İstatistik açıkken |
| Reklam kazancı tahmini (AdMob'un bildirdiği tutar, ağ, reklam türü, yer) | Analiz | İstatistik açıkken |
| Kurulum kaynağı: iOS'ta Apple Search Ads kampanya bilgisi, Android'de Play Install Referrer | Kampanyaların ölçümü (analiz) | İstatistik açıkken, bir kez |
| Hata raporu: hata mesajı (≤ 200 karakter), dosya adı, satır ve sütun | Hataları düzeltmek | İstatistik açıkken, oturumda en çok 5 |
| Uygulama sürümü, platform, dil, kurulum günü | Analiz | Olaylarla birlikte |

- Toplanmayanlar: ad, e-posta, telefon, konum, cihaz kimliği ya da reklam kimliği. Sunucu IP adresi saklamaz.
- Oyuncuya özel reklam ayarı (1.3.0): destek ekibi panelden bir oyuncu kimliği için bölüm arası reklamları kapatabilir (sunucuda yalnız kimlik, ayar ve ekip notu; oyuna hediye kontrolüyle gider, olay gönderilmez). Oyuncudan toplanan bir veri değil; etiketlerde ayrı bir tür gerektirmediği düşünülüyor, doğrulanmalı.
- Saklama süresi: en çok 24 ay.
- Silme: oyuncu kimliğini e-postayla gönderince kimliğe bağlı her şey silinir.
- Bildirimler cihazda kurulur; push token yok.
- Satın almayı Apple ve Google işler.

### Reklam SDK'larının topladıkları (AdMob, Unity Ads, Liftoff, Mintegral)

Gizlilik politikasına ve ağların açıklamalarına göre:
- **Yaklaşık konum:** IP'den çıkarılır.
- **Cihaz kimliği:** iOS'ta IDFA, yalnızca ATT izni varsa. Android'de AAID ve App Set ID.
- **Ürün etkileşimi ve reklam verisi:** hangi reklamın görüldüğü ve tıklandığı.
- **Tanılama:** çökme ve performans verisi.
- **Kullanım amacı:** üçüncü taraf reklam, reklam ölçümü, sıklık sınırı ve dolandırıcılığı önleme.
- **Onay:** AEA, Birleşik Krallık ve İsviçre'de reklam onayı UMP formuyla alınır.

### App Store, App Privacy cevapları

**Do you or your third-party partners collect data from this app?** Evet.

| Veri türü (Apple) | Kim | Amaç | Kimliğe bağlı mı | İzleme için mi |
|---|---|---|---|---|
| Identifiers → User ID (rastgele oyuncu kimliği) | Biz | Analytics, App Functionality (hediye) | Karar gerekli, aşağıya bak | Hayır |
| Identifiers → Device ID (IDFA) | Reklam ağları | Third-Party Advertising, Analytics | Hayır | **Evet** (ATT izni verilirse) |
| Location → Coarse Location | Reklam ağları | Third-Party Advertising, Analytics | Hayır | Ağların açıklamasına göre işaretle |
| Usage Data → Product Interaction | Biz ve reklam ağları | Analytics; ağlar için Third-Party Advertising | Hayır | Ağlar için **Evet** |
| Usage Data → Advertising Data | Biz (reklam kazancı) ve reklam ağları | Analytics, Third-Party Advertising | Hayır | Ağlar için **Evet** |
| Usage Data → Other Usage Data (kurulum kaynağı) | Biz | Analytics | Hayır | Hayır |
| Purchases → Purchase History (hangi ürün alındı) | Biz | Analytics | Hayır | Hayır |
| Diagnostics → Crash Data / Other Diagnostic Data | Biz (hata raporu) ve reklam ağları | App Functionality, Analytics | Hayır | Hayır |
| Diagnostics → Performance Data | Reklam ağları | Analytics | Hayır | Hayır |

- **İzleme (tracking):** Evet. Oyun ATT izni istiyor (Info.plist'te `NSUserTrackingUsageDescription` var); izin verilirse reklam ağları IDFA'yı reklam için kullanır. "Data Used to Track You" bölümünde Device ID, ayrıca ağların açıklamasına göre Product Interaction ve Advertising Data.
- **Apple Search Ads atıfı:** ATT gerektirmez ve izleme sayılmaz (AdServices; IDFA kullanılmaz).
- **Karar (kullanıcının):** rastgele oyuncu kimliğiyle toplanan verinin "Linked to You" mu "Not Linked to You" mu olacağı.
  - Kimlik gerçek bir kişiye (hesap, e-posta, cihaz kimliği) bağlanmıyor. Bu yüzden "Not Linked" savunulabilir.
  - Ama bütün olayları birbirine bağlıyor ve silme talebi bu kimlikle yapılıyor. Temkinli seçim "Linked to You" olur; o durumda User ID, Product Interaction, Purchase History, Other Usage Data ve Advertising Data "Linked" işaretlenir.

### Google Play, Veri güvenliği cevapları

- **Uygulama gerekli veri türlerinden herhangi birini topluyor ya da paylaşıyor mu?** Evet.
- **Aktarım sırasında şifreleniyor mu?** Evet (tüm istekler https).
- **Kullanıcılar verilerinin silinmesini isteyebiliyor mu?** Evet: Ayarlar'daki oyuncu kimliğini destek e-postasına göndererek. Gizlilik politikasında "Delete your data" bölümü; Play'in istediği silme bağlantısı olarak `https://sixfinstudio.com/tug-tag/privacy/#delete` verilebilir.
- **Bağımsız güvenlik incelemesi:** Hayır.

| Veri türü (Play) | Toplanıyor | Paylaşılıyor | Zorunlu mu | Amaç |
|---|---|---|---|---|
| Konum → Yaklaşık konum | Evet (reklam SDK'ları) | Evet (reklam ağları) | Zorunlu | Reklam ya da pazarlama, analiz, dolandırıcılığı önleme |
| Uygulama etkinliği → Uygulama etkileşimleri | Evet (biz; reklam SDK'ları) | Evet (reklam ağları, kendi etkileşim verileri) | İsteğe bağlı (bizim istatistik); SDK için zorunlu | Analiz, uygulama işlevi; SDK için reklam |
| Uygulama etkinliği → Diğer işlemler (kurulum kaynağı, reklam kazancı) | Evet (biz) | Hayır | İsteğe bağlı | Analiz |
| Uygulama bilgileri ve performans → Kilitlenme günlükleri | Evet (biz: hata raporu; SDK'lar) | Evet (SDK'ların kendi verisi) | İsteğe bağlı (bizim); SDK için zorunlu | Analiz, uygulama işlevi |
| Uygulama bilgileri ve performans → Teşhis | Evet (reklam SDK'ları) | Evet | Zorunlu | Analiz, reklam |
| Cihaz veya diğer kimlikler | Evet: AAID ve App Set ID (SDK'lar), rastgele oyuncu kimliği (biz) | Evet (AAID, reklam ağları) | Oyuncu kimliği isteğe bağlı; AAID zorunlu | Reklam, analiz, dolandırıcılığı önleme; oyuncu kimliği için analiz ve uygulama işlevi |
| Finansal bilgiler → Satın alma geçmişi | Evet (hangi ürün alındı; ödeme bilgisi yok) | Hayır | İsteğe bağlı | Analiz |

- **Toplanmayanlar:** ad, e-posta, telefon, adres, kesin konum, kişiler, fotoğraf, ses, dosyalar, takvim, mesajlar, web geçmişi, sağlık verisi, ödeme bilgisi.
- **"Paylaşma":** reklam ağlarına giden veri, ağlar onu kendi reklam amaçları için de kullandığı için "paylaşılıyor" sayılır. Hizmet sağlayıcı istisnası yalnızca yalnız bizim adımıza işleyen hizmetler içindir.
- **"İsteğe bağlı":** oyunun istatistikleri Ayarlar → "Oyun istatistiklerini paylaş" ile kapanır (varsayılan açık). Reklam SDK'larının topladıkları reklam gösterildiği sürece toplanır. Reklamsız sahipleri de ödüllü reklamları isterse izler.
- **Hedef kitle:** oyun 13 yaş altı çocuklara yönelik değil (politika ile aynı).
