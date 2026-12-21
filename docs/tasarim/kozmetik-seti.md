# Yeni kozmetik seti: uygulama notu (2. tur, seçilenler)

*Kayıt: 1.2.0 kozmetik seti kararları (Baggage Belt). 1.3.0'da temalar kalktı; görünümler (araç, valiz, bant, set) ve efektler kaldı (`docs/panel/kozmetik.md`, `src/core/cosmetics.ts`).*

Tasarım dosyası: "Baggage Belt temalar ve mağaza tasarımı"
- Slug `abbd3950-51e0-4167-a5fa-d294ca29e831`, sürüm `1797413012-6834`.
- https://claude.ai/artifact/ND1dQJQD34Ti1dkBv84hxL
- Yeni bölüm eski artboard'ların altında (y ≥ 8384). Main ve Hediye'ye dokunulmadı.
- Her panoda soldaki telefon, gerçek oyundan kaydedilmiş bir video oynatır (seviye 49, Berlin, ses kapalı).

## Kararlar (kullanıcı)
- **Seçilenler (13 öğe):**
  - Temalar: VIP Salon, İstanbul, Kapadokya, Paris, Amsterdam.
  - İzler: Pano Harfleri, Bagaj Etiketleri, Pist Işıkları.
  - Dokunma: Pasaport Damgası, Hedef Köşeleri.
  - Kutlama: Şehir Üstünde Havai Fişek, Biniş Kartı, Etiket Yağmuru.
- **Çıkanlar:** Yağmurlu Apron, Uçuş Rotası, Yön Okları, Yer Görevlisi, Kalkış Panosu. Kodlanmaz.
- **Set ve indirim yok.** Set kartı tasarımdan çıktı.
- **Hafif hareket varsayılan açık.**
- **Yeni mağaza kartı onaylı:** üstte oyun ekranı, altta temanın alt şeridi.
- **Amsterdam rampa çizgisi: krem `f4e6c8`.** Gerekçe:
  - Turuncu `ffb347`, turuncu bavul (`ff8a1f`) ile sarı bavulun (`f4c430`) tam arasında kalıyor. Rampada beklenen rengin bavul rengi gibi okunması riskli.
  - Krem hiçbir bavul rengine yakın değil, koyu yeşil zeminde net.
  - Kanal evlerinin beyaz pencere süsleriyle aynı dili konuşuyor.
- **VIP Salon fiyatı: 2.000 jeton** (kullanıcı kararı, 2026-12-16).

Hepsi `off: true` ile gelir, fiyatlar panelden değişebilir. Satırlar `src/services/panel.ts` CATALOG'a eklenir.

| Öğe | Katalog anahtarı | Jeton |
|---|---|---|
| VIP Salon | `theme:vip` | 2.000 |
| İstanbul: Boğaz Gecesi | `theme:istanbul` | 2.500 |
| Kapadokya Şafağı | `theme:cappadocia` | 2.500 |
| Paris: Bulvar Gecesi | `theme:paris` | 2.500 |
| Amsterdam: Kanal Boyu | `theme:amsterdam` | 2.000 |
| Pano Harfleri | `trail:flaps` | 1.500 |
| Bagaj Etiketleri | `trail:tags` | 1.200 |
| Pist Işıkları | `trail:runway` | 1.500 |
| Pasaport Damgası | `tap:stamp` | 800 |
| Hedef Köşeleri | `tap:focus` | 600 |
| Şehir Üstünde Havai Fişek | `win:fireworks` | 2.000 |
| Biniş Kartı | `win:boarding` | 1.800 |
| Etiket Yağmuru | `win:tags` | 1.500 |

## Kaynak dosyalar (prototip, repo dışında)
Klasör: `kozmetik-2-kaynak/` (bu notun yanında).
- `art2.py`: tüm tema çizimleri (SVG) ve paletler. `python3 art2.py` → `themes.json`.
- `themes.json`: her tema için palet, 4 katman (SVG metni) ve hareket listesi (tween ayarı).
- `inj.js`: çalışan oyuna enjekte edilen prototip:
  - temalar (`KZ.theme`);
  - izler ve dokunma (`KZ.hook`, `KZ.fx`);
  - kutlamalar (`KZ.watchWin`, `KZ.win`).
  - Efektlerin doku çizimi, zamanlamaları ve CSS'i birebir buradan alınabilir.
