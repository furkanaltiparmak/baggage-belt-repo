# 1.2.0 App Store ekran görüntüleri

10 görüntü: 1.1'in 8 görüntüsü olduğu gibi duruyor, 2 yeni görüntü eklendi. Yeni görüntüler 1.2.0'ın TEST yapısında (`vite --mode staging`) gerçek oyun ekranından çekildi (440×956, 3×). Başlıklar 1.1 görünümünde (`scripts/make-store-shots-1.1.py` içindeki `make()`).

## Sıra (App Store'a 1'den 10'a)

| # | Görüntü | EN başlık | Kaynak |
|---|---|---|---|
| 1 | Oynanış | Sort the bags, / fill the carts! | 1.1 #1 |
| 2 | **YENİ** Günlük ödül: 20 günlük seri, 7. gün altın sandık; arkada Günün bulmacası satırı | A new puzzle every day, / a chest on day 7! | yeni |
| 3 | Mağaza · Temalar (yalnız açık temalar) | Dress up / your airport | 1.1 #3 |
| 4 | Büyük Kalkış | Big Departures: / double rewards | 1.1 #2 |
| 5 | **YENİ** Rekorlarım | Beat your records, / keep the streak going! | yeni |
| 6 | Neon temada oyun | Themes for / every mood | 1.1 #4 |
| 7 | Ana ekran | No lives. / Just play. | 1.1 #7 |
| 8 | İz | Leave a trail / as you depart | 1.1 #5 |
| 9 | Meydan okuma | Limited-time / challenges | 1.1 #6 |
| 10 | Kartpostallar | Earn stars, / collect postcards | 1.1 #8 |

## Klasörler

- `en/`: İngilizce (birincil dil) 10 görüntü, 6.9" (1320×2868).
- `yeni/`: 2 yeni görüntü, 11 dilde, 6.9". Ad: `<dil>-<sıra>-<konu>.jpg`.
- `raw/`: yeni görüntülerin başlıksız ham hâli (EN).
- Tam paket repoda değil (11 dil × 10 görüntü × 3 boy, 167 MB): `~/Desktop/BaggageBelt-1.2-Magaza-ekran/<dil klasörü>/ekran-goruntuleri/`. Boylar: 6.9" 1320×2868, 6.5" 1284×2778, 6.3" 1206×2622. Dil klasörlerinin adları 1.1 paketindekilerle aynı. iPad yok: uygulama yalnızca iPhone'da çalışıyor (`TARGETED_DEVICE_FAMILY = 1`).

## Kapalı kalanlar

Hiçbir görselde 1.2.0'ın 5 yeni teması, yeni izler, yeni efektler ya da sezon temaları yok. Vitrin bu yüzden görselde yer almıyor: TEST panelinde kapalı kozmetikler açık olduğu için vitrin onları gösteriyor.

## Dikkat

- 3. görüntü 1.1 mağazasından. 1.2.0'da mağaza Vitrin sekmesiyle açılıyor, bu görüntüde o sekme yok. Gösterilen temalar ve fiyatlar hâlâ doğru.
- Yeni görüntülerdeki sayılar örnek oyuncu kaydından: 2.450 jeton, 20 günlük seri, 46. bölüm, 18 çözülen bulmaca. Eski görüntüler 20.000 jetonla çekilmişti.
