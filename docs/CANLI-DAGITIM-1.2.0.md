# Canlı sunucu güncellemesi: 1.2.0 (hazırlık, 2026-12-17)

Bu belge yalnızca hazırlıktır. **Dağıtım kullanıcının ayrı onayıyla yapılır.**
Canlı servis: Railway projesi `a5172858-7d4c-4b50-b501-bc2c06d18429`, ortam `production`, servis `analytics`, veritabanı servisi `Postgres`.

Adresler:
- Yeni: https://baggagebelt-api.sixfinstudio.com
- Eski: https://analytics-production-d062bb43.up.railway.app, 1.1.0 için açık kalır.

İki adres aynı servise gider, yani tek bir dağıtım ikisini birden günceller.

## 1. Canlıda ne çalışıyor, ne gelecek

- **Canlıda çalışan:** commit `ac61be4` ("Hediye kayıtları da 24 ay sonra kendiliğinden silinir"), Railway dağıtımı `0035ead5`, 2026-12-14 21:14. Konteynerdeki 65 dosyanın sha256 özeti bu commit'teki dosyalarla birebir aynı.
- **Gelecek:** main `e15b308` ve `gorev/canli-hazirlik`. İkincisi `copy-from-live.js` adresini ve `core/revenue.ts` eşitlemesini içeriyor; ikisi de çalışan sunucuyu etkilemez.

Sunucu tarafındaki 21 commit, 16 dosya:

### Uç noktalar

Oyunun herkese açık uçları (yeni uç yok, mevcutlar genişledi):

- **`GET /levels.json`:** cevaba eklenen alanlar:
  - `streak`, `daily`, `records`: seri, günün bulmacası, rekorlar.
  - `ads.cont`: reklamla devam.
  - `shop.discover`: keşif ayarları.
  - `shop.items[id].new` ve 13 yeni kozmetik satırı (`off: true`).
  - `notify.puzzle`, `notify.streak`.
  - Bu alanlar `have=` kısa cevabında da var. 1.1.0 hepsini yok sayar (bkz. 2. bölüm).
- **`GET /levels/N.json?src=dp:<gün>`:** günün bulmacasının bölüm dosyası (yeni `src` değeri). Eski `src` değerleri aynı.
- **`POST /e`:**
  - Yeni olay adları: `streak`, `dp`, `record`, `attr`, `ad_rev`, `err`.
  - `attr`, `ad_rev` ve `err` için alan süzgeci var; bozuk olan atılır.
  - Diğer olaylar eskisi gibi olduğu gibi saklanır.
  - Cevaptan sonra özet tabloları güncellenir. Bu adım hata verirse olay kaybolmaz.
- **Yanıt sıkıştırma:** `/levels.json` ve bölüm dosyalarının gzip'i önbellekte tutulur. Cevap aynı, yalnızca daha hızlı.

Panel (giriş gerektirir):

- Yeni sayfalar: `/daily`, `/streak`, `/revenue`, `/errors`.
- Yeni formlar:
  - `/daily/*`
  - `/ads/cont`
  - `/shop/discover`
  - Bildirimlerde bulmaca ve seri metinleri.
- Değişen sayfalar: Ekonomi'de satın alma yeri ve joker yeri; oyuncu zaman çizelgesinde yer etiketleri.
- Bütün ayar formları: hatalı alan adıyla söylenir, girilen değerler korunur. Bildirim metinleri de doğrulanır.
- Yeni dosya `copy-from-live.js`: yalnızca test ortamında çalışır, production'da kendiliğinden durur.

### Veritabanı şeması

Yalnızca ekleme var; mevcut tablolarda `ALTER`, `DROP` ya da `RENAME` yok. Sunucu açılırken `CREATE TABLE IF NOT EXISTS` ile kurar, ayrı bir migrasyon adımı yok.

