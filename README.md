# Baggage Belt (Baggage Belt)

A colour-sorting puzzle game for iPhone. Suitcases spin on a baggage belt, carts wait jammed in a garage: tap a cart with a clear way out, it drives to a loading dock, and every suitcase of its colour boards. Run out of docks and the level is lost, unless you open one more (coins, rewarded ad or booster).

- **Stack:** TypeScript, Phaser 3 (game board), HTML/CSS (menus), Capacitor 8 (iOS), Google AdMob (ads, consent, ATT), StoreKit 2 via `@capgo/native-purchases`.
- **Levels:** `src/core/generator.ts` builds each level backwards from a removal order, so the garage can always be emptied, then checks it with a solver (`src/core/solver.ts`) and tunes the difficulty with bot play-throughs to a target win rate per tier (easy / normal / hard / super hard, in a 10-level rhythm). 500 levels ship in `src/levels/levels.json`. Later levels are generated on the device the same way.
- **Languages:** English, Turkish, German, French, Spanish, Portuguese (BR), Italian, Russian, Japanese, Korean, Simplified Chinese. The device language is picked automatically and can be changed in settings; `?lang=de` previews one on the web.
- **Measurement:** anonymous per-level events (`docs/gelir/analitik.md`) to find levels that are too hard; the player can turn it off.
- **Art and sound:** all drawn and synthesised in code (`src/game/textures.ts`, `src/services/audio.ts`, `scripts/make-art.py`).

## Layout

```
src/core/       rules (sim.ts), generator, solver, level packing: no engine code, tested in Node
src/game/       Phaser scene and textures
src/ui/         screens, modals, icons, i18n with 11 locales in src/ui/locales (tr is the source)
src/services/   save, economy, ads, in-app purchases, anonymous analytics, audio, haptics
server/         analytics receiver and dashboard (Node + PostgreSQL on Railway)
scripts/        level pre-generation, iOS project setup, icon/splash art
docs/           Documentation in Turkish (index: docs/README.md): game, panel, revenue, release, store, design
```

See `docs/yayin/surum-cikarma.md` to run and ship, and `docs/yayin/uyumluluk.md` for the App Store checklist.
