# Gelir ve ölçüm sözleşmesi

*1.2.0 ile başladı; 1.3.0'a göre güncel (fiyatlar, Başlangıç Paketi). Olayların tam listesi `docs/gelir/analitik.md`.*

Kullanıcı kararı (2026-12-16): aşağıdakilerin hepsi 1.2.0 ile çıktı. Kaynak: `~/Desktop/BaggageBelt-Arastirma-Raporu.md`, Bölüm 3 ve 5.
Bu belge değişirse önce koordinatöre söyle.

## 1. Ürünler

| Kimlik | Tür | İçerik | Fiyat | Not |
|---|---|---|---|---|
| `com.sixfin.bagajbandi.rescue2` | tüketilir, `kind: 'rescue'` | kaybettiğin yerden devam + 3.000 jeton + 3 joker | 4,99 $ | Kaybetme ekranında artık bu sunulur. |
| `com.sixfin.bagajbandi.noadsplus` | tüketilmez, `kind: 'noadsplus'` | reklamsız + 4.000 jeton + her jokerden 4 (1.3.0; önce 1.500 + 2) | 8,99 $ (1.3.0; önce 4,99 $) | Yalnızca mağazada: Jeton sekmesinin en üstünde, Vitrin açıksa Vitrin'in jeton satırlarının üstünde (kullanıcı kararı, 16 Aralık). |
| `com.sixfin.bagajbandi.rescue` | tüketilir | değişmez (1.000 + 1, 2,99 $) | 2,99 $ | 1.1.0 için mağazada kalır. 1.2.0 sunmaz ama listede tutar (yarım kalan işlem gelirse içeriği verilir). |
| `com.sixfin.bagajbandi.noads` | tüketilmez | değişmez | 5,99 $ (1.3.0; önce 3,99 $) | Kalır. |
| `com.sixfin.bagajbandi.starter` | tüketilir, `kind: 'starter'` | 2.500 jeton + her jokerden 3 + bir araç görünümü (`car-van`) | 1,99 $ | 1.3.0, tek seferlik teklif (aşağıda). |

- `noadsplus`'ın jeton ve jokeri **bir kez** verilir: geri yüklemede (restore) ve yeniden kurulumda yalnızca reklamsızlık döner. Kayıtta `plusGranted` gibi bir işaret tutulur.
- `noads` ya da `noadsplus` sahibiyse ikisi de satılmaz; reklamsız oyuncuya paket gösterilmez.
- Ürünleri App Store Connect ve Play Console'da **kullanıcı** açar (kimlikler yukarıdaki gibi; mağaza adları ve açıklamaları `docs/gelir/uygulama-ici-urunler.md`).
- **Başlangıç paketi (1.3.0, `src/core/starter.ts`, `src/services/starter.ts`):** panelde `shop.starter = {on, from, hours}`, varsayılan `{on: true, from: 15, hours: 24}`. `from`. bölüm (ya da sonrası) ilk kazanılınca teklif hazır olur (`save.starter.ready`); süre ana sayfada alt sayfa ilk gösterildiğinde başlar (`save.starter.at`) ve `hours` saat sürer, böylece 15. bölümden sonra bir gün gelmeyen oyuncu teklifi görmeden kaçırmaz. Mağaza fiyatı bilinmeden alt sayfa açılmaz, süre başlamaz. Teklif sürerken Mağaza sekmesinde küçük sayaç ("23 sa", son saatte "45 dk"). Satın alınınca ya da süre dolunca bir daha gösterilmez; panel `on: false` derse hiç gösterilmez. Reklamsız oyuncuya da gösterilir. İçerik oyuncu başına **bir kez** verilir (`save.starter.granted`); geri yüklemede bir şey verilmez (tüketilir ürün), yarım kalan işlem gelirse bir kez verilir. Görünüm zaten sahip olunansa onun yerine görünümün jeton değeri (panel fiyatı, yoksa kodaki fiyat) jetona eklenir. Ana sayfada bir kez alt sayfa, Vitrin'in en üstünde kart (arayüz tasarım gelince bağlanacak). Olaylar: `shop` (`id: 'starter'`, `place: 'sheet' | 'showcase'`) ve teklif gösterilince `starter_show` (`place`, `lv`, `left` dakika).
- Olay: mevcut `shop` olayı, `id: 'rescue2' | 'noadsplus'`. `place`: rescue2 için `'fail'`; noadsplus için Jeton sekmesindeki karttan `'card'`, Vitrin'deki karttan `'showcase'`.

## 2. Kaybetme ekranında reklamla devam (panelden)

