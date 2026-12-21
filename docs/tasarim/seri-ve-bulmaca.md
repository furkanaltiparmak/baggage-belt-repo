# Uygulama notu: günlük seri, günün bulmacası, kişisel rekorlar (1.2.0) — SON

*Kayıt: 1.2.0 tasarım notu, uygulandı. Panel ↔ oyun sözleşmesi `docs/panel/seri-ve-bulmaca.md`. Koddaki yorumlar bu belgenin bölümlerine gönderme yapar.*

Tasarım kesinleşti; açık tasarım kararı yok. Uygulama [Ortak] geliştiriciye.

- Tasarım dosyası: "Baggage Belt yeni tasarım" (artifact 571121ab-784e-425c-a69e-7e0d37130aff, https://claude.ai/artifact/Bkah5WEDSJL7A4aacHjvwY), sürüm 1797351229-9e12.
- Yer: en alttaki "1.2.0 · Günlük seri, günün bulmacası, kişisel rekorlar" bölümü (7 satır, 21 artboard).
- Dosyadaki teal yapışkan not bu notun kısa halidir.

## 1. Seçilen artboard'lar (uygulanacak olanların tamamı)
### Günlük seri
- **SeriHomeA**: hediye düğmesi sayıyı taşır. Ana ekranda balon yok.
  - Bilet alınmadıysa kırmızı nokta.
  - Seri 0 iken yalnız hediye ikonu.
- **SeriSheetA**: günlük ödül alt sayfası, seri sürerken. Sırasıyla:
  - üst satır "5 GÜNDÜR ÜST ÜSTE KAZANDIN"
  - 6 bilet ve 7. gün sandığı
  - "Yarın 6. gün: ayırıcı."
  - al düğmesi
- **SeriSheetBos**: aynı sayfa, seri yokken (ilk gün / ilk giriş). Üst satır "BUGÜN HENÜZ KAZANMADIN"; 1. gün bileti alınabilir.
- **SeriSandik**: 7. gün sandığı, tam ekran an. Örnek 21. gün, altın.
- **SeriOdul**: sandık kademeleri; büyür ama altından sonra büyümez.
- **KurtarB**: kurtarma alt sayfası.

### Günün bulmacası
- **BulGirisA**: kalkış panosunun en üstünde sabit mor satır: "GÜNÜN BULMACASI · HAZIR".
- **BulGirisBitti**: aynı satır çözülmüş halde, kelime yok:
  - tik
  - üç yıldız
  - "YARIN" + split-flap geri sayım (09:42)
- **BulEkranA**: alttan biniş kartı sayfası:
  - tarih ve kapı
  - zorluk, valiz, "Herkese aynı", ödül, yardımsız ×2
  - "Bu hafta" şeridi
  - BAŞLA
- **BulOyun**: oyun ekranı; tek fark sarı tarih rozeti (ARA 15). Bilgi kutusu yok.
- **BulKazan**: kazanma ekranı:
  - ÇÖZÜLDÜ damgası (sarı)
  - jeton ve yıldız karoları
  - "Seriye sayıldı · 6. gün"
  - yarına geri sayım
  - ANA EKRAN / PAYLAŞ
- **BulKaybetA**: kaybetme; sınırsız deneme.

### Kural şeması
- **Iliski**: seri kuralının şeması (geliştirici için referans; oyunda ekran değil).

### Panel
- **BulPanel**:
  - takvim
  - gün formu: zorluk + hakem bot + çarpan
  - toplu doldurma
- **BulAyar**: "Seri ve bulmaca ayarları", yeni özelliklerin bütün sayıları.

### Kişisel rekorlar
- **RekorGiris**: ana ekrandaki yıldız düğmesi rekorları açar.
  - Bugün Bölümler'i açıyor; Bölümler zaten alt sekmede.
  - Düğmede yıldız sayısı + kupa ikonu; yeni rekorda kırmızı nokta.
  - Balon yok.
- **RekorKart**: "REKORLARIM" ekranı (yön C, sade kartlar).
- **RekorAday**: kesin rekor listesi ve veri kaynakları (referans).
- **RekorAnA**: kazanma ekranında "YENİ REKOR!" satırı.
- **PaylasBulmaca**: günün bulmacası paylaşım kartı; renk kareleri + metin.

### İleride (1.2.0'a girmez)
- **RekorRozet**: rozetler, taslak.

Dosyada başka eski panolar da var (Home, Game, Postcards…). Onlar bu işe ait değil.

## 2. Kurallar
### Seri
- O gün en az **1 bölüm kazanmak** gerekir: normal bölüm ya da günün bulmacası.
- Kaybedilen bölüm ve yeniden deneme sayılmaz.

### Günlük ödül bileti
- Her gün alınır; kazanmak gerekmez, seriden bağımsızdır.
- Hangi günün bileti olduğu seriden gelir: seri 0 ise 1. gün.
- 1–6. günler sabit biletler, 7. gün sandık.

### Sandık kademesi
- Seri haftası `floor((n-1)/7)` ile hesaplanır. Bronz → gümüş → altın.
- Altına ulaşınca hep altın: büyümez, katlanmaz.
- Hangi haftanın hangi kademe olduğu panelden gelir.

### Kaçırma
- **Tam 1 gün** kaçırılınca ertesi açılışta kurtarma sayfası çıkar. Kurtarma yalnızca o gün geçerli. Seçenekler:
  - reklam
  - jeton
  - "Baştan başla"
- **2 ya da daha çok gün** kaçırılınca sayfa çıkmaz; seri 0'a, sandık bronza döner.
- Jetonla ve reklamla kurtarma panelden ayrı ayrı açılıp kapanır:
  - Biri kapalıysa sayfada yalnız diğer düğme kalır.
  - İkisi de kapalıysa sayfa çıkmaz, seri sıfırlanır.

### Gün sınırı
- Cihazın yerel gece yarısı.
- Yeni bulmaca saati de panelden; varsayılan 00:00, yerel saat.

### Günün bulmacası
- 10. bölümden sonra açılır.
- Herkese aynı bulmaca. Sınırsız deneme; yardım alınırsa yalnız yıldız düşer.
- Yardımsız çözülürse ödül çarpanla çarpılır (varsayılan ×2).
- Seviye, şehir, kartpostal ve yıldız toplamına dokunmaz; seriye sayılır.

### Rekorlar
- Sıralama tablosu yok, süre rekoru yok.
- Yeni rekor kazanma ekranında satır olarak çıkar.
- Birden çok rekor kırılırsa en önemlisi gösterilir; sıra: üst üste kazanma, seri, bulmaca.

## 3. Hepsi panelden
Yeni özelliklerde **oyunda sabit değer yok**. Panel ulaşılamazsa yalnızca varsayılanlar kullanılır (aşağıdaki değerler = BulAyar'daki ilk değerler). Değişiklik oyuncuya bir sonraki açılışta ulaşır.

### Günlük ödül biletleri
Her gün için tür (jeton / vinç / ayırıcı / rampa) ve miktar.

| Gün | Ödül |
|---|---|
| 1 | 30 jeton |
| 2 | 40 jeton |
| 3 | 60 jeton |
| 4 | 1 vinç |
| 5 | 80 jeton |
| 6 | 1 ayırıcı |

### Reklamla 2 katı
- Bileti reklamla 2 katı al: açık.
- Sandığı reklamla 2 katı al: açık.

### 7. gün sandığı
Her kademe için hangi hafta, jeton, vinç, ayırıcı, rampa:

| Kademe | Hafta | Jeton | Vinç | Ayırıcı | Rampa |
|---|---|---|---|---|---|
| Bronz | 1. hafta | 150 | 1 | 0 | 0 |
| Gümüş | 2. hafta | 250 | 1 | 1 | 0 |
| Altın | 3. hafta ve sonrası | 400 | 1 | 1 | 1 |

### Seriyi kurtarma
- Fiyat: **400 jeton**.
- Jetonla kurtarma: açık.
- Reklamla kurtarma: açık.
- Kurtarma yalnız 1 gün kaçırınca çıkar.

### Günün bulmacası
- Ödül: **200 jeton**.
- Yardımsız çarpanı: **×2** (kazanınca +400).
- Açıldığı bölüm: **10**.
- Yeni bulmaca saati: 00:00.
- Günün bulmacası: açık/kapalı (varsayılan açık).

### Bulmaca üretimi (her gün için)
- Gün başına `{tier, bot, mult}` seçilir; bot ve çarpan Şehirler sayfasındakiyle aynı mantık.
- Zorluk: Kolay / Normal / Zor / Çok zor.
- Hakem bot: `BOTS` listesinden (`server/railway/core/bots.ts`: Bakış 0, Bakış 3, Hesap 10).
- Çarpan: `presetsFor(bot)` (`server/railway/difficulty.js`).
  - Hesap 10 yalnızca ×1.2, ×1.3, ×1.5 sunar.
  - Bot değişince `bbFitMult` ile çarpan listesi uyar.
- Hedef aralık `bandFor(tier, mult)` ile hesaplanır; formda "Hakem botun kazanma hedefi %x–y" olarak gösterilir.
- Son üretim sonucu formda görünür, ör. "Bakış 3 · 80 oyun · %18 kazandı ✓".
- Takvim hücresinde "Zor · B3 ×1.2".
- Toplu doldurma:
  - Tarih aralığı + zorluk + bot + çarpan seçilir → SIRAYA EKLE.
  - Dolu günler atlanır; "Dolu günlerin üzerine yaz" seçeneği var.
  - Yayındaki günler değişmez.
  - `tools/gen-local.js` ile aynı mantık.
- Boş günler otomatik doldurulur.
- Bulmaca verisi: `/levels.json` içinde `daily = {id, date, level, reward}`.

## 4. Kayıt (save) ve analitik
### Seri
- `save.streak = {n, best, last}`: `last` = son kazanılan gün.
- Bilet: `dailyTaken = gün`.
- Eski `dailyIndex` döngüsünün yerine geçer; eski kayıtlarda seri 1'den başlar.

### Bulmaca
- `save.dp = {id, stars, tries, moves}` (bugünkü).
- Rekorlar için `solved`, `firstTry`, `bestMoves`.

### Rekor sayaçları
- Yeni: `winStreak`, `bestWinStreak`, `bags` (yüklenen valiz), `cars` (kalkan araç), `dp.solved`, `dp.firstTry`, `dp.bestMoves`, `streak.best`.
- Mevcut: `level`, `stars`, `levelStars`.
- Eski oyuncular yeni sayaçlara 0'dan başlar.

### Analitik olayları
- `streak {n, act: count | claim | save_ad | save_coin | break}`
- `dp {act: start | win | fail}`
- `record {k, v}`

## 5. Renkler
### Oyunun renkleri (değişmez)

| Ad | Değer |
|---|---|
| bg | `#161B26` |
| panel | `#1F2633` |
| panel2 | `#283142` |
| line | `#39445A` |
| text | `#F4F1E8` |
| muted | `#A9B2C3` |
| dim | `#6B778E` |
| sarı `--sign` | `#FFC72C` |
| sarı koyu | `#B88A00` |
| ink | `#111318` |
| red | `#E5533C` |
| green | `#2FB37A` |
| board | `#0B0E14` |

### Günün bulmacası satırı
- **Mor `#B79CFF`**, yalnızca ana ekrandaki pano satırında.
- Satır zemini `#1C1730`, alt çizgisi mor.
- HAZIR etiketi: mor zemin, ink yazı.
- Bulmacanın geri kalanı (bilet, rozet, damga, düğmeler) oyunun sarısı.

### Sandık kademeleri

| Kademe | Ana | Koyu |
|---|---|---|
| Bronz | `#D9A066` | `#8A5A2B` |
| Gümüş | `#C9D0DC` | `#6B778E` |
| Altın | sarı | sarı koyu |

### Diğer
- Başarı tiki yeşil.
- "YENİ" etiketi kırmızı.
- Paylaşım kartının renk kareleri oyunun valiz renkleri.
- Panel ekranları panelin kendi değişkenlerini kullanır (`server/railway/ui.js`: `--bg #0E121A`, `--surface #161C27`, `--raised #1D2431` …).
- Seri işareti bagaj etiketi ikonudur; alev ve uçak yok.

## 6. Metinler (11 dile çevrilecek)
Köşeli parantez = değişken. Büyük harfli olanlar Barlow Condensed başlık.

### Ana ekran
- `GÜNÜN BULMACASI` · `HAZIR` · `YARIN` (geri sayımın önünde)

### Günlük ödül sayfası
- `GÜNLÜK ÖDÜL`
- `[n] GÜNDÜR ÜST ÜSTE KAZANDIN` · `BUGÜN HENÜZ KAZANMADIN`
- `[n]. gün`
- Bilet ödülleri: `Vinç` · `Ayırıcı` · `Rampa`
- `7. gün` · `BRONZ SANDIK` · `GÜMÜŞ SANDIK` · `ALTIN SANDIK`
- `Yarın [n]. gün: [ödül].`
- `[x] JETONU AL` · ödül eşya ise `[eşya] AL`

### Sandık anı
- `[n] GÜN ÜST ÜSTE`
- `BRONZ SANDIK!` · `GÜMÜŞ SANDIK!` · `ALTIN SANDIK!`
- `SERİ SÜRÜYOR · YARIN [n+1]. GÜN`
- `Altın en üst kademe; her hafta aynı sandık` (yalnız altında)
- `TOPLA` · `2 KATI AL`

### Kurtarma
- `SERİN BOZULMAK ÜZERE`
- `[n] GÜN`
- `Dün bölüm kazanmadın, bulmaca da çözmedin. [n] günlük serini bugün kurtarabilirsin; yarın sıfırlanır.`
- `SERİYİ KURTAR` (reklam) · `[x] JETONLA KURTAR` · `Baştan başla`

### Bulmaca sayfası
- `GÜNÜN BULMACASI`
- `[gün AY] · [GÜN ADI]` · `KAPI G[gün]`
- Alanlar: `ZORLUK` (Kolay / Normal / Zor / Çok zor) · `VALİZ` · `HERKESE` / `Aynı` · `ÖDÜL` / `[x] jeton` · `YARDIMSIZ` / `×[k] ödül`
- `Bugün herkes aynı bulmacayı oynuyor` · `[s] sa [d] dk`
- `BU HAFTA` · Pzt Sal Çar Per Cum Cmt Paz · `BAŞLA`

### Oyun içi
- Rozet: `[AY kısaltması]` + gün (ör. `ARA 15`) · başlık `GÜNÜN BULMACASI` · `[n] VALİZ`

### Kazanma
- Damga: `GÜNÜN BULMACASI` / `ÇÖZÜLDÜ` / `[tarih]`
- `Yardımsız · [süre] · ödül iki katı`
- `Seriye sayıldı · [n]. gün`
- `YARIN YENİ BULMACA` · `Bildirim gelsin mi? Ayarlardan`
- `ANA EKRAN` · `PAYLAŞ`

### Kaybetme
- `RAMPALAR DOLDU` (mevcut)
- `Günün bulmacası gece yarısına kadar açık.`
- `İstediğin kadar dene; yardım alırsan yalnızca yıldız düşer.`
- `[n]. deneme · ödül değişmez`
- `REKLAM İZLE: +1 RAMPA` · `BAŞTAN DENE` · `Ana ekrana dön`

### Rekorlar ekranı
- `REKORLARIM` · `ULAŞILAN BÖLÜM` · `[y] / [toplam] yıldız · [n] bölüm 3 yıldızlı`
- Art arda bölümü:
  - `ART ARDA` · `Üst üste kazanma` · `Günlük seri` · `Şimdi [n]` · `YENİ`
- Bulmaca bölümü:
  - `GÜNÜN BULMACASI` · `Çözülen gün` · `İlk denemede` · `En az hamle` · `Bulmaca rekoru`
- Toplamlar bölümü:
  - `TOPLAMLAR` · `[x] valiz yükledin, [y] araç zamanında kalktı.`
- Yıldız düğmesinin erişilebilirlik adı: `Rekorlarım`

### Yeni rekor (kazanma ekranında)
- `YENİ REKOR!` · `[n] kez üst üste kazandın` · `[eski] → [yeni]`
- Diğer rekorlar için aynı kalıp:
  - `[n] gündür üst üste kazandın`
  - `En az hamle: [n]`
  - `[n] günün bulmacasını çözdün`

### Paylaşım
- Kart: `BAGGAGE BELT` · `GÜNÜN BULMACASI · [gg.aa]` · `[n] hamle · ilk denemede · yardımsız`
- Metin: `Baggage Belt · Günün bulmacası [gg.aa]` + renk kareleri + `[n] hamle · [s] yıldız`
- `Renkler araçların sırasıdır; çözümü ele vermez. Hamle sırası gizli kalır.`
- `PAYLAŞ` · `KAPAT`

Panel metinleri Türkçe kalır (panel tek dilli).

## 7. Notlar
- Pop-up kuralı:
  - Sandık ve kazanma tam ekran an.
  - Günlük ödül, kurtarma ve bulmaca sayfası alttan açılır.
  - Ana ekranda bilgi balonu yok.
- 11 dil: metinler kısa tutuldu; uzun dillerde başlıklar tek satır kalmalı. Gerekirse yazı boyutu küçülür, satır kırılmaz.
- Bildirim: mevcut günlük bildirim, bulmaca ve seri hatırlatmasında kullanılabilir.
