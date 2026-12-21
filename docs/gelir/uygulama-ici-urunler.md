# Uygulama içi satın almalar: App Store Connect metinleri

*1.3.0'a göre güncel: fiyatlar ve Başlangıç Paketi. Açık noktalar: ürün metinleri oyunun 11 eski dilinde; 1.3.0'ın yeni 5 dili (id, pl, nl, zh-Hant, ar) için metin yok, eklenmeli. `docs/magaza/inceleme/` görüntüleri 1.2.0 arayüzünü ve eski fiyatları gösteriyor (Baggage Belt, No-Ads Pack $4.99); 1.3.0 için yenilenmeli. Starter Pack görüntüsü yok.*

App Store Connect → Monetization → In-App Purchases → ürün → **Localization** bölümüne gir. Her dil için "Display Name" (en fazla 35 karakter) ve "Description" (en fazla 55 karakter) alanlarını doldur. Metinler oyundaki mağaza yazılarıyla aynı.

Her ürün için ayrıca:
- **Price:** Fiyat seç (aşağıdaki tablo).
- **Availability:** Bütün ülkeler.
- **Review Information → Screenshot:** `docs/magaza/inceleme/` içindeki görüntü (aşağıdaki tablo).
- **Review Notes:** Aşağıdaki İngilizce not.
- **Promotional image (isteğe bağlı):** `docs/magaza/inceleme/tanitim-*.png` (1024×1024).

| Ürün | Product ID | Tür | Fiyat | İnceleme görüntüsü |
|---|---|---|---|---|
| Coins Small | `com.sixfin.bagajbandi.coins.small` | Consumable | $1.99 | `inceleme-coins-small.png` |
| Coins Medium | `com.sixfin.bagajbandi.coins.medium` | Consumable | $4.99 | `inceleme-coins-medium.png` |
| Coins Large | `com.sixfin.bagajbandi.coins.large` | Consumable | $9.99 | `inceleme-coins-large.png` |
| Rescue Pack | `com.sixfin.bagajbandi.rescue` | Consumable | $2.99 | `inceleme-rescue.png` |
| Remove Ads Only (1.2.0 adı) | `com.sixfin.bagajbandi.noads` | Non-Consumable | $5.99 (1.3.0; önce $3.99) | `inceleme-noads.png` |
| Rescue Pack (1.2.0) | `com.sixfin.bagajbandi.rescue2` | Consumable | $4.99 | `inceleme-rescue2.png` |
| No-Ads Pack (1.2.0) | `com.sixfin.bagajbandi.noadsplus` | Non-Consumable | $8.99 (1.3.0; önce $4.99) | `inceleme-noadsplus.png` |
| Starter Pack (1.3.0) | `com.sixfin.bagajbandi.starter` | Consumable | $1.99 | `inceleme-starter.png` (tasarım gelince çekilecek) |

1.2.0 ile kaybetme ekranı `rescue2`'yi sunar. Eski `rescue` mağazada kalır, çünkü 1.1.0 hâlâ onu gösteriyor. Silme ve satıştan kaldırma. Play Console'da aynı kimliklerle "Uygulama içi ürünler"e eklenir; Play'de ad en fazla 55, açıklama en fazla 200 karakter olduğundan aynı metinler sığar.

## Review Notes (İngilizce, her ürüne)

