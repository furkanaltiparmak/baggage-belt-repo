# Tug & Tag · uygulama planı (kod)

*Kayıt: 1.3.0 (Tug & Tag) uygulama planı; 1.3.0'da uygulandı. Sonradan değişenler için koda ve `docs/README.md`'deki güncel belgelere bak.*

Kaynak tasarım: tuval `571121ab-784e-425c-a69e-7e0d37130aff`. İlgili bölümler: "Tug & Tag · yeni tasarım", "cihaz boyutları", "Kozmetikler" ve "Örtülü araç". Kullanıcı hepsini onayladı (2026-12-20/21).
Taban dal: `gorev/tug-tag`. Bu dal `gorev/yumusak-gorunum` üstüne kuruldu; o dalda canlı renkler, sembolsüz araçlar, çerçevesiz tahta, tek joker baloncuğu ve animasyonlar var.
Hedef sürüm: 1.3.0. Push, yayın ve canlı deploy kullanıcının onayı olmadan yapılmaz.

## Değişmeyen kural

Yalnızca aşağıda sayılan ekranlar yeni ya da değişik. Geri kalan her ekran ve pencere türü bugünkü uygulamadaki gibi kalır:
- ayarlar, mağaza ve günlük ödül bottom sheet olarak açılır;
- kazanma ve biten kartpostal tam ekran an olarak açılır;
- joker teklifi popover olarak açılır;
- çıkış ve sıfırlama onayları ortada açılır.

Rekorlarım ekranı, Sırala jokeri ve meydan okuma olduğu gibi kalır. Yeni ekranlar bu kurallara uydurulur; kurallar yeni ekranlara göre değiştirilmez.

## 1. Ad, logo, metin

- Görünen her yerde ad **Tug & Tag**: logo, hediye ve paylaşım metinleri, uygulamanın görünen adı. Bundle id değişmez. Mağaza adının değişmesi ayrı iştir ve kullanıcıya sorulur.
- Logo etiketli: kalın "TUG" ve sarı valiz etiketinin içinde "& TAG". Tuvaldeki tasarım dili panosuna bakın.
- Metinler: tuvaldeki **Metinler** panosu. Toplam 54 satır, örtülü araç satırları da dahil. Önemli kurallar:
  - "şehir" yerine **Durak**;
  - "seviye" yerine Bölüm;
  - "araba" yerine araç;
  - "güçlendirici" yerine joker;
  - Sırala jokeri tek adla "Sırala";
  - +1 Rampa;
  - valiz;
  - ana düğmede "Oyna".
- 11 dilin hepsi aynı sadeleştirmeyle güncellenir (`src/ui/locales/*`). cjk testi geçmeli.

## 2. Yeni ekranlar

- **Ana sayfa:**
  - Kalkış tablosu kalkar.
  - Durak adı ve ilerleme çubuğu, örneğin "Paris · Durak 2".
  - Ortada bulunulan durağın **kartpostalı**:
    - açılmış parçalar tam renkli;
    - açılmamış parçalar soluk ama resim okunur;
    - sıradaki parça, yıldız yetiyorsa parlar ve "N ★ ile aç" der, dokununca açılır;
    - yıldız yetmiyorsa yalnızca "N ★" yazar.
  - Günün bulmacası ve meydan okuma alt alta, tam genişlikte ince satırlar halinde durumlarıyla. Ardından "Oyna" gelir.
  - Ana sayfada kartpostal kutusu yok.
  - Oturumda en fazla 1 açılır pencere.
- **Bölümler (V2):**
  - Tek yol; dalgalı yolda yuvarlak bölümler ve yıldızlar.
  - Durak başlıkları yuvarlak köşeli panel olarak çizilir.
  - Bulunulan durak açık gelir, geçilmiş duraklar kapalı gelir.
  - Başlığa dokununca durak açılır ya da kapanır. Kilitli durağa dokununca açılmaz, hafifçe sallanır.
  - Sıradaki durak kilitli görünür; ondan ötesi hiç görünmez.
  - Biten durağın etiketi başlıkta durur.
  - Bölüme dokununca bugünkü alt sayfa açılır.
