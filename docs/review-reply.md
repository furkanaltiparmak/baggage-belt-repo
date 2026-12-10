# App Review cevabı (Guideline 2.1 - Information Needed, 2026-12)

Aşağıdaki İngilizce metni App Store Connect → App Review → mesaja **cevap** olarak yapıştır, ekran kaydını ekle. Aynı metni sürüm sayfasındaki **App Review Information → Notes** alanına da koy (Apple bunu istiyor; Notes alanı 4000 karakterle sınırlı, sığmazsa "Recording" bölümü olmadan koy).

---

Hello, and thank you for the review. Here is the information you asked for. A screen recording from a physical iPhone (iOS 26, TestFlight build 1.0.0 (11)) is attached.

**1. Screen recording**
The attached recording starts with launching the app and shows: the tracking explanation and the system App Tracking Transparency prompt, the first level with its short tutorial, playing and winning a level, the level map, the postcard album, a lost level with the optional rescue offers, a rewarded ad, the Shop with all in-app purchases (bought in the sandbox), "Restore purchases", and Settings. The app has no accounts, no login and no user-generated content, so there is no registration, account deletion or content reporting flow.

**2. Purpose and audience**
Baggage Belt is an original, offline-friendly colour-sorting puzzle game for teens and adults (rated 13+). Colourful suitcases ride an airport baggage belt; the player taps luggage carts that have a clear way out, each cart drives to a limited number of docks and collects the bags of its colour. The value is a relaxing, short-session brain game: 100 levels across 5 cities (every level is checked by a solver, so each one can be won), no lives or timers, and a postcard album to complete with earned stars.

**3. How to access the main features**
No login, setup or sample files are needed. Open the app and tap "Go to Boarding" to play. Level 1 has a short guided tutorial. The bottom tabs open Play, Postcards (spend stars on postcard pieces), Levels (the level map) and Shop. Settings is the gear icon on the home screen.

**4. External services**
- Apple StoreKit: in-app purchases.
- Google AdMob (Google Mobile Ads SDK) with Google's User Messaging Platform: ads, the consent form in the EEA/UK/Switzerland and the tracking explanation before Apple's ATT prompt.
- Our own server (Railway): receives anonymous gameplay statistics under a random player ID made on the device (no name, e-mail, device or advertising identifier, location or IP address is stored; players can turn it off in Settings), and serves level data and settings as plain JSON. The JSON only contains level layouts and numbers; no code is downloaded.
No AI services, no login or authentication providers.

**5. Regional differences**
The game works the same in all regions. The only difference is legal: players in the EEA, UK and Switzerland see Google's consent form for ads before the first ad. The game is available in 11 languages and follows the device language.

**6. Regulated industry / third-party material**
Not applicable. The game is not in a regulated industry and contains no protected third-party material: all art, levels and sounds are original, and the fonts (Barlow, Barlow Condensed) are under the SIL Open Font License.

**7. In-App Purchases**
All are optional; the whole game can be played without paying, and every booster can also be bought with coins earned in play.
- Remove Ads (non-consumable, $3.99): removes the interstitial ads between levels permanently. Rewarded ads stay optional. Restorable with "Restore purchases" in the Shop and in Settings.
- 1,000 Coins ($1.99), 3,000 Coins + 2 of each booster ($4.99), 7,000 Coins + 5 of each booster ($9.99) (consumable): coins are spent in the Shop and on boosters (Crane, Belt Sorter, Extra Dock).
- Rescue Pack (consumable, $2.99): offered on the fail card when a level is lost; it lets the level continue (an extra dock, a crane lift or a belt sort, whichever helps) and adds 1,000 coins and one of each booster.

Thank you!
