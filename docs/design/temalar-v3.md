# Temalar v3: tahtaya göre yeniden çizilen temalar (oyun kodu)

Tasarım: tasarımcının "TEMALAR · TAHTAYA GÖRE YENİDEN" panoları (v2/v3). Kod: `src/game/v3/`.

## Nasıl çalışır

- Tasarımcının tema kodu olduğu gibi oyunda: `scripts/v3-import.mjs`, `side-session-notes/.../temalar-v3-tanim/kaynak` içindeki `kit.js`, `lib3.js` ve `t3/<tema>.js` dosyalarını `src/game/v3/nt/` altına kopyalar (yalnızca `window.*` yerine import). Elle düzenlenmez; tasarımcı değiştirince yeniden içe aktarılır.
- `v3/zone.ts`: temaya verilen ekran ölçüleri (`Z`) ve tahta hücreleri (`C`, prototipteki NT3_CELLS).
- `v3/svg.ts` (Phaser'sız, testler de kullanır): `draw` duvar kağıdını, `boardFn` (+ `over`) tahtayı çizer. Kit'in tam ekran gren filtresi 128'lik tekrar eden bir döşemeyle değiştirildi (görünüş aynı, telefonda çizim süresi yarıya indi).
- `v3/smil.ts`: SVG'deki SMIL (`animate`, `animateTransform`; kit'in twinkle/drift/fall/sway'i dahil) içeren her öğe resimden kesilir, hareketi okunur.
- `v3/engine.ts`: bölüm yüklenirken üç doku: duvar kağıdı, tahta, hareketli parçaların atlası (kutular tarayıcıda `getBBox` ile ölçülür). Çizim sırası: zemin → duvar kağıdı → arkadaki parçalar → tahta → tahtanın üstündeki parçalar → oyun. Eski tema kodundan kalanlar tasarımcının kurallarıyla ayıklanır (`v3Prune`: parçacıklar `hideParticles` yoksa, kaplar `hideContainers` yoksa, `keep` önekleri kalır).
- `v3/motion.ts`: tüm parçalar tek bir `update` döngüsüyle SMIL zamanlamasıyla oynar. "Hareketi azalt" açıksa ya da ekran 30 fps veya altındaysa (Düşük Güç Modu) durur.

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
