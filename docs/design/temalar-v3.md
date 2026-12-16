# Temalar v3: tahtaya göre yeniden çizilen temalar (oyun kodu)

Tasarım: tasarımcının "TEMALAR · TAHTAYA GÖRE YENİDEN" panoları (v2/v3). Kod: `src/game/v3/`.

## Nasıl çalışır
- **Duvar kağıdı**: her tema bir SVG çizimi (`themes/<tema>.ts`, `draw`). Bölüm yüklenirken bu ekran ve bu tahta için bir kez üretilir, Phaser'ın yükleyicisiyle tek dokuya çevrilir (`engine.ts`, `v3Preload`). Doku ekranın tamamını kaplar: çentik, güvenli alanlar, hareket çubuğu ve güçlendiricilerin arkası dahil. Aynı bölüm tekrar oynanırsa doku yeniden kullanılır; başka bölüme geçince eskisi bellekten atılır.
- **Süs yerleşimi**: süsler tahtanın çevresindeki boşluğa göre boyutlanır (`Zone.room`, `gutL/gutR`). Uzun süsler tahtanın alt kenarında kesilir (`limH`, `fitW`); orta hep sade kalır. 3×3'te boşluk büyük olduğu için süsler büyür.
- **Tahta**: ayrı bir doku (`board.ts`), hareketli parçaların üstünde, arabaların altında. Zemin yaklaşık %60, hücreler %30 opak. Hücre çizgisi, kesişim süsü, köşe rozeti ve üst kenar süsü temaya göre değişir. Döner tablalar da bu dokuda. Bariyerler, kapılar ve arabalar canvas'ta, en üstte kalır.
- **Hareket** (`motion.ts`), tema başına en fazla üç tür:
  1. Yanıp sönen ışıklar: üç grup, grup başına bir yavaş alfa tween'i. Tahtanın arkasına düşen ışık sabit kalır.
  2. Süzülen parçalar: tek tek sprite, yavaş git-gel.
  3. Parçacıklar: tek yayıcı, en fazla 20 tane. Yalnızca kenar boşluklarında doğar ve tahtaya girince yok olur.
  - "Hareketi azalt" açıksa ya da ekran 30 fps çiziliyorsa (iOS Düşük Güç Modu, pil tasarrufu) hareket durur: ışıklar yanık kalır, parçalar çizildiği yerde durur.
- **Eski tema kodu silinmedi.** v3 temasında eski kodun ekledikleri yine eklenir. Ardından `v3Prune` şunları kaldırır: zemin ve tam ekran resimler, 1.2.0'ın zemin, çerçeve ve hareketli parçaları, eski kar yağışı, tahtanın üstüne ya da altına düşen her şey. Kalanlar: bant kapakları, rampa süsleri, yol kenarı süsleri, uçan kuşlar ve güçlendiricilerin CSS süsleri (ör. Kar'daki kar başlıkları).
- 1.2.0 temalarında (`kzUpper`) eski bant bölgesi resmi yeni duvar kağıdının içine aynen konur.

## Yeni tema eklemek
1. `src/game/v3/themes/<tema>.ts` dosyasında bir `V3Theme` yaz:
   - `base`, `board` (renkler, `junction`/`corner`/`top`), `draw(K, Z)` ve isteğe bağlı `specks(Z)`.
   - Prototipteki SMIL animasyonlarının karşılıkları: `K.twinkle` yerine `K.light(...)`, `K.drift` yerine `K.mover(gövde, kutu, dx, dy, süre)`, kar/yaprak düşüşü yerine `specks`.
2. `svg.ts` içindeki `THEMES` listesine ekle.
3. `npm test` çalıştır. `tests/themes-v3.test.ts` her temayı 4 ekran oranı ve 3 tahta boyunda çizip şunları denetler: bozuk sayı, boyut bütçesi, tahtadaki ışık.
4. Mağaza kartını yeni görünümle yeniden çek: 546×1076 JPG, bölüm 49, HUD gizli. Kartlar `src/ui/shop/<tema>.jpg` içinde.

## Ölçümler (17 Aralık 2026)
- Çizim, bölüm başında bir kez, 4 kat yavaşlatılmış CPU ile:

  | Tema | Duvar kağıdı | Tahta |
  |---|---|---|
  | Kar | ~75 ms | ~15 ms |
  | Gün Doğumu | ~85 ms | ~15 ms |
  | İstanbul | ~50 ms | ~15 ms |

- Grain dokusu bunun yaklaşık 14 ms'si.
- SVG metni duvar kağıdı için 35–65 KB, tahta için 15–35 KB. Hepsi kod olarak gelir; indirme boyutuna eklenen tema başına birkaç KB.
- Bölüm açılış süresi tarayıcıda eski temalarla aynı (yaklaşık 300 ms). Uygulama açılışına etkisi yok: çizim bölüm başında yapılıyor.
- Kare başına maliyet: tam ekran iki resim, en fazla 12 küçük sprite ve 20 parçacık.

## Hediye ekranı ve vitrin
v3'e geçen 1.2.0 temalarında (İstanbul) eski bant videosu artık oyundaki görünümü göstermiyor. Bu yüzden klip yerine yeni mağaza resmi gösteriliyor (`ui/kz/video.ts`). Yeni klip çekmek için ffmpeg gerekir; makinede kurulu değil.
