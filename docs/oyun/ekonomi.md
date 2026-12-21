# Jeton ekonomisi

*Bugünkü değerler (1.3.0, `src/config.ts` → `ECONOMY`, `src/services/panel.ts`):*

| Değer | Bugün |
|---|---|
| Bölüm ödülü (3★) kolay / normal / zor / çok zor | 15 / 18 / 30 / 45 (1★ üçte bir, 2★ üçte iki) |
| Kombo bonusu sınırı | bölüm ödülünün yarısı |
| Devam (jetonla) | 450 / 700 / 950 |
| Vinç / Düzenleyici / +1 Rampa | 300 / 350 / 400 |
| Jokerlerin açıldığı bölüm | vinç 6, düzenleyici 9, rampa 13 |
| Başlangıç jetonu | 200 |
| Çanta tamamlama (etiket + kartpostal) | 150 (panel `bagReward`) |
| Geçiş reklamı | 8. bölümden, 2 galibiyette bir, en az 2 dakika arayla (panel `ads` ile değişir) |
| Jeton paketleri | 1.000 jeton 1,99 $; 3.000 + her jokerden 2, 4,99 $; 7.000 + her jokerden 5, 9,99 $ |
| Reklamsız Paket / Başlangıç Paketi | 8,99 $: reklamsız + 4.000 + her jokerden 4 / 1,99 $: 2.500 + her jokerden 3 + bir araç görünümü |

Günlük seri, bilet ve sandık ödülleri panelden gelir (`docs/panel/seri-ve-bulmaca.md`). Aşağısı 2026-11-28 incelemesi ve o gün uygulanan ayar; ilk tablolar o günden önceki değerlerdir.

## İnceleme (2026-11-28)

Soru: Bölümler ilerledikçe jeton ödülü aşırı artıyor mu, oyuncu reklam izlemeye ve satın almaya ihtiyaç duyacak kadar dar mı?

### Gelir kaynakları (o günkü değerler)

| Kaynak | Miktar |
|---|---|
| Bölüm (3 yıldız) | kolay 21, normal 27, zor 45, çok zor 72; 1★ = üçte bir, 2★ = üçte iki |
| Kombo bonusu (yalnızca ilk geçiş) | her kombo adımında 2 × adım, en fazla bölüm ödülünün 2 katı |
| Tekrar oynama | yalnızca artan yıldızların farkı |
| Günlük ödül | 7 günde 675 jeton + 1 vinç + 1 düzenleyici |
| Reklam: 2 katı | bölüm ödülünü bir kez daha verir |
| Başlangıç | 200 jeton, her joker açılınca 2 hediye |

### Harcama (o günkü giderler)

| Gider | Fiyat |
|---|---|
| Devam (+1 rampa / bant düzenleme) | 200, 300, 450 |
| Vinç / Düzenleyici / Ekstra rampa | 120 / 150 / 180 |
| Satın alma | 1000 jeton 1,99 $; 3000 jeton 4,99 $; 7000 jeton 9,99 $ |

Can sistemi kaldırıldığı için "can doldur" (300 jeton) gideri ve "reklam izle: +1 can" reklamı da ortadan kalktı. Kaybetmek artık yalnızca zaman kaybettiriyor, jeton istemiyor.

### Ölçüm

Gönderilen 500 bölüm, iyi oynayan bir botla (ipucu botu) oynatıldı. Kombo bonusu iki sınırla tahmin edildi: alt sınırda yalnızca aynı dokunuşta kalkan arabalar sayıldı, üst sınırda art arda iki dokunuşta kalkanlar da sayıldı. Her bölüm 3 yıldızla ve ilk kez geçiliyor varsayıldı.

| Bölümler | Bölüm başı jeton (alt–üst) | Bot kazanma oranı | Bölüm başı deneme |
|---|---|---|---|
| 1–10 | 29–63 | 0,90 | 1,2 |
| 11–50 | 49–95 | 0,72 | 1,9 |
| 51–100 | 57–99 | 0,60 | 2,8 |
| 101–200 | 54–95 | 0,56 | 4,3 |
| 201–300 | 56–99 | – | – |
| 301–500 | 54–96 | – | – |

