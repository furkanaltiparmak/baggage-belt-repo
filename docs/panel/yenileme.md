# Yönetim paneli: UX yenileme önerisi

*Kayıt: 2026-12-17 panel UX önerisi. Bugünkü panel menüsü `docs/panel/panel.md`; önerinin ne kadarının uygulandığı panelde doğrulanmalı. "Şehirler" sayfası bugün "Duraklar".*

Tarih: 17 Aralık 2026 · Hazırlayan: Tasarım · Uygulayacak: Panel geliştirici

Kullanıcının isteği: "Çok kargacık burgacık gözüküyor. Her şeyin açık ve anlaşılır olmasını istiyorum. Gruplamaları ve UI'yı baştan aşağı tara; anlaşılır ve kullanımı kolay hale getir. Her ekranı iyileştir."

Bu belge yalnızca panelin görünüşünü ve düzenini değiştirir. Uygulama güncellemesi gerekmez.

**Değişmeyecekler:**
- Oyuna giden çıktılar: `/levels.json`, `/e`, saklanan ayar biçimi, alan adları (`name=` değerleri) ve sınırlar.
- Veritabanı şeması.
- Koyu tema, sarı vurgu, Barlow / Barlow Condensed yazı tipleri.
- Panel metinlerinin Türkçe olması.
- Sayfa adresleri. Bir sayfa menüde başka gruba geçse de adresi aynı kalır. Eski yer imleri çalışmaya devam eder.

**Nasıl incelendi:** Test panelinde 24 sayfanın hepsine bakıldı (1280 piksel genişlik). Şehir detayı (açık ve üretilmemiş), bölüm sayfası ve uyarı çekmecesi de incelendi. Kalabalık sayfalar 390 piksel telefon genişliğinde de açıldı. Ayrıca `server/railway` altındaki bütün sayfa dosyaları satır satır tarandı. Belgede ve taslaklarda gerçek oyuncu verisi yok.

**Taslak ekranlar:** [`panel-yenileme/taslak.html`](yenileme-taslak.html). Tarayıcıda açılır. Paneldeki renkleri ve bileşenleri kullanır. İçinde yeni menü, ortak bileşenler ve örnek ekranlar (Reklam, Seri, Mağaza, Şehir) var.

---

## 0. Kısaca: neden kargacık burgacık görünüyor

Panelde tek tek kötü ekran az. Sorun, **aynı işin her sayfada farklı yapılması**:

1. **Açık/kapalı beş farklı şekilde seçiliyor.** Bazı yerde Açık/Kapalı düğmesi, bazı yerde onay kutusu ("Yayında", "satışta"), bazı yerde tek bir "Aç/Kapat" düğmesi var. Bazı yerde de yalnızca rozet görünüyor ("açık" / "kapalı").
2. **Kaydet düğmeleri her sayfada başka.** Bir sayfada 3 ayrı Kaydet var (Reklam), birinde tek dev bir form var (Seri). Bazı düğmeler büyük harfle yazılmış ("KAYDET", "LİSTEYİ GÖNDER", "+ SATIR EKLE"). Bazı ana düğmeler sarı değil, gri (Günün bulmacası → Otomatik ayar).
3. **Birimler eksik ya da tutarsız.** Bazı sayı kutularının yanında birim var ("bölüm", "saniye"). Bazılarında yok (Seri bilet miktarları, Mağaza → Keşif). Bazılarında birim yerine ek yazılmış ("'dan sonra", ". bölümden itibaren").
4. **Yardım metni beş farklı yerde duruyor.** Satır altında, kart başlığı altında, alt çubukta, sağ panelde ya da yalnızca fareyle üstüne gelince. Sağ panelin adı bile farklı: "Bilmen gerekenler", "Önerim", "Nasıl okunur".
5. **İç kodlar ve teknik dil ekranda kalmış.** Örnekler: "B0 · B3 · H10", "Bakış 3 ×1.2", "floor((gün−1)/7)+1", "tools/gen-local.js", "coins.small", "open / buy / r: ok", DAU, ARPDAU, eCPM, "{n}".
6. **Aynı sözcük iki ayrı anlamda kullanılıyor.** "Yayında", bölümler ve şehirler için "sunucuda ama oyunculara kapalı" demek. Duyuru, kampanya ve meydan okumada ise "oyuncular görüyor" demek. "Paket" bir yerde uygulamanın içindeki bölümler, bir yerde meydan okuma paketi.
7. **Menü işe göre değil, türe göre gruplanmış.** "İçerik" grubunda 9 sayfa var ve iç içe geçmiş. "Seri ve bulmaca" ayarları Ayarlar'da, bulmaca takvimi İçerik'te. Hediye gönder İçerik'te, Oyuncular Analiz'de.
8. **Geri alınamayan işlemlerin bazıları onay sormuyor.** "Tüm yayınları durdur", "Paketteki haline döndür", taslak "Sil" ve kartpostal "Uygula" (geri alınamaz) hiç sormuyor. Duyuru silme ise soruyor.
9. **Kaydetme sonucu her zaman sarı kutu.** Başarı da hata da aynı görünüyor. Bir de hata sonrası yazılanları geri getiren kod yalnızca "kaydedilmedi" sözcüğünü tanıyor. "gönderilmedi", "geçersiz" ya da "gerekli" diyen hatalarda yazılanlar kayboluyor.
10. **Tarih ve yüzde biçimleri karışık.** Tarih için en az altı biçim var: "12-17", "2026-12-17 14:05 (UTC)", "17 Ara 2026 14:05", "17 Ara 14:05", "17.12.2026", "17 Aralık · Perşembe". Yüzde bir yerde "45%", bir yerde "%45".

Çözüm, bileşenleri tek bir kurala bağlamak (bölüm 3), menüyü işe göre yeniden gruplamak (bölüm 2) ve sonra her ekranı bu kurallarla yeniden dizmek (bölüm 4).

---

## 1. Ekran ekran sorunlar

Önem: **Y** = yüksek (yanlış anlaşılır ya da yanlış işlem yapılabilir), **O** = orta (yavaşlatır, yorar), **D** = düşük (görsel tutarsızlık).

### Ortak çerçeve (her sayfada)

| # | Sorun | Önem |
|---|---|---|
| Ç1 | Bildirim (flash) tek renk: "Kaydedildi" de "Kaydedilmedi" de aynı sarı kutu. Hata gözden kaçıyor. | Y |
| Ç2 | Hata sonrası yazılanları geri getirme yalnızca "kaydedilmedi" sözcüğünde çalışıyor. Hediye, duyuru, liste ve şehir adı hatalarında yazılanlar siliniyor. | Y |
| Ç3 | Menüde 23 öğe var. Gruplar türe göre (Analiz / İçerik / Ayarlar), işe göre değil. "İçerik" grubunda 9 öğe var. | O |
| Ç4 | Sayfa başlığı ile menü adı farklı: "Seri ve bulmaca" ↔ "Seri ve bulmaca ayarları"; `/editor` sayfası menüde Şehirler'i yakıyor. | D |
| Ç5 | Platform anahtarı (Tümü / iOS / Android) yalnızca 6 sayfada var. Gelir ve Hatalar'da tarih aralığı formu var. Aynı türden iki analiz sayfası iki ayrı üst çubukla açılıyor. | O |
| Ç6 | Telefonda alt çubuktaki "Bölümler" düğmesi "Bölüm sağlığı" sayfasına gidiyor; Şehirler'e değil. Adı yanıltıcı. | O |
| Ç7 | Uyarı zili her sayfa açılışında sunucuya soruyor (60 sn önbellekli). Sorun değil, ama rozet sayısı hangi uyarıların sayıldığını söylemiyor. | D |
| Ç8 | Telefonda sayfa başlığı hem üst çubukta hem sayfada yazıyor (çift başlık). | D |

### Analiz

**Genel bakış (/overview)**
- O: 11 kart aynı ağırlıkta. Hangisinin önemli olduğu belli değil. İlk üçü sarımsı, ama nedeni yok.
- O: "olay", "build 5", "Kimliksiz eski yöntem" gibi teknik açıklamalar başta.
- D: Tarih "12-17" biçiminde. Aynı sayfadaki başka tabloda "2026-12-17".
- D: "Kurulum gününe göre açılışlar" eski bir ölçüm ve yeni "Geri dönüş" tablosunun tekrarı gibi duruyor.

