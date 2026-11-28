# Rapor: Oyuncuya göre değişen zorluk

*Durum: yalnızca araştırma. Oyunda henüz uygulanmadı.*

## Kısa cevap

**Evet, yapılabilir. Bizim oyun buna diğer oyunların çoğundan daha uygun.** Büyük bulmaca oyunları ya bunu kullanıyor ya da test ediyor. Kanıtlar şunu söylüyor: zorlanan oyuncuya oyunu biraz kolaylaştırmak hem oyunda kalma süresini hem de toplam geliri artırıyor. Ama bunun iki koşulu var. Kurallar baştan sınırlarıyla yazılmalı ve gerçek etkisi A/B testiyle ölçülmeli.

Bizdeki avantaj şu: bölümler zaten bir **hedef kazanma oranına** göre üretiliyor, her biri çözücüyle doğrulanıyor ve zorluğu bir bot oyuncuyla ölçülüyor. Bu yüzden kişiselleştirme, her oyuncu için bu hedefi biraz kaydırmak demek. Sunucu bile gerekmiyor, hepsi telefonda yapılabilir.

## Diğer oyunlar ne yapıyor

| Kim | Ne yapıyor | Bulgu |
|---|---|---|
| **King (Candy Crush)** | Her bölümü ayrı ölçüyor: "bırakma süresi" ve "geçme süresi". En az eğlenceli 100 bölümü bulup düzeltiyor. Oyuncunun becerisini kazanma, kaybetme ve deneme sayısından birkaç haftada çıkarıyor. | Zor bölümler kısa vadede daha çok satış getiriyor ama en çok oyuncu kaybı da onlarda oluyor. Uzun A/B testlerinde kolay bölümler oyuncuyu daha uzun tutuyor. Yöneticilerin sözü: *"retention always wins"*. ([mobilegamer.biz](https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/)) |
| **King, akademik kaynak** | Bir çalışmaya göre King iki oyununda dinamik zorluk kullanmış. Bölüm geçme oranını %4–6,6 hatayla tahmin edebiliyor. | ([arXiv 2401.17436](https://arxiv.org/html/2401.17436v1)) |
| **Tactile (Lily's Garden), akademik** | Her oyuncunun bir bölümü kaç denemede geçeceğini tahmin ediyor. Oyuncu verisi, bölüm özellikleri ve bir yapay zekâ botunun oyun verisi birlikte kullanılıyor. | Yeni bölümlerde bot verisi olmadan tahmin işe yaramıyor. Bizde bu bot zaten var. ([arXiv 2401.17436](https://arxiv.org/html/2401.17436v1)) |
| **Harvard, Columbia, Northeastern: saha deneyi** | Candy Crush benzeri bir oyunda **300 bin oyuncuyla 12 hafta** süren bir deney. Oyunu bırakma riski yüksek oyunculara (20. seviyeyi geçmiş ve son hafta 20 turdan az oynamış) 24 saatliğine daha kolay tahtalar verildi: aynı rengin gelme ihtimali %20 ile %100 arasında artırıldı. Diğer yarı değişmedi. | Kolay turda satın alma azaldı. Ama bir ayda **+1 oyun günü ve +10 tur**, yaklaşık **%20 daha fazla oynama** görüldü. Toplam harcama **arttı**. Artışın %18'i reklamdan geldi. İlerlemeye yatkın oyuncular ve daha önce para harcamış oyuncular en çok fayda gördü. (Ascarza, Netzer, Runge, 2023; [özet](https://business.columbia.edu/research-brief/digital-future/easier-games-more-revenue)) |
| **SayGames** | Her zorluk fikri A/B testinden geçiyor. Kaybetme oranındaki ani yükselişler veri olarak okunuyor. | Oyuncu kaybı gibi görünen şey çoğu zaman bir ara vermek. Zorluk eğrisinin sadece bazı yerlerini yumuşatmak oyunu daha akıcı yapmış. ([SayGames](https://blog.say.games/posts/how-to-work-with-difficulty-in-hybrid-puzzles-so-players-dont-leave--but-stay-and-pay)) |
| **EA (patent)** | Zorluğu "oyunu bırakma riskine" göre ayarlayan bir patent. Etkileşimde %9'a kadar artış iddia ediliyor. | Oyuncular tepki gösterdi. EA spor oyunlarında kullanmadığını açıkladı. Bu, ne kadar açık davranılacağının önemini gösteriyor. ([GameSpot](https://www.gamespot.com/articles/ea-patents-adaptive-difficulty-system-designed-to-keep-you-playing-longer/1100-6489866/), [MCV](https://mcvuk.com/development-news/eas-dynamic-difficulty-patent-is-not-a-radical-idea-but-it-must-be-used-carefully/)) |

## Bizim oyunda neyi ölçeriz

Her bölümde: deneme sayısı, kazandı mı, süre, dokunuş sayısı, **önü kapalı arabaya dokunma sayısı** (oyuncunun tahtayı yanlış okuduğunu gösterir), **en az kaç boş rampayla bitirdiği** (ne kadar kıl payı olduğunu gösterir), kullanılan jokerler, reklamla veya jetonla devam edip etmediği, bölümden çıkıp çıkmadığı.

Oyuncu bazında: üst üste kayıplar, günlük oturum sayısı, son girişten bu yana geçen gün.

Bunlardan oyuncu için bir **beceri puanı** çıkar. Satrançtaki Elo puanına benzer: oyuncu ile bölüm karşılaşır, kazanırsa oyuncunun puanı artar, bölümün zorluk puanı düşer. Bölümün başlangıç zorluğu olarak bot kazanma oranını kullanırız.

## Zorluğu hangi ayarlarla değiştiririz

Bölümün görünüşünü bozmadan değiştirebileceğimiz ayarlar:

1. **Bant kapasitesi:** en güçlü ayar.
2. **Valizlerin karışıklığı:** gizli bir ayar, maç-3 oyunlarındaki "renk gelme şansı"nın karşılığı.
3. Renk sayısı.
4. Gizli ve kilitli araba sayısı.
5. Başlangıç rampa sayısı.

Her bölüm numarası için **3 varyant** (kolay, normal, zor) önceden üretilip çözücüyle doğrulanabilir. Oyuncunun puanına göre biri seçilir.

## Önerilen yol (aşama aşama)

1. **Aşama 0: Ölçüm.** İsteğe bağlı bir analitik aracı eklenir (Firebase veya GameAnalytics) ve yukarıdaki olaylar kaydedilir. Sonra **herkese aynı bölümler** verilir ve veriye bakılır: kimsenin geçemediği bölümler düzeltilir. *Bunu bütün büyük stüdyolar yapıyor ve en güvenli kazanç burada.* **Durum: kuruldu.** Firebase yerine kimlik içermeyen kendi küçük sistemimiz kullanıldı, ayrıntı `ANALYTICS.md`.
2. **Aşama 1: Kurala dayalı yardım.** Aynı bölümde üst üste 3 kayıptan sonra oyuncuya **görünür** bir "Yardım paketi" verilir (bedava joker) ya da bir sonraki denemede kolay varyant gelir. Sistem basit ve oyuncu tarafından anlaşılabilir. **Durum: kuruldu.** 4. denemenin başında 1 Vinç + 1 Bant Düzenleyici (yalnızca o deneme için, stoğa girmez), 6. denemede bunlara ek olarak bir rampa açık başlar. Her aşama bölüm başına bir kez. Yardım kullanılırsa bölüm en fazla 2 yıldız verir. Para harcamaya hiç bakılmaz. Kod: `src/ui/ui.ts` içinde `helpPackFor`; olay: `help_pack`.
3. **Aşama 2: Beceri puanı.** Varyant seçimi oyuncunun puanına göre yapılır. Hedef: her oyuncunun "Zor" bölümleri yaklaşık %25 kazanma oranıyla oynaması.
4. **Aşama 3: Oyunu bırakma riski ve A/B testi.** Oyuncuların bir kısmı karşılaştırma grubu olarak hiç değişiklik görmez. 7. ve 30. gün oyunda kalma oranı ve oyuncu başı gelir bu grupla karşılaştırılır. Anlamlı sonuç için günde birkaç bin aktif oyuncu gerekiyor.

## Kırmızı çizgiler (risk ve uyum)

- **Yalnızca kolaylaştır, asla para harcayana göre zorlaştırma.** Harcama ihtimali yüksek oyunculara oyunu zorlaştırmak etik açıdan sorunlu. Ayrıca AB'nin Kasım 2026'da önerdiği Dijital Adalet Yasası (Digital Fairness Act), oyunlardaki manipülatif tasarımı ve karanlık desenleri hedef alıyor ([Pinsent Masons](https://www.pinsentmasons.com/out-law/analysis/digital-fairness-act-proposal-puts-video-game-monetisation-models-in-focus), [Lewis Silkin](https://www.lewissilkin.com/insights/2026/11/12/come-on-now-play-fair-what-the-digital-fairness-act-means-for-video-games-102o9e6)). Zorluğu **becerine** göre ayarla, **cüzdana** göre değil.
- **Gizlilik:** profil çıkarmak kişisel veri işlemek demek. Gizlilik politikasında açıkça yazmalı (GDPR'daki profilleme maddesi) ve App Store gizlilik etiketlerini güncellemeli. Analitik verisi başka uygulamalarla birleştirilmezse ATT gerekmez.
- **"Oyun hileli" algısı:** oyuncu fark ederse güven kaybolur. "Zor" etiketi tutarlı kalmalı ve aynı bölüm numarası aynı tür tahtayı vermeli. Mümkünse yardım görünür olmalı.
- **Ekonomi:** kolay bölüm, bölüm başına daha az ödüllü reklam izlenmesi demek. Ama saha deneyinde daha fazla oynama bunu fazlasıyla telafi etti. Yine de bunu bizde ölçmeden kabul etmemeliyiz.

## Önerim

Önce **Aşama 0 ve Aşama 1**. Az iş, düşük risk, net fayda. Mevcut üretici sayesinde Aşama 2 için gereken altyapının çoğu zaten hazır. Oyun yayınlanıp birkaç bin oyuncuya ulaştığında Aşama 2 ve 3'e veriyle karar verilir.