Bölüm başı ortalama temel ödül 33,8 jeton. Kombo bonusu ortalama 20 ile 62 jeton arasında ekliyor.

### Sonuç

1. **Enflasyon yok.** Bölüm başı gelir 11. bölümden sonra sabit kalıyor, 500. bölümde 50. bölümdekinden fazla değil. Çünkü ödül zorluk tipine bağlı, bölüm numarasına bağlı değil.
2. **Ama seviye fiyatlara göre cömert.** İlk geçişte bölüm başı 55–95 jeton geliyor. Bu, 2–4 bölümde bir jetonla devam etmeye yetiyor. Günde 15 bölüm oynayan biri:
   - bölümlerden 800–1450,
   - günlük ödülden ~95,
   - şehir ödülünden ~150–400 (başta fazla, sonra azalıyor)

   jeton kazanıyor. Toplam ~1050–1950 jeton, yani günde 5–10 devam ya da 7–15 joker. Kıyas için: Royal Match'te bölüm başına ~20–30 jeton veriliyor ve devam 900 jeton, yani orada 30–45 bölümde bir devam. Bizim oyun bundan yaklaşık 10 kat cömert.
3. **Gelirin en büyük kalemi kombo bonusu.** Üst tahminde gelirin üçte ikisine kadar çıkıyor ve oyuncunun sürecini ödüllendirmek dışında bir ekonomik amacı yok.
4. **1000 jetonluk paket (1,99 $) 10–18 bölümlük oyuna eşit.** Bu, ilk satın almayı değersiz gösterir.
5. **Can kalkınca reklam baskısı da azaldı.** Geriye kalan reklam nedenleri: devam (deneme başına en fazla 2), joker için +1, kazanınca 2 katı ve bölüm arası reklamlar.

### Uygulanan ayar (2026-11-28)

Oyun sınırsız oynanabildiği ve can olmadığı için ilk öneriden de sıkı tutuldu. Jeton yalnızca kolaylık satın alıyor. Yardım almanın cömert yolu ödüllü reklamlar ("2 katı", reklamla devam, reklamla +1 joker) ve ücretsiz yardım paketi (4. ve 6. deneme).

| Değer | Önce | Şimdi |
|---|---|---|
| Bölüm ödülü (3★) kolay / normal / zor / çok zor | 21 / 27 / 45 / 72 | 15 / 18 / 30 / 45 |
| Kombo bonusu | adım başına 2 × adım, sınır ödülün 2 katı | adım başına 1 × adım, sınır ödülün yarısı |
| Devam | 200 / 300 / 450 | 450 / 700 / 950 |
| Vinç / Düzenleyici / Ekstra rampa | 120 / 150 / 180 | 300 / 350 / 400 |
| Günlük ödül (7 gün) | 675 jeton + 2 joker | 360 jeton + 2 joker |
| Şehir tamamlama (bugün çanta, 1.3.0) | 300 | 150 |

Aynı bot ölçümüyle yeni gelir:

| Bölümler | Bölüm başı jeton (alt–üst) |
|---|---|
| 1–10 | 19–26 |
| 11–50 | 29–34 |
| 51–500 | 30–34 |

- Reklamsız oynayan biri ilk devamı (450) ~14 bölümde, bir jokeri ~10 bölümde biriktirir.
- Her bölümde "2 katı" reklamını izleyen biri bu süreleri yarıya indirir.
- Günde 15 bölüm: ~480 bölümden + ~50 günlükten + ~100–180 şehirden = ~650–700 jeton, yani günde ~1,5 devam (önce 5–10).
- 1000 jetonluk paket artık 2 devam ya da 3 joker eder, ~30 bölümlük gelire denk gelir.
- Başlangıç jetonu (200) hiçbir şeye yetmiyor. İlk jokerler zaten açılınca 2'şer hediye geliyor.

İzlenecekler: `level_end` olayındaki `adCont`, `coinCont` ve `ad_reward` (yer: `double`, `continue`) sayıları. Reklamla devam oranı artmalı. Çok zor bölümlerde (bot kazanma oranı %4–16) pes etme oranı belirgin şekilde artarsa önce yardım paketinin eşiği (`HELP_TRIES`) düşürülmeli, jeton ödülleri değil.
