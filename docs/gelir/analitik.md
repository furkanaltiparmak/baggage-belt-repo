# Ölçüm (oyun istatistikleri)

*1.3.0'a göre güncellendi (Tug & Tag). Gelir olaylarının sözleşmesi `docs/gelir/olcum.md`.*

Amaç: **hangi bölümlerin fazla zor ya da fazla kolay olduğunu** gerçek oyunculardan görmek. Bu, `docs/oyun/uyarlanir-zorluk.md` raporundaki Aşama 0. Herkes yine aynı bölümleri oynar; veriye bakıp kötü bölümleri düzeltiriz.

## Ne gönderiliyor, ne gönderilmiyor

**Gönderilmeyenler:** isim, e-posta, cihaz kimlikleri (IDFV), reklam kimliği (IDFA), konum. Sunucu IP adresini kaydetmez. Başka uygulamalarla eşleştirme ya da reklam yok, bu yüzden ATT izni gerekmez.

**Oyuncu kimliği (build 5'ten itibaren):** oyun ilk açılışta rastgele bir kimlik (`save.pid`, UUID) üretir ve her olayla gönderir. Tekil oyuncu sayısını ve gerçek geri dönüşü (1., 3., 7. gün) bununla ölçeriz. Ayarlar'da görünür ve kopyalanır. İstatistik kapatılınca gönderim durur ama kimlik aynı kalır (yeniden açılınca aynı oyuncu olarak devam eder); yenisi yalnızca ilerleme sıfırlanınca üretilir. Oyuncu verisinin silinmesini isterse kimliğini gönderir, panelde **Veri silme** sayfasından silinir. App Store etiketinde **Tanımlayıcılar → Cihaz kimliği** (bağlı değil, takip yok, Analiz) olarak işaretlenmeli.

Her olayda ortak alanlar: olay adı, zaman, uygulama sürümü, dil, platform, oyuncu kimliği, **kurulum günü** (YYYY-AA-GG) ve kurulumdan bu yana geçen gün.

| Olay | Ne zaman | Önemli alanlar |
|---|---|---|
| `app_open` | Oyun açılınca | ulaşılan seviye, toplam galibiyet |
| `level_start` | Bölüm başlayınca | seviye, zorluk, **kaçıncı deneme**, üst üste kayıp, o bölümdeki en iyi yıldız (`best`, 0 = ilk kez) |
| `level_fail` | Rampalar dolunca veya hamle kalmayınca | seviye, deneme, bu denemedeki kaçıncı kayıp, kalan araba, rampa sayısı, rampa açmak işe yarar mıydı |
| `level_end` | Kazanınca, pes edince veya bölümden çıkınca (her denemede bir kez) | sonuç, yıldız, süre, dokunuş, **önü kapalı arabaya dokunuş**, kilitliye dokunuş, rampa doluyken dokunuş, **en sıkışık anda boş rampa**, kalan araba, kayıp ve devam sayıları (reklam / jeton / satın alma), kullanılan jokerler, alınan yardım paketi aşaması (`help`), bu denemeden önceki en iyi yıldız (`best`) |
| `booster` | Joker kullanılınca | joker, kaynağı (stoktan / jetonla / reklamla) |
| `ad_reward` | Ödüllü reklam bitince | yer (devam / 2 kat / joker / can), izlendi mi |
| `build` | Kartpostala parça eklenince | adım, maliyet, durak (`city`), parça (0–4), kart bitti mi |
| `bag` (1.3.0) | Bir durağın çantası tamamlanınca (etiket ve kartpostal) | durak (`city`), verilen jeton (`coins`) |
| `starter_show` (1.3.0) | Başlangıç Paketi teklifi gösterilince | yer (`place`), seviye (`lv`), kalan dakika (`left`) |
| `help_pack` | Yardım paketi gösterilince | aşama (artık hep 1), kaçıncı deneme, üst üste kaçıncı "baştan başla" (`run`, 8), rampa verildi mi |
| `review_ask` | Oyun Apple'ın puan isteme penceresini istediğinde (ilk kez 3 yıldızla kazanılan bölümde, 15., 45. ve 100. bölümden itibaren, en fazla 3 kez) | bölüm, kaçıncı istek. Pencerenin gerçekten çıkıp çıkmadığını Apple söylemez. |
| `tutorial` | 1. bölüm anlatımının her adımında | adım (1–4), bölüm başından beri saniye |
| `screen` | Ana ekran, Kartpostal, Bölümler veya oyun açılınca (değişince) | ekran |
| `tip` | Yeni mekanik veya joker ipucu kapanınca | ipucu, nasıl kapandı (`tap` dokunarak, `auto` araç çıkınca), açık kaldığı saniye |
| `shop` | Mağaza açılınca, bir ürüne dokunulunca | `open` / `buy`, ürün, sonuç (`ok`, `cancel`, `error`) |
| `session` | Uygulama arka plana geçince | oturum süresi, oynanan ve kazanılan bölüm |
| `share` | Kartpostal ya da günün bulmacası paylaşılınca | durak (`city`) ya da bulmaca günü (`dp`) |
| `cosm` | Görünüm ya da efekt alınınca, kullanılınca, denenince | ürün `id`, `act` (`buy`, `claim`, `use`, `try`, `trialover`, `hint`, `hinttap`), fiyat, satış |
| `chal` | Meydan okuma bölümü başlayınca, kazanılınca, kaybedilince, paket bitince | paket `cid`, bölüm `k`, `act` (`start`, `win`, `fail`, `done`), `clean`, `bonus` |
| `notice` | Duyuru gösterilince ya da dokunulunca | duyuru `id`, `act` (`show`, `tap`) |
| `notify` | Bildirim izni sorulunca, bildirim açılınca | tür `k`, `act` (`perm`, `deny`, `open`) |
| `gift` | Panelden gelen hediye alınınca | hediye sayısı, jeton, joker sayıları |
| `streak` (1.2) | Seri sayılınca, bilet ya da sandık alınınca, seri kurtarılınca ya da bozulunca | seri günü `n`, `act` (`count`, `claim`, `save_ad`, `save_coin`, `break`), `k` (`ticket`/`chest`), `x2` (sandık reklamla 2 kat), `was` |
| `dp` (1.2) | Günün bulmacası başlayınca, kazanılınca, kaybedilince | gün `id` (YYYYMMDD), `act` (`start`, `win`, `fail`); kazanınca `clean`, `tries`, `moves`, `stars` |
| `record` (1.2) | Kişisel rekor kırılınca | rekor `k`, yeni değer `val` |
| `attr` (1.2) | Kurulum başına bir kez, kaynak bulununca | `plat`; iOS: `asa` (`attribution`, `campaignId`, `adGroupId`, `keywordId`, `adId`, `countryOrRegion`); Android: `ref` (Play kurulum referrer'ı, ≤200), `it`, `ct` (kurulum ve tıklama zamanı, Unix saniye; 0 ise gelmez); bulunamazsa `none: true` |
| `ad_rev` (1.2) | Her reklam gösteriminde, AdMob'un tahmini geliri | `fmt` (`rew` / `int`), `place`, `micros`, `cur`, `prec`, `net` (geliri getiren ağ), `lv` |
| `err` (1.2) | Yakalanmamış betik hatası, oturumda en fazla 5 | `msg` (≤200), `src` (yalnızca dosya adı), `line`, `col` |

`level_start`, `level_end` ve `level_fail` ayrıca `lvv` taşır: bölüm panelden yayınlandıysa yayın numarası, paketteki haliyse 0. `level_end` ilk dokunuşa kadar geçen saniyeyi (`first`) ve gösterilen ipucu sayısını (`hints`, yalnızca ilk 10 bölümde) da gönderir.

Kod: `src/services/analytics.ts` (gönderim), `src/ui/ui.ts` (olaylar), `src/game/GameScene.ts` (`stats`: dokunuş sayıları).

## Oyuncunun kontrolü

- Ayarlar → **"Oyun istatistiklerini paylaş"**. Kapatınca gönderilmemiş olaylar da silinir.
- `VITE_ANALYTICS_URL` boşsa hiçbir şey cihazdan çıkmaz. Geliştirmede olaylar tarayıcı konsoluna ve `window.__events` dizisine yazılır.

## Nasıl gönderiliyor

Olaylar cihazda sıraya alınır (en fazla 400). 30 saniyede bir, oyun arka plana geçince ve sıra 50'yi bulunca toplu halde gönderilir. İnternet yoksa sonra yeniden denenir.

## Sunucu (Railway + PostgreSQL)

**Kurulu:** <https://baggagebelt-api.sixfinstudio.com> (kendi alan adımız; Railway'in `analytics-production-d062bb43.up.railway.app` adresi de çalışır ama oyun ve belgeler yalnızca alan adını kullanır. Railway projesi `baggage-belt-analytics`: `analytics` servisi ve `Postgres`). Yönetim paneli adresin kendisi: giriş sayfası açılır, yalnızca şifre sorar. Şifre bu bilgisayarda `server/railway/.dashboard-password` dosyasında (git'e girmez) ve Railway'deki `DASH_PASSWORD` değişkeninde. Güncelleme: önce `node scripts/sync-server.mjs` (oyunun bölüm kodunu ve paketteki bölümleri sunucuya kopyalar), sonra `server/railway` klasöründe `npx @railway/cli up --service analytics --detach`. Sunucu Node 24 ister (TypeScript dosyalarını doğrudan çalıştırır).

`server/railway/` klasöründe küçük bir Node sunucusu var (`server.js`). Tek bağımlılığı `pg`. Görevleri:
- `POST /e`: Oyundan gelen olayları alır ve PostgreSQL'e yazar. Tablo sunucu açılırken kendiliğinden oluşur (`schema.sql`).
- `GET /`: Yönetim paneline giriş (şifre `DASH_PASSWORD`; oturum 12 saat sürer). Soldaki menüde:
  - **Genel bakış:** son 24 saat, son 14 günün grafiği, kurulum gününe göre geri dönüş.
  - **Bölüm sağlığı:** her bölümün tablosu; zorluk bandının çok dışındakiler kırmızı. Bölüme tıklayınca düzenleyici açılır.
  - **Huniler:** 1. bölüm anlatımının adımları, ilk 30 bölüme ulaşma, mağaza.
  - **Oturumlar:** oturum süresi, ekranlar, ipuçlarının okunup okunmadığı.
  - **Ekonomi:** reklamlar, joker kullanımı, satın almalar, yardım paketi, kaybedince ne işe yarardı.
  - **Kartpostallar:** durak başına eklenen parça, biten kart, paylaşım.
  - **Bölüm düzenleyici:** bir bölümü gör (garaj çizimi, valiz sırası, bot kazanma oranı, gerçek oyuncular), yeni düzen üret (zorluk, mekanikler, rampa, bant), küçük ayar yap, toplu yeni bölüm üret. Her şey önce taslağa gider. Çözülemeyen bir düzen taslağa bile konmaz.
  - **Yayınlar:** taslakları yayınla, eski bir yayına dön, tüm yayınları durdur.
  Her sayfa tek bir uygulama sürümüne göre süzülebilir.
- `GET /levels.json`: Yayındaki bölümler. Oyun her açılışta buraya bakar (`src/services/remoteLevels.ts`), yeni yayını cihazda saklar ve paketteki aynı numaralı bölümün yerine kullanır. İnternet yoksa en son indirdiği kopyayla, hiç kopya yoksa paketteki bölümlerle oynanır. Yalnızca veri indirilir, kod değil (App Store 2.5.2, `docs/yayin/uyumluluk.md`).
- `GET /health`: Railway'in sunucunun ayakta olup olmadığını kontrol ettiği adres.

Veritabanı bağlantıları iki ayrı havuzda: oyunun uçları (`/e`, `/levels.json`, `/levels/N.json`, `/plan.json`, `/gifts*`) kendi küçük havuzunu kullanır (`PG_GAME_MAX`, varsayılan 4; sorgu sınırı 5 sn), panel sayfaları ve arka plan işleri ayrı havuzu (`PG_PANEL_MAX`, varsayılan 5; sorgu sınırı `PANEL_QUERY_MS`, varsayılan 30 sn). Böylece panelin ağır sayfaları (Genel bakış, Oyuncular) açıkken oyunun açılıştaki isteği beklemez. Süre sınırını aşan panel sayfası "Sorgu süre sınırını aştı" yazar. Sunucu açılırken günlüğe iki havuzun toplamını ve veritabanının `max_connections` değerini yazar. `levels.json` ile giden mağaza bilgisi 60 sn önbellekte tutulur; Mağaza sayfasında bir değişiklik kaydedilince hemen yenilenir.

Gizlilik: Sunucu istemcinin IP adresini okumaz, kaydetmez, günlüğe yazmaz. 24 aydan eski olaylar ve hediye kayıtları (gönderildiği güne göre) her gün silinir.

### Kurulum

1. Bu bilgisayarda bir kez Railway'e giriş yap (tarayıcı açılır):
   ```bash
   npx @railway/cli login
   ```
2. Gerisi `server/railway` klasöründen:
   ```bash
   npx @railway/cli init --name baggage-belt-analytics
   npx @railway/cli add --database postgres
   npx @railway/cli up --detach
   ```
3. Railway panelinde servisin **Variables** sekmesine şunları ekle:
   - `DATABASE_URL`: `${{Postgres.DATABASE_URL}}` (PostgreSQL servisine referans)
   - `DASH_PASSWORD`: pano şifresi
4. **Settings → Networking → Generate Domain** ile bir adres al, örneğin `baggage-belt-analytics.up.railway.app`.
5. Oyunda adres, sonuna `/e` eklenerek girilir: `src/config.ts` dosyasındaki `ANALYTICS_URL` varsayılanına ya da `.env.production` dosyasındaki `VITE_ANALYTICS_URL` alanına. Bundan sonraki derlemeler veri göndermeye başlar.

Adres oyunun içine yazıldığı için yayından sonra değiştirilmemeli.

## Gelir, kaynak ve hatalar (1.2.0)

Sözleşme: `docs/gelir/olcum.md`. Sunucu `attr`, `ad_rev`, `err` olaylarının yalnızca bilinen alanlarını,
sınırlar içinde saklar; bozuk olanı atar (`server/railway/revenue.js`, `cleanEvent`).

Paneldeki **Gelir ve kaynak** ve **Hatalar** sayfaları olaylar tablosunu taramaz. Her olay paketi gelince
yanındaki küçük özet tabloları güncellenir, sayfalar yalnızca bunları tarih aralığıyla (en çok 92 gün) okur:

| Tablo | İçerik |
|---|---|
| `active_days` | Oyuncu başına oynadığı her gün bir satır (oyuncunun kendi takvim günü: kurulum günü + gün). DAU ve D1/D7. |
| `money_daily` | Gün × platform × ağ ve tür (reklam) ya da ürün (satın alma): adet ve tutar (mikro). |
| `attr_installs` | Kaynağını bildiren kurulum başına bir satır: kaynak, kurulum günü, bugüne kadarki reklam geliri ve satın almaları (USD). Kaynak geç gelirse önceki gelir o oyuncunun olaylarından bir kez sayılır. |
| `err_daily` | Gün × sürüm × platform × mesaj × dosya: kaç kez. |
| `buy_place_daily` | Gün × sürüm × platform × ürün × yer: satın alma dokunuşu ve başarılı satın alma. Yer, `shop` olayındaki `place`: `card` (Jeton kartı), `showcase` (Vitrin), `fail` (Kaybedince); yoksa boş. Gelir ve kaynak sayfasında "Satın alma yeri", Ekonomi'de son 30 gün; oyuncu zaman çizelgesinde yer etiketi. |

- Satın alma tutarı liste fiyatıyla (USD, mağaza payı düşülmeden) tahmindir: `revenue.js` `PRICES`. Fiyat değişirse orası da değişmeli.
- Reklam geliri para birimiyle ayrı tutulur; kaynak tablosu ve ARPDAU yalnızca USD'yi toplar (AdMob hesabının para birimi USD).
- Tablolar bu kod yayına girdiğinde boş başlar; önceki günler için satır yoktur. 24 aydan eski satırlar olaylarla birlikte silinir.

## Rapor

Panel: `https://ADRES/` → Bölüm sağlığı. Aynı bölüm tablosunu SQL ile almak için Railway'de PostgreSQL servisinin **Data → Query** ekranında `server/railway/report.sql` çalıştırılabilir.

Her bölüm için şunları verir:
- kaç oyuncu ulaştı,
- ilk denemede yardımsız kazanma oranı,
- kazananların ortalama deneme sayısı,
- bırakma oranı,
- kazanma süresi,
- kayıp sayısı,
- reklamla devam sayısı.

**Nasıl okunur:**
- **İlk deneme kazanma oranı, hedef aralıktan çok düşükse** (ör. "normal" bölümde %20), bölüm fazla zor. üreticinin hedeflerini ya da o bölümü yeniden üretmeyi düşün.
- **Bırakma oranı komşularından belirgin yüksekse,** oyuncular orada oyunu kapatıyor. Ulaşan oyuncu sayısının bir sonraki bölümde sert düştüğü yerlere özellikle bak.
- **Önü kapalı dokunuş yüksekse,** oyuncu tahtayı okuyamıyor. Görsel bir sorun olabilir (ok yönü, sıkışık yerleşim).
- Bot kazanma oranı (bölüm üretimi, `docs/oyun/zorluk.md`) ile gerçek oran arasındaki fark, üreticinin hedeflerini ayarlamak için kullanılır.

## Gizlilik etiketleri

`ios/App/App/PrivacyInfo.xcprivacy` içinde **Ürün etkileşimi** ve (mağaza olayları için) **Satın alma geçmişi** olarak bildirildi: ikisi de kullanıcıya bağlı değil, takip yok, amaç Analiz. App Store Connect'teki gizlilik etiketlerinde de ikisini aynı şekilde işaretle (`docs/yayin/uyumluluk.md`).

## Yardım paketi işe yarıyor mu

`level_end` olayındaki `help` alanıyla, yardım paketi alan denemelerin kazanma oranı aynı bölümde paketsiz 4. denemelerle karşılaştırılabilir:

```sql
SELECT data->>'help' AS help, COUNT(*) AS attempts,
  ROUND(100.0 * COUNT(*) FILTER (WHERE res = 'win') / COUNT(*), 1) AS win_pct
FROM events WHERE name = 'level_end' AND try >= 4
GROUP BY help;
```

## Açık bölüm sınırı ve duraklar

Uygulamada ilk 100 bölüm var (`src/levels/chunk-000.json`); sonrakiler panelde üretilip yayınlanır. Oyuncular yalnızca **açık sınıra** kadar oynayabilir; varsayılan 100 (ilk 5 durak, `OPEN_DEFAULT` hem oyunda hem sunucuda). Panelin **Duraklar** sayfasından bir durağı ya da bir kısmını açınca yeni bir yayın oluşur, `levels.json` içindeki `open` değeri değişir, oyuncular bir sonraki açılışta yeni bölümleri görür. Sınırın ötesi oyunda "Yeni duraklar yakında" olarak görünür. Sınır düşürülürse, o bölümlere zaten ulaşmış oyuncular onları oynamaya devam eder.

### Durakların uçuş kodu

Bölümdeki uçuş tablosunda ("IST 342") durağın 3 harfli kodu görünür. `levels.json` durak planının yanında `codes` alanını gönderir: `cities` ile aynı sırada, her durak için bir kod (`"cities": [[20, null], …, [30, "Kapadokya|Cappadocia|…"]]`, `"codes": ["IST", …, "NAV"]`). Kod, cihaz yayını zaten indirmişken gelen kısa yanıtta (`have=` güncel) da gider. Eski uygulamalar bilmedikleri bu alanı yok sayar; `cities` biçimi değişmedi. `plan.json` her şehirde `code` alanını taşır.

Kodun kaynağı: durağın Duraklar sayfasında elle girilen kodu (`city_plan.code`), yoksa şehir havuzundaki IATA kodu (`server/railway/citypool.js` içindeki `CITY_CODES`, liste `docs/oyun/durak-havuzu.md`), o da yoksa yedek kural: İngilizce adın ilk 3 harfi, aksanlar atılır, yalnızca A–Z, büyük harf (`cityCodeFallback`; "Edirne" → `EDI`). Oyun, sunucudan kod gelmezse aynı yedek kuralı kullanır. Yayınlanan kodlar `level_releases.codes` sütununda saklanır; bu sütun boş olan eski yayınlarda kodlar yayının şehir adlarından aynı kurala göre çıkarılır. Kod değişikliği, isim değişikliği gibi Yayınlar'dan yayınlanınca oyuna gider.
