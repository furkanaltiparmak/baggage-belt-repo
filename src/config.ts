import { Capacitor } from '@capacitor/core';

/**
 * Store and ad identifiers. Before an App Store release, replace the TEST values with the
 * real ones from AdMob and App Store Connect (see docs/RELEASE.md). In debug builds the Google
 * test ad units stay in use, so real ads are never clicked during development.
 */
export const IS_NATIVE = Capacitor.isNativePlatform();
/** 'ios', 'android' or 'web' (the browser preview). */
export const PLATFORM = Capacitor.getPlatform() as 'ios' | 'android' | 'web';
export const IS_ANDROID = PLATFORM === 'android';
export const IS_DEV = import.meta.env.DEV;

declare const __APP_VERSION__: string;
declare const __APP_BUILDS__: { ios: number | null; android: number | null };
/**
 * The version the game reports (statistics, settings screen): "1.2.0-b14" on iOS (its build number),
 * "1.2.0-b3" on Android (its versionCode), "1.2.0" in the browser. The panel compares only the
 * x.y.z part (panel.ts / server cmpVersion), so the build suffix never changes an update rule.
 */
// (typeof: scripts and tests run this file under Node, where vite has defined nothing.)
const baseVersion = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0';
const builds = typeof __APP_BUILDS__ === 'object' && __APP_BUILDS__ ? __APP_BUILDS__ : { ios: null, android: null };
const appBuild = PLATFORM === 'ios' ? builds.ios : PLATFORM === 'android' ? builds.android : null;
export const APP_VERSION_FULL = appBuild ? `${baseVersion}-b${appBuild}` : baseVersion;

// Real ad unit ids come from .env.production (see .env.example). Without them, and in every
// development build, Google's public test units are used, so a real ad is never served by mistake.
// Google's test units differ per platform; so do the real ones (one AdMob app each for iOS and Android).
const TEST_REWARDED = IS_ANDROID ? 'ca-app-pub-3940256099942544/5224354917' : 'ca-app-pub-3940256099942544/1712485313';
const TEST_INTERSTITIAL = IS_ANDROID ? 'ca-app-pub-3940256099942544/1033173712' : 'ca-app-pub-3940256099942544/4411468910';
const env = import.meta.env as Record<string, string | undefined>;
const realRewarded = IS_ANDROID ? env.VITE_ADMOB_REWARDED_ANDROID : env.VITE_ADMOB_REWARDED_IOS;
const realInterstitial = IS_ANDROID ? env.VITE_ADMOB_INTERSTITIAL_ANDROID : env.VITE_ADMOB_INTERSTITIAL_IOS;
const useReal = !IS_DEV && !!realRewarded && !!realInterstitial;

export const ADS = {
  rewarded: useReal ? realRewarded! : TEST_REWARDED,
  interstitial: useReal ? realInterstitial! : TEST_INTERSTITIAL,
  testing: !useReal,
};

export const BUNDLE_ID = 'com.sixfin.bagajbandi';

export type ProductKind = 'coins' | 'noads' | 'rescue';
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
  { id: `${BUNDLE_ID}.rescue`, kind: 'rescue', coins: 1000, boosters: 1, consumable: true, fallbackPrice: '$2.99' },
  { id: `${BUNDLE_ID}.noads`, kind: 'noads', coins: 0, boosters: 0, consumable: false, fallbackPrice: '$3.99' },
];

export const PRIVACY_URL = (import.meta.env.VITE_PRIVACY_URL as string | undefined) ?? 'https://furkanaltiparmak.github.io/baggage-belt/privacy.html';
export const SUPPORT_URL = (import.meta.env.VITE_SUPPORT_URL as string | undefined) ?? 'https://furkanaltiparmak.github.io/baggage-belt/support.html';

/**
 * Where anonymous gameplay events are posted (server/railway on Railway, see docs/ANALYTICS.md).
 * The browser preview (npm run dev) sends nothing unless VITE_ANALYTICS_URL is set, so test play
 * does not mix with players' data. Do not change this address after release: older versions keep using it.
 */
export const ANALYTICS_URL =
  (import.meta.env.VITE_ANALYTICS_URL as string | undefined) ?? (IS_DEV ? '' : 'https://analytics-production-d062bb43.up.railway.app/e');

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
  daily: [30, 40, 60, 'crane', 80, 'sorter', 150] as (number | 'crane' | 'sorter')[],
};