- `rec.mjs`: videoları kaydeden betik (başsız Chrome + ffmpeg).

## Ortak kurallar
- Bant, bavul ve garaj hücrelerinin üstüne hiçbir şey çizilmez. Dekor yalnızca şu yerlere gelir:
  - kenar boşlukları (x 0–66 ve 714–780);
  - rampa zemini (`decorBelow`, araba üstüne park eder);
  - yol bandı;
  - garaj çerçevesi;
  - alt şerit (y 1293–1552).
- Simetri: `mirror()`.
- Katmanlar `bake()` ile pişirilir. Hareket eden parçalar ayrı küçük sprite'lardır.
- Pop-up'larda uçak ikonu yok.
- Koordinatlar oyun pikseli (780×1688).

## Temalar

### Paletler
`themes.ts` alan sırası.

| id | ground | beltEdge | belt | beltIn | slat | hood | bay | bayLocked | road | roadLine | garage | cell | cellEdge | accent |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| vip | 15110e | 0b0806 | 2b231d | 221b16 | 3a2f26 | 0b0806 | e3c07a | 5a4a3a | 0e0b09 | 8a7350 | 1a1410 | 1f1813 | 3a2d21 | c9a25e |
| istanbul | 0b2233 | 061521 | 1c3a50 | 163246 | 274a63 | 061521 | f2c14e | 3f6280 | 081b29 | 6f93b0 | 0d2b3f | 103247 | 214b66 | 3fa7b8 |
| paris | 1f2238 | 121424 | 363a54 | 2c2f47 | 454a66 | 121424 | f3d9a4 | 5f6480 | 171a2b | 9a917c | 262a42 | 2b2f4a | 42476a | 3b6b55 |
| amsterdam | 0f2a27 | 071a18 | 22443f | 1b3a36 | 2c544d | 071a18 | f4e6c8 | 44665f | 0b221f | 79a39b | 12322e | 153934 | 29524b | 9a5436 |
| cappadocia | 2a2040 | 181026 | 40355a | 362c4e | 4e426a | 181026 | ffc78a | 685c80 | 1e1730 | 9d8bb6 | 30254a | 352850 | 4b3d6c | e39b6b |

### Katmanlar
Her tema için, `themes.json` içinde:

| Katman | Derinlik | Yer | İçerik |
|---|---|---|---|
| `below` | 0 | arka plan grafiğinin hemen üstü | kenarlar, yol, alt şerit |
| `dock` | 0.2 | `dockDecor` ile aynı | rampa süsü, arabanın altında |
| `mid` | 0 | ilk araba Container'ından önce | garaj çerçeve süsü |
| `top` | 7.5 | bant kapaklarının (7) üstü | bant ucu kapak süsü; yalnızca x 38/742 kapakları |

Her katman 780×1688 tek doku. Gerçek uygulamada `below`, `dock` ve `mid` mevcut `bake()` dokularıyla birleştirilebilir. `top` küçük; 2 kapak ayrı sprite da olabilir.

### İçerik
**VIP Salon** (baştan yeniden). Araştırma: Emirates First, Qantas First (Marc Newson), Cathay "The Wing", Qatar Al Safwa, Zürih Senator, Brüksel "The View". Kaynaklar `KzVipArastirma` panosunda.
- Yol: balıksırtı ceviz parke, sarkıt lamba ışık havuzları, pirinç kakma çizgiler (y 451/497), gömme zemin ışıkları.
- Kenarlar: ceviz lambri, pirinç aplikler (y 700/1000, aynalı), çok soluk mermer damar.
- Rampalar: ince pirinç çerçeve, art deco güneş motifi (y≈378).
- Garaj: çift pirinç çerçeve, basamaklı deco köşeler, deri dikiş çizgisi. Pirinç bant kapakları.
- Alt şerit, yukarıdan aşağı:
  - tavan spotları;
  - boydan cam cephe: gece pisti, kenar ışıkları, mavi taksi ışıkları, iki geniş gövde uçak (ışıklı pencereler);
  - pirinç kayıtlar (x 130/260/520/650);
  - ortada arkadan aydınlatmalı şişe rafı (3 raf);
  - sarkıt lambalar;
  - pirinç tezgâh;
  - yeşil mermer bar önü, ayak demiri.