- **Coins (3 ürün):** `Coins are spent in the in-game Shop (bottom tab "Shop") on boosters: Crane, Belt Sorter and Extra Dock. Medium and Large packs also add 2 / 5 of each booster. Purchases are delivered instantly.`
- **Rescue Pack:** `Offered on the fail card when the player runs out of docks during a level. It lets the level continue (depending on the board: an extra dock, a crane lift of a blocked cart, or a belt sort), and adds 1000 coins plus one of each booster. To see it: start any level and fill all docks.`
- **Rescue Pack (rescue2):** `Offered on the fail card when the player runs out of moves during a level. It lets the level continue (depending on the board: an extra dock, a crane lift of a blocked cart, or a belt sort), and adds 3000 coins plus 3 of each booster. To see it: start any level and fill all docks.`
- **No-Ads Pack (noadsplus):** `Removes the interstitial ads shown between levels, permanently, and adds 4000 coins plus 4 of each booster once. Rewarded ads stay optional. Restoring on another device brings back the ad-free play only (the coins and boosters are a one-time bonus with the purchase). Not offered to players who already own Remove Ads. Shown in the Shop (bottom tab "Shop").`
- **Starter Pack (starter):** `A one-time offer for new players: it appears after winning level 15 and lasts 24 hours, then it is not offered again. It adds 2500 coins, 3 of each booster and a vehicle look (if the player already owns that look, they get its coin value instead). It is shown once on the home screen and at the top of the Shop's Showcase tab while the offer runs. Delivered instantly.`
- **Remove Ads:** `Removes the interstitial ads shown between levels, permanently. Rewarded ads stay optional. Use "Restore purchases" in Settings to restore it on another device.`

## Coins Small (`coins.small`)

| Dil | Display Name | Description |
|---|---|---|
| Türkçe | 1000 Jeton | Güçlendiriciler için 1000 jeton. |
| English (U.S.) | 1000 Coins | 1000 coins to spend on boosters. |
| Deutsch | 1000 Münzen | 1000 Münzen für Booster. |
| Français | 1000 pièces | 1000 pièces à dépenser en bonus. |
| Español (España) | 1000 monedas | 1000 monedas para potenciadores. |
| Português (Brasil) | 1000 moedas | 1000 moedas para gastar em reforços. |
| Italiano | 1000 monete | 1000 monete da spendere in potenziamenti. |
| Русский | 1000 монет | 1000 монет на бустеры. |
| 日本語 | コイン1000枚 | ブースターに使えるコイン1000枚。 |
| 한국어 | 코인 1000개 | 부스터에 쓸 수 있는 코인 1000개. |
| 简体中文 | 1000金币 | 可用于购买道具的1000金币。 |

## Coins Medium (`coins.medium`)

| Dil | Display Name | Description |
|---|---|---|
| Türkçe | 3000 Jeton + Güçlendiriciler | 3000 jeton ve her güçlendiriciden 2 adet. |
| English (U.S.) | 3000 Coins + Boosters | 3000 coins and 2 of each booster. |
| Deutsch | 3000 Münzen + Booster | 3000 Münzen und je 2 Booster. |
| Français | 3000 pièces + bonus | 3000 pièces et 2 bonus de chaque. |
| Español (España) | 3000 monedas + potenciadores | 3000 monedas y 2 de cada potenciador. |
| Português (Brasil) | 3000 moedas + reforços | 3000 moedas e 2 de cada reforço. |
| Italiano | 3000 monete + potenziamenti | 3000 monete e 2 potenziamenti per tipo. |
| Русский | 3000 монет + бустеры | 3000 монет и по 2 каждого бустера. |
| 日本語 | コイン3000枚＋ブースター | コイン3000枚とブースター各2個。 |
| 한국어 | 코인 3000개 + 부스터 | 코인 3000개와 부스터 각 2개. |
| 简体中文 | 3000金币+道具 | 3000金币，每种道具各2个。 |

## Coins Large (`coins.large`)

| Dil | Display Name | Description |
|---|---|---|
| Türkçe | 7000 Jeton + Güçlendiriciler | 7000 jeton ve her güçlendiriciden 5 adet. |
| English (U.S.) | 7000 Coins + Boosters | 7000 coins and 5 of each booster. |
| Deutsch | 7000 Münzen + Booster | 7000 Münzen und je 5 Booster. |
| Français | 7000 pièces + bonus | 7000 pièces et 5 bonus de chaque. |
| Español (España) | 7000 monedas + potenciadores | 7000 monedas y 5 de cada potenciador. |
| Português (Brasil) | 7000 moedas + reforços | 7000 moedas e 5 de cada reforço. |
| Italiano | 7000 monete + potenziamenti | 7000 monete e 5 potenziamenti per tipo. |
| Русский | 7000 монет + бустеры | 7000 монет и по 5 каждого бустера. |
| 日本語 | コイン7000枚＋ブースター | コイン7000枚とブースター各5個。 |
| 한국어 | 코인 7000개 + 부스터 | 코인 7000개와 부스터 각 5개. |
| 简体中文 | 7000金币+道具 | 7000金币，每种道具各5个。 |

