# GitHub user site (furkanaltiparmak.github.io)

These files belong in a separate GitHub repository named exactly **furkanaltiparmak.github.io**,
so they are served from the root of the domain:

- `app-ads.txt` → https://furkanaltiparmak.github.io/app-ads.txt (AdMob reads it from the root of
  the developer website listed in the App Store; it cannot live under /baggage-belt/).
- `index.html` → https://furkanaltiparmak.github.io/ (a small page that sends visitors to the game page).

In App Store Connect set **Marketing URL** to `https://furkanaltiparmak.github.io/`.
The game pages themselves stay in the `baggage-belt` repository (`site/` here).