**İstanbul: Boğaz Gecesi**
- Alt şerit:
  - gece göğü, hilal;
  - Asya yakası ışıkları;
  - köprü kuleleri x 230/550, alttan aydınlatmalı, kırmızı tepe;
  - kablo ve askılarda ışık, tabliye ışıkları;
  - solda aydınlatılmış cami (kubbe ve 4 minare);
  - Galata (x 640) ve Kız Kulesi;
  - deniz ve degrade yansımalar.
- Yol ve kenarlar: İznik yıldız deseni, turkuaz ışık havuzları, iki kenarda ışık dizisi.
- Rampalar: İznik pano çerçevesi, altın rozet, lale.
- Garaj: altın-turkuaz çerçeve, köşelerde 8 kollu yıldız. Bant kapakları turkuaz çini.

**Paris: Bulvar Gecesi**
- Alt şerit:
  - mansart çatılar, bacalar, ışıklı çatı pencereleri (aynalı);
  - altın Eyfel (bacaklar, kemer, iki platform, tepe);
  - rıhtım, Seine;
  - fener direkleri.
- Kenarlar: Haussmann cepheleri, ışıklı pencereler, dökme demir balkonlar.
- Yol: parke taş yayları. Kafe tentesi y 500–532, yeşil-krem çizgi, fistolu.
- Rampalar: Art Nouveau kıvrım. Bant kapakları yeşil-krem çizgi.

**Amsterdam: Kanal Boyu**
- Alt şerit:
  - alınlıklı kanal evleri (basamak, boyun, çan, sivri), pencerelerin yaklaşık üçte biri ışıklı, aynalı;
  - tuğla kemer köprü x 262–518: 23 kemer ampulü, 15 korkuluk ampulü, iki bisiklet, iki fener;
  - kanal, yansımalar, noktalı kemer yansıması.
- Yol: klinker tuğla, y 430'da Amsterdammertje direkleri, kırmızı bisiklet yolu (y 500–522) ve bisiklet işaretleri.
- Kenarlar: tuğla duvar, çerçeveli pencereler (her üçünden biri ışıklı).
- Rampalar: lale kasalı bisiklet (×1,6). Bant kapakları kırmızı.

**Kapadokya Şafağı**
- Alt şerit:
  - şafak degradesi, güneş parıltısı;
  - üç katman peri bacası (uzak, orta, yakın); şapkalı, güneş yönünde kenar ışığı, katman çizgili;
  - orta ve yakın katmanda ışıklı mağara pencereleri;
  - yumuşak zemin tepesi;
  - uzak balon filosu (8 balon).
- Kenarlar: 2+2 çizgili sıcak hava balonu, simetrik.
- Yol: kilim deseni, y 442 ve y 510'da kilim bordürleri.
- Rampalar: kilim yan baklavaları ve "elibelinde". Bant kapakları kilim.

## Hafif hareket: maliyet
Varsayılan açık. Bütün tema hareketleri:
- **sonsuz tween**: `repeat: -1` ya da `loop: -1`;
- **sahne tween yöneticisinde** çalışır.

Bunun sonuçları:
- `GameScene.pace()` sonsuz tween'leri "meşgul" saymıyor, yani **boşta 30 fps korunur**. Sonlu bir tween (ör. tek seferlik ışık) eklenirse oyun 60'ta kalır. Bu yüzden yalnızca sonsuz tween kullanın.
- Oyun döngüsü uyuyunca (`game.loop.sleep()`: arka plan, menüler, kazanma ekranı) tween'ler de durur. **Ayrı timer, rAF ya da CSS animasyonu kullanılmaz.**
- Hepsi her karede yalnızca alfa, x/y, açı ya da `tilePositionX` değiştirir. Doku çizimi olmaz.
- Hareketsiz seçenek: panelde ya da ayarda "hafif hareket" kapatılırsa sprite'lar eklenir, tween başlatılmaz.