**Oyuncular (/players)**
- O: 12 filtre tek panelde, sıradan dizilmiş. En çok kullanılacak üç filtre (son görülme, şehir, satın alma) diğerlerinden ayrılmıyor.
- O: 17 sütunlu tablo yatay kayıyor. Kimlik "a1b2c3d4…" biçiminde kesilmiş; neyin tıklanacağı belli değil.
- D: "Bagaj Puanı nasıl hesaplanır?" açıklaması en zor kademe için "süper" diyor; panelin geri kalanı "çok zor".
- Oyuncu detayı:
  - O: "Son 300 olay" saatleri UTC, panelin geri kalanı İstanbul saati.
  - O: Zaman çizelgesinde iç kimlikler görünüyor (joker, ekran ve ipucu kodları).
  - D: "Bu oyuncunun verisini sil" düğmesi sayfanın en altında, Hediye gönder ile aynı sayfada. Doğru, ama tehlikeli alan kutusu yok.

**Bölüm sağlığı (/levels)**
- O: 15 sütun var ve yatay kayıyor. Sorunlu bölümler kırmızı yazıyla işaretlenmiş, rozetle değil. Göz taramıyor.
- O: "Önü kapalı dokunuş %", "İlk dokunuş (sn)" gibi teknik sütunlar ön planda.
- D: "Yayın" sütunundaki "paket" ve "v12" sözcükleri açıklanmıyor.
- D: Yüzde "75.0%" biçiminde (ondalık, sonda %).

**Huniler (/funnels)**
- O: Mağaza tablosunda ham olay kodları var ("open", "buy", "ok", "cancel", "error").
- D: "İlk 30 bölüme ulaşma" tablosu çubuk grafiğin aynısını tekrar ediyor.

**Oturumlar (/sessions)**
- O: Ekran ve ipucu adları ham kod ("queue", "rain", "open-barrier").

**Ekonomi (/economy)**
- O: Ürün ve joker adları ham kod ("coins.small", "crane"). Mağaza sayfasında aynı ürünlerin Türkçe adı var.
- D: Gelir ve kaynak sayfasında "Satın alma yeri" tablosu var; burada da aynısı var.

**Gelir ve kaynak (/revenue)**
- O: DAU, ARPDAU, eCPM, D1, D7, "organik" açıklamasız İngilizce kısaltmalar.
- O: Apple Search Ads kampanyaları sayı kimliğiyle görünüyor.
- D: Tarih aralığı düğmeleri ve tarih kutuları tek satırda; telefonda sıkışıyor.

**Hatalar (/errors)**
- D: İyi durumda. Hata metni tek satırda kesiliyor; tıklayınca tamamı açılmıyor.

### İçerik

**Botlar (/bots)**
- O: Sayfa üç bot için birer büyük tablo. "Referans testi · ayar", "Bant yeri", "Rampa" iç dil.
- O: Bot adları ("Bakış 0", "Bakış 3", "Hesap 10") paneldeki diğer sayfalarda "B0 · B3 · H10" kısaltmasıyla geçiyor. İkisi aynı şey, ama belli değil.
- D: Bu sayfa bir başvuru sayfası. Her gün açılacak bir sayfa değil, ama menüde en üstte.

**Yayınlar (/releases)**
- Y: "Tüm yayınları durdur (paketteki bölümlere dön)" düğmesi onay sormuyor.
- Y: Taslak satırındaki "Sil" onay sormuyor.
- O: Yayınla düğmesinin yazısı çok uzun: "Yayınla (5 bölüm + işaretlersen 20, 1 isim)".
- O: "Taslak yükle" kutusu teknik ("Mac'te üretilen bölüm dosyası (tools/gen-local.js)").
- O: "dönülemez" sözcüğünün nedeni yalnızca fareyle üstüne gelince çıkıyor. Telefonda hiç görünmüyor.
- D: "Yayındaki bölümler" 120 küçük rozetten oluşan bir bulut. Okunmuyor.

**Şehirler (/groups)**
- Liste:
  - O: Zorluk sütunu "B0 ×1, B3 ×0.8, H10 ×0.7" gibi şifreli.
  - O: "Otomatik açma kapalı" kutusunda yalnızca "Aç" düğmesi var. Açık/kapalı durumu rozet + düğme, başka hiçbir ayara benzemiyor.
  - O: "Gelişmiş" içinde iki tehlikeli işlem var ("Açık bölüm sınırı", "Yeniden yapılandırma izni"). Sayfanın en altında, gri kutuda.
- Şehir detayı:
  - İyi: 1 Üret → 2 Yayınla → 3 Oyunculara aç adımları ve "Sıradaki adım" kutusu.
  - O: Zorluk satırının yardım metni dar sütuna sıkışmış, kelime kelime alt alta.
  - O: "Her 10 bölüme ayrı ayar ver" açılınca form ikiye bölünüyor. Üstteki "Zorluk" satırı soluk kalıyor ama hâlâ görünüyor.
  - D: "Sadce oluştur" yazım hatası (Yeni şehir formu).
  - D: Şehir adı ve kodu bölümünde panelin tek `h3` başlığı var.

**Bölüm sayfası (/editor?lv=N)**
- Y: "Paketteki haline döndür (taslak)" onay sormuyor.
- O: İki sütun ("Oyundaki hali" / "Taslak") ve altında üç form. Hangi formun neyi değiştirdiği belli değil.
- O: Kilitli bölümde yeşil "Kilitli" rozeti var. Yeşil "iyi" demek, burada "dokunma" demek.
- D: Adres olmadan açılınca boş bir sayfa ve tek bir cümle çıkıyor.

**Zorluk haritası (/difficulty)**
- O: Sayfanın tamamı iç dil: basamak, ölçek, sert geçiş, B0/B3/H10, "Zorluk = 100 − üç botun ortalama kazanma oranı".
- O: Şehir satırlarında "101–110 · B3 ×1.2 · 5" gibi çipler var.
- D: Grafik iyi. Açıklama başta değil, altta.

**Kartpostallar (/cards)**
- Y: "Açık kartpostal sayısı (yalnızca artar)" → "Uygula" geri alınamaz ama onay sormuyor. Kart üstündeki "Buraya kadar aç" da sormuyor.
- O: Her kartın altındaki sarı "Buraya kadar aç" düğmesi 300 kez tekrar ediyor. Sayfa çok sarı görünüyor.

**Günün bulmacası (/daily)**
- O: Takvim hücrelerindeki "Normal · B3 ×1 · 250" yazısı şifreli. Açıklama satırı tek satırda dört şeyi anlatıyor.
- O: Sayfada üç ayrı form var (gün, üretim listesi, otomatik ayar). Ayrıca seri ve bulmaca ayarları başka sayfada.
- O: Büyük harfli düğmeler: "LİSTEYİ GÖNDER", "+ SATIR EKLE", "YENİDEN ÜRET", "BOT İLE ÜRET".
- O: "Otomatik ayar" kaydet düğmesi gri (ana düğme değil).
- D: "Son 7 gün" kartlarında "0 (0 reklamla 2 kat)" iki satıra kayıyor. Aynı kartlar Seri sayfasında da var.
- D: Tarihler UTC ("Bugün (UTC) 2026-12-17").
- Telefonda: Üretim listesi tablosu yatay kayıyor; "Çarpan" sütunu kesiliyor.

**Meydan okuma (/challenge)**
- O: "Bölüm" kutusu metin kutusu, birim yok (1–30 olmalı).
- O: "Açılış bölümü" biriminde ". bölümden itibaren" yazıyor; birim değil cümle.
- D: Durum rozetleri iyi (zamanlandı / yayında / bitti).
- D: "Sil" düğmesi kırmızı, satırın sonunda; iyi.

