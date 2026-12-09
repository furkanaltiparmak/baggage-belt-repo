# Uygulama içi satın almalar: App Store Connect metinleri

App Store Connect → Monetization → In-App Purchases → ürün → **Localization** bölümüne gir. Her dil için "Display Name" (en fazla 35 karakter) ve "Description" (en fazla 55 karakter) alanlarını doldur. Metinler oyundaki mağaza yazılarıyla aynı.

Her ürün için ayrıca:
- **Price:** Fiyat seç (aşağıdaki tablo).
- **Availability:** Bütün ülkeler.
- **Review Information → Screenshot:** `docs/review/` içindeki görüntü (aşağıdaki tablo).
- **Review Notes:** Aşağıdaki İngilizce not.
- **Promotional image (isteğe bağlı):** `docs/review/promo-*.png` (1024×1024).

| Ürün | Product ID | Tür | Fiyat | İnceleme görüntüsü |
|---|---|---|---|---|
| Coins Small | `com.sixfin.bagajbandi.coins.small` | Consumable | $1.99 | `iap-review-coins-small.png` |
| Coins Medium | `com.sixfin.bagajbandi.coins.medium` | Consumable | $4.99 | `iap-review-coins-medium.png` |
| Coins Large | `com.sixfin.bagajbandi.coins.large` | Consumable | $9.99 | `iap-review-coins-large.png` |
| Rescue Pack | `com.sixfin.bagajbandi.rescue` | Consumable | $2.99 | `iap-review-rescue.png` |
| Remove Ads | `com.sixfin.bagajbandi.noads` | Non-Consumable | $3.99 | `iap-review-noads.png` |

## Review Notes (İngilizce, her ürüne)

- **Coins (3 ürün):** `Coins are spent in the in-game Shop (bottom tab "Shop") on boosters: Crane, Belt Sorter and Extra Dock. Medium and Large packs also add 2 / 5 of each booster. Purchases are delivered instantly.`
- **Rescue Pack:** `Offered on the fail card when the player runs out of docks during a level. It lets the level continue (depending on the board: an extra dock, a crane lift of a blocked cart, or a belt sort), and adds 1000 coins plus one of each booster. To see it: start any level and fill all docks.`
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

| Dil | Display Name | Description |
|---|---|---|
| Türkçe | Reklamları Kaldır | Bölüm aralarındaki reklamlar bir daha çıkmaz. |
| English (U.S.) | Remove Ads | No more ads between levels. |
| Deutsch | Werbung entfernen | Keine Werbung mehr zwischen den Levels. |
| Français | Supprimer les pubs | Plus de pubs entre les niveaux. |
| Español (España) | Quitar anuncios | No más anuncios entre niveles. |
| Português (Brasil) | Remover anúncios | Sem anúncios entre os níveis. |
| Italiano | Rimuovi pubblicità | Niente più pubblicità tra i livelli. |
| Русский | Убрать рекламу | Больше никакой рекламы между уровнями. |
| 日本語 | 広告を削除 | レベルの合間に広告が出なくなります。 |
| 한국어 | 광고 제거 | 레벨 사이에 광고가 나오지 않아요. |
| 简体中文 | 移除广告 | 关卡之间不再出现广告。 |