## Rescue Pack (`rescue`)

| Dil | Display Name | Description |
|---|---|---|
| Türkçe | Kurtarma Paketi | Bölüme devam et, 1000 jeton ve her güçlendiriciden 1. |
| English (U.S.) | Rescue Pack | Keep playing, plus 1000 coins and one of each booster. |
| Deutsch | Rettungspaket | Weiterspielen, dazu 1000 Münzen und je 1 Booster. |
| Français | Pack de secours | Continue, plus 1000 pièces et un bonus de chaque. |
| Español (España) | Pack de rescate | Sigue jugando + 1000 monedas y 1 de cada potenciador. |
| Português (Brasil) | Pacote de resgate | Continue jogando + 1000 moedas e 1 de cada reforço. |
| Italiano | Pacchetto salvataggio | Continua + 1000 monete e un potenziamento per tipo. |
| Русский | Набор спасения | Продолжи уровень + 1000 монет и по одному бустеру. |
| 日本語 | レスキューパック | レベル続行＋コイン1000枚、ブースター各1個。 |
| 한국어 | 구조 패키지 | 레벨 계속 + 코인 1000개, 부스터 각 1개. |
| 简体中文 | 救援礼包 | 继续关卡，另得1000金币和每种道具各1个。 |

## Remove Ads (`noads`)

1.2.0 ile mağazadaki adı "Yalnızca reklamları kaldır" oldu; üstünde Reklamsız Paket duruyor. Display Name'i aşağıdaki gibi değiştir. Description değişmiyor: ürün aynı, yalnızca reklamları kaldırıyor. Ürün kimliği ve fiyat aynı kalıyor.

Oyun ürün adını ve açıklamasını mağazadan almıyor; kendi dil dosyalarından gösteriyor (`noAdsOnly`, `noAdsDesc`). Mağazadan yalnızca fiyat geliyor. Bu yüzden buradaki ad yalnızca App Store'da görünüyor: satın alma onay penceresinde, makbuzda, uygulama sayfasındaki satın almalar listesinde. Oyundaki adla aynı tutmak için bu tablo oyunun metinleriyle aynı.

| Dil | Display Name (1.2.0) | Description |
|---|---|---|
| Türkçe | Yalnızca Reklamları Kaldır | Bölüm aralarındaki reklamlar bir daha çıkmaz. |
| English (U.S.) | Remove Ads Only | No more ads between levels. |
| Deutsch | Nur Werbung entfernen | Keine Werbung mehr zwischen den Levels. |
| Français | Supprimer les pubs seulement | Plus de pubs entre les niveaux. |
| Español (España) | Solo quitar anuncios | No más anuncios entre niveles. |
| Português (Brasil) | Remover só os anúncios | Sem anúncios entre os níveis. |
| Italiano | Rimuovi solo la pubblicità | Niente più pubblicità tra i livelli. |
| Русский | Только убрать рекламу | Больше никакой рекламы между уровнями. |
| 日本語 | 広告の削除のみ | レベルの合間に広告が出なくなります。 |
| 한국어 | 광고만 제거 | 레벨 사이에 광고가 나오지 않아요. |
| 简体中文 | 仅移除广告 | 关卡之间不再出现广告。 |

1.1.0'daki adlar (geri dönmek gerekirse): Reklamları Kaldır, Remove Ads, Werbung entfernen, Supprimer les pubs, Quitar anuncios, Remover anúncios, Rimuovi pubblicità, Убрать рекламу, 広告を削除, 광고 제거, 移除广告.

## Rescue Pack 1.2.0 (`rescue2`)