**Hediye gönder (/gifts)**
- O: Jeton/Vinç/Sırala/Rampa kutuları sayı değil metin kutusu. Yardım metni yalnızca "0–100.000".
- O: Bu sayfada "Sırala" diyor, Seri sayfasında aynı joker "Ayırıcı".
- O: "Gönderilenler" tablosunda "İptal et" düz bağlantı, sağa taşmış.
- D: Oyuncu kimliği kutusu birim kutusu (`.unit`) olarak çizilmiş ama birimi yok.

**Mağaza (/shop)**
- Y: 60'tan fazla ürün tek tabloda karışık (tema, iz, dokunuş, kutlama). Hangi ürünün nerede olduğu bulunmuyor.
- O: Tablo 9 sütun, yatay kayıyor. Telefonda yalnızca ürün adı ve onay kutusu görünüyor; fiyat görünmüyor.
- O: "Keşif" bölümündeki sayıların birimi yok ("Kaç günde bir", "En düşük bölüm", "Etiket günü").
- O: Sayfada üç form var: Fiyatları kaydet, Keşif Kaydet, Kampanya Kaydet.
- O: Kampanya formunda 60 ürün için tek tek fiyat kutusu var; "boş = kampanyada değil, 0 = ücretsiz" kuralı yalnızca yardım metninde.
- D: "yeni set" rozeti ne demek, açıklanmıyor.

### Ayarlar

**Reklam ayarları (/ads)**
- İyi: Paneldeki en temiz sayfa. Ayar satırı, birim, Açık/Kapalı ve sağdaki "Şu an oyunda" ile "Önizleme" örnek alınacak.
- O: Üç ayrı form ve üç Kaydet düğmesi. Birini kaydedince diğerlerinde yazılanlar kayboluyor.
- O: "Reklamla devam" kartında yardım metni satırlarda değil başlık altında. Varsayılana dön bağlantısı yok.
- O: "Yardım paketi" reklam değil ama bu sayfada.
- D: "1.2" rozeti açıklanmıyor ("yalnızca 1.2 ve sonrası" demek).
- D: "Varsayılana dön (8 / 2 / 120)" sayıların neye karşılık geldiği yazmıyor.

**Seri ve bulmaca (/streak)**
- O: Tek bir uzun form, içinde altı ayrı konu (seri, biletler, sandık, kurtarma, bulmaca, rekorlar).
- O: Günlük bilet satırları büyük, üst üste kutular. Miktarın birimi yok.
- O: Sandık bölümünde "Seri haftası floor((gün−1)/7)+1" formülü yazıyor.
- O: "'dan sonra" birim olarak kullanılmış.
- O: "VARSAYILANA DÖN" ve "KAYDET" büyük harfli; başka hiçbir sayfa böyle değil.
- O: Bulmaca ayarları burada, bulmaca takvimi Günün bulmacası sayfasında.
- D: Başarı mesajı "Oyuncular bir sonraki açılışta görür"; diğer sayfalar "alır".
- Telefonda: altı bilet kutusu ekranın tamamını kaplıyor.

**Duyurular (/notices)**
- O: "Yayında" onay kutusu. Başka sayfalarda aynı iş Açık/Kapalı düğmesiyle yapılıyor.
- O: Tablodaki "Yayına al / Kapat" onay sormuyor. Açınca diğer duyuru kapanıyor; bu da söylenmiyor.
- D: Telefon önizlemesi iyi.

**Bildirimler (/notify)**
- O: "Günler" alanı serbest metin ("3, 7"); en fazla 3 değer. Hata yapması kolay.
- O: Yardım metinleri dar sütunlara sıkışmış.
- O: "En az seri" kutusunda birim yok. Yardım metninde "{n}" yer tutucusu var.
- D: Sağ panelin adı "Önerim"; diğer sayfalarda "Bilmen gerekenler".

**Sürüm kontrolü (/version)**
- İyi: Küçük ve anlaşılır.
- D: Sürüm kutusu birim kutusu olarak çizilmiş ("sürüm"); gereksiz.

**Veri silme (/privacy)**
- İyi: Tehlikeli alan kutusu, adımlar ve "SİL yaz" onayı.
- D: Tarih "17.12.2026" biçiminde (panelin geri kalanında "17 Ara 2026").

---

## 2. Yeni bilgi mimarisi

### 2.1 İlke

Menü **ne yapmak istediğime** göre gruplanır, verinin türüne göre değil. Her grup bir soruya cevap verir:

| Grup | Soru | Sayfalar |
|---|---|---|
| **Bugün** | "Şu an bir sorun var mı?" | Genel bakış |
| **Oyuncular** | "Bir oyuncuyla ilgili ne yapacağım?" | Oyuncular, Hediye gönder, Veri silme |
| **Bölümler** | "Yeni bölüm nasıl çıkar, zorluk doğru mu?" | Şehirler, Yayınlar, Bölüm sağlığı, Zorluk haritası, Kartpostallar, Botlar |
| **Etkinlikler** | "Oyuncuyu her gün ne geri getirir?" | Günün bulmacası, Günlük seri, Meydan okuma, Duyurular, Bildirimler |
| **Para** | "Ne kazanıyoruz, nereden?" | Mağaza, Reklamlar, Gelir |
| **Analiz** | "Oyuncular nerede takılıyor?" | Huniler, Oturumlar, Ekonomi, Hatalar |
| **Sistem** | "Seyrek dokunulan ayar" | Sürüm kontrolü |

Toplam öğe sayısı 23'ten 22'ye düşüyor (`/editor` menüde ayrıca yok). Asıl kazanç, en büyük grubun 9'dan 6'ya inmesi ve her grubun tek bir işe karşılık gelmesi.

### 2.2 Menüde ad değişiklikleri

| Şimdiki | Yeni | Neden |
|---|---|---|
| Seri ve bulmaca | **Günlük seri** | Bulmaca ayarları Günün bulmacası sayfasına taşınıyor (2.3). |
| Reklam ayarları | **Reklamlar** | Diğer öğeler gibi tek sözcük. |
| Gelir ve kaynak | **Gelir** | Kısa. "Kaynak" sayfa içinde ikinci sekme. |
| Bölüm sağlığı | Bölüm sağlığı | Değişmez; Bölümler grubuna geçer. |

Sayfa başlığı (h1) her zaman menüdeki adla aynı olur.

### 2.3 Taşınacak ayarlar

| Ayar | Şimdi | Yeni yeri | Not |
|---|---|---|---|
| Günün bulmacası (açık/kapalı, ödül, yardımsız çarpanı, açıldığı bölüm, yeni bulmaca saati) | Seri ve bulmaca | **Günün bulmacası → Ayarlar** sekmesi | Takvim ile ayarı aynı yerde olur. Alan adları aynı, yalnızca form yeri değişir. |
| Otomatik ayar (bulmaca) | Günün bulmacası, ayrı form | **Günün bulmacası → Ayarlar** sekmesi | Bulmaca ayarlarıyla tek formda. |
| Kişisel rekorlar (açıldığı bölüm) | Seri ve bulmaca | **Günlük seri** içinde kalır | Tek satır; ayrı sayfaya değmez. |
| Yardım paketi | Reklam ayarları | **Reklamlar** içinde, ayrı kartta: "Zorlanan oyuncuya yardım" | Reklam değil; ama "Reklamla devam" gibi zorlanan oyuncuya yönelik bir ayar. Bu yüzden aynı sayfada kalır, yalnızca başlığı açıklanır. **Karar kullanıcıda**, bkz. 6. |
| Mağaza → Keşif | Mağaza, tablonun altında | **Mağaza → Keşif** sekmesi | |
| Mağaza → Kampanyalar | Mağaza, sayfa sonu | **Mağaza → Kampanyalar** sekmesi | |
| Otomatik şehir açma | Şehirler, liste üstünde | **Şehirler → Ayarlar** sekmesi | |
| Açık bölüm sınırı, Yeniden yapılandırma izni | Şehirler → Gelişmiş | **Şehirler → Ayarlar** sekmesi, tehlikeli alan kutusunda | |
| "Son 7 gün" bulmaca istatistiği | Hem Seri hem Günün bulmacası | Yalnız **Günün bulmacası → Özet** | Tekrar kalkar. |
| "Satın alma yeri" tablosu | Hem Ekonomi hem Gelir | Yalnız **Gelir → Satın almalar** | |