`/levels.json` içindeki `ads` nesnesine isteğe bağlı alan: `cont: { from: 1–500, max: 0–5 }`.
- `from`: reklamla devamın çıktığı ilk bölüm. `max`: bir denemede en fazla kaç kez (0 = hiç).
- Varsayılan `{ from: 1, max: 2 }` (bugünkü davranış). Alan yoksa ya da bozuksa varsayılan geçerli; bozuk `cont` öteki reklam ayarlarını bozmaz.
- 1.1.0 istemcileri bu alanı yok sayar (bugünkü doğrulama yalnızca on/from/every/gap'a bakıyor).
- Panelde "Reklam ayarları" sayfasına iki alan.

## 3. Kurulum kaynağı (bir kez, kimlik toplamadan)

Yerel eklenti `BBAttr` (iOS ve Android aynı JS adı):
- `BBAttr.get(): Promise<{ token?: string; referrer?: string; installTs?: number; clickTs?: number }>`
- iOS: `AAAttribution.attributionToken()` (AdServices). ATT izni gerekmez.
- Android: Play Install Referrer kitaplığı (`referrer`, `installTs`, `clickTs`).

Oyun (ortak):
- iOS'ta belirteci Apple'a cihazdan gönderir (`POST https://api-adservices.apple.com/api/v1/`, gövde: belirteç metni). Cevaptan yalnızca `attribution, campaignId, adGroupId, keywordId, countryOrRegion, adId` alanları alınır. 404 gelirse birkaç kez, en fazla 24 saat içinde yeniden dener.
- Olay `attr`, kurulum başına bir kez: `{ plat, asa?: {...yukarıdaki alanlar}, ref?: string (en fazla 200 karakter), it?: installTs, ct?: clickTs }`. Kaynak bulunamazsa `{ plat, none: true }`.

## 4. Reklam geliri

Her reklam gösteriminin tahmini geliri (AdMob "paid event" / `OnPaidEventListener`, `GADPaidEventHandler`):
- `@capacitor-community/admob` 8.x bu olayı JS'e veriyorsa o kullanılır; vermiyorsa yerel geliştirici kendi dinleyicisini ekler ve `BBAdRev` eklentisi `paid` olayı yayar: `{ fmt: 'rew' | 'int', micros, cur, prec, net }` (`net`: geliri getiren ağın adı, `responseInfo.loadedAdNetworkResponseInfo`).
- Olay `ad_rev`: `{ fmt, place, micros, cur, prec, net, lv }`.

## 5. Hata kaydı

Olay `err`: yakalanmamış JS hataları ve reddedilen sözler. `{ msg (≤200), src (dosya adı, yol yok), line, col }`. Oturum başına en fazla 5, aynı mesaj bir kez.

## 6. Ortak reklam ağları (yalnızca ödüllü ve geçiş)

Unity Ads, Liftoff (Vungle), Mintegral. Meta yok. AppLovin 1.2.0'dan çıkarıldı (kullanıcı kararı).
- iOS: Google'ın SPM adaptör paketleri + Info.plist'e bu ağların SKAdNetwork kimlikleri. AdMob motoru 1.1.0'a sabitli (`Package.resolved`): adaptörlerin bu sürümle uyumlu olduğu doğrulanmalı. Uymuyorsa koordinatöre söyle, sessizce sürüm yükseltme.
- Android: `com.google.ads.mediation:unity|vungle|mintegral` (Mintegral'in kendi maven deposu).
- Kod tarafında başka iş yok: ağları AdMob'daki "mediation" grupları seçer. Hesapları ve grupları **kullanıcı** açar. UMP onay formundaki ortak listesi AdMob'da güncellenir (kullanıcı).
- Test build'leri test reklamı kullanır; ortak ağları "Ad Inspector" ile denemek için test cihazı kimliği gerekir.

## 7. Gizlilik

- Gizlilik politikası (11 dil) bunları içeriyor: Apple/Google kurulum kaynağı, reklam geliri kaydı, hata kaydı, ortak reklam ağları; 1.3.0'da çanta ilerlemesi, Başlangıç Paketi teklifi ve oyuncuya özel reklam ayarı eklendi. Yer: https://sixfinstudio.com/tug-tag/privacy/ (`studio-site/tug-tag/privacy/`).
- App Store gizlilik etiketi ve Play Veri Güvenliği cevapları: `docs/yayin/gizlilik-etiketleri.md` (kullanıcı girer).

## 8. Panel

- `attr`, `ad_rev`, `err` olaylarını kabul et (mevcut `/e`).
- Yeni sayfa "Gelir ve kaynak": gün × platform; kaynak (kampanya / anahtar kelime / referrer) başına kurulum, D1, D7, reklam geliri, satın alma; ağ başına reklam geliri; ARPDAU. Hata sayfası: en sık hatalar.
- Reklam ayarlarına `cont` alanları.
- `/levels.json` ve bölüm dosyalarında sıkıştırılmış gövdeyi önbellekte tut (`gzipSync` her istekte çalışmasın).
- Test paneline (staging) önce; canlıya kullanıcı onayıyla.
