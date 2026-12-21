# Pazarlama planı (deneme açılışı, 2026-12)

*Kayıt: 2026-12 deneme açılışı planı (Baggage Belt, 1.1.0–1.2.0). Dünya açılışı: `docs/pazarlama/acilis-2027-01-07.md`. 1.3.0'da ad Tug & Tag ve oyun 16 dilde.*

Deneme açılışının amacı çok indirme almak değil, **oyunun kendini döndürüp döndürmediğini ölçmek**: bir oyuncuyu getirmek, o oyuncunun oyunda bıraktığı paradan ucuz mu? Bu dosya yayın gününden itibaren sırayla ne yapılacağını, Apple Search Ads kurulumunu ve karar kurallarını içeriyor. Dünya geneline açılış listesi `docs/yayin/kontrol-listesi.md`'de.

Ülkeler: **CA, AU, NZ, PH** (mağaza sayfası İngilizce) ve **TR**. Türkçe ve Fransızca (Kanada) sayfaları 1.1.0 ile geliyor (2026-12-12'de incelemeye gönderildi).

## Zaman çizelgesi

| Ne zaman | Ne yapılır |
|---|---|
| İnceleme sürerken | Kısa videolar hazırlanır, kampanya linkleri üretilir. Apple Search Ads hesabı açık (yapıldı), kampanya yok. |
| Yayın günü | 1) Panelde test kayıtlarını sil, Reklam ayarları 8/2/120 mi bak. 2) "Release This Version". 3) AdMob'da uygulamayı App Store kaydına bağla. 4) Organik paylaşımlar başlar. |
| 2–4. gün | Kontrol: çökme (App Store Connect → Crashes), panele veri geliyor mu, reklamlar gösteriliyor mu, AdMob'da uygulama **Ready** mi. |
| AdMob "Ready" olunca (~1. hafta) | Apple Search Ads kampanyası açılır (aşağıda). |
| AdMob "Ready" (2026-12-12) ve 1.1.0 yayın günü | Dört kampanya **2026-12-13 00:00'da (İstanbul) başladı** (yapıldı). 1.1'den önce açılmadı: reklam ürün sayfasını gösterir, Türkçe ve Fransızca sayfalar 1.1 ile canlıya çıktı. |
| 2026-12-14 | İlk ~36 saatte 1 gösterim: teklifler yükseltildi (aşağıda "Durum"). 24–48 saat sonra gösterimlere bakılır. |
| 2–3. hafta sonu | Sayılara bakılıp karar verilir (aşağıda). |

**AdMob onay vermeden paralı reklam açma.** Onaya kadar reklamlar az gösterilir ve oyuncu başına gelir olduğundan düşük çıkar; test yanlış sonuç verir.

## Ölçülecek sayılar ve karar kuralı

Kaynaklar: panel (geri dönüş, bölüm terkleri, reklam olayları), AdMob (reklam geliri, eCPM), App Store Connect → App Analytics (indirme, sayfa dönüşümü, kaynak), Apple Search Ads (indirme başına maliyet).

| Ölçü | Hedef | Kötüyse ilk bakılacak yer |
|---|---|---|
| Mağaza sayfası dönüşümü (sayfayı görenlerin indirme oranı) | %25+ (arama trafiğinde %40+) | İkon, ilk 2 ekran görüntüsü, video |
| 1. gün geri dönüş (D1) | %35+ | İlk 10 bölüm, öğretici, ilk reklamın yeri |
| 7. gün geri dönüş (D7) | %12+ | Zorluk eğrisi, panelde terk edilen bölümler |
| Günlük oyuncu başı reklam gösterimi | 4–8 | Reklam ayarları (panelden, yeni build gerekmez) |
| Günlük oyuncu başı gelir (ARPDAU) | $0.03+ (TR/PH daha düşük, CA/AU daha yüksek) | eCPM, gösterim sayısı |

**Kabaca hesap:** Bir oyuncunun getirdiği toplam ≈ ARPDAU × oyuncunun ortalama aktif gün sayısı. Bu, indirme başına maliyetten (CPI) büyükse bütçe artırılır. Küçükse önce oyun düzeltilir (zorluk, reklam sıklığı, öğretici), sonra tekrar ölçülür. İlk 2 hafta sadece veri toplanır, ayar değiştirilirken aynı anda tek şey değiştirilir ki etkisi görülsün.

## Apple Search Ads kurulumu

Hesap: Advanced, para birimi ve saat dilimi açılışta seçildi.

### Durum (2026-12-14)

