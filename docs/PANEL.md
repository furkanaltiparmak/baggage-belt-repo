# Yönetim paneli: sayfalar ve oyuna giden ayarlar (2026-12)

Panel `server/railway` klasöründe. Güncelleme: `npm run build:play`, `node scripts/sync-server.mjs`, sonra `server/railway` içinde `npx @railway/cli up --service analytics --detach`.

## Sayfalar

| Sayfa | Ne yapar |
|---|---|
| Şehirler | Şehir planı (10–100 bölüm, son bölüm büyük kalkış), her 10'luk grup için hakem bot ve çarpan, üretim kuyruğu (yeniden başlatmada kaldığı yerden devam eder), tek seferlik yeniden yapılandırma izni |
| Bölüm düzenleyici | Grubun botuyla yeniden üretme, üç botun sonucu, ▶ Oyna / ▶ Taslağı oyna |
| Botlar | Bakış 0, Bakış 3, Hesap 10: sınırları, hızları, 100 bölümlük referans testi, gerçek oyuncularla karşılaştırma (`level_meta`) |
| Yayınlar | Taslakları yayınlama; yeniden yapılandırma taslakları ayrı bir kutuyla gider |
| Mağaza | Tema ve sürüş izi fiyatları, satış, kampanyalar (indirim ya da ücretsiz al) |
| Meydan okuma | Tarihli özel bölüm paketleri (1–30 bölüm), paket bonusu |
| Günün bulmacası | Ay takvimi; gün başına zorluk, hakem bot, çarpan; üretim listesi (her satır bir gün: zorluk, bot, çarpan, bölüm no; sıradaki boş günlere yerleşir, en çok 120 satır); otomatik ayar (açık/kapalı; liste bitince boş günü 2 gün kala üretir; kapalıysa "liste X gün sonra bitiyor" uyarısı); önizleme ve yeniden üretme (yenisi hazır olana kadar eskisi gider); arka planda üretim; geçmiş günler kilitli, bugünü değiştirirken uyarı; son 7 günün seri ve bulmaca özeti. Ayrıntı: `docs/SERI-BULMACA.md` |
| Seri ve bulmaca (Ayarlar) | 6 günlük bilet ödülleri, sandıkta reklamla 2 kat, bronz/gümüş/altın sandık ve başladığı hafta, seri kurtarma fiyatı (jeton ve reklam ayrı açılır), bulmaca açık/kapalı, ödül, yardımsız çarpanı, açıldığı bölüm, yeni bulmaca saati, rekorların açıldığı bölüm |
| Reklam ayarları, Duyurular, Bildirimler, Sürüm kontrolü | Oyunun açılışta aldığı ayarlar |

Kurallar: açık bölüm sınırı ve kartpostal sayısı yalnızca artar; açık bölümler değişmez (acil düzeltme ya da yeniden yapılandırma izni hariç).

## `/levels.json`: oyunun (1.1) okuyacağı alanlar

Hepsi hem tam cevapta hem `have=<id>` kısa cevabında gelir (`cities` ve `levels` yalnızca tamda).

