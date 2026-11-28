# Bölüm zorluk kategorileri

Her bölümün bir kategorisi var: kolay, normal, zor, çok zor. Kategoriler 10 bölümlük bir ritimle gelir (`src/core/tier.ts`):

**kolay, normal, zor, normal, zor, normal, zor, normal, kolay, çok zor**

- Her turda 2 kolay, 4 normal, 3 zor ve 1 çok zor bölüm var.
- Tur kolay bir bölümle açılıyor, normal ve zor bölümler dönüşümlü geliyor.
- Çok zor bölümden hemen önce bir kolay bölüm mola veriyor.
- İlk 10 bölüm alışma için yumuşak: kolay, kolay, kolay, normal, kolay, normal, normal, normal, normal, zor.

## Mekaniklerin girdiği bölümler

| Bölüm | Mekanik |
|---|---|
| 4 | Farklı yönlere bakan arabalar |
| 14 | Gizli "?" araba |
| 21 | Gümrük kilidi |
| 31 | Bagaj treni |
| 41 | Çapraz araba |
| 61 | Renkli bariyer: o renkten bir araba uçağa gidince kalkar |
| 101 | Uzun araba: iki kare, 6 valiz, tek rampa |
| 151 | Döner tabla: garajdan her araba çıkışında çeyrek tur döner |
| 202 | Sisli garaj: arka üç sırada yön ve renk, önü açılana kadar görünmez |
| 301 | Kapı: garajdan her araba çıkışında açılıp kapanır |

Her mekanik asıl bölümünde yoğun, sonra kategoriye göre seyrek çıkar (`paramsFor`, `MECHANIC_FROM`).

**Ön tanıtım** (`PREVIEW`): Oyuncu çeşitliliği erken görsün diye her mekanik 15–30 arasında, kolay ya da normal bir bölümde tek bir örnekle görünür. İlk tanıtım penceresi de o bölümde açılır.

| Bölüm | Ön tanıtım |
|---|---|
| 12 | Çapraz araba |
| 14 | Renkli bariyer |
| 16 | Uzun araba |
| 18 | Bagaj treni |
| 22 | Döner tabla |
| 24 | Sisli garaj |
| 26 | Kapı |

Ön tanıtımdan asıl bölümüne kadar mekanik ara sıra çıkar, normal sıklığının onda biri kadar.

## Şehirler

40 şehir var, her biri 20 bölüm. Böylece 800. bölüme kadar hiçbir şehir tekrar etmez, sonrasında "İstanbul 2" gibi devam eder. Her şehrin havalimanı çiziminde kendi renkleri, çatı biçimi, şehirden esinlenen bir silüet ve süslemesi var (`src/ui/airport.ts`).

## Yükleme hattı

Bandın sağındaki hat sıradaki 7 valizi taşır. Banda en yakın 3 valiz tünelin altında kalır, renkleri görünmez. Önceki 4 valiz görünür. Bot bu bilgiyi kullanmaz, bu yüzden ileriyi planlayan oyuncu için bölümler ölçülenden biraz kolay olabilir. Gerçek kazanma oranları yayından sonra izlenmeli.

## Bölüm türleri ve görünüm

- **Büyük Kalkış:** Her şehrin 20. bölümü (20, 40, 60, …). Altın tema, özel açılış ekranı, haritada altın kutu. Jeton ödülü 2 katı.
- **Renk temaları** (`src/game/themes.ts`):
  - Her şehrin 20 bölümü 5'erli dört bloğa ayrılır. Her blok sekiz canlı paletten birini ve üç zemin deseninden birini (kare, çapraz çizgi, nokta) alır.
  - Zor bölümler pembe neon vurgu, çok zor bölümler kırmızı fırtına teması alır.

## Kategori ne demek

Zorluk, gündelik bir oyuncu gibi oynayan bir botun bölümü kazanma oranıyla ölçülür (`src/core/solver.ts` → `winRate`). Bot çoğunlukla bandaki valizlere en uygun arabayı seçer, bazen rastgele oynar.

| Kategori | Botun kazanma oranı |
|---|---|
| Kolay | %75–92 |
| Normal | %55–75 |
| Zor | %30–45 |
| Çok zor | %12–22 |

Aralıklar dar ve birbirinden ayrık, böylece aynı kategorideki her bölüm aynı zorlukta hissettirir.

## Nasıl sağlanıyor

Üretici (`src/core/generator.ts`) her bölüm için yeni yerleşimler dener ve dört ayarla zorluğu kaydırır:
- valiz sırasının karışıklığı,
- bant uzunluğu,
- araba sayısı,
- renk sayısı (son çare).

Bir aday ancak iki bağımsız 400 denemelik ölçümün ikisinde de aralığın rahatça içinde kalırsa kabul edilir (kenarlardan 2,5 puan içeride).

Test (`npm test`) gönderilen 500 bölümün her birini üçüncü, bağımsız bir ölçümle tekrar ölçer. Herhangi bir bölüm kategorisinin 5 puandan fazla dışına düşerse test başarısız olur. Oyun kurallarında yapılan bir değişiklik zorluğu kaydırırsa bu yüzden hemen fark edilir. O durumda `npm run levels` ile bölümleri yeniden üret.

## Son ölçüm (2026-11-29, yeni ritim)

| Kategori | Bölüm | En düşük | Ortanca | En yüksek |
|---|---|---|---|---|
| Kolay | 102 | %81 | %95 | %100 |
| Normal | 250 | %53 | %66 | %78 |
| Zor | 99 | %31 | %38 | %50 |
| Çok zor | 49 | %12 | %17 | %25 |

Önceki bölümlerde 500 bölümün 72'si kendi aralığının dışındaydı. Örneğin 30. bölüm "çok zor" iken bot onu %62 kazanıyordu. Şimdi bağımsız ölçümde yalnızca 2 bölüm aralığın 3 puandan fazla dışında, hiçbiri 5 puandan fazla değil.

## Bilinen sınırlar

- Bot gerçek oyuncu değil. Oranlar kategoriler arasındaki farkı gösterir, insanların kazanma oranını değil. Gerçek oranlar yayından sonra `level_end` olaylarından ölçülmeli (ANALYTICS.md).
- 500. bölümden sonraki bölümler oyun sırasında üretiliyor. Daha sıkı ölçüm yüzünden bir bölümün üretilmesi bilgisayarda 1 saniyeye kadar sürebiliyor, telefonda daha uzun sürebilir. Gerekirse daha fazla bölüm önceden üretilip pakete konabilir.