- **Başlangıç:** dört kampanya 2026-12-13 00:00'da (İstanbul) başladı. İlk ~36 saatte dördünde toplam **1 gösterim** oldu: teklifler pazarın altında kaldı. Teklifler 2026-12-14'te yükseltildi.
- **Güncel teklifler (Exact / Discovery):**

  | Kampanya | Exact | Discovery | Günlük bütçe |
  |---|---|---|---|
  | TR - Search | $0.45 | $0.35 | $5 |
  | EN - Search - Soft (Kampanya 1) | $1.00 | $0.80 | değişmedi ($15–20) |
  | CA-FR - Search | $0.80 | $0.60 | $5 |
  | PH - Search | $0.35 | $0.25 | $3 |

  Aşağıdaki kampanya tanımlarındaki teklifler başlangıç değerleridir; geçerli olanlar bu tablodaki.
- **Promosyon kredisi:** hesapta 2026-12-10'da uygulanmış **100 USD** Apple Ads kredisi var. Harcama önce bu krediden düşülür, kredi bitince kayıtlı karta geçer. Son kullanma tarihi koşul sayfalarında yazmıyor; gerekirse Apple'a sorulur.
- **Kredinin bitişini izleme:** Apple kredinin bittiğini her zaman bildirmeyebilir. Kampanya listesindeki **Spend** sütunu takip edilir; dört kampanyanın toplamı **80–90 $'a** yaklaşınca devam edilip edilmeyeceğine bakılır. Apple Ads'te kampanya başına toplam bütçe ayarı yok, yalnızca günlük bütçe var. Bu yüzden sınır elle izlenir.
- **Sonraki adım:** 2026-12-14'teki artıştan 24–48 saat sonra gösterimlere bakılır. TR ve PH hâlâ ~0 gösterimdeyse TR Exact **~$0.70**'e çıkarılır.

**Kampanya 1: "EN - Search - Soft"**

Durum (2026-12-11): kuruldu; 2026-12-13 00:00'da (İstanbul) başladı. 2026-12-12: Philippines çıkarıldı, kendi kampanyasına (PH - Search) taşındı. Exact ve Discovery grupları hazır; 9 negatif kelime kampanya düzeyinde, Exact grubunun 20 kelimesi Discovery grubunda negatif.
- **Yer:** Search Results (yalnızca bu).
- **Ülkeler:** Canada, Australia, New Zealand.
- **Günlük bütçe:** $15–20. İlk hafta toplam ~$100–150'yi geçmesin.
- **Hedefleme:** Tüm cihazlar (iPhone), yaş/cinsiyet kısıtı yok. Customer type: **New users**.