| Alan | Biçim | Oyunda |
|---|---|---|
| `cities` | `[[uzunluk, "tr|en|…" ya da null], …]` | Değişken şehir uzunluğu; şehrin son bölümü büyük kalkış |
| `ads` | `{on, from, every, gap}` | Geçiş reklamı sıklığı (1.0'da da var) |
| `update` | `{min?, latest?, url}` | `min` altı: zorunlu güncelleme ekranı; `latest` altı: bir kez "yeni sürüm var" |
| `notice` | `{id, title{dil}, body{dil}, button{dil}, url?, minV?, maxV?}` | Duyuru penceresi, her `id` bir kez; `notice` olayı (`act: show/tap`) |
| `notify` | `{on:false}` ya da `{on:true, daily?{hour, texts{dil}}, missed?{days[], hour, texts{dil}}, puzzle?{texts{dil}}, streak?{on, hour, min, texts{dil}}}` | Yerel bildirimler; izin ilk günlük hediyede; `notify` olayı (`k`, `act: perm/deny/open`). 1.2.0: `puzzle.texts` bulmacası açık oyuncuda günlük bildirimin metni olur (yeni bildirim değil). `streak` akşam seri hatırlatması (`kind: streak`, `{n}` seri günü; varsayılan açık, 20:00, en az 2 gün); o gün kazanılmışsa ya da seri kurtarma bekliyorsa gitmez; günlükle aynı saate düşerse yalnızca seri gider. Panel metin göndermezse oyunun kendi 11 dildeki metni kullanılır. Plan: `src/core/notifyPlan.ts` |
| `shop` | `{items{id:{on,price}}, sale?{id, ends, banner{dil}, prices{id:fiyat}}}` | Tema (`theme:*`) ve iz (`trail:*`) satışı; 0 fiyat = ücretsiz al (kalıcı); `cosm` olayı (`act: buy/claim/use`) |
| `challenge` | `{id, title{dil}, ends, bonus, base, levels[packed]}` | Meydan okuma kartı; bölüm `k` = `unpack(base + k, levels[k-1])`; yardımsız 2 kat ödül, paket bonusu; `chal` olayı (`cid, k, act: start/win/done, clean`) |
| `streak`, `daily`, `records` (1.2) | Biçim ve kurallar `docs/SERI-BULMACA.md` içinde | Günlük seri, seri sandığı, seri kurtarma; günün bulmacası (dün – 2 gün sonrası, her gün `rev` ile; `dph` ile yalnızca yeni ya da değişen günler); rekorların açıldığı bölüm; `streak`, `dp`, `record` olayları |

Dillerde boş olan için İngilizce gösterilir.

## Oyunda (1.1.0) karşılıkları

| Alan | Kod |
|---|---|
| `cities` | `src/core/cities.ts` (şehir planı, büyük kalkış), `remoteLevels.ts` (1.0'dan gelen cihaz bir kez tam cevabı ister) |
| `update`, `notice`, `notify`, `shop`, `challenge` | `src/services/panel.ts` (okuma ve doğrulama), `remoteLevels.ts` `liveSettings` (cihazda saklanır) |
| Güncelleme ve duyuru pencereleri | `src/ui/ui.ts` `homePopups` (ana ekranda, sırayla: zorunlu güncelleme, önerilen güncelleme, duyuru) |
| Yerel bildirimler | `src/services/notify.ts` ve uygulamanın kendi eklentisi `ios/App/App/BBNotifyPlugin.swift` (`MainViewController.swift` kaydeder) |
| Mağaza: Jeton / Temalar / Efektler | `src/ui/ui.ts` `showShop`, `showItem`; önizlemeler `src/ui/shop/*.jpg` |
| Meydan okuma | `src/ui/ui.ts` `showChallenge`, `onChalWin`; ana ekran kartı, paketin panelde girilen "Açılış bölümü"ne (`challenge.from`, varsayılan 21) gelmiş oyunculara görünür |

Buton süslemelerinin CSS'i artık `src/style.css` içinde (oyun ve panel test sayfası aynı dosyayı kullanır). Alt bardaki Rampa butonu yok (ek rampa rampaların yanındaki + ile).

Yeni 31–100'ü uygulamaya gömmek için: panelde yayınladıktan sonra `npm run bundle-levels -- https://…/levels.json 31 100` (önce kuru çalışır, `--write` ile yazar), sonra `npm test`.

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

- Kopyalanır: yayındaki bölüm sürümü (bölümler, açık sınır, kartpostal sayısı, şehir adları ve kodları),
  şehir planı (uzunluk, hakem bot, çarpanlar, kod), mağaza fiyatları, reklam / bildirim / yardım / sürüm
  ayarları, yayındaki meydan okuma (aynı kimlikle), yayındaki duyuru ve kampanya; 1.2 canlıya çıkınca seri,
  bulmaca ve rekor ayarları.
- Kopyalanmaz: oyuncu verisi (olaylar, hediyeler, oyuncu kimlikleri). Herkese açık uçlarda olmadığı için:
  açık sınırın ötesindeki yayınlanmış bölümler, taslaklar, yayında olmayan duyuru ve kampanyalar, meydan
  okumanın hakem botu ve çarpanı (Bakış 3 ×1 yazılır), şehirlerin "Bagaj Puanı" ayarı, bot istatistikleri,
  günün bulmacası günleri (test kendisi üretir).
- Tekrar çalıştırılabilir: her çalıştırma testi o anki canlıya eşitler (yeni etkin sürüm; eskiler
  Yayınlar'da kalır). Testte yapılan ayar değişikliklerinin üzerine yazılır.
- Production'da çalışmayı reddeder; Railway dışında yalnızca `--local` ile (bilgisayardaki bir veritabanı).