| Tablo | Ne için |
|---|---|
| `daily_puzzles` | Günün bulmacası: gün başına bir satır, üretilen bölüm. |
| `active_days` | Gün × oyuncu (DAU, D1/D7). |
| `money_daily` | Gün × platform: reklam geliri ve satın alma. |
| `buy_place_daily` | Gün × sürüm × platform × ürün × yer: satın alma dokunuşu ve satın alma. |
| `attr_installs` (+ `attr_installs_inst` dizini) | Kurulum kaynağı ve kurulum başına gelir. |
| `err_daily` | Gün × sürüm × platform × hata mesajı. |

Yeni ayarlar `app_settings` tablosuna yeni anahtar olarak yazılır (`streak`, `daily`, `records`, `discover`). Mevcut anahtarlara eklenen alanlar: `ads.cont`, `notify.puzzle` ve `notify.streak`, `shop` öğelerinde `new`. Kayıtlı değer yoksa varsayılan kullanılır.

### Ortam değişkenleri

Yeni zorunlu değişken yok. Canlıda yalnızca `DASH_PASSWORD` ve `DATABASE_URL` tanımlı; ikisi de yeterli.

- `PANEL_ENV` (isteğe bağlı): TEST ORTAMI şeridini açar ya da kapatır. Canlıda tanımlanmamalı. Railway'in `RAILWAY_ENVIRONMENT_NAME=production` değeriyle şerit görünmez.
- `copy-from-live.js`, `RAILWAY_ENVIRONMENT_NAME` ve `RAILWAY_PUBLIC_DOMAIN` değişkenlerini okur. İkisini de Railway kendisi tanımlar.

### Zamanlanmış işler

- **Yeni, saatte bir (ilk çalışma açılıştan 20 sn sonra): `autoFillDaily`.**
  - Günün bulmacası açık ve otomatik ayar açıksa (ikisi de varsayılan) dün, bugün ve sonraki 2 gün için boş günleri kuyruğa ekler.
  - Bölümleri ayrı bir iş parçacığında (worker thread) üretir. Oyuncu isteği sırasında hiç üretim yapılmaz.
  - İlk açılışta 4 bölüm üretilir.
- **Mevcut günlük silme (24 saatte bir):** artık özet tablolarını da 24 aydan eski satırlarla birlikte siler.
- **Her `/e` isteğinden sonra:** özet tabloları güncellenir. Bu adım arka planda çalışır ve cevabı bekletmez.

### Dağıtımla birlikte yayına girecek varsayılanlar (yalnızca 1.2.0 istemcileri okur)

Panelde ayar kaydedilmediği sürece şu değerler geçerli:

- Seri açık.
- Günün bulmacası açık; 10. bölümden itibaren, otomatik üretim açık (normal, B3, ×1, bölüm 250).
- Rekorlar 21. bölümden itibaren.
- Keşif özelliklerinin beşi de açık.
- Reklamla devam: 1. kayıptan itibaren, en çok 2.
- Bildirimlerde bulmaca ve seri metinleri varsayılan.

1.1.0 bunların hiçbirini görmez.

## 2. 1.1.0 uyumluluğu (staging'de doğrulandı, 2026-12-17)

- **Yöntem:** 1.1.0 sürümünün (`ea40020`, build 14) kendi istemci kodu paketlendi (`remoteLevels.ts`, `panel.ts`).
  - Aynı çağrılar hem canlıya (yalnızca okuma) hem staging'e yapıldı: `initRemoteLevels`, `adRules`, `updateState`, `currentNotice`, `notifyRules`, `shopState`, `helpRun`, `currentChallenge`, `openLimit`, `cardsLimit`, şehir adları, `remoteChunk`.
  - Bu, `/levels.json?have=`, `/levels.json?have=<id>` ve `/levels/N.json?v=` isteklerini kapsar.
  - **Sonuç:** iki tarafın yorumu birebir aynı. Tek fark bölüm sürüm numarası: staging'deki yayın canlıdan kopya olduğu için canlıda 24, staging'de 1. 13 yeni öğe 1.1.0'a görünmüyor; iki tarafta da 34 öğe var.
