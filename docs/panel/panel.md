# Yönetim paneli: sayfalar ve oyuna giden ayarlar

*İlk hâli 2026-12; 1.3.0'a göre güncellendi. Adresler: canlı https://baggagebelt-api.sixfinstudio.com, test https://baggagebelt-api-staging.sixfinstudio.com.*

Panel `server/railway` klasöründe. Güncelleme: `npm run build:play`, `node scripts/sync-server.mjs`, sonra `server/railway` içinde `npx @railway/cli up --service analytics --detach`.

## Sayfalar

Menü sırası `server/railway/terms.js` → `NAV_GROUPS` içinde (1.3.0). Açıklaması olmayanlar sayfanın kendisinde anlatılır.

| Grup | Sayfa | Ne yapar |
|---|---|---|
| Bugün | Genel bakış | Günün özeti |
| Oyuncular | Oyuncular | Oyuncu arama; oyuncuya özel ayar (1.3.0: bölüm arası reklamları kapatma, `server/railway/playerflags.js`) |
| | Hediye gönder | Oyuncu kimliğine jeton ya da joker hediyesi |
| | Veri silme | Oyuncu kimliğine göre bütün verileri siler (olaylar, hediyeler, oyuncu ayarları); sürüme göre silme |
| Bölümler | Duraklar | Durak planı (10–100 bölüm, son bölüm büyük kalkış), ad ve uçuş kodu, kartpostal (1.3.0), her 10'luk grup için hakem bot ve çarpan, üretim kuyruğu (yeniden başlatmada kaldığı yerden devam eder), tek seferlik yeniden yapılandırma izni |
| | Yayınlar | Taslakları yayınlama; yeniden yapılandırma taslakları ayrı bir kutuyla gider |
| | Bölüm sağlığı, Zorluk haritası | Gerçek oyuncu verisiyle bölümlerin zorluğu |
| | Kartpostallar | Kartpostal listesi |
| | Botlar | Bakış 0, Bakış 3, Hesap 10: sınırları, hızları, 100 bölümlük referans testi, gerçek oyuncularla karşılaştırma (`level_meta`) |
| Etkinlikler | Günün bulmacası | Ay takvimi; gün başına zorluk, hakem bot, çarpan; üretim listesi; otomatik ayar; önizleme ve yeniden üretme (ayrıntı `docs/panel/seri-ve-bulmaca.md`) |
| | Günlük seri | Bilet ödülleri, sandıklar, seri kurtarma fiyatı, bulmaca ve rekor ayarları |
| | Meydan okuma | Tarihli özel bölüm paketleri (1–30 bölüm), paket bonusu, açılış bölümü |
| | Duyurular, Bildirimler | Oyunun açılışta aldığı duyuru ve yerel bildirim ayarları |
| Para | Mağaza | Görünümler (araç, valiz, bant, set) ve efektlerin fiyatları, satış, kampanyalar (indirim ya da ücretsiz al), set indirimi ve çanta ödülü (1.3.0) (`docs/panel/kozmetik.md`) |
| | Reklamlar | Geçiş reklamı sıklığı ve ödüllü reklam ayarları |
| | Gelir | Reklam ve satın alma geliri (`docs/gelir/olcum.md`) |
| Analiz | Huniler, Oturumlar, Ekonomi, Hatalar | Oyuncu davranışı, jeton akışı ve hata raporları |
| Sistem | Sürüm kontrolü | Zorunlu ve önerilen güncelleme |

1.0–1.2 belgelerinde "Şehirler" diye geçen sayfa artık **Duraklar**.

Kurallar: açık bölüm sınırı ve kartpostal sayısı yalnızca artar; açık bölümler değişmez (acil düzeltme ya da yeniden yapılandırma izni hariç).

## `/levels.json`: oyunun okuduğu alanlar

Hepsi hem tam cevapta hem `have=<id>` kısa cevabında gelir (`cities` ve `levels` yalnızca tamda).

