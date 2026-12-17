# Temalar v3: tahtaya göre yeniden çizilen temalar (oyun kodu)

Tasarım: tasarımcının "TEMALAR · TAHTAYA GÖRE YENİDEN" panoları (v2/v3). Kod: `src/game/v3/`.

## Nasıl çalışır

- Tasarımcının tema kodu olduğu gibi oyunda: `scripts/v3-import.mjs`, `side-session-notes/.../temalar-v3-tanim/kaynak` içindeki `kit.js`, `lib3.js` ve `t3/<tema>.js` dosyalarını `src/game/v3/nt/` altına kopyalar (yalnızca `window.*` yerine import). Elle düzenlenmez; tasarımcı değiştirince yeniden içe aktarılır.
- `v3/zone.ts`: temaya verilen ekran ölçüleri (`Z`) ve tahta hücreleri (`C`, prototipteki NT3_CELLS).
- `v3/svg.ts` (Phaser'sız, testler de kullanır): `draw` duvar kağıdını, `boardFn` (+ `over`) tahtayı çizer. Kit'in tam ekran gren filtresi 128'lik tekrar eden bir döşemeyle değiştirildi (görünüş aynı, telefonda çizim süresi yarıya indi).
- `v3/smil.ts`: SVG'deki SMIL (`animate`, `animateTransform`; kit'in twinkle/drift/fall/sway'i dahil) içeren her öğe resimden kesilir, hareketi okunur.
- `v3/engine.ts`: bölüm yüklenirken üç doku: duvar kağıdı, tahta, hareketli parçaların atlası (kutular tarayıcıda `getBBox` ile ölçülür). Çizim sırası: zemin → duvar kağıdı → arkadaki parçalar → tahta → tahtanın üstündeki parçalar → oyun. Eski tema kodundan kalanlar tasarımcının kurallarıyla ayıklanır (`v3Prune`: parçacıklar `hideParticles` yoksa, kaplar `hideContainers` yoksa, `keep` önekleri kalır).
- `v3/motion.ts`: tüm parçalar tek bir `update` döngüsüyle SMIL zamanlamasıyla oynar. "Hareketi azalt" açıksa ya da ekran 30 fps veya altındaysa (Düşük Güç Modu) durur.

## Tahta ve eski süs katmanı (tur 8)

- **Ön süsler tahtada kesilir:** Temanın `if (Z.farOnly) return o;` satırından sonra çizdiği öğeler (ev, ağaç, kule) tahtanın dikdörtgeninde kırpılır (`v3/clip.ts`); yarı saydam tahtadan görünmezler.
  - İstisna: tasarımcının bilerek soluk bıraktığı `<g opacity>` grupları (≤ 0,6; köprü, fıskiye, ışık dizisi) olduğu gibi kalır.
  - Tahtanın üstünde kalan hareketli ön parçalar (fener, ateş böceği) hareketsiz, ilk kareleriyle aynı kırpmanın içine çizilir.
  - Ekran boyunca düşen ya da süzülen parçacıklar hareket eder.
  - `themes-v3` testi 22 temayı 5 ekranda ve 3 tahtada denetler.
- **Eski süs katmanı:** `decor.ts` ve `decor2.ts`'den kalan parçacıklar ve tween'ler, peron süsleri dahil, v3 parçalarıyla birlikte durur: "hareketi azalt" açıkken hemen, ekran 30 fps veya altındaysa bölüm oturunca (`v3Still`).
  - Eski parçacıklardan yalnızca kar yağışı kalır; tasarımcı onu Kar ve Yılbaşı'nda koruyor.
  - Ay Yeni Yılı, Sevgililer, Sakura ve Sonbahar'ın eski düşen parçaları ve Kuzey Işıkları'nın eski bandı kaldırıldı; v3 resmi bunları kendisi çiziyor.

## Hareket sistemleri

Yalnızca yanıp sönen parçalar (opaklık döngüsü; yıldız, LED, pencere ışığı) katman başına evrelerine göre en fazla 3 grupta toplanır. Her grup tek bir Blitter nesnesidir: tek çizim, tek alfa eğrisi (`smil.systems`, `motion.addLayer`).
- Kayan, düşen ve sallanan parçalar tek tek kalır.
- `themes-v3` testi, gruplama sonrasında tema başına hareketli nesne sayısının ≤ 80 olduğunu ve katman başına en fazla 3 grup bulunduğunu denetler.
- Ölçüm: Uzay yatayda 85 parçayı 9 nesneyle çiziyor. Bütün temalarda en çok 30 nesne var.
- Komşu ışıklar farklı gruplara düşer (sıra no % 3); gruplar üçte bir tur arayla yanar, böylece bir dizi bloklar halinde değil dalga gibi yanıp söner.
- Eski süs katmanı da aynı kuralla çalışır (`blink.ts`): Yılbaşı bant ampulleri ve parıltılar 3 Blitter ve 3 tween ile çizilir, Cadılar Bayramı rampa balkabakları tek tween paylaşır. Tahtaya düşen ışıklar `v3Prune` ile tek tek ayıklanır.
- Phaser'ın Blitter çizicisi nesne ölçeğini yok sayar; bu yüzden ışık dokusunun ölçeklenmiş bir kopyası bir kez üretilir.
- "Hareketi azalt" açıkken oyun arayüzü de durur: bant yarım yuva kaydırılmış konumda sabit kalır (hiçbir valiz kapakların altında kalmaz), son rampa uyarısı sabit kırmızı yanar, büyük kalkış ışıkları sabit yanık kalır. Araba hareketi, valizin banda uçuşu ve öğretici el olduğu gibi kalır.

## Yeni tema eklemek

1. Tasarımcı `kaynak/t3/<tema>.js` dosyasını bıraktığında: `node scripts/v3-import.mjs "<kaynak klasörü>"`.
2. Tema `nt/themes.ts` listesine kendiliğinden girer, oyun ve testler onu v3 olarak çizer.
3. `src/ui/shop/<tema>.jpg` mağaza kartını yeniden üret (546×1076, bölüm 49).

## Ölçümler (17 Aralık 2026, 22 tema)

CPU 4 kat yavaşlatılmış, 780×1733 ekran, 6×6 tahta: duvar kağıdı 28–88 ms, tahta 9–86 ms (yalnızca bölüm yüklenirken bir kez). Duvar kağıdı SVG 11–97 KB, tahta 25–63 KB, hareketli parça 1–54 (geniş ekranda en çok ~61). Bölüm açılışı tarayıcıda 330–470 ms (eski temalarla aynı aralık).

## Geniş ekran (yatay tablet, 1280×800)

Tasarımcının `genis-ekran.md` tanımı (`v3/svg.ts`): tahtanın çevresinde bir odak çerçevesi F hesaplanır, `F = tahta ± clamp(g.w·0.5, 230, 360)`.
- Temanın kendi öğeleri F içinde çizilir (`nearOnly`), böylece tahtanın yanında kalır.
- Gök, su ve tepe gibi uzak katmanlar tam ekranda bir kez çizilir (`farOnly`).
- Her bantta temanın `wide()` öğeleri yer alır; bunlar `roadY + 40`'ın altına kırpılır.
- Dikey ekranda F ekranın kendisidir, görünüm değişmez.
- Yatayda duvar kağıdı yaklaşık 2700×1690 birimdir. CPU 4 kat yavaşken çizimi 86–291 ms sürer ve yalnızca bölüm açılırken bir kez yapılır. Test bu ekranı da deniyor.

## Hediye ekranı ve vitrin
v3'e geçen 1.2.0 temalarında (İstanbul) eski bant videosu artık oyundaki görünümü göstermiyor. Bu yüzden klip yerine yeni mağaza resmi gösteriliyor (`ui/kz/video.ts`). Yeni klip çekmek için ffmpeg gerekir; makinede kurulu değil.
