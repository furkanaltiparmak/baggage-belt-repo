import { Capacitor } from '@capacitor/core';

/**
 * Store and ad identifiers. Real ad units are only in the live build (.env.production); test and
 * development builds use Google's test units, so real ads are never clicked while testing
 * (see docs/RELEASE.md).
 */
export const IS_NATIVE = Capacitor.isNativePlatform();
/** 'ios', 'android' or 'web' (the browser preview). */
export const PLATFORM = Capacitor.getPlatform() as 'ios' | 'android' | 'web';
export const IS_ANDROID = PLATFORM === 'android';
export const IS_DEV = import.meta.env.DEV;

declare const __APP_VERSION__: string;
declare const __APP_BUILDS__: { ios: number | null; android: number | null };
/**
 * The version the game reports (statistics, settings screen): "1.3.0-b18" on iOS (its build number),
 * "1.3.0-b6" on Android (its versionCode), "1.3.0" in the browser. The panel compares only the
 * x.y.z part (panel.ts / server cmpVersion), so the build suffix never changes an update rule.
 */
// (typeof: scripts and tests run this file under Node, where vite has defined nothing.)
const baseVersion = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0';
const builds = typeof __APP_BUILDS__ === 'object' && __APP_BUILDS__ ? __APP_BUILDS__ : { ios: null, android: null };
const appBuild = PLATFORM === 'ios' ? builds.ios : PLATFORM === 'android' ? builds.android : null;
export const APP_VERSION_FULL = appBuild ? `${baseVersion}-b${appBuild}` : baseVersion;

/**
 * Which build this is. 'live' (npm run build:prod, reads .env.production): store release, live panel,
 * real ads. 'test' (npm run build:test, reads .env.staging): TestFlight and Play testing tracks, the
 * test panel, Google's test ads, a small TEST label. 'dev': npm run dev. See docs/RELEASE.md.
 * import.meta.env.MODE is written into the bundle as a literal, so a live bundle carries no test code.
 */
export const BUILD_KIND: 'live' | 'test' | 'dev' = IS_DEV ? 'dev' : import.meta.env.MODE === 'staging' ? 'test' : 'live';

// Ad unit ids come from the build's .env file (.env.production: real ones; .env.staging: Google's public
// test units). They differ per platform (one AdMob app each for iOS and Android). Only npm run dev, which
// reads no .env file, carries Google's test units in code; a live bundle never holds a test unit
// (scripts/release-check.ts --dist live checks it).
const env = import.meta.env as Record<string, string | undefined>;
const devUnits = import.meta.env.DEV
  ? IS_ANDROID
    ? { rewarded: 'ca-app-pub-3940256099942544/5224354917', interstitial: 'ca-app-pub-3940256099942544/1033173712' }
    : { rewarded: 'ca-app-pub-3940256099942544/1712485313', interstitial: 'ca-app-pub-3940256099942544/4411468910' }
  : null;

export const ADS = {
  rewarded: devUnits?.rewarded ?? (IS_ANDROID ? env.VITE_ADMOB_REWARDED_ANDROID : env.VITE_ADMOB_REWARDED_IOS) ?? '',
  interstitial: devUnits?.interstitial ?? (IS_ANDROID ? env.VITE_ADMOB_INTERSTITIAL_ANDROID : env.VITE_ADMOB_INTERSTITIAL_IOS) ?? '',
  /** Test and development builds ask AdMob for test ads too (initializeForTesting / isTesting). */
  testing: BUILD_KIND !== 'live',
};

export const BUNDLE_ID = 'com.sixfin.bagajbandi';

export type ProductKind = 'coins' | 'noads' | 'rescue' | 'noadsplus' | 'starter';
export interface ProductDef {
  id: string;
  kind: ProductKind;
  coins: number;
  boosters: number;
  consumable: boolean;
  /** Shown when the store cannot be reached (web preview only). */
  fallbackPrice: string;
}

