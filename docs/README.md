# Belgeler

Bütün klasör ve dosya adları küçük harf, kebab-case, Türkçe karaktersiz. Belgeler Türkçe. "Kayıt" diye işaretli belgeler o günkü kararları anlatır, gövdeleri güncellenmez; güncel durum başlarındaki notta. Belgeler arası göndermeler depo köküne göre yazılır (`docs/...`).

## oyun/

| Belge | İçerik |
|---|---|
| `oyun/zorluk.md` | Bölüm zorluk kategorileri, mekaniklerin tanıtıldığı bölümler, duraklar, kartpostal ve çantalar |
| `oyun/uyarlanir-zorluk.md` | Oyuncuya göre değişen zorluk araştırması (uygulanmadı) |
| `oyun/ekonomi.md` | Bugünkü jeton değerleri ve 2026-11-28 ekonomi incelemesi |
| `oyun/durak-havuzu.md` | Panelin yeni duraklara önerdiği şehir adlarının sırası ve uçuş kodları (`scripts/build-city-pool.mjs` üretir) |
| `oyun/bot-testi.md` | Bot oyun testi (`npm run playtest`) ve sonuçları; veriler `playtest/` |

## panel/

| Belge | İçerik |
|---|---|
| `panel/panel.md` | Panel sayfaları, `/levels.json` alanları, oyundaki karşılıkları, test ortamı (staging) |
| `panel/kozmetik.md` | Mağaza kataloğu ve keşif ayarları sözleşmesi (1.2.0; 1.3.0 değişiklikleri başta) |
| `panel/seri-ve-bulmaca.md` | Günlük seri, günün bulmacası ve rekorlar: panel ↔ oyun sözleşmesi |
| `panel/yenileme.md`, `panel/yenileme-taslak.html` | Kayıt: panel UX yenileme önerisi ve taslak sayfası |

## gelir/

| Belge | İçerik |
|---|---|
| `gelir/olcum.md` | Ürünler, Başlangıç Paketi, kurulum kaynağı, reklam geliri, hata kaydı sözleşmesi |
| `gelir/analitik.md` | Oyunun gönderdiği olaylar, sunucu, panel raporları, açık bölüm sınırı |
| `gelir/uygulama-ici-urunler.md` | Uygulama içi ürünlerin App Store Connect metinleri, fiyatları, inceleme görselleri |

## yayin/

| Belge | İçerik |
|---|---|
| `yayin/surum-cikarma.md` | Test ve canlı yapı, iOS ve Android adımları, sürüm ve yapı numaraları |
| `yayin/kontrol-listesi.md` | Yayın kontrol listesi, açık işler, dünya açılışından önce yapılacaklar |
| `yayin/uyumluluk.md` | App Store uyum maddeleri ve koddaki karşılıkları |
| `yayin/gizlilik-etiketleri.md` | App Store App Privacy ve Play Veri güvenliği cevapları |
| `yayin/play-uygulama-icerigi.md` | Play Console "Uygulama içeriği" bildirimleri |

Gizlilik politikası ve destek sayfası belgelerde değil, sitede: `studio-site/tug-tag/privacy/`, `studio-site/tug-tag/support/` (https://sixfinstudio.com/tug-tag/…).

## magaza/

| Belge | İçerik |
|---|---|
| `magaza/metinler.md` | 1.3.0 mağaza metinleri: App Store 16 dil, Google Play 18 dil kodu, karakter sayıları, kategori ve yaş |
| `magaza/inceleme/` | Uygulama içi ürünlerin inceleme ve tanıtım görselleri (`scripts/make-iap-art.py`); inceleme görselleri 1.2.0 arayüzünü gösteriyor, yenilenmeli |
| `magaza/simge/play-512.png` | Google Play simgesi (Tug & Tag) |

## tasarim/

| Belge | İçerik |
|---|---|
| `tasarim/tug-tag-plani.md` | Kayıt: 1.3.0 Tug & Tag uygulama planı |
| `tasarim/yeni-kimlik-raporu.md` | Kayıt: yeni kimliğe geçerken kaldırılan, sadeleşen, iyileşen özellikler |
| `tasarim/kozmetik-seti.md` | Kayıt: 1.2.0 kozmetik seti kararları |
| `tasarim/seri-ve-bulmaca.md` | Kayıt: günlük seri, günün bulmacası ve rekorlar tasarım notu (koddaki yorumlar bölümlerine gönderir) |

## pazarlama/

| Belge | İçerik |
|---|---|
| `pazarlama/acilis-2027-01-07.md` | 7 Ocak 2027 dünya açılışı planı |
| `pazarlama/deneme-acilisi.md` | Kayıt: Aralık 2026 deneme açılışı planı |

## Diğer

| Yer | İçerik |
|---|---|
| `marka/sixfin-studio/` | Sixfin Studio logo, simge ve sosyal medya görselleri (`generate.cjs`) |
| `lisanslar/` | Uygulamayla gelen yazı tiplerinin lisansları (Cairo, OFL 1.1) |
| `playtest/` | Bot testinin çıktıları; `scripts/playtest.ts` ve `scripts/playtest-report.ts` buraya yazar |
| `arsiv/` | Geçerliliğini yitirmiş ama tarihsel değeri olanlar: 1.1.0 ve 1.2.0 mağaza metinleri (Baggage Belt) |

## Temizlik (2026-12-22)

Silinenler:
- `privacy.html`: gizlilik politikasının eski kopyası; geçerli sürüm `studio-site/tug-tag/privacy/index.html`. Okuyan iki yer (`scripts/release-check.ts`, `tests/compat.test.ts`) site kopyasına çevrildi.
- `store-screenshots/`: 1.2.0 ve öncesinin App Store ekran görüntüleri, ham çekimler (`raw/`) ve tanıtım görsellerinin kopyaları; hepsi eski Baggage Belt arayüzü. 1.3.0 çekimleri ortak not klasöründe.
- `design/themes/`: apron tema görselleri; temalar 1.3.0'da kalktı.

Taşınan ve yeniden adlandırılanlar (geçmiş `git mv` ile korundu): büyük harfli ve İngilizce adlar Türkçe kebab-case oldu (`RELEASE.md` → `yayin/surum-cikarma.md`, `GELIR-OLCUM.md` → `gelir/olcum.md` gibi). 1.2.0 mağaza metinlerinin gizlilik etiketleri bölümü hâlâ geçerli olduğu için `yayin/gizlilik-etiketleri.md` olarak ayrıldı; kalan Yenilikler metinleri arşive gitti. Kod yorumlarındaki, betiklerdeki ve testlerdeki bütün `docs/` yolları güncellendi.
