import { interstitialsOff } from '../core/revenue.ts';
import {
  AdMob,
  AdmobConsentStatus,
  type AdMobRevenueData,
  InterstitialAdPluginEvents,
  MaxAdContentRating,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { ADS, IS_ANDROID, IS_NATIVE } from '../config.ts';
import { adRules } from './remoteLevels.ts';
import { setMuted } from './audio.ts';
import { commit, save } from './save.ts';
import { track } from './analytics.ts';
import { netName } from '../core/revenue.ts';

/**
 * Ads policy (also in docs/yayin/uyumluluk.md):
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
/** A shown ad's replacement is loaded a few seconds after it closes (and at a quiet moment, see whenQuiet). */
const RELOAD_AFTER_MS = 4000;
/** Interstitials start loading this many levels before the first one may show (the panel's "from"). */
const INTERSTITIAL_LEAD = 2;

/**
 * Loading an ad starts the SDK's own web content processes, which on a phone takes most of the CPU
 * for a moment. Loads therefore wait for a quiet moment: never while a level is opening (its first
 * seconds and until the player's first tap), and run as soon as that is over or the player is back
 * on the menus. A load the player is waiting for (showRewarded) does not wait.
 */
/** How long a level's opening keeps ad loads away (the board, the hard-level tag, the first tip). */
const LEVEL_OPEN_QUIET_MS = 3000;
let heldUntil = 0;
let heldForTap = false;
let quietTimer: ReturnType<typeof setTimeout> | null = null;
const waiting = new Set<() => unknown>();

function whenQuiet(load: () => unknown) {
  waiting.add(load);
  flushQuiet();
}

function flushQuiet() {
  if (quietTimer) clearTimeout(quietTimer);
  quietTimer = null;
  if (heldForTap || !waiting.size) return;
  const wait = heldUntil - Date.now();
  if (wait > 0) {
    quietTimer = setTimeout(flushQuiet, wait);
    return;
  }
  const loads = [...waiting];
  waiting.clear();
  for (const load of loads) load();
}

/** A level is opening: hold ad loads for its first seconds and until the player's first tap. */
export function adsHoldForLevel() {
  heldUntil = Date.now() + LEVEL_OPEN_QUIET_MS;
  heldForTap = true;
  flushQuiet();
}

/** The player has tapped (or left the level): held loads go once the opening seconds are over. */
export function adsRelease() {
  heldForTap = false;
  flushQuiet();
}

export async function initAds() {
  if (!IS_NATIVE || started) return;
  started = true;
  await consentAndStart();
}

/** The SDK has been started (AdMob.initialize, once per session). */
let sdkStarted = false;
/** The last consent request failed: try again when the game comes back to the foreground. */
let consentRetry = false;
let consentRun: Promise<void> | null = null;

/**
 * Order: consent information, the consent form if one is required, the iOS tracking prompt, and only
 * then the ads SDK, if consent lets ads be requested at all.
 *
 * When the consent request fails (no network, or an AdMob account without a consent message), the
 * consent state from the last successful request is used, as Google recommends (UMP's own
 * canRequestAds would say the same; the plugin does not report it on an error, so it is kept in
 * the save). Never asked successfully: no ads until a later attempt succeeds.
 */
function consentAndStart(): Promise<void> {
  consentRun ??= (async () => {
    let can = await updateConsent();
    consentRetry = can === null;
    if (can === null) can = save.adConsent === true;
    try {
      // App Tracking Transparency is an iOS prompt; Android has nothing like it. It comes after the
      // consent form, so it waits while the consent state is still unknown (it is asked on a retry).
      if (!IS_ANDROID && (can || !consentRetry)) {
        const att = await AdMob.trackingAuthorizationStatus();
        if (att.status === 'notDetermined') await AdMob.requestTrackingAuthorization();
      }
      if (can && !sdkStarted) {
        await AdMob.initialize({
          initializeForTesting: ADS.testing,
          maxAdContentRating: MaxAdContentRating.Teen,
          tagForChildDirectedTreatment: false,
        });
        sdkStarted = true;
        listenRevenue();
      }
    } catch (e) {
      console.warn('ads init failed', e);
    }
    canRequest = sdkStarted && can;
    if (canRequest && warmFor !== null) warmAds(warmFor);
  })().finally(() => {
    consentRun = null;
  });
  return consentRun;
}

/**
 * Asks UMP for the consent information and shows the consent form when one is required. Returns
 * whether ads may be requested, or null when the request failed. A successful answer is saved.
 */
async function updateConsent(): Promise<boolean | null> {
  let info;
  try {
    info = await AdMob.requestConsentInfo();
  } catch (e) {
    console.warn('consent info failed', e);
    return null;
  }
  if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) {
    try {
      info = await AdMob.showConsentForm();
    } catch (e) {
      // The form did not show: the state stays as the request reported it (ads not allowed while consent is required).
      console.warn('consent form failed', e);
    }
  }
  privacyOptionsRequired = String(info.privacyOptionsRequirementStatus) === 'REQUIRED';
  if (save.adConsent !== info.canRequestAds) {
    save.adConsent = info.canRequestAds;
    commit();
  }
  return info.canRequestAds;
}

