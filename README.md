# Bagaj Bandı (Baggage Belt)

A colour-sorting puzzle game for iPhone. Suitcases spin on a baggage belt, carts wait jammed in a garage: tap a cart with a clear way out, it drives to a loading dock, and every suitcase of its colour boards. Run out of docks and the level is lost, unless you open one more (coins, rewarded ad or booster).

- **Stack:** TypeScript, Phaser 3 (game board), HTML/CSS (menus), Capacitor 8 (iOS), Google AdMob (ads, consent, ATT), StoreKit 2 via `@capgo/native-purchases`.
- **Levels:** `src/core/generator.ts` builds each level backwards from a removal order, so the garage can always be emptied, then checks it with a solver (`src/core/solver.ts`) and tunes the difficulty with bot play-throughs to a target win rate per tier (easy / normal / hard / super hard, in a 10-level rhythm). 500 levels ship in `src/levels/levels.json`. Later levels are generated on the device the same way.
- **Art and sound:** all drawn and synthesised in code (`src/game/textures.ts`, `src/services/audio.ts`, `scripts/make-art.py`).

## Layout

```
src/core/       rules (sim.ts), generator, solver, level packing: no engine code, tested in Node
src/game/       Phaser scene and textures
src/ui/         screens, modals, i18n (tr/en), icons
src/services/   save, economy, ads, in-app purchases, audio, haptics
scripts/        level pre-generation, iOS project setup, icon/splash art
docs/           App Store compliance, release steps, privacy policy, store listing
```

See `docs/RELEASE.md` to run and ship, and `docs/COMPLIANCE.md` for the App Store checklist.
