# Bölüm zorluk kategorileri

*İlk hâli 2026-12-02; 1.3.0'a göre güncellendi (durak, örtülü araç, uygulamada 100 bölüm).*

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
| 24 | Örtülü araç (1.3.0'da sisli garajın yerini aldı): örtülü aracın yönü ve rengi, önü açılana kadar görünmez (kodda `fog`, kurallar `src/game/coverRules.ts`) |
| 26 | Kapı: garajdan her araba çıkışında açılıp kapanır |

Mini araba, minibüs, gizli araba ve gümrük kilidi tanıtıldıktan sonra her bölümde çıkabilir. Diğerlerinden bir bölümde kaç tane bulunacağı oyun ilerledikçe artar: 40. bölüme kadar 1–2, 100'e kadar 1–3, 300'e kadar 2–3, sonra 2–4. Çok zor bölümlerde bir fazlası.

## Duraklar, kartpostallar ve çantalar

Bölümler duraklara ayrılır (1.3.0'dan önce "şehir"). Durağın uzunluğu (10–100 bölüm), adı ve uçuş kodu panelden gelir (`src/core/cities.ts`, `docs/panel/panel.md`); planın ötesinde ve panele hiç ulaşılmamışsa duraklar 20 bölümdür. Her durağın beş parçalı bir kartpostalı (manzara, sokaklar, simge yapı, yerel renk, son dokunuş; parçalar yıldızla alınır) ve bir çantası var: durağın son bölümü bitince etiket, kartpostal tamamlanınca kart; ikisi bitince çanta jeton verir (`src/core/bags.ts`, panelde `bagReward`). Oyunda 300 kartpostal çizimi var: 40'ı elle çizilmiş (`src/ui/postcard/cities.ts`), 260'ı tariften (`src/ui/postcard/specs.ts`). Hangi durağın hangi çizimi göstereceğini panel seçer (1.3.0, `cities` içindeki kartpostal numarası); seçilmemişse durak sırası kullanılır.

## Yükleme hattı

Bandın sağındaki hat sıradaki 7 valizi taşır. Banda en yakın 3 valiz kapağın altında kalır, renkleri görünmez. Önceki 4 valiz görünür. Bot bu bilgiyi kullanmaz, bu yüzden ileriyi planlayan oyuncu için bölümler ölçülenden biraz kolay olabilir. Gerçek kazanma oranları yayından sonra izlenmeli.

## Bölüm türleri ve görünüm

- **Büyük Kalkış:** Her durağın son bölümü (durak 20 bölümse 20, 40, 60, …). Altın görünüm, özel açılış ekranı, haritada altın kutu. Jeton ödülü 2 katı.
- **Görünüm:** bölümün renkleri ve oyuncunun seçtiği araç, valiz ve bant görünümleri (1.3.0, `src/game/palette.ts`, `src/game/textures.ts`). 1.2.0'daki şehir blokları ve bölüm temaları (`themes.ts`) kalktı.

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

Eski 2000 bölümlük pakette (2026-12-02 ölçümü; bugün uygulamada yalnızca ilk 100 bölüm var) hangi mekanik kaç bölümde vardı: mini araba 1947, minibüs 1972, çapraz 841, bariyer 800, tren 819, uzun araba 792, kapı 781, döner tabla 755, sis (bugün örtülü araç) 755.

## Bilinen sınırlar

- Bot gerçek oyuncu değil. Oranlar kategoriler arasındaki farkı gösterir, insanların kazanma oranını değil. Gerçek oranlar yayından sonra `level_end` olaylarından ölçülmeli (docs/gelir/analitik.md).
- 100. bölümden sonrası panelde üretilip yayınlanır; yayınlanmamış bir bölüm telefonda üretilir ve birkaç saniye sürebilir (doğrulanmalı).
