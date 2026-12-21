# Günlük seri ve günün bulmacası: panel ↔ oyun veri sözleşmesi

*1.2.0 ile geldi; 1.3.0'da biçim aynı. Bulmaca başlığı `title` 1.3.0'da `zh-Hant` anahtarını da kabul eder.*

Tasarım ve kurallar: `docs/tasarim/seri-ve-bulmaca.md` (ortak notlar). Bu dosya yalnızca oyunun sunucudan
okuduğu alanları ve gönderdiği olayları tanımlar. Panelde: **Seri ve bulmaca** (ayarlar) ve **Günün bulmacası**
(takvim, üretim listesi, otomatik ayar) sayfaları.

**Sözleşmenin 2. hali (kullanıcı kararlarıyla), 1. halden farkları:**
- `streak.ticketAd` kaldırıldı: bilette reklamla 2 kat düğmesi yok. `chestAd` duruyor.
- Yeni alan `records: {from}`: rekorlar o bölümden sonra açılır.
- Her güne `rev` eklendi. Gün bugün ve sonrası için panelde değişebilir; değişince `rev` artar ve cihaz yeniden indirir.
- `dpf` kalktı, yerine `dph` geldi: cihaz elindeki günleri `id.rev` olarak bildirir, yalnızca yeni ya da değişen günlerin bulmacası gelir.
- `days[].n` artık günden güne değişebilir (panelde her gün için seçilir, varsayılan 250).

**Sonraki ekler (3. hal):** `streak.on` (seriyi panelden kapatma), `notify.puzzle` ve `notify.streak`
(bildirimler, aşağıda), "Kapatma yolları" bölümü.

## Nereden gelir

