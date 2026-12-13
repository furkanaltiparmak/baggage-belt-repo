import {
  AdMob,
  AdmobConsentStatus,
  InterstitialAdPluginEvents,
  MaxAdContentRating,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { ADS, IS_ANDROID, IS_NATIVE } from '../config.ts';
import { adRules } from './remoteLevels.ts';
import { setMuted } from './audio.ts';
import { commit, save } from './save.ts';

/**
 * Ads policy (also in docs/COMPLIANCE.md):
 * - Rewarded ads are always the player's choice, shown only after they tap a button that says so.
 * - Interstitials only between levels, after a win, never during play, never in the first levels,
 *   at most one per two wins and two minutes. "Remove ads" turns them off for good.
 * - Consent (UMP, for EEA/UK) and App Tracking Transparency run before the ads SDK starts, and the
 *   SDK starts (and asks for ads) only when consent allows it.
 * - Ads are loaded when they are about to be needed (warmAds), not all at launch.
 */
let started = false;
let canRequest = false;
let rewardedReady = false;
let interstitialReady = false;
let rewardedLoading: Promise<void> | null = null;
let interstitialLoading: Promise<void> | null = null;
let privacyOptionsRequired = false;
/** The level being played when initAds finished later than the level started (see warmAds). */
let warmFor: number | null = null;
/** A shown ad's replacement is loaded a few seconds after it closes, not while the game is coming back. */
const RELOAD_AFTER_MS = 4000;
/** Interstitials start loading this many levels before the first one may show (the panel's "from"). */
const INTERSTITIAL_LEAD = 2;

export async function initAds() {
  if (!IS_NATIVE || started) return;
  started = true;
  try {
    // Order: consent information, the consent form if one is required, the iOS tracking prompt, and
    // only then the ads SDK, if consent lets ads be requested at all.
    const consent = await AdMob.requestConsentInfo();
    let info = consent;
    if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
      info = await AdMob.showConsentForm();
    }
    privacyOptionsRequired = String(info.privacyOptionsRequirementStatus) === 'REQUIRED';
    // App Tracking Transparency is an iOS prompt; Android has nothing like it.
    if (!IS_ANDROID) {
      const att = await AdMob.trackingAuthorizationStatus();
      if (att.status === 'notDetermined') await AdMob.requestTrackingAuthorization();
    }
    if (info.canRequestAds) {
      await AdMob.initialize({
        initializeForTesting: ADS.testing,
        maxAdContentRating: MaxAdContentRating.Teen,
        tagForChildDirectedTreatment: false,
      });
      canRequest = true;
    }
  } catch (e) {
    console.warn('ads init failed', e);
    canRequest = false;
  }
  if (canRequest && warmFor !== null) warmAds(warmFor);
}

/**
 * A level is starting: have the ads it may offer loaded by the time they can be asked for. Every
 * rewarded button (continue, +1 booster, double coins) is on a level or its win screen; interstitials
 * come after wins from the panel's "from" level on, so they load a couple of levels before that.
 */
export function warmAds(level: number) {
  if (!IS_NATIVE) return;
  if (!canRequest) {
    // Consent and the SDK may still be starting: warm up as soon as they are done.
    warmFor = level;
    return;
  }
  warmFor = null;
  if (!rewardedReady) void prepareRewarded();
  const rules = adRules();
  if (!save.noAds && rules.on && level >= rules.from - INTERSTITIAL_LEAD && !interstitialReady) void prepareInterstitial();
}

export function needsPrivacyOptions() {
  return privacyOptionsRequired;
}

export async function showPrivacyOptions() {
  if (!IS_NATIVE) return;
  try {
    await AdMob.showPrivacyOptionsForm();
  } catch (e) {
    console.warn(e);
  }
}

/** Loads a rewarded ad; a call while one is already loading waits for that load instead of starting another. */
function prepareRewarded(): Promise<void> {
  if (!canRequest) return Promise.resolve();
  rewardedLoading ??= AdMob.prepareRewardVideoAd({ adId: ADS.rewarded, isTesting: ADS.testing })
    .then(() => { rewardedReady = true; }, () => { rewardedReady = false; })
    .finally(() => { rewardedLoading = null; });
  return rewardedLoading;
}