### 2.4 Sayfa içi sekmeler

Uzun sayfalar, sayfa içi sekmelere bölünür. Sekme adreste `?tab=` ile tutulur. Sekmeler sunucu tarafında çizilir; yeni sayfa açılmaz, yer imi çalışır. Kaydetme sonrası aynı sekmeye dönülür.

| Sayfa | Sekmeler |
|---|---|
| Günün bulmacası | **Takvim** · Üretim listesi · Ayarlar · Özet |
| Mağaza | **Ürünler** · Keşif · Kampanyalar |
| Şehirler | **Liste** · Ayarlar |
| Gelir | **Özet** · Kaynak · Satın almalar · Reklam ağları |
| Oyuncu detayı | **Özet** · Bölümler · Hediyeler · Olaylar |

Kalın olan, sekme verilmediğinde açılan sekmedir.

### 2.5 Telefon alt çubuğu

Şimdiki: Genel · Oyuncular · Bölümler (→ Bölüm sağlığı) · Reklam · Menü.

Yeni: **Bugün · Oyuncular · Şehirler · Bulmaca · Menü**. En sık açılan dört sayfa bunlar; "Bölümler" adı da artık doğru sayfaya gidiyor.

### 2.6 Sözlük (her yerde aynı sözcük)

| Kavram | Kullanılacak sözcük | Kullanılmayacak |
|---|---|---|
| Sunucuya gönderildi, oyunculara henüz açılmadı (bölüm, şehir) | **hazır** (gri) | "yayında, kapalı" |
| Oyuncular görüyor (bölüm, şehir, duyuru, kampanya, meydan okuma) | **oyunda** (yeşil) | "yayında", "açık" |
| Belli bir tarihte başlayacak | **zamanlandı** (sarı) | |
| Süresi doldu | **bitti** (gri) | |
| Kapatıldı | **kapalı** (gri) | |
| Değiştirilemez | **kilitli** (gri + kilit simgesi) | yeşil "Kilitli" |
| Uygulamanın içinde gelen bölümler | **uygulamadaki hali** | "paket", "paketteki hali" |
| Meydan okuma bölüm grubu | **paket** | |
| Sunucudaki bölüm sürümü | **bölüm yayını v12** | yalın "v12" |
| Hakem botlar | **Acemi**, **Dikkatli**, **Usta** (kısaltma: A / D / U) | B0 / B3 / H10 ve "Bakış 0 / Bakış 3 / Hesap 10" ekranda. **Karar kullanıcıda**, bkz. 6. |
| Zorluk çarpanı | **Zorluk ayarı: daha kolay / normal / daha zor** ve yanında küçük "×0.8" | yalın "×0.8" |
| Sıralayıcı joker | **Ayırıcı** (oyundaki adı neyse o) | "Sırala" |
| En zor kademe | **çok zor** | "süper" |

Bot adı değişikliği yalnızca ekrandaki etikettir. Formların gönderdiği değerler (`bot=b3` gibi) değişmez.

---

## 3. Ortak bileşen kuralları

Bütün sayfalar bu kurallarla çizilir. Hepsi `ui.js` içinde tek bir yardımcı fonksiyon olur. Sayfalar kendi HTML'ini yazmaz, bu fonksiyonları çağırır. Taslak dosyada her birinin çizimi var.

### 3.1 Sayfa başlığı

```
[H1 sayfa adı]                         [sağda: tek ana eylem, ör. "+ Yeni şehir"]
[tek cümle: bu sayfa ne işe yarar]
[sekmeler, varsa]
```

- Açıklama **en fazla iki satır**. Uzun açıklama sağ paneldeki "Bilmen gerekenler" kutusuna gider.
- Açıklamada dosya adı, kod, formül, sürüm numarası olmaz.
- Platform anahtarı ve sürüm seçimi, başlığın altında ayrı bir **süzgeç çubuğunda** durur (3.13).

### 3.2 Kart (ayar kartı)

- Bir kart **tek bir konu**dur ve tek bir başlığı vardır: "Geçiş reklamı", "Seriyi kurtarma".
- Başlığın sağında en fazla **bir** rozet: durum ("oyunda" / "kapalı") ya da sürüm ("1.2+").
- Başlığın altında açıklama yok. Açıklama satırlara iner.
- Bir kartta en fazla 6 satır. Daha fazlası ise iki karta bölünür.

### 3.3 Ayar satırı

```
| Ad (kalın, 15 px)                              [kontrol] |
| Ne işe yarar, tek cümle (soluk, 13 px)                   |
| Varsayılan 8 · 1–500 arası (soluk, 12 px)                |
```

- Sol sütun en az **%55** genişlik alır. Yardım metni kontrolün altına sıkışmaz; telefonda kontrol alt satıra iner.
- Her sayısal satırın **varsayılan ve sınır** satırı olur: "Varsayılan 120 · 0–3600 arası".
- Değer varsayılandan farklıysa adın yanında küçük sarı nokta çıkar. Fare üstüne gelince "Varsayılan: 120" yazar.
- Bir ayar başka bir ayara bağlıysa (ör. Durum = Kapalı), bağlı satırlar soluklaşır ve "Reklam kapalıyken kullanılmaz" yazar.

### 3.4 Sayı + birim

- Her sayı kutusu `type=number` ve `inputmode=numeric`, `min` / `max` / `step` sınırları ile.
- Birim **her zaman** var ve **ad** olarak yazılır: bölüm, galibiyet, saniye, jeton, adet, gün, kez, deneme, sürüm değil.
- Ek ya da cümle birim olmaz. "'dan sonra" → satır adı "Açıldığı bölüm", birim "bölüm". ". bölümden itibaren" → aynı.
- Birim kutusu yalnızca sayılarda kullanılır. Metin kutusu (oyuncu kimliği, sürüm, not) birim kutusu değildir.
- Sayı sağa yaslı, kalın, tabular rakam.

### 3.5 Açık / kapalı

- **Tek kontrol:** iki parçalı seçim düğmesi (`seg`): **Açık | Kapalı**. Onay kutusu, tek "Aç" düğmesi ve yalnızca rozet kullanılmaz.
- Formun içindeyse diğer alanlarla birlikte Kaydet ile kaydedilir.
- Tablo satırındaysa (duyuru, ürün satışı) küçük boyutu kullanılır ve **anında** kaydedilir. Kaydedince satırda kısa "Kaydedildi" görünür.
- Geri alınamaz sonucu olan açma (otomatik şehir açma, duyuruyu oyuna alma → diğerini kapatır) önce onay sorar (3.11).
- Onay kutusu yalnızca "birden fazla şeyden seç" için kullanılır: mekanik listesi, silinecek sürümler.

### 3.6 Kaydet çubuğu

- **Bir sayfada (ya da sekmede) tek form, tek Kaydet.** Şimdiki çoklu formlar (Reklam 3, Mağaza 3, Bulmaca 3) birleştirilir ya da sekmelere ayrılır.
- Kaydet çubuğu formun altında, **sayfa kayınca ekranın altına yapışık** durur.
- Hiçbir şey değişmediyse düğme soluk; "Değişiklik yok" yazar.
- Bir şey değişince: "**2 değişiklik** kaydedilmedi" + [Vazgeç] + [**Kaydet**] (sarı).
- Değişiklik varken sayfadan çıkılırsa tarayıcı uyarır.
- Solda, sabit metin: "Oyuncular bir sonraki açılışta alır." Bu cümle her ayar sayfasında aynıdır.
- Varsayılana dön, kaydet çubuğunda **ikincil düğme** olarak durur ve onay sorar. Formu doldurur, kaydetmez; kullanıcı yine Kaydet'e basar.
- Düğme yazıları **normal harfle** (ilk harf büyük): "Kaydet", "Listeyi gönder", "Satır ekle".

**Düğme sözlüğü:**

