# Ölçüm (oyun istatistikleri)

Amaç: **hangi bölümlerin fazla zor ya da fazla kolay olduğunu** gerçek oyunculardan görmek. Bu, `ADAPTIVE_DIFFICULTY.md` raporundaki Aşama 0. Herkes yine aynı bölümleri oynar; veriye bakıp kötü bölümleri düzeltiriz.

## Ne gönderiliyor, ne gönderilmiyor

**Gönderilmeyenler:** isim, e-posta, kullanıcı veya cihaz kimliği, reklam kimliği (IDFA), konum. Sunucu IP adresini kaydetmez. Bu yüzden veriler kimseye bağlanamaz ve ATT izni gerekmez.

Her olayda ortak alanlar: olay adı, zaman, uygulama sürümü, dil, platform, **kurulum günü** (YYYY-AA-GG) ve kurulumdan bu yana geçen gün. Kurulum günü, kimlik olmadan "oyuncular kaçıncı günde bırakıyor" sorusuna kaba bir cevap verir.

| Olay | Ne zaman | Önemli alanlar |
|---|---|---|
| `app_open` | Oyun açılınca | ulaşılan seviye, toplam galibiyet |
| `level_start` | Bölüm başlayınca | seviye, zorluk, **kaçıncı deneme**, üst üste kayıp, o bölümdeki en iyi yıldız (`best`, 0 = ilk kez) |
| `level_fail` | Rampalar dolunca veya hamle kalmayınca | seviye, deneme, bu denemedeki kaçıncı kayıp, kalan araba, rampa sayısı, rampa açmak işe yarar mıydı |
| `level_end` | Kazanınca, pes edince veya bölümden çıkınca (her denemede bir kez) | sonuç, yıldız, süre, dokunuş, **önü kapalı arabaya dokunuş**, kilitliye dokunuş, rampa doluyken dokunuş, **en sıkışık anda boş rampa**, kalan araba, kayıp ve devam sayıları (reklam / jeton / satın alma), kullanılan jokerler, alınan yardım paketi aşaması (`help`), bu denemeden önceki en iyi yıldız (`best`) |
| `booster` | Joker kullanılınca | joker, kaynağı (stoktan / jetonla / reklamla) |
| `ad_reward` | Ödüllü reklam bitince | yer (devam / 2 kat / joker / can), izlendi mi |
| `build` | Havalimanında bina yapılınca | adım, maliyet |
| `help_pack` | Yardım paketi gösterilince | aşama (1 veya 2), kaçıncı deneme, verilen jokerler, rampa verildi mi |

Kod: `src/services/analytics.ts` (gönderim), `src/ui/ui.ts` (olaylar), `src/game/GameScene.ts` (`stats`: dokunuş sayıları).

## Oyuncunun kontrolü

- Ayarlar → **"Oyun istatistiklerini paylaş"**. Kapatınca gönderilmemiş olaylar da silinir.
- `VITE_ANALYTICS_URL` boşsa hiçbir şey cihazdan çıkmaz. Geliştirmede olaylar tarayıcı konsoluna ve `window.__events` dizisine yazılır.

## Nasıl gönderiliyor

Olaylar cihazda sıraya alınır (en fazla 400). 30 saniyede bir, oyun arka plana geçince ve sıra 50'yi bulunca toplu halde gönderilir. İnternet yoksa sonra yeniden denenir.

## Sunucuyu kurmak (Cloudflare, ücretsiz katman yeterli)

`server/analytics/` klasöründe hazır bir Cloudflare Worker ve D1 (SQLite) veritabanı var.

```bash
cd server/analytics
npx wrangler login
npx wrangler d1 create bagaj-bandi-analytics
```

Çıkan `database_id` değerini `wrangler.toml` dosyasına yapıştır, sonra:

```bash
npx wrangler d1 execute bagaj-bandi-analytics --remote --file schema.sql
npx wrangler deploy
```

Çıkan adresin sonuna `/e` ekleyip `.env.production` dosyasına yaz:

```
VITE_ANALYTICS_URL=https://bagaj-bandi-analytics.HESABIN.workers.dev/e
```

Başka bir sunucu da kullanılabilir. `{"events":[...]}` gövdeli bir POST isteğini kabul etmesi ve CORS'a izin vermesi yeterli.

## Rapor

```bash
cd server/analytics
npx wrangler d1 execute bagaj-bandi-analytics --remote --file report.sql
```

Her bölüm için şunları verir: kaç oyuncu ulaştı, ilk denemede yardımsız kazanma oranı, kazananların ortalama deneme sayısı, bırakma oranı, kazanma süresi, önü kapalı dokunuş ortalaması, kayıp sayısı ve reklamla devam sayısı.

**Nasıl okunur:**
- **İlk deneme kazanma oranı, hedef aralıktan çok düşükse** (ör. "normal" bölümde %20), bölüm fazla zor. `scripts/build-levels.ts` ile o bölümü yeniden üret.
- **Bırakma oranı komşularından belirgin yüksekse,** oyuncular orada oyunu kapatıyor. Ulaşan oyuncu sayısının bir sonraki bölümde sert düştüğü yerlere özellikle bak.
- **Önü kapalı dokunuş yüksekse,** oyuncu tahtayı okuyamıyor. Görsel bir sorun olabilir (ok yönü, sıkışık yerleşim).
- Bot kazanma oranı (`levels.json` üretimi) ile gerçek oran arasındaki fark, üreticinin hedeflerini ayarlamak için kullanılır.

## Gizlilik etiketleri

`ios/App/App/PrivacyInfo.xcprivacy` içinde **Ürün etkileşimi** olarak bildirildi: kullanıcıya bağlı değil, takip yok, amaç Analiz. App Store Connect'te de aynısını işaretle (`COMPLIANCE.md`).

## Yardım paketi işe yarıyor mu

`level_end` olayındaki `help` alanıyla, yardım paketi alan denemelerin kazanma oranı aynı bölümde paketsiz 4. denemelerle karşılaştırılabilir:

```sql
SELECT json_extract(data, '$.help') AS help, COUNT(*) AS attempts,
  ROUND(100.0 * SUM(res = 'win') / COUNT(*), 1) AS win_pct
FROM events WHERE name = 'level_end' AND try >= 4
GROUP BY help;
```