**Reklam grubu A: "Exact"** (Match type: Exact, Search Match kapalı). Başlangıç teklifi kelime başına $0.60 (2026-12-14'ten beri $1.00).

```
sort puzzle
color sort
colour sort
sorting game
sort game
luggage game
baggage game
suitcase game
airport game
airport puzzle
parking jam
car parking puzzle
unblock puzzle
traffic puzzle
match puzzle
color puzzle
relaxing puzzle
offline puzzle game
brain puzzle
logic puzzle
```

**Reklam grubu B: "Discovery"** (Search Match açık, kelime yok). Başlangıç teklifi $0.50 (2026-12-14'ten beri $0.80). Apple'ın eşleştirdiği aramalar raporda görünür; 3+ indirme getiren ve ucuz olanlar A grubuna Exact olarak eklenir ve B'de negatif yapılır (aynı arama için kendinle yarışmamak için).

**Her iki grupta negatif kelimeler** (gerçek seyahat uygulaması arayanlar boşuna tıklamasın):

```
flight
flight tracker
baggage tracker
luggage tracker
airline
boarding pass
airport map
lost luggage
check in
```

Başka oyunların adına teklif verme. Apple buna izin veriyor ama ilk testte pahalı ve dönüşümü düşük; ayrıca mağaza metinlerinde de bu kuralı uyguluyoruz.

**Haftalık bakım (5 dakika):**
1. Search terms raporu: iyi aramaları A'ya ekle, alakasızları negatife ekle.
2. 30+ dokunuşu olup hiç indirme getirmeyen kelimeyi durdur.
3. İndirme başına maliyeti hedefin altında olan kelimede teklifi %20 artır, üstünde olanda %20 düşür.

Bütün kampanyalarda aynı yapı: Search Results, Customer type **New users**, yalnızca iPhone, Manage Bids, Ad: Default. Exact grubunda Search Match kapalı ve kelimeler Exact; Discovery grubunda Search Match açık, kelime yok, Exact grubunun kelimeleri Exact negatif. Negatif kelimeler kampanya düzeyinde.

**Kampanya 2: "TR - Search"** (2026-12-12 kuruldu, ID 2145332266, 2026-12-13'te başladı). Türkiye · günlük **$5** · Exact **$0.20** · Discovery **$0.15** ile başladı; 2026-12-14'ten beri **$0.45 / $0.35**. Apple'ın önerisi $1.52 idi, uygulanmadı; gösterim hâlâ gelmezse Exact ~$0.70'e çıkar.

```
renk sıralama, renk eşleştirme, sıralama oyunu, sıralama bulmaca, bulmaca oyunu, eşleştirme oyunu, valiz oyunu, bavul oyunu, bagaj oyunu, havalimanı oyunu, havaalanı oyunu, araba park oyunu, otopark bulmaca, trafik bulmaca, zeka oyunu, mantık oyunu, beyin oyunu, rahatlatıcı oyun, internetsiz oyun, çevrimdışı oyun
```
Negatif: `uçuş takip, bagaj takip, kayıp bagaj, havayolu, uçak bileti, biniş kartı, check in, havalimanı haritası`

**Kampanya 3: "CA-FR - Search"** (2026-12-12 kuruldu, ID 2145333240, 2026-12-13'te başladı). Yalnızca Canada, Fransızca aramalar (İngilizce aramalar EN kampanyasında) · günlük **$5** · Exact **$0.50** · Discovery **$0.40** ile başladı; 2026-12-14'ten beri **$0.80 / $0.60**.

```
jeu de tri, tri de couleurs, trier les couleurs, puzzle couleurs, jeu de valises, jeu de bagages, jeu d'aéroport, casse-tête, jeu de logique, jeu de réflexion, puzzle relaxant, jeu sans internet, jeu hors ligne, jeu de parking, jeu de stationnement
```
Negatif: `vol, suivi de vol, suivi bagages, bagage perdu, compagnie aérienne, carte d'embarquement, enregistrement, plan aéroport`

**Kampanya 4: "PH - Search"** (2026-12-12 kuruldu, ID 2145333047, 2026-12-13'te başladı). Yalnızca Philippines: tıklama ve reklam geliri düşük olduğu için kendi küçük bütçesiyle ayrı ölçülür · günlük **$3** · Exact **$0.20** · Discovery **$0.15** ile başladı; 2026-12-14'ten beri **$0.35 / $0.25**. Kelimeler ve negatifler Kampanya 1 ile aynı.

Toplam günlük ~$28–33; ilk hafta toplam ~$200'ü geçmesin. İlk 100 $ promosyon kredisinden düşülür (yukarıda "Durum").

## Kampanya linkleri (ücretsiz kaynak takibi)

Her kanala ayrı link ver, App Analytics hangisinden kaç indirme geldiğini ayrı gösterir. Üretmek için: App Store Connect → **Apps → Baggage Belt → App Analytics → Acquisition → Campaigns → Generate a Campaign Link**. Kampanya adı olarak şunları kullan:

| Kanal | Kampanya adı (`ct`) |
|---|---|
| TikTok profil linki | `tiktok` |
| Instagram profil linki | `instagram` |
| YouTube Shorts açıklaması | `youtube` |
| Reddit gönderileri | `reddit` |
| Web sitesi (`/baggage-belt/`) | `website` |
| Arkadaşlara / WhatsApp | `friends` |

Üretilen linkler (2026-12-10). Diğer adlar için yalnızca `ct=` değişir:

```
https://apps.apple.com/app/apple-store/id6840464543?pt=128494221&ct=tiktok&mt=8
https://apps.apple.com/app/apple-store/id6840464543?pt=128494221&ct=instagram&mt=8
https://apps.apple.com/app/apple-store/id6840464543?pt=128494221&ct=youtube&mt=8
https://apps.apple.com/app/apple-store/id6840464543?pt=128494221&ct=website&mt=8
```

Campaigns raporu bir linkten en az 5 hesap indirince görünür. Mağaza linki olarak `/us/` olanı kullanma: oyun ABD'de satışta değil, o link açılmaz.

Sadece App Store'a giden kendi linklerinde çalışır; Apple Search Ads zaten kendi raporunu verir.

## Kısa videolar (organik)

Platform: TikTok, Instagram Reels, YouTube Shorts. Aynı video üçüne de konur. Dikey 1080×1920, 15–25 saniye, ilk 2 saniyede soru veya merak. Videolar `bagaj-bandi-promo` projesinden (Remotion + demo betiği) üretilir. Haftada 3–4 video, aynı saatlerde.

İlk seri:
1. **"Can you clear this belt?"**: Zor bir bölümün başı donar, "Which cart first?" yazısı, sonra çözüm hızlıca oynar. Yorumlara cevap çeker.
2. **"Last dock…"**: Rampalar dolmak üzere, gerilim; son hamleyle bölüm biter, "DEPARTED ✓".
3. **"Satisfying baggage sort"**: Sesli, yazısız, tek bölümün kesintisiz ve akıcı çözümü (ASMR tarzı).
4. **"Istanbul to Rio in 60 seconds"**: Şehir şehir kartpostalların tamamlanışı.
5. **"New cart unlocked"**: Bagaj treni, sisli garaj gibi yeni bir mekaniğin ilk görünüşü.

### Hazır ilk 3 video (2026-12-10)

Dosyalar `bagaj-bandi-promo/out/` içinde, kaynak `video/src/Clips.tsx` (Remotion), görüntü `video/public/clips.mp4` (betik: `scripts/demo-clips.ts`). Üçü de 1080×1920, yazılar üstte ayrı bir şeritte (TikTok/Reels düğmeleri yazıyı kapatmasın). Sırayla paylaş, aralarında 1–2 gün olsun. Müzik videoda gömülü; TikTok'ta istersen platformun popüler bir sesini düşük sesle ekleyebilirsin (Instagram'da ticari hesapta yalnızca telifsiz müzik kütüphanesi kullan).

**1. `BaggageBelt-ClipClearThis-1080x1920.mp4`** (~21 sn, level 70)
> Super Hard level 70. Which cart would you tap first? 🧳 #puzzle #puzzlegame #mobilegame #satisfying #sortpuzzle #indiegame #iosgames

**2. `BaggageBelt-ClipLastDock-1080x1920.mp4`** (~26 sn, level 35)
> One dock left… did that just work? 😅 #puzzlegame #mobilegames #satisfying #brainteaser #indiedev #iosgames #airport

**3. `BaggageBelt-ClipCalm-1080x1920.mp4`** (~20 sn, level 18)
> Five minutes of calm at the baggage belt. 🧳✈️ #satisfying #relaxing #puzzlegame #cozygames #mobilegame #asmr #iosgames

Her gönderinin altına ilk yorumu sen yaz: "Free on the App Store, link in bio". Profil linki: App Store kampanya linki (`ct=tiktok`, `ct=instagram`, `ct=youtube`). YouTube Shorts'ta başlık olarak açıklamanın ilk cümlesini kullan. Shorts açıklamasında ve yorumlarda linkler tıklanmaz (YouTube kuralı); izleyen kanal sayfasındaki linke gider, açıklamaya "Link on my channel page" yaz. Instagram Reels'te de aynı: "link in bio".

Yayın durumu: 1.0.0 2026-12-10'da 5 ülkede yayınlandı. ClearThis aynı gün Instagram ve YouTube'da paylaşıldı (TikTok sonra).

Kurallar: Videoda gösterilen her şey oyunda gerçekten olmalı (sahte "fail" reklamları yasak sayılabilir ve yorumda tepki alır). Gerçek marka, havayolu logosu veya başka oyunların görüntüsü kullanılmaz. Profil açıklamasında kampanya linki olsun.

## Topluluklar

Yayın günü ve ardından, her birinin kurallarını okuyarak, reklam gibi değil "tek başıma yaptım, fikrinizi merak ediyorum" diye:
- r/iosgaming (çoğunlukla haftalık "self-promo" başlığı içinde)
- r/playmygame, r/IndieGaming
- r/puzzles yalnızca kurallar izin veriyorsa
- Türkçe: Ekşi Sözlük'te ilgili başlık, oyun Discord sunucuları, Technopat forum

Gelen geri bildirimleri `docs/oyun/bot-testi.md`'ye not et.

## Dünya açılışında eklenecekler

Ayrıntılar `docs/yayin/kontrol-listesi.md` → "Dünya geneline açılıştan önce". Pazarlama tarafı:
- **Featuring Nomination** (App Store Connect → Featuring): açılış tarihinden en az 3 hafta önce.
- **Basın kiti:** Tek sayfa tanıtım, 5 ekran görüntüsü, önizleme videosu, ikon. Pocket Gamer ve Türk oyun siteleri (TouchArcade kapandı).
- **Ölçüm SDK'sı** (attribution) ve ardından Meta / TikTok reklamları.
- **Product Page Optimization:** 2–3 ikon veya ilk ekran görüntüsünü A/B testi (dünya açılışı trafiğiyle daha hızlı sonuç verir; deneme açılışında da başlatılabilir).
- **Custom Product Pages:** Her reklam kanalının görseline uyan ayrı mağaza sayfası.
- Oyun içi paylaşım: kartpostal paylaşımı zaten var (`share`), paylaşılan metne kampanya linki eklemek düşünülebilir.