| İş | Yazı |
|---|---|
| Ayarı sakla | Kaydet |
| Sakla ve bot ile bölüm üret | Kaydet ve üret |
| Yalnızca üret | Üret |
| Yeni kayıt | + Yeni … (ör. "+ Yeni duyuru") |
| Süzgeci uygula | Göster |
| Silme | Sil (kırmızı) |
| Oyunculara açma | Oyunculara aç |
| Geri alma | Vazgeç |

"Uygula", "Gönder", "Yükle", "Sadece oluştur" gibi yazılar yukarıdakilerden birine çevrilir. "Gönder" yalnızca hediye gönderirken kalır.

### 3.7 Bildirim (toast) ve satır içi hata

- Sayfanın üstündeki sarı kutu yerine **sağ üstte toast**. 5 sn sonra kaybolur; hata toast'u kendiliğinden kaybolmaz.
- **Üç tür, üç renk:**
  - **Başarı** (yeşil, ✓): "Kaydedildi. Oyuncular bir sonraki açılışta alır."
  - **Hata** (kırmızı, !): "Kaydedilmedi: İlk reklam bölümü 1–500 arası olmalı."
  - **Bilgi** (mavi, i): "Üretim sürüyor. Sayfa kendiliğinden yenilenir."
- Tür, mesaj metninden değil, adresteki ayrı bir alandan gelir: `?msg=…&kind=ok|err|info`. Böylece "kaydedilmedi" sözcüğüne bakan kod gerekmez. Hata türü her zaman yazılanları geri getirir.
- Hatalı alan kırmızı çerçeve alır, altında kırmızı tek satır çıkar ve sayfa o alana kayar (şimdiki `?bad=` kullanılır).
- Uzun süren işler (üretim, yükleme) toast değil, sayfa üstünde **ilerleme şeridi** kullanır (şimdiki `gprog` gibi).

### 3.8 Tablo

- **En fazla 7 sütun** görünür. Fazlası "Sütunlar" menüsünden açılır ya da satır detayına iner.
- İlk sütun her zaman satırın adı ve tıklanabilir (sarı, altı çizili değil, ok simgeli).
- Sayılar sağa, metin sola yaslı. Başlıkta birim varsa parantezde: "Süre (sn)".
- Durum sütunu hep rozet (3.9), düz renkli yazı değil.
- Satır eylemleri (Sil, İptal et) en sağda, **simge düğme** ya da "⋯" menüsü. Kırmızı eylem her zaman onay sorar.
- 20 satırdan uzunsa: üstte arama + süzgeç, altta sayfalama ("1–50 / 312").
- **Telefonda** (≤ 720 px) tablo **kart listesine** dönüşür: her satır bir kart, ilk sütun kart başlığı, en önemli 3 sütun altında. Yatay kayan tablo telefonda kullanılmaz.
- Kimlikler `ab12cd34…` biçiminde kısa yazılır, yanında kopyala simgesi.

### 3.9 Rozet

| Renk | Anlam | Örnek |
|---|---|---|
| Yeşil | Oyuncular görüyor / başarılı | oyunda, alındı |
| Sarı | Bekliyor / dikkat | zamanlandı, bekliyor, sırada, üretiliyor |
| Kırmızı | Sorun / eksik | üretilmedi, hedef dışı, hata |
| Gri | Nötr / bitti / kapalı | hazır, bitti, kapalı, kilitli |
| Mavi kenarlı | Bilgi etiketi | 1.2+, yeni set |

- Rozet yazısı küçük harf, tek ya da iki sözcük.
- Sürüm rozeti "1.2" yerine **"1.2+"** yazar; üstüne gelince "Yalnızca oyunun 1.2 ve sonraki sürümleri kullanır."
- Bir satırda en fazla iki rozet.

### 3.10 Yardım metni

Yardım üç yerde olur, başka yerde olmaz:

1. **Ayar satırının altında**, tek cümle: ne işe yarar.
2. **Sağ panelde "Bilmen gerekenler"** kutusunda: uzun açıklama, kurallar, uyarılar. Her ayar sayfasında aynı ad. "Önerim" ve "Nasıl okunur" bu ada çevrilir.
3. **"?" simgesinde** (açılır kutu): bir terimin tanımı. Örneğin "Hakem bot nedir?". Simge telefonda dokununca açılır.

Yalnızca fareyle görünen açıklama (title) kullanılmaz; telefonda görünmez.

Yardım metninde kod, dosya adı, formül, yer tutucu (`{n}`) olmaz. Yer tutucu gerekiyorsa örnekle yazılır: "Metinde **5** yazan yere oyuncunun serisi gelir."

### 3.11 Tehlikeli işlem onayı

İşlemler üç seviyeye ayrılır:

| Seviye | Örnek | Onay |
|---|---|---|
| **Geri alınabilir** | Duyuruyu kapat, kampanya sil (başlamamışsa), taslak sil | Yok. İşlemden sonra toast'ta 8 sn **"Geri al"** düğmesi. |
| **Geri alınamaz, tek kayıt** | Hediye iptal, meydan okuma paketi sil, şehri plandan sil, uygulamadaki hale döndür, tüm yayınları durdur | **Onay penceresi**: ne olacağı tek cümle + kırmızı düğmede işlemin adı ("Paketi sil"). "Tamam/İptal" değil. |
| **Geri alınamaz, oyuncuları etkiler** | Şehri oyunculara aç, kartpostal aç, açık bölüm sınırı, zorunlu güncelleme, veri silme, yeniden yapılandırma izni | Onay penceresi + **yazarak onay**: kutuya şehir adını / "SİL" / sürüm numarasını yaz. Düğme ancak doğru yazılınca açılır. |

- Tarayıcının `confirm()` penceresi yerine panelin kendi penceresi kullanılır: koyu, ortada, kırmızı başlık çizgisi.
- Pencere metni **etkiyi** söyler: "Kapadokya oyunculara açılacak (150. bölüme kadar). Açılan bölümler bir daha kapanmaz."
- Tehlikeli düğmeler sayfanın en altında, kırmızı kenarlı **tehlikeli alan** kutusunda toplanır (şimdiki `.danger-zone`).

### 3.12 Boş durum

- Gri kutu, ortada: simge + **ne yok** + **neden** + **ne yapmalı** (varsa düğme).
  - "Henüz duyuru yok. Bir sorun olduğunda ya da yeni bir şey duyurmak istediğinde buradan yazabilirsin." [+ Yeni duyuru]
  - "Bu filtrelere uyan oyuncu yok." [Süzgeçleri temizle]
- "Henüz veri yok." tek başına kullanılmaz; ne zaman geleceği yazılır: "Veri 1.2.0 sürümüyle gelmeye başlar."

### 3.13 Süzgeç çubuğu (analiz sayfaları)

Bütün analiz sayfalarında aynı çubuk, aynı sırayla:

```
[Tarih: Son 7 gün ▾]  [Platform: Tümü | iOS | Android]  [Sürüm: Tümü ▾]
```

- Gelir ve Hatalar'daki tarih formu, Genel bakış'taki platform anahtarı ve sürüm seçimi bu tek çubukta birleşir.
- Bir süzgeç sayfada geçerli değilse soluk görünür ve "Bu sayfada kullanılmaz" der. Kaybolmaz.
- Seçim çerezde saklanır (şimdiki `bb_os` gibi) ve bütün analiz sayfalarında geçerli olur.

### 3.14 Sayı, tarih, yüzde

- Yüzde: **%45** (Türkçe yazım). Ondalık yalnızca 10'un altında: %4,5.
- Binlik ayraç: **12.500** (nokta). Ondalık: virgül.
- Tarih: **17 Ara 2026**. Saatli: **17 Ara 2026, 14:05**. Bu yıl içindeyse yıl yazılmaz: **17 Ara, 14:05**.
- Göreli zaman (yalnız son 48 saat): **3 sa önce**, **dün 14:05**.
- Saat dilimi her yerde **İstanbul**. UTC'ye bağlı bir şey varsa (bulmaca günü) yanında küçük "(oyuncunun yerel günü)" yazar; "UTC" sözcüğü ekranda olmaz.
- Para: **$15,96** (dolar işareti önde, virgül ondalık).

### 3.15 Kısaltmalar