| Tema | Hareket | Nesne | Tween | Süre ve sıklık |
|---|---|---|---|---|
| VIP | Sarkıt lambalar (alt şerit, 780×140) | 1 image | alpha .78↔1, yoyo, Sine | 2,6 sn |
| VIP | Kanat ışıkları (18,1346) ve (762,1346) | 2 image (24×24) | alpha .08↔1, 160 ms, hold 80, repeatDelay 1500; ikincisi 700 ms gecikmeli | 1,7 sn'de bir |
| VIP | Taksi ışığı (y 1444) | 1 image (32×16) | x −20→800 | 16 sn, 3 sn ara |
| İstanbul | Köprü kolyesi rengi (780×140) | 1 image | alpha 0↔.9, yoyo, hold 1500 | 4 sn |
| İstanbul | Deniz parıltısı (y 1482) | 1 tileSprite 780×60 | tilePositionX 0→−260 | 9 sn |
| İstanbul | Vapur (y 1486) | 1 image (68×30) | x −60→840 | 38 sn, 4 sn ara |
| İstanbul | Mozaik lambalar (kenarlar, y 640/940) | 4 image (60×90) | alpha .8↔1, yoyo | 2,2–2,7 sn |
| Paris | Eyfel ışını (tepe 390,1308) | 1 image 420×20, origin (0,.5) | angle −170↔−10, yoyo | 9 sn |
| Paris | Saat başı pırıltı (Eyfel üstü) | 1 image (120×180) | alpha 0↔1 ×10, loopDelay 8000 | 8 sn'de bir, 2,4 sn |
| Paris | Seine parıltısı (y 1492) | 1 tileSprite 780×56 | tilePositionX 0→−260 | 11 sn |
| Amsterdam | Kanal parıltısı (y 1476) | 1 tileSprite 780×74 | tilePositionX 0→−260 | 12 sn |
| Amsterdam | Tekne (y 1490) | 1 image (94×26) | x 860→−80 | 30 sn, 5 sn ara |
| Kapadokya | Kenar balonları (y 680/1060, x 30/750) | 4 image | y ±10 px, yoyo, Sine | 3,6–4,8 sn |
| Kapadokya | Uzak balonlar (alt şerit, 780×100) | 1 image | y 1366↔1350, yoyo | 9 sn |

En kalabalık tema İstanbul: 7 nesne, 7 tween. Hepsi pişmiş dokunun üstünde küçük alanlar. Tek tam genişlik görüntüler (lambalar, kolye, uzak balonlar) yalnızca alt şeritte ve 140 px yüksek.

## İzler
Ortak kurallar:
- İz arabanın arkasında, araba merkezinden 40 px geride doğar. Derinlik 3: bavulların (5) altında.
- Mevcut `Trail` sınıfına yeni tür olarak eklenir. `REDUCED_MOTION`'da kapalı.
- İzler sonlu tween'dir, araba hareket ederken zaten 60 fps; araba durunca biter.

**Pano Harfleri (`flaps`)**
- Doku: 44×56 karo, bölüm açılırken şehrin harfleri için bir kez çizilir (en çok 10 harf). Görünüm:
  - koyu degrade pano, ortadan bölünmüş (koyu çizgi ve 1 px açık çizgi);
  - yan menteşeler;
  - sarı (`ffc72c`) Barlow Condensed 700, 40 px harf.
- Sürüş:
  - araba 30 px gittikten sonra başlar, sonra her 46 px'te bir harf (boşluklar atlanır);
  - açılış: scaleY 0→.95, 170 ms, Back.out;
  - 620 ms sonra alfa 0, ölçek .55, y +14, 420 ms Quad.in;
  - sonra yok edilir.