function prepareInterstitial(): Promise<void> {
  if (!canRequest) return Promise.resolve();
  interstitialLoading ??= AdMob.prepareInterstitial({ adId: ADS.interstitial, isTesting: ADS.testing })
    .then(() => { interstitialReady = true; }, () => { interstitialReady = false; })
    .finally(() => { interstitialLoading = null; });
  return interstitialLoading;
}

function timeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

/** Resolves true only if the player watched to the reward. */
export async function showRewarded(): Promise<boolean> {
  if (!IS_NATIVE) return mockAd(true);
  if (!canRequest) return false;
  if (!rewardedReady) {
    try {
      await timeout(prepareRewarded(), 6000);
    } catch {
      return false;
    }
    if (!rewardedReady) return false;
  }
  return new Promise<boolean>((resolve) => {
    let got = false;
    let done = false;
    const handles: Promise<{ remove: () => Promise<void> }>[] = [];
    const finish = () => {
      if (done) return;
      done = true;
      handles.forEach((h) => void h.then((x) => x.remove()));
      setMuted(false, 'ad');
      rewardedReady = false;
      setTimeout(() => void prepareRewarded(), RELOAD_AFTER_MS);
      if (got) {
        save.stats.ads++;
        commit();
      }
      resolve(got);
    };
    handles.push(AdMob.addListener(RewardAdPluginEvents.Rewarded, () => (got = true)));
    handles.push(AdMob.addListener(RewardAdPluginEvents.Dismissed, finish));
    handles.push(AdMob.addListener(RewardAdPluginEvents.FailedToShow, finish));
    setMuted(true, 'ad');
    AdMob.showRewardVideoAd()
      .then(() => (got = true))
      .catch(finish);
  });
}

export function rewardedAvailable() {
  return !IS_NATIVE || canRequest;
}

/** Called after a win. Shows an interstitial only when the pacing rules allow. */
export async function maybeInterstitial(level: number): Promise<void> {
  // Pacing comes from the panel ("Reklam ayarları") when the server has sent it.
  const rules = adRules();
  if (save.noAds || !rules.on || level < rules.from) return;
  save.winsSinceAd++;
  commit();
  if (save.winsSinceAd < rules.every) return;
  if (Date.now() - save.lastAdAt < rules.gapMs) return;
  if (!IS_NATIVE) {
    await mockAd(false);
  } else {
    if (!interstitialReady) return void prepareInterstitial();
    await new Promise<void>((resolve) => {
      let done = false;
      const handles: Promise<{ remove: () => Promise<void> }>[] = [];
      const finish = () => {
        if (done) return;
        done = true;
        handles.forEach((h) => void h.then((x) => x.remove()));
        setMuted(false, 'ad');
        interstitialReady = false;
        if (!save.noAds) setTimeout(() => void prepareInterstitial(), RELOAD_AFTER_MS);
        resolve();
      };
      handles.push(AdMob.addListener(InterstitialAdPluginEvents.Dismissed, finish));
      handles.push(AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, finish));
      setMuted(true, 'ad');
      AdMob.showInterstitial().catch(finish);
    });
  }
  save.winsSinceAd = 0;
  save.lastAdAt = Date.now();
  commit();
}

/** Browser preview only: a stand-in so the flows can be tried without the native SDK. */
function mockAd(rewarded: boolean): Promise<boolean> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'mock-ad';
    el.innerHTML = `<div class="mock-ad-box"><b>${rewarded ? 'Rewarded' : 'Interstitial'} test ad</b><span>Browser preview stand-in</span><button>Close</button></div>`;
    document.body.appendChild(el);
    setMuted(true, 'ad');
    const btn = el.querySelector('button')!;
    btn.disabled = true;
    let n = 2;
    btn.textContent = `${n}`;
    const iv = setInterval(() => {
      n--;
      if (n <= 0) {
        clearInterval(iv);
        btn.disabled = false;
        btn.textContent = 'Close';
      } else btn.textContent = `${n}`;
    }, 700);
    btn.onclick = () => {
      el.remove();
      setMuted(false, 'ad');
      if (rewarded) {
        save.stats.ads++;
        commit();
      }
      resolve(true);
    };
  });
}