Ekranda İngilizce kısaltma kalmaz; gerekirse yanında Türkçe açıklama:

| Şimdiki | Yeni |
|---|---|
| DAU | Günlük oyuncu |
| ARPDAU | Oyuncu başına günlük gelir |
| eCPM | 1000 gösterim başına gelir |
| D1 / D7 | 1. gün dönen / 7. gün dönen |
| organik | Reklamsız gelen |
| olay | kayıt |

Ham ürün ve joker kodları ("coins.small", "crane") yerine Mağaza'daki Türkçe adlar kullanılır. Kod gerekirse satır detayında gri yazılır.

---

## 4. Her ekran için yeni düzen

Aşağıda her ekran için yeni yerleşim kısaca anlatılıyor. Çizimi olanlar [taslak dosyada](yenileme-taslak.html) var.

### 4.1 Bugün (Genel bakış) — taslakta var

```
BUGÜN                                           [süzgeç çubuğu]
┌ Dikkat (uyarı çekmecesindeki kırmızı/sarı uyarılar, en fazla 3) ────────┐
│ ! Kış Maratonu 2 gün sonra başlıyor ama 9/10 bölüm hazır   [Git →]     │
└──────────────────────────────────────────────────────────────────────┘
[Oyuncu, 24 sa] [Yeni oyuncu, 24 sa] [Kazanma oranı]  [Gelir, 24 sa]     ← 4 büyük kart
[Oyuncu, 7 gün] [Ort. oturum] [Ulaşılan en ileri bölüm] [Hata, 24 sa]    ← 4 küçük kart
Son 14 gün: oyuncu ve açılış (tek grafik, iki çizgi)
Geri dönüş (1. / 3. / 7. gün)
Platformlar
```

- Kartlar 11'den 8'e iner. Gelir ve hata kartları eklenir (iki sayfaya tıklanır bağlantı).
- "Kurulum gününe göre açılışlar" (eski yöntem) kalkar ya da "Gelişmiş" altına iner.
- Uyarı çekmecesindeki kırmızı ve sarı uyarılar burada da görünür. Zil kalır.

### 4.2 Oyuncular

- Süzgeçler iki sıra: **hızlı süzgeçler** (Son görülme, Şehir, Satın alma, Platform) her zaman açık; geri kalanı "Daha fazla süzgeç" altında.
- Tablo 7 sütun: Oyuncu · Bagaj Puanı · En ileri bölüm · Son görülme · Aktif gün · Satın alma · Platform. Diğerleri "Sütunlar" menüsünde.
- Telefonda kart listesi.
- **Oyuncu detayı** sekmeli: Özet (kartlar) · Bölümler · Hediyeler · Olaylar. Üstte iki düğme: **Hediye gönder** (ana) ve **⋯** menüsünde "Verisini sil" (tehlikeli, yazarak onay). Olay saatleri İstanbul saati; olay adları Türkçe.

### 4.3 Hediye gönder

- Sol: tek kart, satırlar: Oyuncu kimliği (metin, kopyala/yapıştır) · Jeton · Vinç · Ayırıcı · Rampa (sayı + birim, "Varsayılan 0 · en çok 100.000") · Oyuncuya not · Kendine not.
- Alt çubuk: "Oyuncu bir sonraki açılışta görür." + **Gönder**.
- Sağ: "Bilmen gerekenler". Apple kuralı numarası yerine düz cümle: "App Store dışında para alıp karşılığında hediye göndermek yasak."
- Alt: Gönderilenler tablosu; "İptal et" satır sonunda simge düğme, onaylı.
- Oyuncu detayından gelince kimlik dolu gelir (şimdiki gibi).

### 4.4 Veri silme

Şimdiki düzen iyi. Yalnızca:
- Tarih biçimi 3.14'e göre.
- Üstteki tek oyuncu silme, yazarak onaya geçer (oyuncu kimliğinin ilk 4 hanesi).

### 4.5 Şehirler — taslakta var

**Liste sekmesi**
- Üst: başlık + **+ Yeni şehir**.
- Altında, üç adım şeridi tek satırda: ① Üret → ② Yayınla → ③ Oyunculara aç. Her adımın altında kaç şehrin o adımda beklediği yazar ("2 şehir üretilmeyi bekliyor"). Tıklayınca tabloyu o duruma göre süzer.
- Tablo sütunları: Şehir (ad + kod) · Bölümler · Zorluk (tek rozet: "normal", "daha zor", "karışık") · Durum (sözlüğe göre rozet) · Ulaşan · Sıradaki adım (düğme).
- Zorluk ayrıntısı ("Acemi ×1 · Dikkatli ×0.8 …") satır üstüne gelince ya da şehir sayfasında görünür.
- Sayfa sonundaki istatistik kartları üste, başlığın altına çıkar: "Oyunculara açık son bölüm 150", "Plandaki son bölüm 220", "Bölüm yayını v1".

**Ayarlar sekmesi**
- Kart "Otomatik açma": Açık | Kapalı + açıklama. Açarken yazarak onay.
- Tehlikeli alan: "Açık bölüm sınırı" ve "Yeniden yapılandırma izni".

**Şehir sayfası**
- Adım düzeni kalır; adımlar katlanır kutu olur. Biten adım tek satır ("✓ 30 bölüm üretildi"), sıradaki adım açık.
- Üret adımında:
  - Zorluk satırı tam genişlik: Hakem bot · Zorluk ayarı · altında "Hakem botun kazanma hedefi" tek satır, rozetlerle.
  - "Her 10 bölüme ayrı ayar ver" bir **Açık | Kapalı**. Açıkken üstteki zorluk satırı gizlenir (soluk değil).
  - Uzunluk satırı en üste çıkar (önce kaç bölüm, sonra zorluk).
  - Alt çubuk: "Acemi ile bölüm başına birkaç saniye, Dikkatli ile yarım–iki dakika." + [Sadece kaydet] + [**Kaydet ve üret**].
- "Şehrin adı ve kodu" ile "Bölümler" katlanır kutu olarak kalır.
- "Şehri plandan sil" tehlikeli alanda, yazarak onay (şehir adı).

### 4.6 Yayınlar

