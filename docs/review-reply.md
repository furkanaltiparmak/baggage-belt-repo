# App Review cevabı (Guideline 2.1 - Information Needed, 2026-12)

Aşağıdaki İngilizce metni App Store Connect → App Review → mesaja **cevap** olarak yapıştır, ekran kaydını ekle. Aynı metni sürüm sayfasındaki **App Review Information → Notes** alanına da koy (Apple bunu istiyor; Notes alanı 4000 karakterle sınırlı, sığmazsa "Recording" bölümü olmadan koy).

---

Hi, and thanks for taking a look at Baggage Belt!

I'm a solo developer, so I'm happy to explain anything. I've attached a screen recording from my own iPhone (iOS 26, TestFlight build 1.0.0 (11)), and here are the answers to your questions.

**1. Screen recording**
The video starts with opening the app from TestFlight. You'll see the tracking explanation and Apple's tracking prompt (0:12-0:17), the first level with its short tutorial, a few levels being played and won (with a tip for a new cart type), rewarded and interstitial ads (test ads, since my phone is a registered test device), the postcard album, a purchase in the Shop using the sandbox, and Settings, where "Restore purchases" is. There are no accounts, logins or user-generated content in the game, so there's nothing to show for sign-up, account deletion or reporting.

**2. What the app is and who it's for**
Baggage Belt is a relaxing colour-sorting puzzle for teens and adults. Suitcases ride around an airport baggage belt, and you tap the luggage carts that have a free way out. Each cart drives up to a dock and picks up the bags of its colour, but there are only a few docks, so you have to plan the order. It's made for short, calm play sessions: 100 levels across 5 cities (every one checked by a solver, so each can be won), no lives and no timers, plus a postcard album you fill with the stars you earn.

**3. How to get started**
Nothing to set up and no login. Open the app and tap "Go to Boarding". Level 1 walks you through the basics. The tabs at the bottom are Play, Postcards, Levels (the level map) and Shop, and Settings is the gear icon on the home screen.

**4. Outside services**
- Apple's In-App Purchase (StoreKit) for purchases.
- Google AdMob for ads, together with Google's consent tools (the consent form in the EEA, UK and Switzerland, and the short note shown before Apple's tracking prompt).
- My own small server (on Railway). It receives anonymous gameplay stats under a random ID created on the phone. No name, email, device or ad identifier, location or IP address is stored, and players can turn this off in Settings. It also sends level updates and a few settings as plain JSON data; no code is ever downloaded.
That's all. There are no AI services and no login providers.

**5. Differences between regions**
The game is the same everywhere. The only difference is that players in the EEA, UK and Switzerland see Google's ad consent form first, as the law requires there. The game is in 11 languages and follows the phone's language.

**6. Regulated content or third-party material**
Doesn't apply. All the art, levels and sounds are my own, and the fonts (Barlow and Barlow Condensed) are free under the SIL Open Font License.

**7. In-App Purchases**
Everything is optional; the whole game can be played for free, and boosters can also be bought with coins earned by playing.
- Remove Ads ($3.99, non-consumable): turns off the ads between levels for good. Rewarded ads stay optional. It can be restored with "Restore purchases" in the Shop or in Settings.
- 1,000 Coins ($1.99), 3,000 Coins + 2 of each booster ($4.99) and 7,000 Coins + 5 of each booster ($9.99): coins are spent on the boosters (Crane, Belt Sorter and Extra Dock).
- Rescue Pack ($2.99): offered when you lose a level. It lets you keep playing (with an extra dock, a crane lift or a belt sort, whichever helps) and adds 1,000 coins and one of each booster.

Thanks again for your time. If anything is unclear, just let me know.