export const PRODUCTS: ProductDef[] = [
  { id: `${BUNDLE_ID}.coins.small`, kind: 'coins', coins: 1000, boosters: 0, consumable: true, fallbackPrice: '$1.99' },
  { id: `${BUNDLE_ID}.coins.medium`, kind: 'coins', coins: 3000, boosters: 2, consumable: true, fallbackPrice: '$4.99' },
  { id: `${BUNDLE_ID}.coins.large`, kind: 'coins', coins: 7000, boosters: 5, consumable: true, fallbackPrice: '$9.99' },
  // 1.1.0's rescue pack: no longer offered, kept so a purchase left half-done is still delivered.
  { id: `${BUNDLE_ID}.rescue`, kind: 'rescue', coins: 1000, boosters: 1, consumable: true, fallbackPrice: '$2.99' },
  { id: `${BUNDLE_ID}.noads`, kind: 'noads', coins: 0, boosters: 0, consumable: false, fallbackPrice: '$5.99' },
  // 1.2.0 (docs/GELIR-OLCUM.md): the fail card's rescue pack, and "no ads plus" (coins and boosters once, see iap.ts).
  { id: `${BUNDLE_ID}.rescue2`, kind: 'rescue', coins: 3000, boosters: 3, consumable: true, fallbackPrice: '$4.99' },
  { id: `${BUNDLE_ID}.noadsplus`, kind: 'noadsplus', coins: 4000, boosters: 4, consumable: false, fallbackPrice: '$8.99' },
  // 1.3.0: the starter pack (core/starter.ts): a one-time offer after level 15, 2500 coins, 3 of each booster and a
  // vehicle look; its contents are given by iap.ts through starterContents, not from these numbers.
  { id: `${BUNDLE_ID}.starter`, kind: 'starter', coins: 2500, boosters: 3, consumable: true, fallbackPrice: '$1.99' },
];

const product = (k: string) => PRODUCTS.find((p) => p.id === `${BUNDLE_ID}.${k}`)!;
/** The rescue pack the fail card offers. */
export const RESCUE = product('rescue2');
export const NOADS = product('noads');
export const NOADS_PLUS = product('noadsplus');
export const STARTER_PACK = product('starter');
/** The id the shop event carries: 'rescue2' / 'noadsplus' / 'starter'; older products keep the form the panel already counts. */
export const shopId = (id: string) => {
  const k = id.slice(BUNDLE_ID.length + 1);
  return k === 'rescue2' || k === 'noadsplus' || k === 'starter' ? k : id.split('.').slice(-2).join('.');
};

export const PRIVACY_URL = (import.meta.env.VITE_PRIVACY_URL as string | undefined) ?? 'https://furkanaltiparmak.github.io/baggage-belt/privacy.html';
export const SUPPORT_URL = (import.meta.env.VITE_SUPPORT_URL as string | undefined) ?? 'https://furkanaltiparmak.github.io/baggage-belt/support.html';

/**
 * Where anonymous gameplay events are posted (server/railway on Railway, see docs/ANALYTICS.md). Live
 * builds use the live panel, test builds the test panel (.env.staging). The browser preview (npm run dev)
 * sends nothing unless VITE_ANALYTICS_URL is set, so test play does not mix with players' data. Do not
 * change the live address after release: older versions keep using it.
 */
export const ANALYTICS_URL =
  (import.meta.env.VITE_ANALYTICS_URL as string | undefined) ?? (BUILD_KIND === 'live' ? 'https://baggagebelt-api.sixfinstudio.com/e' : '');

/**
 * Levels published from the admin panel, on the same server as the statistics. The browser
 * preview fetches nothing unless VITE_LEVELS_URL is set.
 */
export const LEVELS_URL =
  (import.meta.env.VITE_LEVELS_URL as string | undefined) ?? (ANALYTICS_URL ? ANALYTICS_URL.replace(/\/e$/, '/levels.json') : '');

export const ECONOMY = {
  startCoins: 200,
  /**
   * Coins for winning with 3 stars; 1 and 2 stars pay a third and two thirds of it. Kept tight on
   * purpose (docs/ECONOMY.md): play is unlimited, so coins only buy convenience, and the rewarded
   * ads ("2x", continue, +1 booster) are the generous way to get help.
   */
  winCoins: { easy: 15, normal: 18, hard: 30, super: 45 },
  /** Combo bonus per level is capped at this share of the level's coins. */
  comboCap: 0.5,
  price: { crane: 300, sorter: 350, dock: 400 },
  continueCoins: [450, 700, 950],
  /** Level a booster unlocks at, with one free use. */
  // Each on a level that introduces nothing else (mini 5, van 7, diag 11, hidden 12, barrier 14 …), so it gets its own tip.
  unlock: { crane: 6, sorter: 9, dock: 13 },
  interstitialFromLevel: 8,
  interstitialEveryWins: 2,
  interstitialMinGapMs: 120_000,
};