| Alan | Biçim | Oyunda |
|---|---|---|
| `cities` | `[[uzunluk, "tr|en|…|ar" ya da null, kart?], …]` | Değişken durak uzunluğu; son bölüm büyük kalkış. Adlar 16 dilde `|` ile (sıra `src/core/cities.ts` → `PANEL_LANGS`). `kart` (1.3.0): durağın kartpostal numarası, 0–299 (0–39 elle çizilmiş, 40+ `src/ui/postcard/specs.ts` sırası); yoksa durak sırası kullanılır |
| `ads` | `{on, from, every, gap}` | Geçiş reklamı sıklığı (1.0'da da var) |
| `update` | `{min?, latest?, url}` | `min` altı: zorunlu güncelleme ekranı; `latest` altı: bir kez "yeni sürüm var" |
| `notice` | `{id, title{dil}, body{dil}, button{dil}, url?, minV?, maxV?}` | Duyuru penceresi, her `id` bir kez; `notice` olayı (`act: show/tap`) |
| `notify` | `{on:false}` ya da `{on:true, daily?{hour, texts{dil}}, missed?{days[], hour, texts{dil}}, puzzle?{texts{dil}}, streak?{on, hour, min, texts{dil}}}` | Yerel bildirimler; izin ilk günlük hediyede; `notify` olayı (`k`, `act: perm/deny/open`). 1.2.0: `puzzle.texts` bulmacası açık oyuncuda günlük bildirimin metni olur (yeni bildirim değil). `streak` akşam seri hatırlatması (`kind: streak`, `{n}` seri günü; varsayılan açık, 20:00, en az 2 gün); o gün kazanılmışsa ya da seri kurtarma bekliyorsa gitmez; günlükle aynı saate düşerse yalnızca seri gider. Panel metin göndermezse oyunun kendi 11 dildeki metni kullanılır. Plan: `src/core/notifyPlan.ts` |
| `shop` | `{items{id:{on,price}}, sale?{id, ends, banner{dil}, prices{id:fiyat}}}` | Görünüm ve efekt satışı (1.3.0'da temalar kalktı); 0 fiyat = ücretsiz al (kalıcı); `cosm` olayı (`act: buy/claim/use`). Ayrıntı `docs/panel/kozmetik.md` |
| `bagReward`, `setDiscount` (1.3.0) | sayı | Biten çantanın jeton ödülü; set indirimi yüzdesi (`src/services/panel.ts` → `bagReward`, `setDiscount`) |
| `help` | `{on, run}` | Aynı bölüm art arda kaybedilince yardım paketi (`src/services/panel.ts`) |
| `challenge` | `{id, title{dil}, ends, bonus, base, levels[packed]}` | Meydan okuma kartı; bölüm `k` = `unpack(base + k, levels[k-1])`; yardımsız 2 kat ödül, paket bonusu; `chal` olayı (`cid, k, act: start/win/done, clean`) |
| `streak`, `daily`, `records` (1.2) | Biçim ve kurallar `docs/panel/seri-ve-bulmaca.md` içinde | Günlük seri, seri sandığı, seri kurtarma; günün bulmacası (dün – 2 gün sonrası, her gün `rev` ile; `dph` ile yalnızca yeni ya da değişen günler); rekorların açıldığı bölüm; `streak`, `dp`, `record` olayları |

Dillerde boş olan için İngilizce gösterilir.

## Oyundaki karşılıkları

| Alan | Kod |
|---|---|
| `cities` | `src/core/cities.ts` (durak planı, büyük kalkış, kartpostal numarası `cardOf`), `remoteLevels.ts` (1.0'dan gelen cihaz bir kez tam cevabı ister) |
| `update`, `notice`, `notify`, `shop`, `challenge` | `src/services/panel.ts` (okuma ve doğrulama), `remoteLevels.ts` `liveSettings` (cihazda saklanır) |
| Güncelleme ve duyuru pencereleri | `src/ui/ui.ts` `homePopups` (ana ekranda, sırayla: zorunlu güncelleme, önerilen güncelleme, duyuru) |
| Yerel bildirimler | `src/services/notify.ts` ve uygulamanın kendi eklentisi `ios/App/App/BBNotifyPlugin.swift` (`MainViewController.swift` kaydeder) |
| Mağaza: Vitrin / Jeton / Görünüm / Efektler | `src/ui/ui.ts` `showShop`; vitrin ve önizleme `src/ui/kz/` |
| Meydan okuma | `src/ui/ui.ts` `showChallenge`, `onChalWin`; ana ekran kartı, paketin panelde girilen "Açılış bölümü"ne (`challenge.from`, varsayılan 21) gelmiş oyunculara görünür |

Buton süslemelerinin CSS'i artık `src/style.css` içinde (oyun ve panel test sayfası aynı dosyayı kullanır). Alt bardaki Rampa butonu yok (ek rampa rampaların yanındaki + ile).

Yayınlanmış bölümleri uygulamaya gömmek için: `npm run bundle-levels -- https://…/levels.json <ilk> <son>` (önce kuru çalışır, `--write` ile yazar), sonra `npm test`. Uygulamada bugün 1–100 var (`src/levels/chunk-000.json`).

## Test ortamı (staging)

Her şey önce test panelinde denenir; kullanıcı onaylayınca canlıya (production) alınır. Test build'leri
(TestFlight, Play dahili/kapalı test) test paneline bağlanır.

| | |
|---|---|
| Adres | https://baggagebelt-api-staging.sixfinstudio.com (Railway'in `analytics-staging-cc9dc493.up.railway.app` adresi de çalışır) |
| Railway | proje `baggage-belt-analytics`, ortam `staging`, servis `analytics`; kendi Postgres'i (canlıdan ayrı, oyuncu verisi yok) |
| Görünüş | Her sayfanın üstünde turuncu **TEST ORTAMI** şeridi, sekme başlığında `[TEST]` (`RAILWAY_ENVIRONMENT_NAME` production değilse; yerelde `PANEL_ENV=staging` ile denenir) |

**Kurallar:**
- Önce staging, kullanıcı onayından sonra production.
- Bilgisayardaki Railway bağlantısı production'da kalır. Staging komutlarında `-e staging` her zaman açıkça yazılır.
- Şifre canlıdakinden ayrı tutulur (Railway'de `DASH_PASSWORD`); hiçbir yere yazılmaz.

**Staging'e kod yükleme** (önce `node scripts/sync-server.mjs`, sonra `server/railway` içinde):

```bash
npx @railway/cli up -p a5172858-7d4c-4b50-b501-bc2c06d18429 -e staging -s analytics --detach
```

**Canlıdan tazele** (`server/railway/copy-from-live.js`): canlının içeriğini test veritabanına kopyalar.
Kaynak canlının herkese açık oyun uçlarıdır (`/levels.json`, `/levels/N.json`, `/plan.json`); canlıya hiçbir
şey yazılmaz. Önce kuru çalıştırma (ne değişeceğini yazar), sonra `--write`, sonra servisi yeniden başlat
(panel ayarları önbellekte tutar):

```bash
npx @railway/cli ssh -p a5172858-7d4c-4b50-b501-bc2c06d18429 -e staging -s analytics -- node copy-from-live.js
```

```bash
npx @railway/cli ssh -p a5172858-7d4c-4b50-b501-bc2c06d18429 -e staging -s analytics -- node copy-from-live.js --write
```

```bash
npx @railway/cli restart -p a5172858-7d4c-4b50-b501-bc2c06d18429 -e staging -s analytics -y
```

- Kopyalanır: yayındaki bölüm sürümü (bölümler, açık sınır, kartpostal sayısı, durak adları ve kodları),
  durak planı (uzunluk, hakem bot, çarpanlar, kod), mağaza fiyatları, reklam / bildirim / yardım / sürüm
  ayarları, yayındaki meydan okuma (aynı kimlikle), yayındaki duyuru ve kampanya; 1.2 canlıya çıkınca seri,
  bulmaca ve rekor ayarları.
- Kopyalanmaz: oyuncu verisi (olaylar, hediyeler, oyuncu kimlikleri). Herkese açık uçlarda olmadığı için:
  açık sınırın ötesindeki yayınlanmış bölümler, taslaklar, yayında olmayan duyuru ve kampanyalar, meydan
  okumanın hakem botu ve çarpanı (Bakış 3 ×1 yazılır), durakların "Bagaj Puanı" ayarı, bot istatistikleri,
  günün bulmacası günleri (test kendisi üretir).
- Tekrar çalıştırılabilir: her çalıştırma testi o anki canlıya eşitler (yeni etkin sürüm; eskiler
  Yayınlar'da kalır). Testte yapılan ayar değişikliklerinin üzerine yazılır.
- Production'da çalışmayı reddeder; Railway dışında yalnızca `--local` ile (bilgisayardaki bir veritabanı).
