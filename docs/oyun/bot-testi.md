# Bot oyun testi

*2026-11-30 sonuçları; o günkü bölüm paketiyle. Çıktılar `docs/playtest/` (betikler oraya yazar). "Sis" bugün örtülü araç (1.3.0).*

`npm run playtest` 10 oyuncu tipinden 1000'er botu ilk 300 bölümde, 60 gün boyunca oynatır (`scripts/playtest.ts`, yaklaşık 4 dakika). Botlar oyunun kural motorunu ve uygulamadaki ekonomiyi kullanır: jeton, yıldız, devam etme, güçlendiriciler, yardım paketi, günlük ödül, ödüllü ve geçiş reklamları. Sonuç `docs/playtest/results.json`, rapor tabloları `docs/playtest/{types,reach,levels,days}.json` (`scripts/playtest-report.ts`).

Oyunun kurallarından biri değişirse (`src/config.ts` ECONOMY, `src/ui/ui.ts` yardım paketi ve devam etme), `scripts/playtest.ts` başındaki `ECON` da güncellenmeli: o dosyalar Capacitor ve DOM kullandığı için Node'da yüklenemiyor.

## Oyuncu tipleri

Acemi, Sıradan, Sabırsız, Planlayıcı, Usta, Reklamcı, Güçlendiricici, Biriktirici, Hafta sonu, İnatçı. Ayarları `PERSONAS` içinde: hamle becerisi, ileriyi düşünme, reklam ve jeton isteği, sabır, günlük oynama.

## Son sonuçlar (2026-11-30, yarım kademe zorlaştırma ve karışık mekaniklerden sonra)

- Sıradan oyuncunun 30. bölüme ulaşma oranı %30'dan %22'ye düştü, bıraktığı ortanca bölüm 20'den 16'ya indi. Usta oyuncular daha ileri gidiyor (100. bölüme %43 yerine %50), çünkü çeşitlilik artınca tek bir duvar bölüm kalmadı.
- 67. bölüm artık sorun değil. 20. bölüm "zor" oldu: bırakan oran %9'dan %5'e indi.
- En çok bırakılan bölümler artık çok zor olanlar (220, 30) ve 5–8 arası normal bölümler (%6–9). Zayıf oyuncular (Acemi, Sabırsız) ilk 10 bölümde kopuyor: istenen zorluğun bedeli bu.
- Çok zor bölümler İnatçı için ortalama 15 deneme.

## Önceki sonuçlar (2026-11-29)

- **Bölüm 20 (ilk çok zor bölüm, Büyük Kalkış) erken bir duvar.** İnatçı bot ortalama 10 denemede geçiyor. Sıradan oyuncuların ortanca bırakma bölümü 20.
- **Bölüm 67 tek başına en çok oyuncu kaybettiren bölüm** (gelenlerin %13'ü bırakıyor). Kapı, sis ve uzun araba gibi henüz asıl bölümleri gelmemiş beş mekaniği bir arada içeriyor. İleriyi düşünen botlar orada sıradan bottan daha çok deniyor.
- **İlk 10 bölümde zayıf oyuncular kopuyor:** 4. bölüm (yönlü arabalar) ve 10. bölüm (ilk zor) Acemi ve Sabırsız için ilk büyük düşüşler.
- **Çok zor bölümler** İnatçı için ortalama 11 deneme: hedef %12–22 bot kazanma oranıyla uyumlu ama sert. 80, 90, 210, 240 en zorları.
- Jetonu harcamayanlar 100. bölümde 1400+ jetonla geziyor. Jeton darlığı yalnızca harcayanlar için hissediliyor.

Bırakma ve oynama olasılıkları tahmindir: rakamlar tipleri ve bölümleri karşılaştırmak içindir. Gerçek oranlar yayından sonra istatistik panosundan (docs/gelir/analitik.md) gelecek.