- **Çantalar** (Kartpostal sekmesinin yerine geçer):
  - Her durağın bir çantası var. Çantanın üstünde etiket durur; etiket o durağın büyük kalkışı geçilince kazanılır. Altında 5 parçalı kartpostal durur; parçalar yıldızla açılır.
  - Etiket ile kartpostal **çakışmaz**. Her ekranda aynı çanta bileşeni kullanılır.
  - Kartpostal açıklığı: geçilen, bulunulan ve sıradaki durak açık. Ötesi adsız ve görselsiz kapalı çanta.
  - Sıra serbest: kartpostal etiketten önce bitebilir. Bu durumda "X'i bitirince tamamlanır" yazar.
  - İkisi de tamamlanınca çanta tamamlanır ve **yalnızca jeton** verir. Miktar panelden gelir. Kozmetik ödülü yok.
  - Ekranlar:
    - raf;
    - çanta detayı;
    - parça açma (çantanın üstünde pop);
    - etiket bekliyor;
    - çanta tamamlandı (tam ekran an).
- **Büyük kalkış sonu:** Kazanma ekranının düzenini kullanır. Etiket dönerek düşer ve çantadaki yerine oturur. Altta "Devam" düğmesi ve "Çantaya git" bağlantısı var.
- **Kaybetme halleri:** "Hamle kalmadı", "Rampalar doldu" ve "Garaj tıkandı" **kapat düğmesiz bottom sheet** olarak açılır. Düğmeler bugünküyle aynı. Tahtadaki sorunlu yer görünür kalır; sheet onu kapatıyorsa tahta yukarı kayar.
- **Normal kazanma ekranı:** Değişmez, çünkü mağazadaki kutlamalar bu ekranda oynar.
- **Kazanınca hediye:** Tema ya da kozmetik hediyesi **tamamen kalkar**.

## 3. Oyun

- Görünüm `gorev/yumusak-gorunum` dalındaki son hal. Koyu lacivert zemin ve sarı vurgu kalır.
- **Örtülü araç** (sisli aracın yerine geçer):
  - Mekanik aynı: yön ve renk gizli, önü açılınca görünür.
  - Görünüm sıcak kanvas renginde, simetrik bir branda. İki ip var; teker, far ve rozet görünmez.
  - Açılma hareketi:
    - ipler kopar (0–120 ms);
    - branda sağ üste döne döne uçar (120–420 ms);
    - branda solar, araç ortaya çıkar, "Örtü açıldı!" balonu çıkar.
  - Hareket azaltma açıksa branda yalnızca solar.
  - Renk körü sembolü açıldıktan sonra görünür.
  - Metin anahtarları: `newCover`, `openCover`.
- Gizli "?" araç olduğu gibi kalır.

## 4. Temalar kalkar, kozmetikler gelir

- **Bütün temalar koddan kalkar.** Herkes tek zemini görür: Gece Apronu'nun son hali.
  - `decor.ts`, `decor2.ts`, `decorArt*.ts`, `kz/` (oyun ve arayüz) ve tema paletleri kaldırılır.
  - Tema sahipliği `save` içinden temizlenir. Eski kayıtlar sorunsuz açılmalı (göç).
  - Mağaza görselleri `src/ui/shop/*.jpg` silinir.