/** The game is back in the foreground: if the last consent request failed, try it (and the SDK) again. */
export function retryAdsConsent() {
  if (IS_NATIVE && started && consentRetry) void consentAndStart();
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
  whenQuiet(() => !rewardedReady && prepareRewarded());
  const rules = adRules();
  if (!interstitialsOff(save) && rules.on && level >= rules.from - INTERSTITIAL_LEAD) whenQuiet(() => !interstitialReady && !interstitialsOff(save) && prepareInterstitial());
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
    return;
  }
  // The player may have changed their choice: keep the saved state (and what is requested) in step.
  const can = await updateConsent();
  if (can !== null) canRequest = sdkStarted && can;
}

// ---------------------------------------------------------------- ad revenue (1.2.0, docs/gelir/olcum.md Bölüm 4)

/** What the ad on screen is for: set as it is shown, read when AdMob reports what it earned. */
let shown: { fmt: 'rew' | 'int'; place: string; lv: number } = { fmt: 'rew', place: '', lv: 0 };

/**
 * Each shown ad's estimated earnings (AdMob's paid event). @capacitor-community/admob 8.5 passes it
 * to JS on both platforms as the AdImpression events, so no plugin of our own is needed.
 */
function listenRevenue() {
  const send = (fmt: 'rew' | 'int') => (d: AdMobRevenueData) => {
    track('ad_rev', {
      fmt, place: shown.fmt === fmt ? shown.place : '', lv: shown.fmt === fmt ? shown.lv : 0,
      micros: Math.round(Number(d.valueMicros) || 0), cur: String(d.currencyCode || '').slice(0, 3),
      prec: Number(d.precision) || 0, net: netName(d.networkName),
    });
  };
  void AdMob.addListener(RewardAdPluginEvents.AdImpression, send('rew')).catch(() => {});
  void AdMob.addListener(InterstitialAdPluginEvents.AdImpression, send('int')).catch(() => {});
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

/** Resolves true only if the player watched to the reward. `place` and `lv` go with its ad_rev event. */
export async function showRewarded(place: string, lv: number): Promise<boolean> {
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
      setTimeout(() => whenQuiet(() => !rewardedReady && prepareRewarded()), RELOAD_AFTER_MS);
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
    shown = { fmt: 'rew', place, lv };
    AdMob.showRewardVideoAd()
      .then(() => (got = true))
      .catch(finish);
  });
}

export function rewardedAvailable() {
  return !IS_NATIVE || canRequest;
}

/** Called after a win. Shows an interstitial only when the pacing rules allow. */
export async function maybeInterstitial(level: number, place = 'win'): Promise<void> {
  // Pacing comes from the panel ("Reklam ayarları") when the server has sent it.
  const rules = adRules();
  // Off after an ad-free purchase, or when the panel switched them off for this player (no word to them).
  if (interstitialsOff(save) || !rules.on || level < rules.from) return;
  save.winsSinceAd++;
  commit();
  if (save.winsSinceAd < rules.every) return;
  if (Date.now() - save.lastAdAt < rules.gapMs) return;
  if (!IS_NATIVE) {
    await mockAd(false);
  } else {
    if (!interstitialReady) return void whenQuiet(() => !interstitialReady && prepareInterstitial());
    await new Promise<void>((resolve) => {
      let done = false;
      const handles: Promise<{ remove: () => Promise<void> }>[] = [];
      const finish = () => {
        if (done) return;
        done = true;
        handles.forEach((h) => void h.then((x) => x.remove()));
        setMuted(false, 'ad');
        interstitialReady = false;
        if (!interstitialsOff(save)) setTimeout(() => whenQuiet(() => !interstitialReady && !interstitialsOff(save) && prepareInterstitial()), RELOAD_AFTER_MS);
        resolve();
      };
      handles.push(AdMob.addListener(InterstitialAdPluginEvents.Dismissed, finish));
      handles.push(AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, finish));
      setMuted(true, 'ad');
      shown = { fmt: 'int', place, lv: level };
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
