# Yeni kimliğe geçerken: kaldır, sadeleştir, iyileştir

*Kayıt: 2026-12-19 raporu; 1.3.0 kararlarına kaynak oldu (temaların kaldırılması, sisli garajın örtülü araca dönüşmesi gibi).*

Tarih: 19 Aralık 2026. Kaynaklar:
- canlı veritabanı, 13–19 Aralık arası, yalnızca okuma; 1.1'de 21, 1.2'de 10 oyuncu;
- oyunun kodu;
- tür araştırması.

Oyuncu sayısı çok az ve çoğu tanıdık, bu yüzden sayılar kesin değil, yön gösterir.

## Önce en önemli bulgu: oyuncular 5. ile 10. bölüm arasında bırakıyor

- **Huni:** 1.1'de 5. bölüme gelen 14 oyuncudan 10. bölüme yalnızca 6'sı ulaşıyor. İlk şehrin sonuna, yani 21. bölüme toplam 7 oyuncu varıyor.
- **Oturumlar kısa:** ortanca süre 1,4–2 dakika, oturum başına 2,3 bölüm.

Yeni kimlik bu sorunu tek başına çözmez. Asıl kazanç ilk 10 bölümü düzeltmekten gelir:
- ilk bölümler daha kolay ve daha hızlı olmalı;
- yeni engeller daha seyrek tanıtılmalı;
- 10 bölümlük zorluk döngüsünde ilk "zor" bölüm 10'dan sonraya kaymalı.

**Öneri:** 2.0'ın ilk işi bu olsun. Panelden bölüm sırası ve zorluk değiştirilebildiği için bunun bir kısmı yeni sürüm beklemeden de yapılabilir.

## Kaldırılabilecekler

| Özellik | Veri | Öneri |
|---|---|---|
| **Kartpostallar** | Oyuncuların %60'ı ekranı görüyor ama oyuncu başına yalnızca 3 kez. Parçalar kendiliğinden açılıyor, paylaşan 1 kişi. | **Kaldır.** Hedef çok uzak (20 bölüm), ödül hissedilmiyor. Yerine bölüm haritasının kendisi ödül olsun: her şehir, gezegen ya da durak tamamlanınca harita görsel olarak değişsin, yeni dünya açılsın. Ayrı bir ekran gerekmez. |
| **Rekorlarım ekranı** | Rekorlar oyuncuların %90'ında otomatik kırılıyor, ama ekranı açan 2 kişi. | **Ekranı kaldır,** rekorları yerinde göster: kazanma ekranında "yeni rekor" rozeti, istatistikler ayarlar ya da profil altında tek satır. |
| **"Bir kez dene"** | Hiç kullanılmamış. | **Kaldır.** Mağazada büyük önizleme yeterli. |
| **Bant düzenleyici** | Üç yardım arasında en az kullanılan. | **Kaldırmayı düşün.** Vinç ve ekstra yer kalsın. İki yardım daha anlaşılır, düğme alanı da sadeleşir. |
| **Ana ekrandaki uçuş tabelası, "Büyük Kalkış" adı** | Havalimanına özgü. | Yeni kimlikle zaten gidiyor. Yerine tek büyük "Oyna" düğmesi ve dünyanın görseli. |

## Kalmalı, ama farklı sunulmalı

| Özellik | Veri | Öneri |
|---|---|---|
| **Meydan okuma** | 31 oyuncudan 1–2'si girmiş. | Sorun özellik değil, **kilit:** 21. bölümden önce görünmüyor ve oraya 7 kişi ulaşıyor. Açılış bölümünü varsayılan olarak 5–10 yap. App Store etkinlikleri için de gerekli; kalsın. |
| **Günün bulmacası** | 1.2'de 2 günde oyuncuların %40'ı başlatmış, başlatanların hepsi kazanmış. | **Umut verici, kalsın.** Ana ekranda öne çıkmalı. |
| **Günlük seri ve sandık** | Seri sayacı 1.2 oyuncularının %90'ında çalışıyor, %50'si bilet almış. Sandığa henüz kimse ulaşmadı. | Kalsın. Sandık verisi için 1–2 hafta bekle. |
| **Temalar ve izler** | 1.1'de oyuncuların %33'ü jetonla tema ya da iz almış. | **İşe yarıyor,** jetonun en iyi harcama yeri. Yeni dünyada daha da güçlenir (gezegen ya da fener setleri). |
| **Bildirim izni** | Ön pencerede %38 reddetmiş, %14 izin vermiş. | İzni ilk günlük hediyede değil, **seri 2. gününe** ulaşınca iste: "Serini kaybetme, akşam hatırlatalım mı?" Değeri belli olunca izin oranı artar. |
| **Ana ekrandaki açılır pencereler** | Sırayla zorunlu güncelleme, önerilen güncelleme, duyuru, hediye, tema hediyesi, teklifler çıkabiliyor. | **Oturum başına en fazla 1 açılır pencere.** Kalanlar ana ekranda küçük rozet olarak dursun. |

## Hemen bakılması gereken bir şey: gerçek parayla tamamlanmış satın alma yok

- **Durum:** Altı satın alma dokunuşu var, hiçbiri sonuçlanmamış.
- **Sebep belirsiz:** Oyuncular tanıdık olduğu için vazgeçmiş olabilirler. Ama satın alma akışında bir sorun da olabilir.
- **Öneri:** Yeni kimlikten bağımsız olarak iOS'ta sandbox hesabıyla 1.2.0'da satın almayı uçtan uca deneyelim.

## Engel çeşitleri: 13 tür fazla olabilir

Oyunda 13 engel türü var:
- oklar,
- küçük ve büyük kaplar,
- çapraz yön,
- gizli kap,
- bariyer,
- uzun kap,
- tren,
- kilit,
- dönen kap,
- sis,
- kapı,
- uzun kuyruk.

Türdeki başarılı oyunlar ilk 100 bölümde genelde 5–7 türle yetiniyor. **Öneri:** Her türün tanıtıldığı bölümdeki kaybetme oranına bakıp birbirine benzeyenleri birleştirelim. Bu bir kod ve bölüm üretimi işi; görünüm değişikliğinden ayrı yapılabilir.

## Ölçülemeyenler: 2.0'da eklenecek olaylar

- günün bulmacası ekranının açılması;
- mağazada sekme değiştirme (Temalar, Efektler, Vitrin);
- ayarlar: ses, titreşim, dil;
- yeni harita ve koleksiyon ilerlemesi.

## Özet: 2.0 kapsamı önerisi

1. **İlk 10 bölümün akışı ve zorluğu:** en büyük kazanç burada.
2. **Yeni kimlik:** görsel dil, simge, ad, metinler, mağaza görselleri. Satın alınmış temalar yeni dünyadaki karşılıklarına dönüşür.
3. **Kaldırılacaklar:** kartpostallar, Rekorlarım ekranı, "bir kez dene", bant düzenleyici.
4. **Ana ekran:** tek "Oyna" düğmesi, günün bulmacası ve seri öne çıkar, oturum başına en fazla 1 açılır pencere.
5. **Ayarlar:** meydan okuma 5–10. bölümden açılsın, bildirim izni seri 2. gününde istensin.
6. **Satın alma akışının sağlamlık testi.**
7. **Eksik ölçüm olaylarının eklenmesi.**