- Şehir adı bölümün varışı (HUD'daki `→ BERLİN`).

**Bagaj Etiketleri (`tags`)**
- Doku: 7 etiket (IST, CDG, AMS, JFK, NRT, FCO, DXB), 92×44, bir kez çizilir. Görünüm:
  - kâğıt degrade (krem, manila, beyaz);
  - renkli şerit, metal halkalı delik, ip;
  - Barlow Condensed 25 px kod.
- Sürüş:
  - her 34 px'te bir etiket, ölçek .62;
  - sırayla sağa ve sola 46–86 px savrulur, 140–260° döner (900 ms Cubic.out);
  - 520 ms sonra 380 ms'de söner.

**Pist Işıkları (`runway`)**
- Işın: son 900 ms'lik yol tek Graphics'e, ADD karışımda üç çizgiyle çizilir:
  - 18 px `6fa8ff` α .10;
  - 7 px `bfdcff` α .28;
  - 2,5 px beyaz α .9.
  - Yaşa göre söner. Gökkuşağı iziyle aynı yöntem; tek sürekli ışın kuralına uyar.
- Kenar ışıkları:
  - her 26 px'te iki yanda (±16 px) birer parıltı (`kz-glow`, 64×64 radyal), ADD karışım;
  - renk: sol `dcecff`, sağ `9fd0ff`;
  - ölçek 0→.42 (120 ms Back.out), 380 ms sonra 520 ms'de söner.

## Dokunma
- Efekt dokunulan arabanın konumunda doğar ve **arabayı takip eder**: bir Container, her karede `cart.x/y`'ye taşınır. Araba kalkınca efekt onunla gider.
- Derinlik 30. Sonlu tween; dokunuştan sonra oyun zaten 2,5 sn 60 fps'te kalıyor.

**Pasaport Damgası (`stamp`)**
- Doku (150×150), bir kez çizilir:
  - çift halka (6 px ve 2 px) ve iç halka;
  - kavisli yazı "BAGGAGE BELT ★ BİNİŞ ★";
  - ortada kalın tik;
  - `destination-out` ile 140 noktalık aşınmış mürekkep;
  - renk `ffc72c`.
- Animasyon:
  - ölçek 1.25→.56, alfa 0→.95, açı −24→−12; 120 ms Cubic.in;
  - çarpınca parıltı halkası (`kz-ring`) ölçek .5→1, 320 ms'de söner;
  - damga 60 ms ezilip geri gelir;
  - 180 ms sonra 180 ms'de söner.
  - Toplam yaklaşık 500 ms.

**Hedef Köşeleri (`focus`)**
- Doku: 40×40 köşe ayracı (siyah gölge, 6 px altın, 1,5 px parlak kenar).
- Animasyon:
  - 4 köşe 68 px'ten 46 px'e kapanır, 150 ms Back.out;
  - 260 ms sonra 4 px daha içeri girip 120 ms'de söner;
  - ortada sıcak nokta (`ffd75a`, ADD) .2→.9 büyür, 300 ms'de söner.
  - Toplam yaklaşık 400 ms.

## Kutlamalar
- Kazanma modalının `.cfall` kutusuna çizilir. `celebrate()` içinde yeni dallar.
- Bu sırada oyun döngüsü uyur; kutlama tamamen DOM'da, kendi süresi bitince durur.
- Düğmeler hemen dokunulabilir. Pop-up'ta uçak ikonu yok.
- Konum, panelin ve hero'nun **yerleşim** konumundan (offsetTop) ölçülür. Panel kayarak geldiği için `getBoundingClientRect` yanlış yer verir.

**Şehir Üstünde Havai Fişek (`fireworks`)**
- Panelin üst kenarına kadar tek canvas (DPR en çok 2).
- Silüet (150 px yüksek) bir kez ayrı canvas'a çizilir:
  - rastgele binalar, %26'sı ışıklı pencere;
  - solda TV kulesi, sağda kubbe;
  - üst kenarda ince ışık.
  - Prototip genel bir şehir. İleride bölüm şehrinin silüeti kartpostal çizimlerinden türetilebilir.
- Altı fişek:

| Zaman | Konum (x, y oran) | Tür | Renk |
|---|---|---|---|
| .15 sn | .26, .22 | şakayık | altın |
| .5 sn | .72, .17 | halka | turkuaz |
| .85 sn | .5, .1 | söğüt | altın |
| 1.2 sn | .2, .34 | şakayık | mercan |
| 1.5 sn | .8, .32 | çıtırtı | lila |
| 1.85 sn | .45, .26 | şakayık | beyaz |

- Her fişek 550 ms'de yükselir, sonra 56–84 kıvılcım. Kıvılcımlar `lighter` karışımda kısa çizgi olarak çizilir; sürtünme ve yerçekimi alır.
- Her patlamada:
  - gökyüzüne 180 px radyal parıltı (600 ms);
  - silüetin üst kısmına o rengin %22 degradesi (700 ms).
- Silüet 0,45 sn'de 30 px yükselerek gelir, 3,1–3,6 sn arasında söner.
- 3,7 sn'de canvas silinir, rAF durur. Tepe anında yaklaşık 300 kıvılcım.

**Biniş Kartı (`boarding`)**
- 330×148 kart, hero yazısı ile panel arasında ortalanır. Yalnızca HTML ve CSS; JavaScript animasyonu yok.
- Ana kısım 244 px:
  - lacivert şerit, sarı "BİNİŞ KARTI";
  - "→ BERLİN" 38 px;
  - SEVİYE / KAPI / KOLTUK (★★★).
- Koçan 86 px: kesik çizgi; seviye, VARIŞ (şehrin ilk 3 harfi), KAPI, barkod.
- Köşelerde yarım daire çentikler (`-webkit-mask`).
- Zaman çizelgesi:

| Zaman | Olay |
|---|---|
| 0–0,5 sn | aşağıdan döner ve büyüyerek gelir (`cubic-bezier(.2,.9,.25,1.15)`) |
| .45–1,35 sn | üstünden parlak ışık geçer (soft-light) |
| .95 sn | altın "BİNDİ / ONAY" damgası ölçek 2.2→1 iner (multiply) |
| 1,2 sn | kart 220 ms sarsılır |
| 1,55–2,45 sn | koçan yırtılıp döner ve düşer |
| 3,5 sn | kart kalkıp söner |

- Kapı numarası şimdilik sabit B08. Oyundaki `gateOf()` değeri kullanılmalı.

**Etiket Yağmuru (`tags`)**
- Konfeti yerine 26 etiket (`div.kztag`).
- Önemli: `.cfall i` kuralı `<i>` öğelerini ezer, bu yüzden `div` kullanılır ya da seçici güçlendirilir.
- Görünüm:
  - 64×30, clip-path ile etiket kesimi;
  - kâğıt degrade, renkli şerit, delik;
  - kod Barlow Condensed 18 px.
- Hareket:
  - düşüş: 2,4–3,6 sn, 0–1,1 sn gecikme, ±45 px kayma, rastgele dönüş;
  - ±14 px sallanma;
  - `rotateY` ±65° yarım dönüş (tam dönüş arka yüzde ters yazı gösteriyordu).
- Bugünkü konfetiyle aynı yöntem (konfeti 70 parça), `clearAfter`'a uyar.

## Videolar (tasarım dosyasında, oynayan)

| Grup | Videolar | Süre |
|---|---|---|
| Temalar | tema-vip, tema-ist, tema-paris, tema-ams, tema-kap | 8 sn |
| İzler | iz-flaps, iz-tags, iz-runway | 5,5 sn |
| Dokunma | dokunma-stamp, dokunma-focus | 4 sn |
| Kutlamalar | kutlama-fireworks, kutlama-boarding, kutlama-tags | 4,6 sn |

Biçim webm (VP9).

## Yan etki
Geliştirme kaydı (localhost:5288) yerel tarayıcıda seviye 49, 266 jeton. Önceki turdan kaldı, test kaydı.

## Keşif: temalar ve efektler nasıl bulunur (3. tur)

Tasarım dosyasında, kozmetik setinin altındaki "KEŞİF" satırında: KzKesif (panel ve kararlar), KzVitrinA, KzHediyeTema, KzDene, KzHatirlatma, KzYeniNokta. Sorun: test oyuncusu temaları söylenmeden bulamadı; Mağaza `showShop(tab='coins')` ile açılıyor.

Ortak kurallar: ana ekranda tema kartı ya da balon yok; pop-up'larda uçak ikonu yok; geri sayım ya da baskı yok; bir DEVAM'da tek büyük an. Beşi panelden ayrı ayrı açılıp kapanır; kapalı olan bugünkü davranışa döner.

### Panel ayarları

| Özellik | Anahtar | Varsayılan | Ayarlar |
|---|---|---|---|
| Vitrin | `shopShowcase.on` | açık | `featured`: öğe kimliği (boşsa en yeni setin en pahalı teması); `video`: açık/kapalı |
| Hediye tema | `introGift.on` | açık | `level`: 12; `theme`: `theme:sunrise`; `fallback`: `theme:tropic` |
| Bir bölüm dene | `tryIt.on` | açık | `effects`: açık. Her öğe ömür boyu bir kez denenir (kural, ayar değil) |
| Hatırlatma | `buyHint.on` | açık | `everyDays`: 3; `minLevel`: 10 |
| YENİ noktası | `newDot.on` | açık | `newDays`: 7 (kart etiketi); yeni öğeler katalogdaki `new` işaretinden |

Kayda eklenecekler (küçük): `seenNew: string[]`, `giftDone: boolean`, `tried: string[]`, `hintLast: date`.

### 1. Vitrin (KzVitrinA; seçenek A seçildi)
- A: sekmeler kalır, ilk sekme "Vitrin" (`ShopTab` += `'showcase'`). Alt menüdeki Mağaza Vitrin'le açılır. Jeton "+" ve "jeton yetmedi" yolları bugünkü gibi Jeton sekmesine gider.
- Vitrin sırası: Öne çıkan → YENİ TEMALAR (yatay) → YENİ EFEKTLER (yatay) → TÜM TEMALAR (yatay, "Tümü" sekmeye geçer) → 2 jeton satırı + "Tüm paketler".
- Öne çıkan kart: tam genişlik, ince altın çerçeve (`rgba(224,189,114,.45)`), "ÖNE ÇIKAN" etiketi, temanın alt şeridinden 5–6 sn sessiz döngü video, altta "Dene" ve fiyat düğmesi.
- Video: 390 px, H.264 mp4 (iOS), ~300–400 KB, uygulamayla gelir. `IntersectionObserver` ile yalnızca görünürken `play()`; kaydırınca, mağaza kapanınca, `visibilitychange`'de `pause()`. `video: kapalı` ya da yüklenemezse poster görseli.
- Efekt kartlarındaki önizlemeler de aynı kurala uyar.

### 2. Hediye tema (KzHediyeTema)
- `introGift.level` bölümü ilk kez kazanılınca, kazanma ekranında DEVAM'dan sonra. Aynı DEVAM'da şehir panosu / kartpostal ya da başka büyük an varsa bir sonraki kazanmaya kalır.
- Tema oyuncuda varsa `fallback`; o da varsa hiç çıkmaz. Gösterilince `giftDone = true`.
- Düzen: `showGifts`'in tam ekran 'moment' düzeni. Üstte "SANA HEDİYE" (küçük, muted), sarı "YENİ GÖRÜNÜM AÇILDI" ribbon, temanın videosu (altın çerçeve, 3 sn'de bir CSS ışık geçişi `kzSweep`), "Gün Doğumu teması artık senin."
- Alt panel: "HEMEN KULLAN" (sarı; temayı takar, sonraki bölüm onunla açılır), "Şimdilik değil" (yalnızca kapatır), "Mağazada N yeni tema daha var ›" (Mağaza'yı Vitrin'de açar; N = sahip olunmayan yeni tema sayısı).
- Bölüm açılışında ortada tek satır etiket "Yeni görünüm: …" 2 sn, sonra söner.