| Dil | Display Name | Description |
|---|---|---|
| Türkçe | Kurtarma Paketi | Devam et, 3000 jeton ve her güçlendiriciden 3. |
| English (U.S.) | Rescue Pack | Keep playing, plus 3000 coins and 3 of each booster. |
| Deutsch | Rettungspaket | Weiterspielen, dazu 3000 Münzen und je 3 Booster. |
| Français | Pack de secours | Continue, plus 3000 pièces et 3 bonus de chaque. |
| Español (España) | Pack de rescate | Sigue jugando + 3000 monedas y 3 de cada potenciador. |
| Português (Brasil) | Pacote de resgate | Continue jogando + 3000 moedas e 3 de cada reforço. |
| Italiano | Pacchetto salvataggio | Continua + 3000 monete e 3 di ogni potenziamento. |
| Русский | Набор спасения | Продолжи уровень + 3000 монет и по 3 каждого бустера. |
| 日本語 | レスキューパック | レベル続行＋コイン3000枚、ブースター各3個。 |
| 한국어 | 구조 패키지 | 레벨 계속 + 코인 3000개, 부스터 각 3개. |
| 简体中文 | 救援礼包 | 继续关卡，另得3000金币和每种道具各3个。 |

## No-Ads Pack (`noadsplus`)

1.3.0: içerik 4000 jeton ve her güçlendiriciden 4 (önce 1500 ve 2), fiyat $8.99. App Store ve Play'deki metni kullanıcı günceller.

| Dil | Display Name | Description |
|---|---|---|
| Türkçe | Reklamsız Paket | Reklamsız oyna, 4000 jeton ve her güçlendiriciden 4. |
| English (U.S.) | No-Ads Pack | No ads, plus 4000 coins and 4 of each booster. |
| Deutsch | Werbefrei-Paket | Werbefrei, dazu 4000 Münzen und je 4 Booster. |
| Français | Pack sans pub | Sans pub, avec 4000 pièces et 4 bonus de chaque. |
| Español (España) | Pack sin anuncios | Sin anuncios + 4000 monedas y 4 de cada potenciador. |
| Português (Brasil) | Pacote sem anúncios | Sem anúncios + 4000 moedas e 4 de cada reforço. |
| Italiano | Pacchetto senza pubblicità | Senza pubblicità + 4000 monete e 4 per potenziamento. |
| Русский | Набор без рекламы | Без рекламы + 4000 монет и по 4 каждого бустера. |
| 日本語 | 広告なしパック | 広告なし＋コイン4000枚、ブースター各4個。 |
| 한국어 | 광고 제거 패키지 | 광고 제거 + 코인 4000개, 부스터 각 4개. |
| 简体中文 | 免广告礼包 | 免广告，另得4000金币和每种道具各4个。 |

## Starter Pack (`starter`, 1.3.0)

Tüketilir, $1.99. Ad en fazla 35, açıklama en fazla 55 karakter (App Store); Play'de de sığar. İçerik oyunda `src/core/starter.ts` (`STARTER`); oyundaki metinler `starterTitle`, `starterDesc`, `starterOwned`.

| Dil | Display Name | Description |
|---|---|---|
| Türkçe | Başlangıç Paketi | 2500 jeton, her güçlendiriciden 3 ve bir araç görünümü. |
| English (U.S.) | Starter Pack | 2500 coins, 3 of each booster and a vehicle look. |
| Deutsch | Starterpaket | 2500 Münzen, je 3 Booster und ein Fahrzeug-Look. |
| Français | Pack de départ | 2500 pièces, 3 bonus de chaque et un look de véhicule. |
| Español (España) | Pack de inicio | 2500 monedas, 3 de cada potenciador y un vehículo. |
| Português (Brasil) | Pacote inicial | 2500 moedas, 3 de cada reforço e um visual de veículo. |
| Italiano | Pacchetto iniziale | 2500 monete, 3 per potenziamento e un aspetto veicolo. |
| Русский | Стартовый набор | 2500 монет, по 3 каждого бустера и облик машины. |
| 日本語 | スターターパック | コイン2500枚、ブースター各3個、クルマの見た目。 |
| 한국어 | 스타터 팩 | 코인 2500개, 부스터 각 3개, 차량 외형. |
| 简体中文 | 新手礼包 | 2500金币、每种道具各3个和一款车辆外观。 |
