# Günlük seri ve günün bulmacası: panel ↔ oyun veri sözleşmesi (1.2.0)

Tasarım ve kurallar: `tasarim-seri-ve-gunun-bulmacasi.md` (ortak notlar). Bu dosya yalnızca oyunun sunucudan
okuduğu alanları ve gönderdiği olayları tanımlar. Panelde: **Seri ve bulmaca** (ayarlar) ve **Günün bulmacası**
(takvim) sayfaları.

## Nereden gelir

`GET /levels.json` cevabında iki yeni alan: `streak` ve `daily`. İkisi de hem tam cevapta hem `have=<id>`
kısa cevabında gelir (`ads`, `shop`, `challenge` gibi). Eski uygulamalar bu alanları yok sayar.

İsteğe bir parametre eklenir (isteğe bağlı, cevabı küçültür):

- `dpf=YYYY-MM-DD`: cihazın **henüz elinde olmayan ilk bulmaca günü**. Sunucu yalnızca bu tarih ve sonrasındaki
  günleri gönderir. Yoksa pencerenin tamamı gelir. Örnek: `/levels.json?have=24-1797…&dpf=2026-12-17`.

Sunucu bu alanları 60 sn önbellekte tutar; panelde bir değişiklik kaydedilince önbellek hemen yenilenir.
Değişiklik oyuncuya bir sonraki açılışta ulaşır.

## `streak`: günlük ödül, sandık, kurtarma

```json
"streak": {
  "tickets": [
    {"k": "coins", "n": 30}, {"k": "coins", "n": 40}, {"k": "coins", "n": 60},
    {"k": "crane", "n": 1}, {"k": "coins", "n": 80}, {"k": "sorter", "n": 1}
  ],
  "ticketAd": true,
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
| `tickets` | 1.–6. günün biletleri, tam 6 öğe, sırayla. |
| `tickets[].k` | Ödül türü: `coins` (jeton), `crane` (vinç), `sorter` (ayırıcı) ya da `dock` (rampa). Adlar hediyelerdeki ve jokerlerdeki adlarla aynı. |
| `tickets[].n` | Miktar: jeton 1–100000, eşya 1–99. |
| `ticketAd` | Bileti reklamla 2 katı alma açık mı. |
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
    {"id": 20261214, "date": "2026-12-14", "n": 250, "level": {"t": "h", "c": 7, "…": "…"}},
    {"id": 20261215, "date": "2026-12-15", "n": 250, "level": {"…": "…"}, "title": {"tr": "Kış sabahı", "en": "Winter morning"}},
    {"id": 20261216, "date": "2026-12-16", "n": 250, "level": {"…": "…"}},
    {"id": 20261217, "date": "2026-12-17", "n": 250, "level": {"…": "…"}}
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
| `days[].id` | Bulmacanın kimliği, `YYYYMMDD` tam sayısı. Bir kez gönderilen gün bir daha değişmez. Kayıt (`save.dp.id`) ve olaylar bunu kullanır. |
| `days[].date` | Takvim günü, `YYYY-MM-DD`. |
| `days[].n` | Bölüm numarası. Bulmaca `unpack(n, level)` ile açılır (meydan okumadaki `base + k` gibi). Oyuncunun ilerlemesine, şehrine, kartpostalına ve yıldız toplamına dokunmaz. |
| `days[].level` | Paketlenmiş bölüm; yayındaki bölümlerle aynı biçim ve doğrulama (`validPacked`). Telefonda üretim yok. |
| `days[].title` | İsteğe bağlı. `{dil: metin}`; boş diller İngilizceyi kullanır. Çoğu günde yoktur. |

**Bugünün bulmacası hangisi:**
- Cihazın yerel saatinden hesaplanır: `bugün = yerelTarih(şimdi − at dakika)`. `date` bu güne eşit olan gün oynanır.
- Yerel saat kullanıldığı için herkes kendi takvim gününün bulmacasını oynar. Aynı tarihin bulmacası herkese aynıdır.
- Bulmaca günü ile seri günü ayrıdır: seri her zaman yerel gece yarısında döner (nottaki kural).

**Pencere:**
- Sunucu, UTC tarihine göre **dünden 2 gün sonrasına kadar** (4 gün) hazır olanları gönderir. Bu, hem en batıdaki hem en doğudaki saat dilimini kapsar.
- Cihaz gelen günleri saklar. Çevrimdışı açılışta elindeki günlerden bugününkünü oynatır. Yani 2 güne kadar çevrimdışı kalan oyuncu da oynayabilir.
- Pencereye girmiş gün panelde **kilitlenir**: değiştirilemez, yeniden üretilemez. Panelde düzenlenebilir ilk gün UTC bugün + 3'tür.

**Cihazın saklaması ve `dpf`:**
- Cihaz her günün `level`'ını `id` ile saklar; 7 günden eski olanları silebilir.
- `dpf`, pencere içinde (yerel dünden başlayarak) elinde olmayan ilk tarihtir. Hepsi elindeyse, elindeki son günün ertesi.
- Böylece normal bir açılışta yalnızca yeni gün iner (yaklaşık 1 KB).

## Olaylar (`POST /e`)

Sunucu bu üç olayı artık kabul eder (eskiden bilinmeyen adlar atılıyordu). Ortak alanlar (`v`, `os`, `pid`…)
her olaydaki gibi. Bu ortak adlar (`e`, `ts`, `v`, `lang`, `os`, `inst`, `day`, `lv`, `tier`, `try`, `res`, `pid`)
sunucuda ayrı sütunlara gider; olaya özel alan olarak kullanılmaz (bu yüzden rekor değeri `val`, deneme sayısı `tries`).
Evet/hayır alanları (`x2`, `clean`) `1` ya da `true` olarak gönderilebilir.

| Olay | Alanlar |
|---|---|
| `streak` | `n` (seri günü, işlemden sonraki), `act`: `count` (bugün seriye sayıldı), `claim` (bilet ya da sandık alındı; `k`: `ticket` / `chest`, `x2`: 1 ise reklamla 2 katı), `save_ad`, `save_coin`, `break` (seri sıfırlandı; `was`: önceki `n`) |
| `dp` | `id` (`YYYYMMDD`), `act`: `start` / `win` / `fail`. `win` ayrıca `clean` (1 = yardımsız), `tries` (kaçıncı deneme), `moves` (hamle), `stars` taşır. |
| `record` | `k` (`winStreak`, `streak`, `dpSolved`, `dpFirstTry`, `dpMoves`), `val` (yeni değer) |

Panel bunlardan takvimde günün "%x çözdü" oranını (o `id`'de `start` eden oyunculardan `win` edenlerin oranı),
ve Günün bulmacası sayfasında son 7 günün seri ve bulmaca özet kartlarını çıkarır.