### 3. Bir bölüm dene (KzDene)
- `canTry` efektlere de açılır (`effects` açıksa): iz, dokunma, kutlama. Ayrıntıdaki düğme tek satır "Bir kez dene" (`tryOnceBtn`; 17 Aralık geri bildirimiyle alt satır `tryOnce` kalktı; düğme tam opak, sarı kenarlı ikincil düğme). Jeton yetmezse ana düğme eksik miktarı yazar ("1.550 jeton eksik · Jeton al", `buyShort`) ve Jeton sekmesine götürür; alttaki "Yeterli jetonun yok · Jeton" bağlantısı kalktı. Her öğe ömür boyu bir kez denenir; günlük hak yok. Denenmiş öğede düğme `disabled`, tek satır `tried` ("Denendi"); satın alma düğmesi aynen kalır. Denenen öğeler kayıtta tutulur (ör. `save.tried: string[]`). 11 dil metinleri ve sığma: KzDeneDiller panosu; 360×640'ta hepsi tek satır.
- Sıradaki bölüm denenen öğeyle açılır; üstte "DENEME" rozetli tek satır etiket 2 sn (bugünkü `t('trying')` bandının yerine).
- Bölüm bitince (kazanma ya da kaybetme ekranı kapandıktan sonra) alt sayfa "DENEME BİTTİ / BEĞENDİN Mİ?": öğenin görüntüsü, ad, "Sende ● jeton", "SATIN AL · fiyat" (sarı), "<önceki öğe>'na dön".
- Jeton yetmezse: "N jeton eksik" + "Jeton al" (Jeton sekmesi). Baskı yok.
- Günlük bulmaca ve meydan okuma bölümlerinde deneme yok.