- **`POST /e`:** 1.1.0 biçimindeki 11 olay staging'e gönderildi: `app_open`, `level_start`, `level_end`, `level_fail`, `booster`, `ad_reward`, `shop` (eski `bagajbandi.noads` kimliği), `cosm`, `chal`, `gift`, `session`.
  - Hepsi 200 döndü ve saklandı.
  - Özet tabloları doğru doldu: `active_days`; `money_daily` noads $3,99; `buy_place_daily` "belirtilmemiş".
  - Staging kayıtlarında hata yok.
  - Test oyuncusu kimliği: `0110c0de-0000-4000-8000-000000000110`.
- **Diğer istekler:** `GET /gifts.json?pid=` ve `POST /gifts/claim` 200 döndü (bu kod canlıdakiyle aynı, değişmedi). `/levels.json?have=<yanlış>` ve `/levels/1.json` de 200 döndü.

## 3. Dağıtım planı

Ön koşullar:

- Koordinatör `gorev/canli-hazirlik` dalını main'e birleştirmiş olmalı.
- Dağıtım temiz bir main kopyasından yapılır: `git status` boş olmalı, `node_modules` kurulu olmalı.
- Kullanıcının açık onayı olmalı.

### 3.1 Veritabanı yedeği (dağıtımdan hemen önce)

Canlı veritabanının herkese açık bağlantısı yok, bu yüzden yedek Railway içinden, Postgres konteynerinde `pg_dump` ile alınır. Komut yalnızca okur. Yöntem 2026-12-17'de staging'de denendi: yedek 3,5 saniyede alındı ve yerel PostgreSQL'e sorunsuz geri yüklendi.

```bash
mkdir -p ~/bagaj-yedek && cd ~/bagaj-yedek
```

```bash
npx @railway/cli ssh -p a5172858-7d4c-4b50-b501-bc2c06d18429 -e production -s Postgres -- sh -c 'pg_dump -U "$PGUSER" -d "$PGDATABASE" -Fc | base64 -w0' | grep -v '^Using' | base64 -d > canli-$(date +%Y%m%d-%H%M).dump
```

Kontrol: dosya boş olmamalı ve tablo listesi okunabilmeli. Yerel Docker yoksa yalnızca boyutuna bakılır.

```bash
ls -la canli-*.dump && docker run --rm -i postgres:18 pg_restore --list < "$(ls -t canli-*.dump | head -1)" | grep -c "TABLE DATA"
```

Yedek dosyası oyuncu verisi içerir: repoya konmaz, paylaşılmaz.

### 3.2 Dağıtım

Main'in kökünde:

```bash
node scripts/sync-server.mjs && git status --short server/railway
```

`git status` boş olmalı. Boş değilse durulur, çünkü dağıtılacak kod commit'lenmiş kodla aynı olmalı.

```bash
cd server/railway && npx @railway/cli up -p a5172858-7d4c-4b50-b501-bc2c06d18429 -e production -s analytics --detach
```

Railway yeni sürümü kurup açılınca eski sürümü kapatır. Yeni sürüm açılamazsa eski sürüm çalışmaya devam eder.

### 3.3 Kontrol listesi (dağıtımdan sonraki 15 dakika)

- [ ] **Kayıtlar:** Railway'de `analytics` servisinin günlüğünde `database connections: game … + panel …` satırı var. `summary failed`, `daily fill failed` ya da `auto open failed` yok.
- [ ] **İki adres:** ikisinde de `/levels.json?have=x` 200 dönüyor, `id` dağıtımdan önceki değerle aynı (bugün `24-1797171225`).
- [ ] **Yeni alanlar:** `/levels.json` cevabında `streak`, `daily`, `records`, `ads.cont` ve `shop.discover` var.
- [ ] **1.1.0'ın gözünden:** 2. bölümdeki istemci düzeneği canlıya karşı yeniden çalıştırılır. Çıktı dağıtımdan önceki kopyayla birebir aynı olmalı. Dağıtım öncesi çıktı panel oturumunun çalışma klasöründe saklı; yeniden üretmek için `ea40020` ile bu belgedeki adımlar yeterli.
- [ ] **Oyuncu olayları:** gerçek 1.1.0 olayları gelmeye devam ediyor (Genel bakış, son 24 saat). Canlıya sahte olay gönderilmez.
- [ ] **Panel:** kullanıcı giriş yapıp `/daily`, `/streak`, `/revenue`, `/errors`, `/shop`, `/notify`, `/economy` sayfalarını açar. TEST ORTAMI şeridi görünmemeli.
- [ ] **Günün bulmacası:** `/daily` sayfasında dün, bugün ve sonraki 2 gün birkaç dakika içinde "hazır" oluyor.
- [ ] **Yayın öncesi ayarlar:** 1.2.0 incelemeye gitmeden kullanıcı varsayılanları gözden geçirir (bkz. 1. bölüm).

