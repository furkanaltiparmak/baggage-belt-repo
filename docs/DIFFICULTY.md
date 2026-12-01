# Bölüm zorluk kategorileri

Her bölümün bir kategorisi var: kolay, normal, zor, çok zor. Kategoriler 10 bölümlük bir ritimle gelir (`src/core/tier.ts`):

**kolay, normal, zor, normal, zor, normal, zor, normal, kolay, çok zor**

- Her turda 2 kolay, 4 normal, 3 zor ve 1 çok zor bölüm var.
- Tur kolay bir bölümle açılıyor, normal ve zor bölümler dönüşümlü geliyor.
- Çok zor bölümden hemen önce bir kolay bölüm mola veriyor.
- İlk 3 bölüm öğretici: bot her zaman kazanır (%85–100). 1. bölümde adım adım anlatım var, 3. bölümün sonunda "Hazırsın!" penceresi çıkar.
- 4–10 arası alışma: kolay, normal, normal, normal, normal, normal, zor.
- 20. bölüm (ilk Büyük Kalkış) çok zor değil, zor.

## Araçlar ve engeller

Her biri ilk kez kendi tanıtım bölümünde, tek başına ve bir bilgi penceresiyle gelir. Sonra sabit bir sırası yoktur: her bölüm, o ana kadar tanıtılmış mekaniklerden birkaçını rastgele seçer (`mechanicsFor`). Seçilen mekaniklerin sıklığı bölümün kategorisine göre değişir; zorluğu her zaman bot ölçümü belirler.

| Tanıtım | Mekanik |
|---|---|
| 4 | Farklı yönlere bakan arabalar |
| 5 | Mini araba: 2 valiz |
| 7 | Minibüs: 4 valiz |
| 11 | Çapraz araba |
| 12 | Gizli "?" araba |
| 14 | Renkli bariyer: o renkten bir araba uçağa gidince kalkar |
| 16 | Uzun araba: iki kare, 6 valiz, tek rampa |
| 18 | Bagaj treni: iki araba, iki rampa |
| 21 | Gümrük kilidi |
| 22 | Döner tabla: garajdan her araba çıkışında çeyrek tur döner |
| 24 | Sisli garaj: arka üç sırada yön ve renk, önü açılana kadar görünmez |
| 26 | Kapı: garajdan her araba çıkışında açılıp kapanır |

Mini araba, minibüs, gizli araba ve gümrük kilidi tanıtıldıktan sonra her bölümde çıkabilir. Diğerlerinden bir bölümde kaç tane bulunacağı oyun ilerledikçe artar: 40. bölüme kadar 1–2, 100'e kadar 1–3, 300'e kadar 2–3, sonra 2–4. Çok zor bölümlerde bir fazlası.

## Şehirler

40 şehir var, her biri 20 bölüm. Böylece 800. bölüme kadar hiçbir şehir tekrar etmez, sonrasında "İstanbul 2" gibi devam eder. Her şehrin beş parçalı bir kartpostalı var: manzara, sokaklar, simge yapı, şehrin rengi ve son dokunuş (`src/ui/postcard/`). Çizimler şehirden esinlenen sade şekiller; havalimanı, uçak ya da pist yok.

## Yükleme hattı

Bandın sağındaki hat sıradaki 7 valizi taşır. Banda en yakın 3 valiz kapağın altında kalır, renkleri görünmez. Önceki 4 valiz görünür. Bot bu bilgiyi kullanmaz, bu yüzden ileriyi planlayan oyuncu için bölümler ölçülenden biraz kolay olabilir. Gerçek kazanma oranları yayından sonra izlenmeli.

## Bölüm türleri ve görünüm

- **Büyük Kalkış:** Her şehrin 20. bölümü (20, 40, 60, …). Altın tema, özel açılış ekranı, haritada altın kutu. Jeton ödülü 2 katı.
- **Renk temaları** (`src/game/themes.ts`):
  - Her şehrin 20 bölümü 5'erli dört bloğa ayrılır. Her blok sekiz canlı paletten birini ve üç zemin deseninden birini (kare, çapraz çizgi, nokta) alır.
  - Zor bölümler pembe neon vurgu, çok zor bölümler kırmızı fırtına teması alır.

## Kategori ne demek

Zorluk, gündelik bir oyuncu gibi oynayan bir botun bölümü kazanma oranıyla ölçülür (`src/core/solver.ts` → `winRate`). Bot çoğunlukla bandaki valizlere en uygun arabayı seçer, bazen rastgele oynar.

| Kategori | Botun kazanma oranı |
|---|---|
| Kolay | %65–80 |
| Normal | %45–60 |
| Zor | %25–38 |
| Çok zor | %10–18 |

2026-11-30'da yarım kademe zorlaştırıldı (önceki bantlar: %75–92, %55–75, %30–45, %12–22).

Aralıklar dar ve birbirinden ayrık, böylece aynı kategorideki her bölüm aynı zorlukta hissettirir.

## Nasıl sağlanıyor

Üretici (`src/core/generator.ts`) her bölüm için yeni yerleşimler dener ve dört ayarla zorluğu kaydırır:
- valiz sırasının karışıklığı,
- bant uzunluğu,
- araba sayısı,
- renk sayısı (son çare).

Bir aday ancak iki bağımsız 400 denemelik ölçümün ikisinde de aralığın rahatça içinde kalırsa kabul edilir (kenarlardan 2,5 puan içeride).

Test (`npm test`) gönderilen 500 bölümün her birini üçüncü, bağımsız bir ölçümle tekrar ölçer. Herhangi bir bölüm kategorisinin 5 puandan fazla dışına düşerse test başarısız olur. Oyun kurallarında yapılan bir değişiklik zorluğu kaydırırsa bu yüzden hemen fark edilir. O durumda `npm run levels` ile bölümleri yeniden üret.

## Son ölçüm (2026-11-30, yarım kademe zorlaştırma)

Bağımsız 400 denemelik ölçüm, bölüm 4–500:

| Kategori | Bölüm | En düşük | Ortanca | En yüksek |
|---|---|---|---|---|
| Kolay | 99 | %65 | %73 | %83 |
| Normal | 201 | %41 | %53 | %63 |
| Zor | 149 | %23 | %32 | %42 |
| Çok zor | 48 | %10 | %14 | %21 |

2000 bölümün kaçında hangi mekanik var: mini araba 1947, minibüs 1972, çapraz 841, bariyer 800, tren 819, uzun araba 792, kapı 781, döner tabla 755, sis 755.

## Bilinen sınırlar

- Bot gerçek oyuncu değil. Oranlar kategoriler arasındaki farkı gösterir, insanların kazanma oranını değil. Gerçek oranlar yayından sonra `level_end` olaylarından ölçülmeli (ANALYTICS.md).
- 2000. bölümden sonraki bölümler oyun sırasında üretiliyor; telefonda birkaç saniye sürebilir.