### 4. Hatırlatma (KzHatirlatma)
- Koşul: jeton, sahip olunmayan bir temaya yetiyor; `level >= minLevel`; son gösterimden `everyDays` gün geçmiş; deneme bölümü ya da meydan okuma değil.
- Tema: öne çıkan tema yetiyorsa o, yoksa jetonun yettiği en yeni tema.
- Yer: kazanma panelinde, ödül karolarının altında, "Sıradaki" satırının üstünde tek satır: küçük tema görseli, "İstanbul temasını alabilirsin", alt satır "2.500 jeton · sende 3.135", sağda ›. Zemin `rgba(255,199,44,.06)`, ince sarı çerçeve. 1 sn sonra yavaşça belirir; yanıp sönme ve ses yok.
- Dokununca Mağaza o temanın ayrıntısıyla açılır; kazanma ekranı yerinde kalır.
- Öncelik: Yeni rekor (`.newrec`) > tutorial "hazırsın" (`.readyrow`) > hatırlatma. Önde olan gösterilirse hatırlatma o kazanmada çıkmaz ve `hintLast` güncellenmez; bir sonraki uygun kazanmada çıkar. Kazanma ekranında aynı anda tek ek satır.

### 5. YENİ noktası (KzYeniNokta)
- `newDot.on` ve görülmemiş yeni öğe varsa `tabbar()` içinde Mağaza sekmesine `<i class="dot"></i>` (Kartpostal noktasıyla aynı).
- Mağaza içindeki sekmelerde de (Temalar / Efektler) aynı küçük nokta.
- Bir kart ekranda en az yarısı görünür hâlde 1 sn kalınca `seenNew`'e eklenir. Bütün yeni öğeler görülünce noktalar kalkar.
- Kartlardaki "YENİ" etiketi `newDays` gün ya da öğe alınana kadar kalır.

