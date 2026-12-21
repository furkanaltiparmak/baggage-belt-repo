# Kozmetik seti ve keşif: panel sözleşmesi

*1.2.0 sözleşmesi. **1.3.0'da değişenler** (koda göre): apron temaları (`theme:*`) kalktı; eski kayıtlardaki temalar silinir, ödenen jetonu panel elle iade eder (`src/core/cosmetics.ts` → `dropThemes`). Tema hediyesi (`introGift`) de kalktı. Vitrin ve kazanma ipucu artık görünümleri öne çıkarır: araç, valiz, bant ve setler (`src/core/discover.ts`). Aşağıdaki `theme:*` satırları ve `introGift` yalnızca 1.2.0 istemcileri için geçerli. 1.3.0 katalog kimlikleri `src/core/cosmetics.ts` içinde; set indirimi ve çanta ödülü `docs/panel/panel.md`.*

Tasarım ve kararlar: `docs/tasarim/kozmetik-seti.md`. Panel: Mağaza sayfası (`server/railway/shoppage.js`).
Hepsi `/levels.json` içindeki var olan `shop` nesnesinde gelir (her iki cevapta da: tam ve `have=` ile kısa).
Bu belge değişirse önce koordinatöre ve ortak geliştiriciye söyle.

## 1. Katalog: `shop.items`

Bugünkü gibi `{ "<kimlik>": { "on": bool, "price": int, "new"?: bool } }`.

- 13 yeni satır, panelde başlangıçta `on: false`:

| Kimlik | Jeton | Kimlik | Jeton |
|---|---|---|---|
| `theme:vip` | 2.000 | `trail:runway` | 1.500 |
| `theme:istanbul` | 2.500 | `tap:stamp` | 800 |
| `theme:cappadocia` | 2.500 | `tap:focus` | 600 |
| `theme:paris` | 2.500 | `win:fireworks` | 2.000 |
| `theme:amsterdam` | 2.000 | `win:boarding` | 1.800 |
| `trail:flaps` | 1.500 | `win:tags` | 1.500 |
| `trail:tags` | 1.200 | | |

- `new`: öğe "yeni" mi (YENİ noktası ve kart etiketi). Panelde her satırda "yeni" kutusu; 13 yeni öğede başlangıçta işaretli. Panel ücretsiz olmayan her öğe için `true` ya da `false` gönderir (işaret panelden kaldırılabilsin diye). İsteğe bağlı: alan yoksa oyun kendi CATALOG `new` işaretini kullanır.
- Fiyat 1–100.000. 1.1.0 bilmediği kimlikleri ve `new`'i yok sayar.

## 2. Keşif: `shop.discover`

Panel her alanı her zaman dolu gönderir. Oyun tarafı (ortak geliştirici teyidi, 2026-12-16):

- `shop.discover` hiç gelmezse ya da bir özelliğin alanı yoksa veya bozuksa (nesne değilse, `on` boolean değilse) o özellik **açık** sayılır ve varsayılan değerleri kullanılır. Özellik yalnızca açıkça `on: false` gelirse kapanır.
- Bir sayı aralık dışındaysa (ör. `introGift.level`) özellik kapanmaz; yalnızca o sayı varsayılanına döner.
- Oyun her özelliği ayrı doğrular; birinin bozuk olması ötekileri bozmaz.
- `tryIt.perDay` gelirse yok sayılır. Ömür boyu deneme kaydı cihazda tutulur (`save.tried`, denenen öğe kimlikleri); panelden bir şey gerekmez.
- 13 yeni öğe satışta kapalıyken (`off: true`) Vitrin, YENİ noktası ve hatırlatma mevcut öğelerle çalışır.

```json
"discover": {
  "shopShowcase": { "on": true, "featured": "", "video": true },
  "introGift":    { "on": true, "level": 12, "theme": "theme:sunrise", "fallback": "theme:tropic" },
  "tryIt":        { "on": true, "effects": true },
  "buyHint":      { "on": true, "everyDays": 3, "minLevel": 10 },
  "newDot":       { "on": true, "newDays": 7 }
}
```

| Alan | Anlamı | Sınır |
|---|---|---|
| `shopShowcase.on` | Mağaza "Vitrin" sekmesiyle açılır (seçenek A). | |
| `shopShowcase.featured` | Öne çıkan öğe; `""` = en yeni setin en pahalı teması. | katalogdaki, ücretsiz olmayan bir kimlik ya da `""` |
| `shopShowcase.video` | Öne çıkan kartta video; `false` ise poster görseli. | |
| `introGift.level` | Bu bölüm ilk kez kazanılınca hediye tema. | 1–5000 |
| `introGift.theme`, `fallback` | Hediye tema ve oyuncuda varsa yedeği (o da varsa çıkmaz). | katalogdaki temalar, birbirinden farklı |
| `tryIt.on` | Her öğe ömür boyu bir kez, satın almadan bir bölüm denenir. Sayı ayarı yok. | |
| `tryIt.effects` | Deneme izlere, dokunmaya ve kutlamalara da açık. | |
| `buyHint.everyDays` | Hatırlatma en fazla bu kadar günde bir. | 1–30 |
| `buyHint.minLevel` | Bu bölümden önce hatırlatma yok. | 1–5000 |
| `newDot.newDays` | Kartlardaki "YENİ" etiketi bu kadar gün (ya da alınana kadar). | 1–60 |

Kullanıcı kararıyla (2026-12-16, ikinci karar) beşi de panelde başlangıçta açık; kapatmak panelden. 13 yeni katalog satırı yine `off: true` başlar. Aynı gün `tryIt.perDay` kaldırıldı: deneme artık günlük değil, her öğe için ömür boyu bir kez.

## Panel

- Mağaza → ürün tablosu: "yeni" sütunu.
- Mağaza → Keşif kartı: beş özellik, her biri Açık/Kapalı ve ayarları. Kayıt `app_settings` `discover` anahtarında.
- Geçersiz değer kaydedilmez; hatalı alan söylenir ve işaretlenir, girilen değerler formda kalır.
- `copy-from-live.js` (staging tazeleme) `discover`'ı kopyalamaz; staging'de ayrıca ayarlanır.