`GET /levels.json` cevabında üç yeni alan: `streak`, `daily` ve `records` (ve var olan `notify`'a iki ek, aşağıda). Üçü de hem tam cevapta hem `have=<id>`
kısa cevabında gelir (`ads`, `shop`, `challenge` gibi). Eski uygulamalar bu alanları yok sayar.

İsteğe bir parametre eklenir (isteğe bağlı, cevabı küçültür):

- `dph=<id>.<rev>,<id>.<rev>,…`: cihazın **elinde olan** pencere günleri ve sürümleri (en çok 16).
  Bunlarla aynı `id` ve `rev`'deki günler `level` ve `title` olmadan gelir (cihaz kendi kopyasını kullanır).
  Yeni ya da `rev`'i değişmiş günler tam gelir. Parametre yoksa ya da bozuksa her gün tam gelir.
  Örnek: `/levels.json?have=24-1797…&dph=20261214.1,20261215.2,20261216.1`.

Sunucu bu alanları 60 sn önbellekte tutar; panelde bir değişiklik kaydedilince önbellek hemen yenilenir.
Değişiklik oyuncuya bir sonraki açılışta ulaşır.

## `streak`: günlük ödül, sandık, kurtarma

```json
"streak": {
  "on": true,
  "tickets": [
    {"k": "coins", "n": 30}, {"k": "coins", "n": 40}, {"k": "coins", "n": 60},
    {"k": "crane", "n": 1}, {"k": "coins", "n": 80}, {"k": "sorter", "n": 1}
  ],
  "chestAd": true,
  "chests": [
    {"from": 1, "coins": 150, "crane": 1, "sorter": 0, "dock": 0},
    {"from": 2, "coins": 250, "crane": 1, "sorter": 1, "dock": 0},
    {"from": 3, "coins": 400, "crane": 1, "sorter": 1, "dock": 1}
  ],
  "save": {"price": 400, "coin": true, "ad": true}
}
```

**Alanlar:**

| Alan | Anlamı |
|---|---|
| `on` | `false` ise seri özelliği oyunda tamamen kapalı: seri sayacı, günlük bilet, sandık, kurtarma ve seri hatırlatması görünmez. Varsayılan `true`. |
| `tickets` | 1.–6. günün biletleri, tam 6 öğe, sırayla. |
| `tickets[].k` | Ödül türü: `coins` (jeton), `crane` (vinç), `sorter` (ayırıcı) ya da `dock` (rampa). Adlar hediyelerdeki ve jokerlerdeki adlarla aynı. |
| `tickets[].n` | Miktar: jeton 1–100000, eşya 1–99. |
| `chestAd` | Sandığı reklamla 2 katı alma açık mı. |
| `chests` | Kademeler, sırayla: 0 bronz, 1 gümüş, 2 altın. Tam 3 öğe. |
| `chests[].from` | Kademenin başladığı seri haftası (1'den başlar), artan sırada. |
| `chests[].coins` | Sandıktaki jeton. |
| `chests[].crane`, `sorter`, `dock` | Sandıktaki vinç, ayırıcı ve rampa sayısı. |
| `save.price` | Jetonla kurtarmanın fiyatı. |
| `save.coin` | Jetonla kurtarma açık mı. |
| `save.ad` | Reklamla kurtarma açık mı. İkisi de `false` ise kurtarma sayfası çıkmaz, seri sıfırlanır. |

**Kurallar:**
- `n` = seri günü. Bilet: `((n-1) % 7) + 1` 1–6 ise `tickets[o-1]`, 7 ise sandık.
- Sandığın kademesi: seri haftası `w = floor((n-1)/7) + 1`. Kademe, `from ≤ w` olan son kademedir. Altından sonra hep altın; ödül büyümez.
- Kurtarma yalnızca tam 1 gün kaçırınca çıkar (sabit kural, panelde değişmez).
- Bilet reklamla 2 katlanmaz (düğme yok). Sandık `chestAd` açıksa reklamla 2 katı alınabilir.

Bir alan bozuk ya da eksikse oyun o alan için yerleşik varsayılanı kullanır. Yerleşik varsayılanlar
yukarıdaki örnekteki değerlerdir (panelin ilk değerleri).

## `daily`: günün bulmacası

```json
"daily": {
  "on": true,
  "from": 10,
  "at": 0,
  "reward": 200,
  "clean": 2,
  "days": [
    {"id": 20261214, "date": "2026-12-14", "n": 250, "rev": 1},
    {"id": 20261215, "date": "2026-12-15", "n": 260, "rev": 2, "level": {"…": "…"}, "title": {"tr": "Kış sabahı", "en": "Winter morning"}},
    {"id": 20261216, "date": "2026-12-16", "n": 250, "rev": 1, "level": {"…": "…"}},
    {"id": 20261217, "date": "2026-12-17", "n": 300, "rev": 1, "level": {"…": "…"}}
  ]
}
```

**Alanlar:**

| Alan | Anlamı |
|---|---|
| `on` | `false` ise bulmaca hiç gösterilmez. Kapalıyken de `days` gönderilmez. |
| `from` | Bulmaca, oyuncu bu bölümü **kazandıktan sonra** açılır. Varsayılan 10, yani 11. bölüme gelen oyuncu görür. |
| `at` | Yeni bulmaca saati: cihazın yerel saatinde gece yarısından sonraki dakika (0–1439). Varsayılan 0 = 00:00. Panel yalnızca tam saat sunar. |
| `reward` | Çözünce verilen jeton. |
| `clean` | Yardımsız çözülürse ödül çarpanı: 1, 1.5, 2, 2.5 ya da 3. Varsayılan 2 → 400 jeton. Sonuç tam sayıya yuvarlanır. |
| `days` | Pencere içindeki hazır günler, tarihe göre sıralı. Hazır olmayan gün listede yoktur. |
| `days[].id` | Bulmacanın kimliği, `YYYYMMDD` tam sayısı. Kayıt (`save.dp.id`) ve olaylar bunu kullanır. |
| `days[].rev` | Günün sürümü (tam sayı, artar). Bulmaca ya da başlık panelde değişince artar. Cihaz `id` ile birlikte saklar ve `dph`'de geri gönderir. |
| `days[].date` | Takvim günü, `YYYY-MM-DD`. |
| `days[].n` | Bölüm numarası; günden güne değişebilir. Bulmaca `unpack(n, level)` ile açılır (meydan okumadaki `base + k` gibi). Oyuncunun ilerlemesine, şehrine, kartpostalına ve yıldız toplamına dokunmaz. |
| `days[].level` | Paketlenmiş bölüm; yayındaki bölümlerle aynı biçim ve doğrulama (`validPacked`). Telefonda üretim yok. Cihaz bu `id.rev`'i `dph`'de bildirdiyse gelmez. |
| `days[].title` | İsteğe bağlı. `{dil: metin}`; boş diller İngilizceyi kullanır. Çoğu günde yoktur. `level` gibi, `dph`'de bildirilen günde gelmez. |

**Bugünün bulmacası hangisi:**
- Cihazın yerel saatinden hesaplanır: `bugün = yerelTarih(şimdi − at dakika)`. `date` bu güne eşit olan gün oynanır.
- Yerel saat kullanıldığı için herkes kendi takvim gününün bulmacasını oynar. Aynı tarihin bulmacası herkese aynıdır.
- Bulmaca günü ile seri günü ayrıdır: seri her zaman yerel gece yarısında döner (nottaki kural).

**Pencere:**
- Sunucu, UTC tarihine göre **dünden 2 gün sonrasına kadar** (4 gün) hazır olanları gönderir. Bu, hem en batıdaki hem en doğudaki saat dilimini kapsar.
- Cihaz gelen günleri saklar. Çevrimdışı açılışta elindeki günlerden bugününkünü oynatır. Yani 2 güne kadar çevrimdışı kalan oyuncu da oynayabilir.

**Değişiklik ve kilit:**
- Geçmiş günler (UTC bugünden önce) panelde kilitlidir. Bugün ve sonraki günler değiştirilebilir.
- Bugünü (ve doğuda başlamış olabilecek yarını) değiştirirken panel "bazı oyuncular bugünün bulmacasını çözmüş olabilir" diye uyarır.
- Yeniden üretilen gün, yenisi hazır olana kadar eskisiyle (eski `rev`) gönderilmeye devam eder. Yenisi hazır olunca `rev` artar.
- Oyun tarafı: aynı `id` için `rev` değişirse yeni bulmacayı kaydeder. Oyuncu o günü eski haliyle zaten çözdüyse çözülmüş sayılır
  (ödül ikinci kez verilmez); yarıda bıraktıysa yeni haliyle baştan başlar. (Öneri; son karar oyun tarafının.)

**Cihazın saklaması ve `dph`:**
- Cihaz her günün `level`'ını `id` ve `rev` ile saklar; 7 günden eski olanları silebilir.
- Her açılışta elindeki pencere günlerini `dph` ile bildirir. Gelen listede `level` olan gün yenidir ya da değişmiştir: kaydeder.
  `level`'sız gelen gün elindekiyle aynıdır. Listede olmayan gün sunucuda henüz hazır değildir.
- Böylece normal bir açılışta yalnızca yeni gün iner (yaklaşık 1.2 KB).

**Panel tarafı (oyunu etkilemez, bilgi için):** Bulmacalar panelde gün gün bir **üretim listesiyle** planlanır
(her satırda zorluk, hakem bot, çarpan, bölüm numarası). Liste sıradaki boş günlere yerleşir. Liste bitince
**otomatik ayar** açıksa boş gün 2 gün kala o ayarla üretilir; kapalıysa üretilmez ve panel uyarır. Böyle bir günde
`days` listesinde o gün olmaz: oyun o gün bulmaca göstermemeli (kartı gizler ya da "bugün bulmaca yok" der).

## `records`: kişisel rekorlar

```json
"records": {"from": 21}
```

| Alan | Anlamı |
|---|---|
| `from` | Rekor ekranı ve "Yeni rekor!" oyuncu bu bölümü **kazandıktan sonra** görünür. Varsayılan 21. Önceki rekor için ayrıca bir eşik yok. |

## `notify` ekleri: bulmaca metni ve seri hatırlatması

Var olan `notify` alanına (Bildirimler sayfası) iki alan eklendi. `notify.on` `false` iken hiçbiri gelmez (eskisi gibi).

```json
"notify": {
  "on": true,
  "daily": {"hour": 19, "texts": {"tr": "Günlük hediyen hazır 🎁", "…": "…"}},
  "missed": {"days": [3, 7], "hour": 19, "texts": {"…": "…"}},
  "puzzle": {"texts": {"tr": "Günün bulmacası hazır 🧩 Hediyen de seni bekliyor", "…": "…"}},
  "streak": {"on": true, "hour": 20, "min": 2, "texts": {"tr": "{n} günlük serin bitmek üzere 🔥 Bugün 1 bölüm kazan", "…": "…"}}
}
```

| Alan | Anlamı |
|---|---|
| `puzzle.texts` | Günlük bildirim (`daily`), oyuncunun bulmacası açıksa (`daily.on` ve `from` geçilmiş) bu metni kullanır. Saat ve açma/kapama `daily`'ninkidir; `daily` yoksa bu da gönderilmez. 16 dilin hepsi dolu gelir. |
| `streak.on` | Akşam seri hatırlatması açık mı. Varsayılan `true`. `streak.on` (seri özelliği) `false` ise de gönderilmez. |
| `streak.hour` | Saat, oyuncunun yerel saatiyle (6–22). Varsayılan 20. |
| `streak.min` | Serisi en az bu kadar gün olan oyuncuya (1–30). Varsayılan 2. |
| `streak.texts` | Dil başına metin (1.3.0: 16 dil, boş dilde İngilizce); `{n}` seri günü sayısıyla değiştirilir. |

Kural: seri hatırlatması, serisi en az `min` gün olan ve **o gün bölüm kazanmamış** oyuncuya, `hour`
saatinde, günde bir kez gider. Oyuncu o gün kazanınca o günün hatırlatması iptal edilir.
Bildirimden açılış `notify` olayıyla (`k: "streak"`, `act: "open"`) bildirilir; panel "Bildirimden açtı" sayısına katar.

## Kapatma yolları (güncelleme beklemeden)

Yeni bir özellikte sorun çıkarsa panelden, oyuncunun bir sonraki açılışında kapanır:

| Özellik | Nasıl kapatılır |
|---|---|
| Seri (bilet, sandık, kurtarma) | Ayarlar → Seri ve bulmaca → **Seri özelliği: Kapalı** (`streak.on: false`) |
| Günün bulmacası | Aynı sayfada **Günün bulmacası: Kapalı** (`daily.on: false`) |
| Rekorlar | Aynı sayfada **Rekorların açıldığı bölüm** en yükseğe, 5000 (`records.from: 5000`): ekran ve "Yeni rekor!" kimseye görünmez; sayaçlar sessizce sürer |
| Seri hatırlatması | Bildirimler → **Seri hatırlatması: Kapalı** (`notify.streak.on: false`) |
| Bulmaca bildirim metni | Ayrı anahtarı yok: `daily.on: false` olunca eski günlük hediye metni kullanılır |
| Bütün bildirimler | Bildirimler → **Bildirimler: Kapalı** (`notify.on: false`, oyun kurduklarını da siler) |

## Olaylar (`POST /e`)

Sunucu bu üç olayı artık kabul eder (eskiden bilinmeyen adlar atılıyordu). Ortak alanlar (`v`, `os`, `pid`…)
her olaydaki gibi. Bu ortak adlar (`e`, `ts`, `v`, `lang`, `os`, `inst`, `day`, `lv`, `tier`, `try`, `res`, `pid`)
sunucuda ayrı sütunlara gider; olaya özel alan olarak kullanılmaz (bu yüzden rekor değeri `val`, deneme sayısı `tries`).
Evet/hayır alanları (`x2`, `clean`) `1` ya da `true` olarak gönderilebilir.

| Olay | Alanlar |
|---|---|
| `streak` | `n` (seri günü, işlemden sonraki), `act`: `count` (bugün seriye sayıldı), `claim` (bilet ya da sandık alındı; `k`: `ticket` / `chest`, `x2`: 1 ise sandık reklamla 2 katı alındı), `save_ad`, `save_coin`, `break` (seri sıfırlandı; `was`: önceki `n`) |
| `dp` | `id` (`YYYYMMDD`), `act`: `start` / `win` / `fail`. `win` ayrıca `clean` (1 = yardımsız), `tries` (kaçıncı deneme), `moves` (hamle), `stars`, `sec` (çözüm süresi, saniye) ve `coins` (verilen jeton; yalnızca ilk çözümde 0'dan büyük) taşır. |
| `share` (var olan olay) | Bulmaca paylaşılınca ayrıca `dp` (`id`). |
| `record` | `k` (`winStreak`, `streak`, `dpSolved`, `dpFirstTry`, `dpMoves`), `val` (yeni değer) |

Panel bunlardan takvimde günün "%x çözdü" oranını (o `id`'de `start` eden oyunculardan `win` edenlerin oranı),
ve Günün bulmacası sayfasında son 7 günün seri ve bulmaca özet kartlarını çıkarır (verilen jeton toplamı ve
ilk çözüm süresinin ortancası `coins` ve `sec`'ten; aynı bulmacanın tekrar çözümü bir kez sayılır).
