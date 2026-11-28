import { Capacitor } from '@capacitor/core';

/**
 * Store and ad identifiers. Before an App Store release, replace the TEST values with the
 * real ones from AdMob and App Store Connect (see docs/RELEASE.md). In debug builds the Google
 * test ad units stay in use, so real ads are never clicked during development.
 */
export const IS_NATIVE = Capacitor.isNativePlatform();
export const IS_DEV = import.meta.env.DEV;

// Real ad unit ids come from .env.production (see .env.example). Without them, and in every
// development build, Google's public test units are used, so a real ad is never served by mistake.
const TEST_REWARDED = 'ca-app-pub-3940256099942544/1712485313';
const TEST_INTERSTITIAL = 'ca-app-pub-3940256099942544/4411468910';
const realRewarded = import.meta.env.VITE_ADMOB_REWARDED_IOS as string | undefined;
const realInterstitial = import.meta.env.VITE_ADMOB_INTERSTITIAL_IOS as string | undefined;
const useReal = !IS_DEV && !!realRewarded && !!realInterstitial;

export const ADS = {
  rewardedIOS: useReal ? realRewarded! : TEST_REWARDED,
  interstitialIOS: useReal ? realInterstitial! : TEST_INTERSTITIAL,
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

export const PRIVACY_URL = (import.meta.env.VITE_PRIVACY_URL as string | undefined) ?? 'https://example.com/bagaj-bandi/privacy';
export const SUPPORT_URL = (import.meta.env.VITE_SUPPORT_URL as string | undefined) ?? 'https://example.com/bagaj-bandi/support';

/**
 * Where anonymous gameplay events are posted (server/analytics, see docs/ANALYTICS.md).
 * Empty: events are only logged to the console in development and never leave the device.
 */
export const ANALYTICS_URL = (import.meta.env.VITE_ANALYTICS_URL as string | undefined) ?? '';

export const ECONOMY = {
  startCoins: 200,
  /** Coins for winning with 3 stars; 1 and 2 stars pay a third and two thirds of it. */
  winCoins: { easy: 21, normal: 27, hard: 45, super: 72 },
  price: { crane: 120, sorter: 150, dock: 180 },
  continueCoins: [200, 300, 450],
  /** Level a booster unlocks at, with two free uses. */
  unlock: { crane: 5, sorter: 9, dock: 13 },
  interstitialFromLevel: 8,
  interstitialEveryWins: 2,
  interstitialMinGapMs: 120_000,
  daily: [50, 75, 100, 'crane', 150, 'sorter', 300] as (number | 'crane' | 'sorter')[],
};