### Kullanıcı kararları (16 Aralık)
- Vitrin A (B seçilmedi, uygulanmaz). Hediye tema Gün Doğumu, 12. bölüm; oyuncuda varsa Tropik. Deneme efektlere de açık; her öğe ömür boyu bir kez (günlük hak yok; 16 Aralık güncellemesi). Hatırlatma 3 günde bir, ilk 10 bölümde yok. Öne çıkan kart video. 1.2.0'da beşi de varsayılan açık gelir; yeni 13 öğe panelde kapalı.
- VIP Salon: 2.000 jeton.

### Deneme metinleri (11 dil)
| dil | tryOnceBtn | tried |
|---|---|---|
| tr | Bir kez dene | Denendi |
| en | Try once | Already tried |
| de | Einmal testen | Bereits getestet |
| es | Probar una vez | Ya lo probaste |
| fr | Essayer une fois | Déjà essayé |
| it | Prova una volta | Già provato |
| pt | Testar uma vez | Já testado |
| ru | Попробовать 1 раз | Уже опробовано |
| ja | 1回試す | 試用済み |
| ko | 한 번 써 보기 | 이미 써 봤어요 |
| zh | 试用一次 | 已试用 |

Gerçek oyunun tema ayrıntısında 360×640'ta ölçüldü: 11 dilin hepsinde iki metin de tek satır, taşma yok (KzDeneDiller panosu). Anahtar adları öneri.
### Kullanıcı kararları, 2. güncelleme (2026-12-16)
- Beş keşif özelliği varsayılan **açık** (oyunun kendi varsayılanında ve panelde). 13 yeni öğe `off: true` kalır; kullanıcı panelden açacak.
- Deneme **günlük değil**: her öğe ömür boyu yalnızca bir kez denenebilir, ertesi gün yeni hak gelmez. `tryIt.perDay` kalkar; tryIt yalnızca `on` ve `effects`. Kayıtta denenen öğeler listesi.
- Reklamsız Paket ana ekranda yok; yalnızca mağazada (Jeton sekmesinin en üstü, Vitrin açıksa orada da). Kendiliğinden açılmaz.