### 3.4 Sorun çıkarsa geri dönüş

**Kod.** Eski sürüme dönülür; şema değişikliklerini geri almak gerekmez, çünkü eski kod yeni tabloları görmez.

1. En hızlısı: Railway panelinde `analytics` → Deployments → `0035ead5` (2026-12-14 21:14) → **Rollback**.
2. Bu düğme yoksa `ac61be4` ağacından yeniden yüklenir. **`sync-server.mjs` çalıştırılmaz**, çünkü `ac61be4`'teki kopya zaten canlıdakiyle birebir aynı; betik bugünkü oyun kodunu kopyalardı.

   ```bash
   git worktree add --detach /tmp/bb-geri ac61be4
   ```

   ```bash
   cd /tmp/bb-geri/server/railway && npm ci --omit=dev && npx @railway/cli up -p a5172858-7d4c-4b50-b501-bc2c06d18429 -e production -s analytics --detach
   ```

Geri dönüşten sonra:

- 1.2.0 istemcileri yeni alanları alamaz. Seri, bulmaca ve keşif kendi varsayılanlarıyla çalışır ya da kapalı kalır; oyun tarafının sözleşmesine göre.
- Yeni olaylar (`attr`, `ad_rev`, `err` ve diğerleri) eski kodda bilinmeyen ad olduğu için atılır.
- Yeni tablolar veritabanında durur ve zarar vermez. Tekrar ileri dağıtımda kaldıkları yerden devam ederler.

**Veri.** Yedekten geri yükleme yalnızca veri bozulursa yapılır. Bu durum beklenmiyor, çünkü yeni kod mevcut tablolara yalnızca eskisi gibi satır ekliyor. Geri yükleme yedekten sonra gelen olayları siler. Bu yüzden önce yedek ayrı bir veritabanına açılıp karşılaştırılır; asıl veritabanına yazma kararı ve işlemi kullanıcınındır.

## 4. Küçük işler (`gorev/canli-hazirlik`)

- **`copy-from-live.js`:** kaynak artık `https://baggagebelt-api.sixfinstudio.com`. `--from` ile başka adres verilebilir.
- **`core/revenue.ts` applovin satırı: kaldırıldı.** Gerekçe:
  1. Sunucu bu dosyayı kullanmıyor; hiçbir sunucu `.js` dosyası onu içe aktarmıyor. `netName` yalnızca cihazda, reklam ağının adını kısaltırken çalışıyor. Sunucu gelen `net` değerini olduğu gibi saklayıp gösteriyor.
  2. Eski veriye etkisi yok: 1.2.0 test sürümlerinden `net: "applovin"` olarak gelmiş satırlar Gelir sayfasında yine "applovin" diye görünür.
  3. Satır kalsaydı, dağıtım adımındaki `sync-server.mjs` onu zaten silerdi; git'te kalan kopya ile dağıtılan kod birbirinden ayrılırdı. Staging de bu yüzden bir satır farklıydı.
- **Bu işin dışında kalan, bilinmesi gerekenler:**
  - Panelin `/play` önizleme paketi (`play/assets`) hâlâ eski up.railway.app adresini içeriyor. O adres açık kaldığı için çalışır.
  - `copy-from-live.js` keşif, bulmaca ve seri bildirim ayarlarını kopyalamıyor; staging'de bunlar ayrıca ayarlanır.