- **Efektler kalır:** iz, dokunma ve kazanma kutlamaları.
- **Yeni kozmetikler:** Hepsi mağazadan **jetonla** alınır, fiyatlar **panelden** gelir.
  - **Araç kılıkları (7):** eski model, oyuncak, retro minibüs, altın VIP, kargo kamyoneti, yarış arabası, arazi aracı.
    - Renk ve far yönü her zaman okunur kalır.
    - Bütün araç türlerinde çalışır: mini, normal, minibüs, uzun, tren, çapraz, gizli, kilitli, döner tabla, örtülü.
    - Yüz ya da göz yok.
  - **Valiz desenleri (6):** deri, ekose, çıkartmalı, metal, hasır, puantiye. Desende yalnızca valizin kendi renginin tonları ve krem kullanılır.
  - **Bant ve rampa (5):** kauçuk, ahşap, makaralı, ray, neon. Bandın üstüne bir şey binmez.
  - **Setler (4):**
    - Retro: eski model, deri, ahşap;
    - Kargo: kargo kamyoneti, metal, makaralı;
    - Oyuncak: oyuncak araba, puantiye, kauçuk;
    - Gece yarışı: yarış arabası, çıkartmalı, neon.
    - Set, içindeki parçaların toplamından ucuzdur.
  - **Mağaza:** "Temalar" sekmesinin yerine "Görünüm" gelir. İçinde Setler, Araç, Valiz ve Bant var. Kartlarda durum yazar: Kullanılıyor, Kullan ya da X jeton. Ürün penceresinde canlı önizleme ve "Bir bölümde dene" bulunur.
  - Doku üretimi: her kılık için bir kez üretilir, `bake` yaklaşımıyla. Performans bütçesi korunmalı.

## 5. Cihazlar

- **Yalnızca dikey**, telefon ve tablet dahil.
  - iOS: `UISupportedInterfaceOrientations` yalnızca dikey. iPad'de Apple'ın yeniden boyutlanabilir pencere yönelimi var; bu yüzden yatay ya da farklı bir pencere boyutu gelirse dikey düzen ortada, bozulmadan görünmeli. Bu yedek çözüm şart.
  - Android: `screenOrientation=portrait` ve `android:appCategory="game"`. Android 16'da büyük ekranlarda yön kısıtı yok sayılıyor, oyun kategorisi bu kuralın dışında. Bu bilgi kodlarken güncel belgelerle doğrulanacak.
- **Telefonlar:** onaylı 390×844 tasarımı. iPhone SE (375×667) için kısa ekran kuralı var, oyun tahtası kalan yüksekliğe sığar. Android 360, 412, 20:9 (kamera deliği ve 3 tuşlu çubuk) ve güvenli alanlar.
- **Katlanabilir iç ekran (yaklaşık 673×841):** tuvaldeki kural geçerli. Çantalar 4 sütun; joker düğmesi tahtanın yanına geçer.
- **Tablet (dikey):** **oranlı büyüme**. Taban birim `ekran genişliği / 600`; telefonda bu oran `genişlik / 390`.
  - Yazı, düğme, ikon, dokunma alanı ve boşluklar bu birimle çarpılır.
  - Sütun sınırı yok.
  - Alt menü ve bottom sheet korunur.
  - Oyun düzeni aynı kalır, bant, rampalar ve garaj tek ölçekte büyür.
  - Bugünkü `GameScene.layout` yüksekliğe bağlı. Yeni düzen genişliğe bağlı; tuvaldeki cihaz notlarına bakın.

## 6. Panel ve sunucu

- Panel mağaza kataloğu:
  - temalar kalkar;
  - kozmetik ürünleri (tek tek ve setler) fiyatlarıyla eklenir;
  - efektler kalır.
- Panel ayarı: çanta tamamlama jeton ödülü.
- **Tema iadesi:** 6 oyuncu, 7 alım, 14.500 jeton. Liste yerel dosyada: `/Users/codex/bagaj-yedek/tema-iade-20261221.md`. Paylaşılmaz.
  - "Hediye gönder" ile toplu gönderilir, 1.3.0 yayınlanınca ve **kullanıcının onayıyla**.
  - Hediye olarak tema alanlara bir şey verilmez.

## 7. Test

- `npx tsc --noEmit`, `npm test`, `FULL=1 npm test`.
- Tarayıcıda 390×844 ve diğer boyutlarda her yeni ekran.
- **Simülatör:** iPhone SE, standart iPhone, büyük iPhone, iPad mini, iPad ve büyük iPad (hepsi dikey). Android emülatörü: 360, 412, katlanabilir ve tablet.
- **Performans:**
  - fps (60/90/120 Hz);
  - ilk açılış süresi;
  - bellek;
  - doku sayısı ve boyutu;
  - paket boyutu (temaların kalkmasıyla küçülmeli).
  - Ölçümler eski sürümle (1.2.0) karşılaştırılır.