- Üst: "Yayına hazır N taslak" kartı + **Yayınla** düğmesi (yazı kısa). İsteğe bağlı yeniden yapılandırma taslakları düğmenin altında onay kutusuyla, açıklamalı.
- Taslaklar tablosu: Bölüm · Değişiklik · Zorluk · Hakem sonucu · Not · Zaman · simge "Sil" (geri alınabilir → toast'ta Geri al).
- Yayın geçmişi: "dönülemez" nedeni satır içinde gri yazı, fareye bağlı değil.
- "Yayındaki bölümler" rozet bulutu kalkar; yerine tek satır: "1–150 arası 120 bölüm düzenlenmiş hali oyunda." [Listeyi göster].
- "Taslak yükle" sayfa sonunda "Gelişmiş" katlanır kutusuna iner; dosya adı yazılmaz.
- Tehlikeli alan: "Tüm yayınları durdur" (onay penceresi).

### 4.7 Bölüm sayfası

- Üst: Bölüm N · Şehir adı, rozetler (oyunda / hazır / kilitli), ‹ önceki / sonraki ›.
- İki sütun kalır: **Oyundaki hali** | **Taslak**. Taslak yoksa sağ sütun boş durum: "Taslak yok. Aşağıdan yeni düzen üretebilirsin."
- Alttaki formlar sekme olur: **Yeni düzen üret** · **Küçük ayar** · **Uygulamadaki haline dön**. Her sekmenin başında tek cümle: ne değişir, ne değişmez.
- Kilitli bölümde sekmeler yerine gri kutu: "Bu bölüm oyuncularda açık; değiştirilemez." + "Acil düzeltme" (kırmızı, gerekçe zorunlu).

### 4.8 Bölüm sağlığı

- Üstte üç kart: "Hedef dışı bölüm" (kırmızı sayı), "En çok bırakılan bölüm", "Ortalama ilk deneme kazanma".
- Tablo 7 sütun: Bölüm · Zorluk · Ulaşan · İlk denemede kazanma · Bırakma · Kazanana kadar deneme · Durum (rozet: "hedefte" / "çok zor" / "çok kolay").
- Süzgeç: "Yalnızca hedef dışı".

### 4.9 Zorluk haritası

- Başta tek cümle: "Her 10 bölümün ne kadar zor olduğu. Çubuk ne kadar yüksekse o kadar zor."
- Grafik başta kalır.
- "Sert geçişler" kırmızı uyarı kutusuna döner: "New York 61–70 → 71–80 arasında zorluk birden 4 basamak düşüyor." [Ayarla].
- Şehir tablosunda çipler yerine her şehir için küçük çubuk dizisi.
- "Basamak cetveli" "Gelişmiş" altına iner.

### 4.10 Botlar

- Sayfa adı aynı, Bölümler grubunun **sonuna** iner (başvuru sayfası).
- Her bot için kart: Ad (Acemi / Dikkatli / Usta), tek cümle tanım, üç küçük kart. Referans tablo kart içinde katlanır.
- "Nasıl okunur" → "Bilmen gerekenler".

### 4.11 Kartpostallar

- Üstte iki kart (Açık 30 / 300 · Bölüm yayını v1) ve tek eylem: **Kartpostal aç…** → pencere: "Kaçıncı kartpostala kadar açılsın?" + yazarak onay.
- Kart ızgarası: her kartta yalnız ad ve rozet. "Buraya kadar aç" kart üstüne gelince çıkar (300 sarı düğme kalkar).

### 4.12 Günün bulmacası — taslakta var

**Takvim sekmesi**
- Ay takvimi kalır. Hücre yazısı sadeleşir: gün numarası + **tek rozet** (hazır / sırada / oyunda / boş / hedef dışı). Geçmiş günlerde rozet yerine "%40 çözdü".
- Zorluk bilgisi ("Normal · B3 ×1 · 250") hücrede değil, güne tıklayınca açılan yan panelde.
- Açıklama satırı kalkar; rozet renkleri kendini açıklar, altında küçük lejant.
- Gün paneli: başlık "17 Aralık, Perşembe" + rozet · Önizle · Zorluk ve hakem · Başlık (11 dil) · [Yalnızca başlığı kaydet] [Yeniden üret].

**Üretim listesi sekmesi**
- Tablo satırları tam genişlik; telefonda kart. Düğmeler normal harf: "Son satırı kopyala", "+ Satır ekle", "Listeyi gönder".
- Üstte tek cümle: "Bulmacalar 24 Aralık'a kadar hazır. Liste 8 gün sonra biter; sonrasını otomatik ayar üretir."

**Ayarlar sekmesi** (Seri sayfasından taşınan + otomatik ayar)
- Kart "Günün bulmacası": Durum · Ödül (jeton) · Yardımsız çözünce (×1–×3) · Açıldığı bölüm (bölüm) · Yeni bulmaca saati.
- Kart "Otomatik üretim": Durum · Zorluk · Hakem bot · Zorluk ayarı · Bölüm numarası.
- Tek Kaydet çubuğu.

**Özet sekmesi**
- "Son 7 gün" kartları. "0 (0 reklamla 2 kat)" yerine iki ayrı kart: "Ödül alan 0" · "Reklamla 2 katı alan 0".

### 4.13 Günlük seri — taslakta var

Sayfa dört kart, tek Kaydet çubuğu:

1. **Günlük seri**: Seri özelliği (Açık | Kapalı).
2. **Günlük ödül**: 7 günlük şerit. Her gün küçük bir kutu: üstte "1. gün", ortada ödül türü simgesi ve seçimi, altta miktar + birim. Masaüstünde 7 kutu yan yana; telefonda yatay kayar. 7. gün kutusu sandık simgesiyle, sandık kartına bağlantı. Altında: "Sandığı reklamla 2 katı al" (Açık | Kapalı).
3. **7. gün sandığı**: Formül yerine düz cümle: "Oyuncu 1. hafta bronz, 2. hafta gümüş, 3. haftadan sonra hep altın sandık alır." Tablo: Kademe · Hangi haftadan itibaren · Jeton · Vinç · Ayırıcı · Rampa (birim başlıkta: "Jeton (adet)").
4. **Seriyi kurtarma**: Kurtarma fiyatı (jeton) · Jetonla kurtarma · Reklamla kurtarma. Üstte tek cümle: "Oyuncu yalnızca 1 gün kaçırınca çıkar."
5. **Kişisel rekorlar**: Açıldığı bölüm (bölüm).

Kaydet çubuğunda "Varsayılana dön" ikincil düğme. Son 7 gün kartları Günün bulmacası → Özet'e taşınır.

### 4.14 Meydan okuma

- Form satırları kalır. Değişiklik:
  - "Bölüm" → sayı + birim "bölüm", "1–30 arası".
  - "Açılış bölümü" → birim "bölüm", açıklama: "Bu bölümü geçmiş oyuncular görür."
  - "Ödül" → birim "jeton", açıklama: "Paketi bitirene ek ödül."
- Paketler tablosu üste çıkar (önce ne var, sonra yeni). "+ Yeni paket" başlıkta. Form katlanır kutuda ya da ayrı görünümde (`?new=1`).
- Hazır olmayan paket satırında kırmızı rozet: "9/10 hazır" + [Eksikleri üret].

### 4.15 Duyurular

- Üstte tablo, "+ Yeni duyuru" başlıkta. Tabloda "Oyunda" sütunu küçük Açık | Kapalı. Açarken: "Bu duyuru açılınca 'X' duyurusu kapanacak." onayı.
- Form: Sol metinler, sağda telefon önizlemesi (iyi, kalır). "Yayında" onay kutusu yerine kartın en üstünde **Durum: Açık | Kapalı**.
- "En düşük / en yüksek sürüm" yan yana tek satır: "Hangi sürümler görsün: [1.1.0] – [boş = hepsi]".

### 4.16 Bildirimler

- Her bildirim türü ayrı kart (Günlük hediye, Seni özledik, Günün bulmacası, Seri hatırlatması): Durum · Saat · ayrıntılar · "Metinler (11 dil)".
- "Günler" serbest metin yerine **gün seçici**: 1–14 arası küçük düğmeler, en fazla 3 seçilir.
- "En az seri" → birim "gün".
- `{n}` yerine: "Metinde **5** yazan yere oyuncunun serisi gelir."
- "Önerim" → "Bilmen gerekenler".

### 4.17 Mağaza — taslakta var

**Ürünler sekmesi**
- Üstte süzgeç çubuğu: Tür [Tümü | Tema | Sürüş izi | Dokunuş | Kutlama] · Durum [Tümü | Satışta | Satışta değil | Yeni] · Ara.
- Ürünler türe göre gruplanır; her grubun başlığı ve sayısı ("Temalar · 22").
- Tablo 6 sütun: Ürün (ad + rozetler) · Satışta (küçük Açık | Kapalı) · Fiyat (jeton) · Yeni (Açık | Kapalı) · Satın alan · Harcanan jeton. "Ücretsiz alan" ve "Kullanan" satır detayında.
- Kampanyadaki ürünün fiyatı satır içinde: ~~2000~~ **1500**, yeşil rozet "kampanya".
- Tek Kaydet çubuğu: "3 ürün değişti" + Kaydet.
- Telefonda kart listesi: ad, fiyat, iki anahtar.

**Keşif sekmesi**
- Her özellik bir ayar satırı: Vitrin · Hediye tema · Bir bölüm dene · Hatırlatma · Yeni noktası.
- Sayıların birimi: "Kaç günde bir" → gün; "En düşük bölüm" → bölüm; "Etiket günü" → gün.

**Kampanyalar sekmesi**
- Önce tablo (Kampanya · Durum · Tarih · Ürün sayısı · Sil), sonra "+ Yeni kampanya".
- Yeni kampanya formunda 60 ürün kutusu yerine: "Ürün ekle" seçici → seçilen ürünler satır olur: Ürün · Normal fiyat · Kampanya fiyatı · [Ücretsiz] onay kutusu. "Boş = kampanyada değil" kuralı ortadan kalkar.

### 4.18 Reklamlar — taslakta var

- Sol sütunda **tek form**, üç kart:
  1. Geçiş reklamı: Durum · İlk reklam bölümü · Kaç galibiyette bir · En az aralık.
  2. Reklamla devam (1.2+): İlk bölüm · Bir denemede en fazla.
  3. Zorlanan oyuncuya yardım (Yardım paketi): Durum · Kaçıncı denemede.
- Her satırın altında "Varsayılan · sınır".
- Tek Kaydet çubuğu + "Varsayılana dön".
- Sağ sütun kalır: Şu an oyunda · Önizleme · Bilmen gerekenler.

### 4.19 Gelir

- Süzgeç çubuğu (3.13).
- Özet sekmesi: 4 kart (Reklam geliri · Satın alma · Günlük oyuncu · Oyuncu başına günlük gelir) + günlük çubuk grafik (platform renkli).
- Kaynak sekmesi: Apple Search Ads kimlikleri yerine kampanya adı (biliniyorsa); bilinmiyorsa "Kampanya 1734…" gri.
- Satın almalar ve Reklam ağları sekmeleri.

### 4.20 Huniler, Oturumlar, Ekonomi, Hatalar

- Hepsinde süzgeç çubuğu.
- Ham kodlar Türkçe ada çevrilir (mağaza adımları: "Mağaza açıldı → Satın almaya bastı → Satın aldı / Vazgeçti / Hata").
- Huniler: "İlk 30 bölüme ulaşma" tablosu grafiğin altında katlanır kutuya iner.
- Ekonomi: "Satın alma yeri" Gelir'e taşınır.
- Hatalar: hata satırına tıklayınca tam metin açılır.

### 4.21 Sürüm kontrolü

- Sürüm kutuları birim kutusu değil, düz metin kutusu (ör. "1.1.0").
- "Zorunlu güncelleme" satırı tehlikeli alan görünümünde; kaydederken yazarak onay (sürüm numarası).

---

## 5. Öncelik sırası

Her adım ayrı ayrı yayına alınabilir; bir sonrakini beklemez.

| Sıra | İş | Neden önce | Yaklaşık boyut |
|---|---|---|---|
| **1** | **Bildirim (toast) üç renk + `kind=`** ve hata sonrası değerleri geri getirme (3.7) | Hata gözden kaçıyor; yazılanlar kayboluyor. En çok can sıkan sorun. | Küçük (ui.js + her sayfada `kind` ekleme) |
| **2** | **Onaysız tehlikeli işlemler** (3.11): Tüm yayınları durdur, uygulamadaki hale dön, taslak sil, kartpostal aç, duyuruyu oyuna al | Yanlışlıkla geri alınamaz iş yapılabilir. | Küçük |
| **3** | **Düğme ve birim temizliği**: büyük harfli düğmeler, "Sadce", eksik birimler, "'dan sonra", sayı kutuları `type=number`, "Sırala"→"Ayırıcı", "süper"→"çok zor", yüzde ve tarih biçimi | Hızlı, her sayfayı toparlar. | Küçük–orta |
| **4** | **Menü yeniden gruplama** + telefon alt çubuğu + sayfa başlıkları (2.1, 2.2, 2.5) | Kullanıcının ilk gördüğü şey. Adresler değişmediği için risksiz. | Küçük |
| **5** | **Kaydet çubuğu** (3.6): tek form, yapışık çubuk, "N değişiklik", çıkış uyarısı. Önce Reklamlar ve Günlük seri. | Çoklu Kaydet karmaşası. | Orta |
| **6** | **Sekmeler** + ayar taşıma (2.3, 2.4): Günün bulmacası, Mağaza, Şehirler | Uzun sayfalar bölünür. | Orta |
| **7** | **Mağaza ürün tablosu** gruplama + süzgeç + kampanya ürün seçici (4.17) | En kalabalık ekran. | Orta–büyük |
| **8** | **Günlük seri** yeni düzeni (4.13) | Görsel olarak en dağınık ayar sayfası. | Orta |
| **9** | **Tablo kuralı** (3.8): 7 sütun, telefonda kart listesi. Oyuncular, Bölüm sağlığı, Mağaza. | Telefonda kullanılamayan sayfalar. | Orta–büyük |
| **10** | **Sözlük** (2.6) ve iç dil temizliği: bot adları, "yayında"/"oyunda", kısaltmalar, ham kodlar | Kullanıcı kararı gerekiyor (bölüm 6). | Orta |
| **11** | **Süzgeç çubuğu** birleştirme (3.13) | Analiz sayfaları. | Orta |
| **12** | Bugün sayfası, Şehir sayfası adımları, Bölüm sayfası sekmeleri, Zorluk haritası, Kartpostallar | Kalan ekranlar. | Orta |

**İlk teslim önerisi:** 1 + 2 + 3 + 4 birlikte. Hepsi küçük ve paneli hemen "derli toplu" gösterir.

---

## 6. Kullanıcının karar vermesi gerekenler

Tasarım bunları kendi başına karara bağlamadı:

1. **Bot adları.** Ekranda "Bakış 0 / Bakış 3 / Hesap 10" ve "B0 / B3 / H10" kısaltmaları var. Öneri: **Acemi / Dikkatli / Usta**. Seçenekler:
   - a) Öneriyi kullan.
   - b) Şimdiki adları koru, yalnızca kısaltmayı kaldır.
   - c) Başka ad.
