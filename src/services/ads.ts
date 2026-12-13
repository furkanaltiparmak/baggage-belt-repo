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
 * - Consent (UMP, for EEA/UK) and App Tracking Transparency run before the first ad request.
 */
let started = false;
let canRequest = false;
let rewardedReady = false;
let interstitialReady = false;
let privacyOptionsRequired = false;

export async function initAds() {
  if (!IS_NATIVE || started) return;
  started = true;
  try {
    await AdMob.initialize({
      initializeForTesting: ADS.testing,
      maxAdContentRating: MaxAdContentRating.Teen,
      tagForChildDirectedTreatment: false,
    });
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
    canRequest = info.canRequestAds;
  } catch (e) {
    console.warn('ads init failed', e);
    canRequest = false;
  }
  if (canRequest) {
    void prepareRewarded();
    if (!save.noAds) void prepareInterstitial();
  }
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

async function prepareRewarded() {
  if (!canRequest) return;
  try {
    await AdMob.prepareRewardVideoAd({ adId: ADS.rewarded, isTesting: ADS.testing });
    rewardedReady = true;
  } catch {
    rewardedReady = false;
  }
}

async function prepareInterstitial() {
  if (!canRequest) return;
  try {
    await AdMob.prepareInterstitial({ adId: ADS.interstitial, isTesting: ADS.testing });
    interstitialReady = true;
  } catch {
    interstitialReady = false;
  }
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
      setMuted(false);
      rewardedReady = false;
      void prepareRewarded();
      if (got) {
        save.stats.ads++;
        commit();
      }
      resolve(got);
    };
    handles.push(AdMob.addListener(RewardAdPluginEvents.Rewarded, () => (got = true)));
    handles.push(AdMob.addListener(RewardAdPluginEvents.Dismissed, finish));
    handles.push(AdMob.addListener(RewardAdPluginEvents.FailedToShow, finish));
    setMuted(true);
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
        setMuted(false);
        interstitialReady = false;
        void prepareInterstitial();
        resolve();
      };
      handles.push(AdMob.addListener(InterstitialAdPluginEvents.Dismissed, finish));
      handles.push(AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, finish));
      setMuted(true);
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
    setMuted(true);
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
      setMuted(false);
      if (rewarded) {
        save.stats.ads++;
        commit();
      }
      resolve(true);
    };
  });
}