2. **Yardım paketi yeri.** Öneri: Reklamlar sayfasında, ayrı kartta, adı "Zorlanan oyuncuya yardım". Alternatif: Günlük seri sayfasına ya da yeni bir "Oyun yardımları" sayfasına taşı.
3. **"Yayında" sözcüğü.** Öneri: oyuncuların gördüğü her şey **oyunda**; sunucuda bekleyen bölüm ve şehir **hazır**. Bu, şehir ve yayın sayfalarında alışılmış sözcüğü değiştirir.
4. **Menü grupları.** 2.1'deki yedi grup (Bugün, Oyuncular, Bölümler, Etkinlikler, Para, Analiz, Sistem). "Para" yerine "Gelir" ya da "Mağaza ve reklam" da olabilir.
5. **Telefon alt çubuğu.** Öneri: Bugün · Oyuncular · Şehirler · Bulmaca · Menü. Kullanıcı en çok neyi açıyorsa o olmalı.

---

## Ek: Uygulayan için notlar

- **Bileşen yardımcıları** `ui.js` içine: `settingRow({label, help, def, min, max, control})`, `numField({name, value, unit, min, max, step})`, `toggle({name, on})`, `saveBar({note, resetHref})`, `badge(kind, text)`, `empty({title, why, action})`, `dangerZone(children)`, `tabs(items, active)`, `filterBar(opts)`, `fmt.pct / fmt.date / fmt.dateTime / fmt.num`.
- **Toast:** `page()` şimdiki flash yerine `?msg` + `?kind` okur. `kind` yoksa eski davranış (sarı) sürer; sayfalar tek tek geçirilir.
- **Onay penceresi:** `data-confirm="metin"` ve `data-confirm-type="yazı"` + `data-confirm-word="SİL"` niteliklerini okuyan tek bir küçük betik. Şimdiki `confirm()` çağrıları buna çevrilir.
- **Kaydet çubuğu:** formdaki alanların ilk değerini saklayan, `input` olayında farkı sayan küçük betik. `beforeunload` yalnızca fark varken.
- **Sekmeler:** sunucu tarafında `?tab=` okunur; bütün formlar gizli `tab` alanı taşır ki kaydettikten sonra aynı sekmeye dönülsün.
- **Taşınan ayarlar** aynı alan adlarıyla aynı uç noktaya gönderilir. Yalnızca form başka sayfada çizilir. Örneğin bulmaca ayarları `/daily?tab=ayarlar` sayfasında çizilir ama şimdiki seri kaydetme adresine gider. Kaydedilen JSON değişmez.
- **Telefonda tablo → kart:** CSS ile `@media (max-width:720px)` altında `td::before{content:attr(data-label)}` yöntemi; `table()` her hücreye `data-label` ekler.
