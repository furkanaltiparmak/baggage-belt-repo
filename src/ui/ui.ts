import { Browser } from '@capacitor/browser';
import { initPressHit } from './presshit.ts';
import type Phaser from 'phaser';
import { APP_VERSION_FULL, ECONOMY, IS_NATIVE, NOADS_PLUS, PRIVACY_URL, PRODUCTS, RESCUE, shopId, STARTER_PACK, SUPPORT_URL, type ProductDef } from '../config.ts';
import { contAllowed } from '../core/revenue.ts';
import { getLevel, LevelUnavailable, prefetchLevel, tierOf } from '../core/levels.ts';
import { clearFeatureMemo, introducedIn, type Feature } from '../core/features.ts';
import type { LevelDef } from '../core/types.ts';
import type { BoardInfo, Box, GameScene, SceneHooks } from '../game/GameScene.ts';
import { adsHoldForLevel, adsRelease, maybeInterstitial, needsPrivacyOptions, rewardedAvailable, showPrivacyOptions, showRewarded, warmAds } from '../services/ads.ts';
import { refreshAudio, sfx, startAudioAtLaunch, unlockAudio } from '../services/audio.ts';
import { CARD_TOTAL, CITY_REWARD, cityLabel, costOf, PIECES, PIECES_PER_CITY, pieceName, postcardSvg } from './postcard/postcard.ts';
import {
  addCoins, bestStars, recordWin, spendCoins, unlockFor,
} from '../services/economy.ts';
import { haptic } from '../services/haptics.ts';
import { adFreeOffered, buy, onGrant, priceOf, restore, storeReady, type RestoreResult } from '../services/iap.ts';
import { plusCardHtml, plusCelebrationHtml, rescueCardHtml, type Pack } from './offers/offers.ts';
import { commit, onSave, resetSave, save, type BoosterId } from '../services/save.ts';
import { cjkBreaks } from './cjkdom.ts';
import { CITIES, DESTINATIONS, intlTag, LANG, LANG_NAMES, LANGS, num, setLang, signed, t, type Lang } from './i18n.ts';
import { cityCode, cityFirst, cityLen, cityOf, isFinale } from '../core/cities.ts';
import { bagState, canBuild, currentStop, pieceCost, tagColor, unpaidBags } from '../core/bags.ts';
import { clearEvents, noteLevel, track, trackScreen } from '../services/analytics.ts';
import { maybeAskReview } from '../services/review.ts';
import { adRules, cardsLimit, cityCodeFor, cityNameFor, levelVersion, onLevelsChange, onLiveChange, openLimit } from '../services/remoteLevels.ts';
import { bagReward, currentChallenge, currentNotice, discover, FREE_ITEMS, helpRun, notifyRules, shopState, timeLeft, updateState, type Challenge, type ShopItem } from '../services/panel.ts';
import { askPermission, notifySupported, reschedule, turnOff } from '../services/notify.ts';
import { checkGifts, onGifts, pendingGifts, takeGifts, type Gift, type GiftTotals } from '../services/gifts.ts';
import { unpack } from '../core/pack.ts';
import { coinsFor } from '../services/economy.ts';
import { TAPS, TRAILS, WINS, type TapId, type TrailId, type WinId } from '../game/effects.ts';
import { isKzWin, kzCelebrate } from './kz/wins.ts';
import { isNewCard, showcaseHtml, unseen, watchSeen } from './kz/showcase.ts';
import { canTryOnce, featuredId, hintLook, isLookKind, markTried } from '../core/discover.ts';
import { grantLook, isSet, lookKind, outfitOf, ownsLook, SET_PARTS, type Outfit, type Slot } from '../core/cosmetics.ts';
import { starterLookCoins, starterNoteWin, starterOwnsLook, starterRules, starterSheetNow, starterSheetShown, starterShow, starterTimeLeft } from '../services/starter.ts';
import { STARTER, starterTabCount, starterValue } from '../core/starter.ts';
import { lookArt, drawLookArt } from './lookArt.ts';
import { bagIcon, chestIcon, icon } from './icons.ts';
import { BAG_HEX as BAG_COLORS, setSymbols } from '../game/palette.ts';
import { wantLooks } from '../game/textures.ts';
import {
  asReward, chestClaimed, claimTicket, declineRescue, doubleChest, levelEnded, recordsOpen, nextPuzzleAt, puzzleDay, puzzleFail, puzzleProgress, puzzleReward,
  puzzleStart, puzzleToday, puzzleWin, recordsSeen, recordToShow, rescueOffered, rescueStreak, rewardOf, settleStreak, streakInfo,
  streakShown, streakWin, ticketAvailable, today,
} from '../services/daily12.ts';
import { settings12, type Puzzle } from '../services/live12.ts';
import { onDaysChange } from '../services/dpDays.ts';
import { dayIso, dayNum, type ChestDef, type RecordHit, type Reward } from '../core/streak.ts';
import { fxCanvas, startTrailPreviews, wakePreviews } from './trailPreview.ts';
import { boardFrame, boxOf, dottedPath, grow, Guide } from './guide.ts';


const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

let game: Phaser.Game;
let scene: GameScene | null = null;
let current: LevelDef | null = null;
/** Destination of the flight in the HUD (the boarding-pass celebration shows it). */
let lastDest = '';
/** The level is won and its board sits still under the win screen (see freezeBoard). */
let boardFrozen = false;
/** The HUD's bag count (renderFlight): its text length when the title was last fitted, the number, short form. */
const flight = { len: -1, left: 0, short: false };
/** A pop-up (fail card, quit, booster, shop …) is over the board: it waits, still, until the last one closes (see pauseBoard). */
let boardPaused = false;
/**
 * True from the moment a level starts (even before its scene has finished starting) until it is left
 * or won, except while a pop-up covers it: whenever the game loop should be running.
 */
export const inLevel = () => current !== null && !boardFrozen && !boardPaused;
const freshAttempt = () => ({
  continues: 0, adContinues: 0, coinContinues: 0, iapContinues: 0, coinsEarned: 0, boosters: 0,
  fails: 0, startedAt: Date.now(), ended: false,
  used: { crane: 0, sorter: 0, dock: 0 } as Record<BoosterId, number>,
  /** Help pack boosters for this attempt only (never added to stock). */
  help: { crane: 0, sorter: 0, dock: 0 } as Record<BoosterId, number>,
  helpStage: 0,
});
let attempt = freshAttempt();
/** Features the level being played introduces (their tips show in this level only). */
let introHere = new Set<Feature>();
/** "It opened" tips already shown in this attempt (each event once per attempt). */
const openShown = new Set<string>();
/** Where the crane being aimed came from, reported once it is used. */
let craneSrc: BoosterSrc = 'stock';
type BoosterSrc = 'stock' | 'coins' | 'ad' | 'help';
let craneActive = false;
/** The booster bubble is open: its two boosters are shown above it. */
let boostOpen = false;
/**
 * A tap anywhere outside the booster bubble (a cart, the board, empty space) closes it. Listened in the
 * capture phase and never stopped, so that tap still does what it does (a cart still goes to its bay);
 * taps on a pop-up or sheet are left to it.
 */
document.addEventListener('pointerdown', (e) => {
  if (!boostOpen) return;
  const el = e.target as HTMLElement | null;
  if (!el || el.closest('#boosters') || el.closest('.mwrap')) return;
  boostOpen = false;
  renderBoosters();
}, true);
/** A booster's button while the bubble is open, else the bubble itself (where tips and cards point). */
const boosterEl = (id: string) => document.querySelector(boostOpen ? `#boosters [data-b="${id}"]` : '#boosters .bubble');
/** The level being played is one of the weekly challenge's (k = 1…), not a level of the path. */
let chalPlay: { ch: Challenge; k: number } | null = null;
/** The level being played is the daily puzzle (1.2.0): its own rewards, never moves the path, stars or postcards. */
let dpPlay: Puzzle | null = null;
/** An item tried for one attempt from the shop ("Try it in a level"): a look, or (panel `tryIt.effects`) a trail, tap effect or win celebration. */
let tryItem: string | null = null;
/** The item tried in the attempt that just ended: its "Trial over" sheet comes next. */
let trialDone: string | null = null;
/** The key of the effect of this kind being tried ("trail" → "stars"), or null. */
const tried = (kind: string) => (tryItem?.startsWith(`${kind}:`) ? tryItem.slice(kind.length + 1) : null);
/** A try ends with its attempt: the next level or the home screen shows the "Trial over" sheet. */
function endTry() {
  if (tryItem && discover().tryIt && !owns(tryItem)) trialDone = tryItem;
  tryItem = null;
}
/** Level number for statistics: challenge and puzzle levels report 0, so they never mix with the path's levels. */
const statLv = () => (chalPlay || dpPlay ? 0 : current?.id ?? 0);

const TRAIL_IDS: TrailId[] = TRAILS;
/** Owned: free items, bought ones, and a set whose three parts are all owned. */
const owns = (id: string) => FREE_ITEMS.includes(id) || ownsLook(save.owned, id);
/** The looks worn (owned ones only; anything else is the standard look). */
const outfit = (): Outfit => outfitOf(save, owns);
/** The looks for a level: those worn, with a look being tried put on over them (a set: all three). */
function outfitFor(trying: string | null): Outfit {
  const o = outfit();
  if (!trying) return o;
  if (isSet(trying)) {
    const [car, bag, belt] = SET_PARTS[trying];
    return { car, bag, belt };
  }
  const k = lookKind(trying);
  return k && k !== 'set' ? { ...o, [k]: trying } : o;
}
function trailInUse(): TrailId {
  const id = save.trail as TrailId;
  return TRAIL_IDS.includes(id) && owns(`trail:${id}`) ? id : 'none';
}
/** Tap effect and win celebration in use (owned ones only; else the free standard ones). */
function tapInUse(): TapId {
  const id = save.tap as TapId;
  return TAPS.includes(id) && owns(`tap:${id}`) ? id : 'none';
}
function winInUse(): WinId {
  const id = save.win as WinId;
  return WINS.includes(id) && owns(`win:${id}`) ? id : 'confetti';
}
/** Is this item in use now? A set is, while all three of its parts are worn. */
const inUse = (id: string) => {
  const look = lookKind(id);
  if (look) {
    const o = outfit();
    if (isSet(id)) return SET_PARTS[id].every((p) => o[lookKind(p) as Slot] === p);
    return o[look as Slot] === id;
  }
  const [kind, k] = id.split(':');
  return kind === 'trail' ? trailInUse() === k : kind === 'tap' ? tapInUse() === k : winInUse() === k;
};
/** Puts an owned item to use (a set puts on all three parts; each can be changed on its own later). */
const setInUse = (id: string) => {
  const look = lookKind(id);
  if (look) {
    for (const p of isSet(id) ? SET_PARTS[id] : [id]) save[lookKind(p) as Slot] = p;
    wantLooks(outfit());
    return;
  }
  const [kind, k] = id.split(':');
  if (kind === 'trail') save.trail = k;
  else if (kind === 'tap') save.tap = k;
  else if (kind === 'win') save.win = k;
};

const BOOSTERS: { id: BoosterId; icon: string; name: () => string; short: () => string; desc: () => string }[] = [
  { id: 'crane', icon: icon.crane, name: () => t('crane'), short: () => t('craneShort'), desc: () => t('craneDesc') },
  { id: 'sorter', icon: icon.sorter, name: () => t('sorter'), short: () => t('sorterShort'), desc: () => t('sorterDesc') },
  { id: 'dock', icon: icon.dock, name: () => t('dock'), short: () => t('dockShort'), desc: () => t('dockDesc') },
];

/**
 * Help pack: +1 dock open from the start, only on the Nth start in a row of the same level made
 * with "start over" on the fail card (N from the panel, 8 by default; the panel can also switch it
 * off: services/panel.ts helpRun). Leaving the level (home, level map, another level, closing the
 * app) resets the count. Never depends on spending; given once per run of retries.
 */
/** Starts in a row of `runLevel` via start over (in memory only: closing the app resets it). */
let runLevel = 0;
let run = 0;
/** Set by the fail card's start over, read once by the next startLevel. */
let retrying = false;

function helpPackFor(n: number): { stage: number; items: BoosterId[]; dock: boolean } | null {
  if (retrying && runLevel === n) run++;
  else {
    runLevel = n;
    run = 1;
  }
  retrying = false;
  return run === helpRun() ? { stage: 1, items: [], dock: true } : null;
}

/** Name of city group i: the one set in the panel, else the built-in list ("İstanbul 2" after 40). */
const cityName = (i: number) => cityNameFor(i, LANG) ?? CITIES[i % CITIES.length] + (i >= CITIES.length ? ` ${Math.floor(i / CITIES.length) + 1}` : '');
/**
 * Can level n be played? Reached levels always; the next ones only up to the published limit
 * (later cities ship in the app but open when they are published from the panel).
 */
const canPlay = (n: number) => n < save.level || (n === save.level && n <= openLimit());

// ---------------------------------------------------------------- boot

export function initUi(g: Phaser.Game) {
  game = g;
  initPressHit();
  document.addEventListener('pointerdown', unlockAudio, { passive: true });
  void startAudioAtLaunch();
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (b && !b.disabled) sfx.ui();
  });
  onSave(renderTopBars);
  // A new published set arrived while a menu is open: show what it opened.
  onLevelsChange(() => {
    clearFeatureMemo();
    whenMenuFree(() => {
      const cls = $('#screen').className;
      if (cls === 'home') showHome();
      else if (cls === 'levels') showLevels();
      else if (cls.startsWith('bags')) showBags();
    });
  });
  onGrant((def, goods) => {
    if (def.kind !== 'noadsplus') return toast(t('thanks'), 'ok');
    // The pack: its celebration on the first purchase (after the sheet that bought it has closed);
    // a purchase that only brings ad-free play back (another device, a reinstall) gets a line.
    if (!goods) return toast(t('adFreeRestored'), 'ok');
    if (plusBuying) plusToCelebrate = true;
    else setTimeout(showPlusCelebration, 300);
  });
  // Newer panel settings: notifications set again, and on the home screen what they bring (update, announcement, challenge).
  onLiveChange(() => {
    void reschedule();
    whenMenuFree(() => {
      if ($('#screen').className === 'home') showHome();
    });
  });
  onDaysChange(refreshPuzzleRow);
  // Gifts from the panel: shown on the home screen (never during a level), after an update card.
  onGifts(() => {
    if (scene || $('#modal').childElementCount) return;
    if ($('#screen').className === 'home') homePopups();
  });
  showHome();
  void checkGifts();
  // A window that changes size (iPad windows, Android desktop mode, a foldable): the menus re-flow by
  // themselves (CSS, ui/scale.ts); the Levels road brings the next level back into view, the home
  // screen fits its titles again. A level keeps its layout and the camera shows all of it (GameScene.fitView).
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      // In a level: the flight panel's title is fitted again at the new size ("→ NEW Y…" otherwise).
      if (scene && lastBoard) {
        flight.len = -1;
        const dest = document.querySelector<HTMLElement>('#hud .flt .dest');
        if (dest) dest.textContent = '';
        renderFlight(lastBoard);
      }
      const scr = $('#screen');
      if (scr.hidden || scene) return;
      if (scr.className === 'levels') scr.querySelector(`[data-lv="${save.level}"]`)?.scrollIntoView({ block: 'center' });
      if (scr.className === 'home') {
        fitText(scr, '.stopline h1', { min: 0.55, wrap: false });
        fitText(scr, '.hrow b', { min: 0.75, wrap: false });
        fitText(scr, '.hpcfoot b', { min: 0.6, wrap: false });
      }
      fitText(scr, '.scr-title', { min: 0.6, wrap: false });
    }, 150);
  });
  // A font that arrives after the screen was drawn (Cairo loads on the first Arabic text, B-15: "المستو…"):
  // the titles are fitted again with the real letters.
  document.fonts?.addEventListener('loadingdone', () => window.dispatchEvent(new Event('resize')));
}

function coinsPill() {
  return `<button class="pill" data-act="shop">${icon.coin}<b>${num(save.coins)}</b><span class="plus">${icon.plus}</span></button>`;
}

let shownCoins = -1;
function renderTopBars() {
  const bump = shownCoins >= 0 && save.coins !== shownCoins;
  shownCoins = save.coins;
  document.querySelectorAll('[data-slot="coins"]').forEach((c) => {
    c.innerHTML = coinsPill();
    if (bump) c.firstElementChild?.classList.add('bump');
  });
  if (scene) renderBoosters();
}

/** #screen and #hud are reused across renders: bind once, or every render adds another shop opener. */
const pillRoots = new WeakSet<HTMLElement>();
function bindPills(root: HTMLElement) {
  if (pillRoots.has(root)) return;
  pillRoots.add(root);
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'shop') showShop();
  });
}

// ---------------------------------------------------------------- home

type Tab = 'play' | 'cards' | 'levels' | 'shop';

/** A dot on the Bags tab: a piece of an open bag's card can be built with the stars in hand. */
const bagsDot = () => {
  const cur = currentStop(save);
  for (let c = Math.max(0, cur - 3); c <= cur + 1; c++) if (canBuild(c, save, cardsLimit())) return true;
  return unpaidBags(save).length > 0;
};

/** Bottom navigation shared by the home, bags and level screens. */
function tabbar(active: Tab) {
  const tab = (id: Tab, ic: string, label: string, dot = false, extra = '') =>
    `<button class="tab ${active === id ? 'on' : ''}" data-tab="${id}" ${active === id ? 'aria-current="page"' : ''}>${ic}<span>${esc(label)}</span>${extra || (dot ? '<i class="dot"></i>' : '')}</button>`;
  // While the starter offer runs, the shop tab carries its countdown ("23 sa") in place of the dot.
  const cd = starterTabText();
  return `<nav class="tabbar" aria-label="${esc(t('title'))}">${tab('play', icon.play, t('tabPlay'))}${tab('cards', icon.bagTab, t('tabCards'), active !== 'cards' && bagsDot())}${tab('levels', icon.levels, t('tabLevels'))}${tab('shop', icon.shop, t('tabShop'), active !== 'shop' && shopDot(), cd ? `<i class="tabcd">${esc(cd)}</i>` : '')}</nav>`;
}

/** The shop tab's countdown: whole hours left ("23 sa"), minutes in the last hour ("45 dk"); '' when the offer does not run. */
function starterTabText(): string {
  const c = starterTabCount(starterTimeLeft());
  return !c ? '' : t(c.unit === 'h' ? 'starterTabH' : 'starterTabM', { n: c.n });
}
/** Puts the shop tab's countdown right (or takes it away) now: when the offer's sheet opens or closes, and every 20 s. */
function refreshShopTabCount() {
  const btn = document.querySelector<HTMLElement>('.tabbar .tab[data-tab="shop"]');
  if (!btn) return;
  const cd = starterTabText();
  let el = btn.querySelector<HTMLElement>('.tabcd');
  if (!cd) return void el?.remove();
  if (!el) {
    btn.querySelector('.dot')?.remove();
    el = document.createElement('i');
    el.className = 'tabcd';
    btn.appendChild(el);
  }
  if (el.textContent !== cd) el.textContent = cd;
}
setInterval(refreshShopTabCount, 20_000);

function onTab(e: Event): boolean {
  const id = ((e.target as HTMLElement).closest('[data-tab]') as HTMLElement | null)?.dataset.tab as Tab | undefined;
  if (!id) return false;
  if (id === 'play') showHome();
  if (id === 'cards') showBags();
  if (id === 'levels') showLevels();
  // The bottom menu opens the shop on its Showcase when the panel turns it on; the coin "+" and
  // "not enough coins" paths keep going to the Coins tab.
  if (id === 'shop') showShop(discover().showcase ? 'showcase' : 'coins');
  return true;
}

/** Leave play: stop the scene and hide the game chrome. */
function leaveGame() {
  adsRelease();
  boardFrozen = false;
  boardPaused = false;
  scene = null;
  current = null;
  if (game.scene.isActive('game')) game.scene.stop('game');
  // Menus are plain HTML: stop the game loop (it would keep redrawing an empty canvas many times
  // a second) and hide the canvas so it is not composited either. startLevel wakes it.
  game.loop.sleep();
  $('#game').style.visibility = 'hidden';
  closeModal();
  liftBoard(0);
  coach.reset();
  // Tips and other board overlays belong to the level: drop them, or they stay on the menus.
  tips.reset();
  Guide.clear();
  $('#hud').hidden = true;
  $('#boosters').hidden = true;
  chalPlay = null;
  dpPlay = null;
  endTry();
}

const destOf = (n: number) => DESTINATIONS[(n * 3) % DESTINATIONS.length];
const gateOf = (n: number) => `${'ABCD'[n % 4]}${String(((n * 7) % 24) + 1).padStart(2, '0')}`;

/** A stop's three-letter code ("PAR"): the panel's, else the app's own. */
const stopCode = (c: number) => cityCodeFor(c) ?? cityCode(c, cityNameFor(c, 'en'));

/** The Tug & Tag logo: bold "TUG" and "& TAG" in a yellow luggage tag. */
/**
 * The Tug & Tag logo: bold "TUG" and "& TAG" in a short, slightly tilted yellow luggage tag (hole,
 * dashed tear line). The tag is its own element and swings down into place once when the screen opens,
 * as 1.3.0's first logo did: Android's WebView (QA A-1) left stale paint under the navigation bar
 * without that animated layer (a still logo, CSS or SVG, showed it; the swinging one never did).
 */
const LOGO = `<div class="logo" aria-hidden="true"><b>TUG</b><span class="lgswing"><svg class="lgtagsvg" viewBox="0 0 98 26"><path d="M12 2h80a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H12L1 13z" fill="#FFC72C"/><circle cx="10.5" cy="13" r="2.6" fill="#181A2E"/>
  <path d="M18 4.5v17" stroke="rgba(17,19,24,.45)" stroke-width="1.4" stroke-dasharray="2.2 2"/><text x="23" y="20.5" textLength="66" lengthAdjust="spacingAndGlyphs">&amp; TAG</text></svg></span></div>`;

/**
 * Home (1.3.0): the stop the player is at (code, name, how far along) and its postcard; the next
 * piece glows when the stars cover it ("4 ★ ile aç", a tap builds it). Under it the daily puzzle and
 * the weekly challenge as thin rows, then "Play".
 */
export function showHome() {
  leaveGame();
  if (trialDone) {
    const done = trialDone;
    trialDone = null;
    setTimeout(() => void showTrialOver(done), 0);
  }
  trackScreen('home');
  const lvl = save.level;
  const stop = currentStop(save);
  const bag = bagState(stop, save);
  const scr = $('#screen');
  scr.hidden = false;
  scr.className = 'home';
  // A streak that can no longer be saved ends here (cheap: a few numbers), so the gift button shows 0.
  settleStreak();
  const daily = ticketAvailable();
  // The gift button's streak number (none while the panel has the streak switched off).
  const sk = { n: streakShown() ? streakInfo().n : 0 };
  const dots = Array.from({ length: Math.min(bag.len, 40) }, (_, i) => `<i class="${i < Math.round((bag.done * Math.min(bag.len, 40)) / bag.len) ? 'on' : ''}"></i>`).join('');
  scr.innerHTML = `
    <div class="topbar">${recordsOpen()
      ? `<button class="pill recbtn" data-go="records" aria-label="${esc(t('records'))}">${icon.star}<b>${save.stars}</b><i class="sep" aria-hidden="true"></i><span class="tro">${icon.trophy}</span>${save.recNew.length ? '<i class="dot"></i>' : ''}</button>`
      : `<button class="pill" data-go="cards" aria-label="${esc(t('bags'))}">${icon.star}<b>${save.stars}</b></button>`}<div data-slot="coins"></div>
      <span class="sp"></span><button class="round gift12 ${daily ? 'bob' : ''} ${sk.n ? 'n' : ''}" data-go="daily" aria-label="${esc(sk.n ? t('streakA11y', { n: sk.n }) : t('daily'))}">${icon.gift}${sk.n ? `<b>${sk.n}</b>` : ''}${daily ? '<i class="dot"></i>' : ''}</button><button class="round" data-go="settings" aria-label="${esc(t('settings'))}">${icon.gear}</button></div>
    <div class="home-body">
      <div class="hhead">${LOGO}
        <div class="stopline"><small>${esc(stopCode(stop))} · ${esc(t('stopN', { n: stop + 1 }))}</small><h1>${esc(cityName(stop).toLocaleUpperCase(LANG))}</h1>
          <div class="stopbar" role="img" aria-label="${bag.done}/${bag.len}"><span class="sdots">${dots}</span><b>${bag.done}/${bag.len}</b></div></div></div>
      <div class="hcard">${homeCardHtml(stop)}</div>
      <div class="hrows">${puzzleRowHtml()}${chalRowHtml()}</div>
      ${canPlay(lvl)
    ? `<button class="cta" data-go="play"><span><b>${esc(t('play'))}</b><small>${esc(t('level', { n: lvl }))} · ${esc(destOf(lvl))}</small></span>${icon.arrow}</button>`
    : `<div class="cta soon" role="status"><span><b>${esc(t('comingSoon'))}</b><small>${esc(t('comingSoonSub'))}</small></span></div>`}
    </div>
    ${tabbar('play')}`;
  renderTopBars();
  bindPills(scr);
  // Have the next level's file on the device before the player taps (later files come from the server).
  if (canPlay(lvl)) prefetchLevel(lvl);
  requestAnimationFrame(() => {
    fitText(scr, '.stopline h1', { min: 0.55, wrap: false });
    fitText(scr, '.hrow b', { min: 0.75, wrap: false });
    fitText(scr, '.hpcfoot b', { min: 0.6, wrap: false });
    glowPuzzleRow(scr);
  });
  scr.onclick = (e) => {
    if (onTab(e)) return;
    const go = ((e.target as HTMLElement).closest('[data-go]') as HTMLElement | null)?.dataset.go;
    if (go === 'play') startLevel(save.level);
    if (go === 'settings') showSettings();
    if (go === 'daily') showDaily();
    if (go === 'cards') showBag(stop);
    if (go === 'piece') buildPiece(stop, 'home');
    if (go === 'levels') showLevels();
    if (go === 'chal') showChallenge();
    if (go === 'records') showRecords();
    if (go === 'dp') showPuzzle();
  };
  setTimeout(homePopups, 350);
  replayCues();
  puzzleClock();
}

/**
 * The home screen's postcard: the stop's card with its built pieces in colour, the rest faint but the
 * picture readable; the next piece glows with "N ★ ile aç" when the stars cover it (a tap builds it),
 * else only "N ★". Under it "Kartpostal" and the pieces.
 */
function homeCardHtml(stop: number, pop = -1) {
  const b = bagState(stop, save);
  const published = stop < cardsLimit();
  const cost = pieceCost(stop, b.pieces);
  const can = canBuild(stop, save, cardsLimit());
  const btn = b.cardDone || !published ? ''
    : can ? `<button class="pcbuy can" data-go="piece">${esc(t('openWith', { n: num(cost) })).replace('★', icon.star)}</button>`
      : `<span class="pcbuy">${num(cost)} ${icon.star}</span>`;
  const segs = Array.from({ length: PIECES_PER_CITY }, (_, i) => `<i class="${i < b.pieces ? 'on' : ''}"></i>`).join('');
  return `<div class="hpcwrap"><div class="hpcbox"><button class="hpc ${can ? 'glow' : ''}" data-go="cards" aria-label="${esc(t('postcardOf', { city: cityLabel(stop) }))}"><span class="pcframe">${postcardSvg(stop, b.pieces, { pop, title: b.cardDone, glow: can })}</span></button>${btn}
    <div class="hpcfoot ${b.cardDone ? 'done' : ''}"><b>${esc(b.cardDone ? t('postcardDone') : t('postcardLbl'))}</b><span class="segs">${segs}</span><em>${b.pieces}/${PIECES_PER_CITY}</em></div></div></div>`;
}

// ---------------------------------------------------------------- daily puzzle row (1.2.0)

/**
 * A puzzle day arrived (or changed) after the home screen was drawn, e.g. the first answer on the
 * day a puzzle comes to the device: only its row is put in (or updated), the rest stays as it is.
 */
function refreshPuzzleRow() {
  const scr = $('#screen');
  if (scr.hidden || scr.className !== 'home') return;
  const rows = scr.querySelector('.hrows');
  if (!rows) return;
  const html = puzzleRowHtml();
  const old = rows.querySelector('.hrow.dp');
  if (old && old.outerHTML === html) return;
  old?.remove();
  if (html) rows.insertAdjacentHTML('afterbegin', html);
  glowPuzzleRow(scr);
  puzzleClock();
}

/**
 * Runs `redraw` now, or once the pop-up in front is closed: an answer from the panel that arrives while the
 * daily gift or an announcement is open (often the case on a first start) still brings its rows (puzzle,
 * challenge) to the home screen. During a level nothing: the menus are drawn afresh on the way back.
 */
let redrawWaiting: MutationObserver | null = null;
let redrawLater = false;
function whenMenuFree(redraw: () => void) {
  if (scene) return;
  const pops = $('#modal');
  if (!pops.childElementCount) return redraw();
  // One redraw after the pop-ups, whichever answers came meanwhile: the screen that is open is drawn again.
  redrawLater = true;
  if (redrawWaiting) return;
  redrawWaiting = new MutationObserver(() => {
    if (pops.childElementCount) return;
    redrawWaiting?.disconnect();
    redrawWaiting = null;
    if (!redrawLater || scene) return;
    redrawLater = false;
    const cls = $('#screen').className;
    if (cls === 'home') showHome();
    else if (cls === 'levels') showLevels();
    else if (cls.startsWith('bags')) showBags();
  });
  redrawWaiting.observe(pops, { childList: true });
}

/** A puzzle ready to play glows once, the first time the home screen shows it (one short CSS pulse, never again that day). */
function glowPuzzleRow(scr: HTMLElement) {
  const p = puzzleToday();
  const row = scr.querySelector<HTMLElement>('.hrow.dp:not(.done)');
  if (!p || !row || save.dpGlow === p.id) return;
  const glow = () => {
    if (!row.isConnected) return;
    save.dpGlow = p.id;
    commit();
    row.classList.add('glow');
    row.addEventListener('animationend', () => row.classList.remove('glow'), { once: true });
  };
  // Under a pop-up (the daily gift opens first on a new day) it waits until the pop-up is gone.
  const pops = $('#modal');
  if (!pops.childElementCount) return glow();
  const mo = new MutationObserver(() => {
    if (pops.childElementCount) return;
    mo.disconnect();
    glow();
  });
  mo.observe(pops, { childList: true });
}

/** Split-flap digits ("09:42"): static tiles, no animation. */
function flaps(text: string) {
  return [...text].map((c) => (c === ':' ? '<em>:</em>' : `<i>${c}</i>`)).join('');
}
const pad2 = (n: number) => String(n).padStart(2, '0');
/** Time to the next puzzle as hours and minutes (and seconds). */
function untilNext() {
  const s = Math.max(0, Math.floor((nextPuzzleAt() - Date.now()) / 1000));
  return { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/**
 * The daily puzzle's row at the top of the departures board, the one purple thing on the home screen:
 * "ready", or (solved) a tick, its stars and the time to tomorrow's. No animation: the clock changes
 * once a minute.
 */
/** The daily puzzle's thin row on the home screen: "Ready", or (solved) its stars and the time to tomorrow's. */
function puzzleRowHtml() {
  const p = puzzleToday();
  if (!p) return '';
  const pr = save.dp.id === p.id ? save.dp : null;
  const stars = pr?.stars ? `<i class="dst">${[0, 1, 2].map((i) => (i < pr.stars ? icon.star : icon.starEmpty)).join('')}</i>` : '';
  if (!pr?.stars) return `<button class="hrow dp" data-go="dp" aria-label="${esc(`${t('dpTitle')} · ${t('dpReady')}`)}"><span class="hi">${icon.cal}</span><b>${esc(t('dpShort'))}</b><span class="hs ready">${esc(t('dpReady'))}</span>${icon.next}</button>`;
  const u = untilNext();
  return `<button class="hrow dp done" data-go="dp" aria-label="${esc(`${t('dpTitle')} · ${t('dpTomorrow')} ${pad2(u.h)}:${pad2(u.m)}`)}"><span class="hi">${icon.okc}</span><b>${esc(t('dpShort'))}</b>${stars}<span class="hs cd">${esc(t('dpTomorrow'))} <span class="fl">${pad2(u.h)}:${pad2(u.m)}</span></span>${icon.next}</button>`;
}

let clockTimer = 0;
/** Keeps the solved row's clock right: wakes once a minute, only while the home screen shows it. */
function puzzleClock(due = nextPuzzleAt()) {
  clearTimeout(clockTimer);
  if (!document.querySelector('#screen.home .hrow.dp')) return;
  clockTimer = window.setTimeout(() => {
    const row = document.querySelector('#screen.home .hrow.dp');
    if (!row || $('#screen').hidden) return;
    // A new puzzle is out: the home screen shows it (now, or when the pop-up on top closes).
    if (Date.now() >= due) {
      if (!$('#modal').childElementCount && !scene) return showHome();
      return puzzleClock(due);
    }
    const fl = row.querySelector('.fl');
    if (fl) {
      const u = untilNext();
      fl.textContent = `${pad2(u.h)}:${pad2(u.m)}`;
    }
    puzzleClock(due);
  }, 60_000 - (Date.now() % 60_000) + 50);
}

/**
 * The menus' attention cues (the daily gift's bob, the boarding flight's blink, the next postcard
 * piece) play a few times when a screen opens and again every CUE_EVERY ms (style.css gives each its
 * count): an endless CSS animation would keep the phone drawing the menu every frame. A round is
 * skipped while a pop-up is open or the app is away; the timer ends when a level starts.
 */
const CUES = '.round.bob svg, .pcbuy.can, .pcp.next';
const CUE_EVERY = 20_000;
let cueTimer = 0;
function replayCues() {
  clearTimeout(cueTimer);
  cueTimer = window.setTimeout(() => {
    const scr = $('#screen');
    if (scr.hidden) return;
    if (!openModals.length && !document.hidden) restartAnimations(scr.querySelectorAll(CUES));
    replayCues();
  }, CUE_EVERY);
}

/** Plays the elements' (finished) CSS animations from the start again. */
function restartAnimations(els: Iterable<Element>) {
  for (const el of els as Iterable<HTMLElement | SVGElement>) {
    el.style.animation = 'none';
    void el.getBoundingClientRect();
    el.style.animation = '';
  }
}

/** The same for a cue on the board under a pop-up (the fail card's red rings): again every CUE_EVERY ms while `alive()`. */
function replayWhile(els: () => Iterable<Element>, alive: () => boolean) {
  const tick = () => {
    if (!alive()) return;
    if (!document.hidden) restartAnimations(els());
    setTimeout(tick, CUE_EVERY);
  };
  setTimeout(tick, CUE_EVERY);
}

/** "3 days left", "5 h left", "12 min left". */
function leftText(ends: number) {
  const l = timeLeft(ends);
  return l.d > 0 ? t('daysLeft', { n: l.d }) : l.h > 0 ? t('hoursLeft', { n: l.h }) : t('minsLeft', { n: l.m });
}

/** Weekly challenge progress on this device, for this challenge (a new challenge starts afresh). */
function chalProgress(ch: Challenge) {
  if (!save.chal || save.chal.id !== ch.id) save.chal = { id: ch.id, stars: [], clean: [], bonus: false };
  return save.chal;
}
const chalDone = (ch: Challenge) => ch.levels.filter((_, i) => (save.chal?.id === ch.id ? save.chal.stars[i] ?? 0 : 0) > 0).length;

/**
 * The weekly challenge's thin row on the home screen, while one is running, for players who reached
 * the pack's opening level on the road (set per pack in the panel; 21 = the first stop done).
 */
function chalRowHtml() {
  const ch = currentChallenge();
  if (!ch || save.level < ch.from) return '';
  const done = chalDone(ch);
  const all = done === ch.levels.length;
  return `<button class="hrow chal ${all ? 'all' : ''}" data-go="chal"><span class="hi">${icon.flag}</span><b>${esc(ch.title || t('chal'))}</b><span class="hs">${all ? icon.check : ''}${esc(t('chalRow', { a: done, b: ch.levels.length, left: leftText(ch.ends) }))}</span>${icon.next}</button>`;
}

/**
 * What the panel wants the player to see, one at a time, on the home screen: a required update
 * (blocks the game), a suggested one (once per version), then the announcement (once per id).
 */
const popupsShown = new Set<string>();
/** 1.3.0: at most one pop-up of its own per app session on the home screen (a required update always shows). */
let homePopupDone = false;
function homePopups() {
  if (scene || $('#screen').className !== 'home' || $('#modal').childElementCount) return;
  const u = updateState();
  if (u.kind === 'force') return showUpdate(true, u.latest, u.url);
  // The starter pack's sheet: once, on the first return home after level 15 was won (its 24 hours start
  // here), whatever else showed this session; nothing else pops up after it this session. Not before the
  // store has told the price: the time must not start on a sheet that cannot sell.
  if (starterSheetNow() && priceOf(STARTER_PACK.id)) {
    homePopupDone = true;
    starterSheetShown();
    return showStarterSheet('sheet');
  }
  if (homePopupDone) return;
  const before = $('#modal').childElementCount;
  homePopupsPick(u);
  if ($('#modal').childElementCount > before) homePopupDone = true;
}
function homePopupsPick(u: ReturnType<typeof updateState>) {
  if (u.kind === 'suggest' && save.updateSeen !== u.latest && !popupsShown.has(`u${u.latest}`)) {
    popupsShown.add(`u${u.latest}`);
    return showUpdate(false, u.latest, u.url);
  }
  const gifts = pendingGifts();
  if (gifts.length) return showGifts(gifts);
  const n = currentNotice();
  if (n && !save.seenNotices.includes(n.id)) return showNotice(n);
  // A streak one missed day from breaking: the rescue sheet, once per app start that day (its
  // close button means "later"; the gift button opens it again).
  if (rescueOffered() && rescueAsked !== today()) {
    rescueAsked = today();
    return showRescue();
  }
}
let rescueAsked = -1;

/** "+1.500 coins, 2 Crane, 1 Dock": what a gift (or several) adds, for its tiles' toast. */
function giftList(g: GiftTotals) {
  return [
    g.coins ? t('coinPack', { n: num(g.coins) }) : '',
    g.crane ? `${g.crane} ${t('craneShort')}` : '',
    g.sorter ? `${g.sorter} ${t('sorterShort')}` : '',
    g.dock ? `${g.dock} ${t('giftDock')}` : '',
  ].filter(Boolean).join(', ');
}

/**
 * Gifts sent from the panel, full screen like a win. Several gifts page through one by one (1/3 and
 * arrows on the panel): "take" adds the one shown and moves to the next not taken, "take all" (only
 * while two or more are left) adds the rest at once. No close button: it closes when all are taken.
 */
function showGifts(list: Gift[]) {
  let i = 0;
  const got = new Set<number>();
  const sum: GiftTotals = { coins: 0, crane: 0, sorter: 0, dock: 0 };
  const many = list.length > 1;
  const m = modal(`<div class="cfall" aria-hidden="true"></div>
    <div class="hero"><div class="bicon big giftbox">${icon.gift}</div><div class="ribbon gold">${esc(t('giftTitle'))}</div><p data-sub></p></div>
    <div class="panel giftpanel"></div>`, false, undefined, 'moment', { cls: 'giftm' });
  celebrate(m.el.querySelector('.cfall') as HTMLElement);
  sfx.star(2);
  haptic.success();
  const panel = $('.giftpanel', m.el);
  const sub = $('[data-sub]', m.el);
  const tile = (ic: string, label: string) => `<div class="tile">${ic}${label}</div>`;
  const draw = () => {
    const g = list[i];
    const left = list.filter((x) => !got.has(x.id)).length;
    sub.textContent = many ? t('giftWaiting', { n: left }) : t('giftFrom');
    const tiles = [
      g.coins ? tile(icon.coin, `+${num(g.coins)}`) : '',
      g.crane ? tile(icon.crane, `<span>${esc(t('craneShort'))} ×${g.crane}</span>`) : '',
      g.sorter ? tile(icon.sorter, `<span>${esc(t('sorterShort'))} ×${g.sorter}</span>`) : '',
      g.dock ? tile(icon.dock, `<span>${esc(t('giftDock'))} ×${g.dock}</span>`) : '',
    ].join('');
    const nav = (dir: -1 | 1) => `<button class="gnav" data-a="${dir < 0 ? 'prev' : 'next'}" aria-label="${esc(t(dir < 0 ? 'giftPrev' : 'giftNext'))}" ${(dir < 0 ? i === 0 : i === list.length - 1) ? 'disabled' : ''}>${dir < 0 ? icon.back : icon.next}</button>`;
    panel.innerHTML = `${many ? `<div class="ghead"><b>${esc(t('giftN', { n: i + 1 }))}</b><div class="gpager">${nav(-1)}<span>${i + 1}/${list.length}</span>${nav(1)}</div></div>` : ''}
      <div class="tiles gtiles">${tiles}</div>
      ${g.note ? `<div class="gnote"><span>“${esc(g.note)}”</span><small>${esc(t('giftTeam'))}</small></div>` : ''}
      ${many ? `<div class="gdots" aria-hidden="true">${list.map((x, k) => `<i class="${k === i ? 'on' : got.has(x.id) ? 'got' : ''}"></i>`).join('')}</div>` : ''}
      ${got.has(g.id) ? `<button class="btn light" disabled>${icon.check}${esc(t('giftTaken'))}</button>` : `<button class="btn green" data-a="take">${esc(t('claim'))}</button>`}
      ${many && left > 1 ? `<button class="btn light" data-a="all">${esc(t('giftAll', { n: left }))}</button>` : ''}`;
  };
  const add = (ids: number[]) => {
    const s = takeGifts(ids);
    for (const k of Object.keys(sum) as (keyof GiftTotals)[]) sum[k] += s[k];
    ids.forEach((id) => got.add(id));
    track('gift', { n: ids.length, coins: s.coins, crane: s.crane, sorter: s.sorter, dock: s.dock });
    sfx.coin();
    haptic.success();
  };
  const finish = () => {
    m.close();
    toast(t('giftDone', { list: giftList(sum) }), 'ok');
    // Anything that came in meanwhile (another gift, an announcement) shows next.
    setTimeout(homePopups, 400);
  };
  m.on('prev', () => { if (i > 0) { i--; draw(); } });
  m.on('next', () => { if (i < list.length - 1) { i++; draw(); } });
  m.on('take', () => {
    add([list[i].id]);
    if (got.size === list.length) return finish();
    // On to the next one not taken (after this one, else from the start).
    const next = [...list.keys()].find((k) => k > i && !got.has(list[k].id)) ?? [...list.keys()].find((k) => !got.has(list[k].id))!;
    i = next;
    draw();
  });
  m.on('all', () => {
    add(list.filter((x) => !got.has(x.id)).map((x) => x.id));
    finish();
  });
  draw();
}

/** Opens the App Store page (the system opens App Store links in the App Store app). */
function openStore(url: string) {
  if (IS_NATIVE) window.open(url, '_blank');
  else window.open(url, '_blank', 'noopener');
}

function showUpdate(force: boolean, latest: string, url: string) {
  const m = modal(`<div class="bicon big">${icon.arrow}</div><h2>${esc(t('updateTitle'))}</h2>
    <p>${esc(force ? t('updateForceDesc') : t('updateSuggestDesc', { v: latest }))}</p>
    <button class="btn green" data-a="go">${esc(t('updateBtn'))}</button>
    ${force ? '' : `<button class="link" data-a="later">${esc(t('later'))}</button>`}`, !force, () => {
    if (force) return;
    save.updateSeen = latest;
    commit();
    // Then whatever else is waiting (the announcement).
    setTimeout(homePopups, 300);
  }, '', { x: false, cls: `update ${force ? 'force' : ''}` });
  m.on('go', () => {
    openStore(url);
    if (!force) m.close();
  });
  m.on('later', () => m.close());
}

function showNotice(n: NonNullable<ReturnType<typeof currentNotice>>) {
  save.seenNotices = [...save.seenNotices.filter((x) => x !== n.id).slice(-30), n.id];
  commit();
  track('notice', { id: n.id, act: 'show' });
  const m = modal(`${n.title ? `<h2>${esc(n.title)}</h2>` : ''}${n.body ? `<p class="notice-body">${esc(n.body)}</p>` : ''}
    <button class="btn green" data-a="ok">${esc(n.button || t('okBtn'))}</button>`, true, undefined, '', { cls: 'notice' });
  m.on('ok', () => {
    track('notice', { id: n.id, act: 'tap' });
    m.close();
    if (n.url) void openUrl(n.url);
  });
}

// ---------------------------------------------------------------- bags (1.3.0)

/**
 * One bag, the same everywhere (shelf, detail, piece, big departure, finished): the label on top (in
 * its stop's colour once earned, a dashed outline with the stop's code before), the postcard under it,
 * never overlapping. A closed bag (past the next stop) has no name and no picture.
 */
function bagHtml(stop: number, size: 'shelf' | 'big' | 'bhero' = 'shelf', opts: { pop?: number; dropTag?: boolean } = {}) {
  const b = bagState(stop, save);
  if (!b.open) return `<div class="bag ${size} closed" aria-hidden="true"><i class="bag-handle"></i><div class="bag-body"><span class="bag-q">?</span></div></div>`;
  const stars = Array.from({ length: b.len }, (_, i) => bestStars(b.first + i)).reduce((a, x) => a + x, 0);
  const name = cityName(stop).toLocaleUpperCase(LANG);
  const tag = b.label || opts.dropTag
    ? `<div class="bag-tag on ${opts.dropTag ? 'drop' : ''}" style="--tc:${tagColor(stop)}"><i class="eye"></i><b>${esc(stopCode(stop))}</b><small>${esc(name)}</small><em>${esc(t('level', { n: `${b.first}–${b.last}` }))} · ${icon.star}${stars}</em></div>`
    : `<div class="bag-tag ghost"><i class="eye"></i><b>${esc(stopCode(stop))}</b><small>${b.done}/${b.len}</small></div>`;
  return `<div class="bag ${size} ${b.complete ? 'complete' : ''}"><i class="bag-handle"></i><div class="bag-body"><i class="bag-strap l"></i><i class="bag-strap r"></i>${tag}
    <div class="bag-card"><span class="pcframe">${postcardSvg(stop, b.pieces, { title: b.cardDone, pop: opts.pop ?? -1, glow: canBuild(stop, save, cardsLimit()) })}</span></div></div></div>`;
}

/**
 * Bags tab (in place of Postcards): a shelf of every stop's bag. Passed, current and next stops are
 * open; a few closed ones follow, nameless.
 */
function showBags() {
  leaveGame();
  trackScreen('bags');
  const cur = currentStop(save);
  const scr = $('#screen');
  scr.hidden = false;
  scr.className = 'bags';
  const cards = Array.from({ length: cur + 2 + 4 }, (_, c) => {
    const b = bagState(c, save);
    if (!b.open) return `<div class="bagcard closed">${bagHtml(c)}<b>???</b><small>${esc(t('bagClosed'))}</small></div>`;
    const segs = Array.from({ length: PIECES_PER_CITY }, (_, i) => `<i class="${i < b.pieces ? 'on' : ''}"></i>`).join('');
    const status = b.complete ? `<small class="ok">${icon.check}${esc(t('bagDoneShort'))}</small>`
      : b.pieces === 0 && !b.label && c > cur - 1 && c !== cur ? `<small>${esc(t('bagCardOpen'))}</small>`
        : `<small class="segrow"><span class="segs">${segs}</span>${b.pieces}/${PIECES_PER_CITY}</small>`;
    return `<button class="bagcard ${b.complete ? 'done' : ''} ${canBuild(c, save, cardsLimit()) ? 'can' : ''}" data-bag="${c}">${bagHtml(c)}<b>${esc(cityName(c))}</b>${status}</button>`;
  }).join('');
  scr.innerHTML = `
    <div class="topbar"><h1 class="scr-title">${esc(t('bags'))}</h1><span class="sp"></span><span class="pill stars">${icon.star}<b>${save.stars}</b></span><div data-slot="coins"></div></div>
    <div class="bags-scroll"><p class="bagshint">${esc(t('bagsHint'))}</p><div class="bagshelf">${cards}</div></div>
    ${tabbar('cards')}`;
  renderTopBars();
  bindPills(scr);
  requestAnimationFrame(() => fitText(scr, '.scr-title', { min: 0.6, wrap: false }));
  scr.onclick = (e) => {
    if (onTab(e)) return;
    const c = (e.target as HTMLElement).closest('[data-bag]') as HTMLElement | null;
    if (c) showBag(Number(c.dataset.bag));
  };
  replayCues();
  // A bag finished elsewhere and not paid yet (a label earned on the way) is handed over here.
  const due = unpaidBags(save)[0];
  if (due !== undefined) setTimeout(() => bagDone(due), 300);
}

/**
 * One bag, big (the layout of 1.2's postcard screen): the bag, the next piece and its yellow button,
 * then the label's progress and the bag's reward. A card finished before its label says when the bag
 * finishes ("PARİS'İ BİTİRİNCE TAMAMLANIR").
 */
function showBag(stop: number, pop = -1) {
  const b = bagState(stop, save);
  if (!b.open) return;
  leaveGame();
  trackScreen('bag');
  if (b.complete && !b.paid) setTimeout(() => bagDone(stop), 400);
  const scr = $('#screen');
  scr.hidden = false;
  scr.className = 'bags bagdetail';
  const published = stop < cardsLimit();
  const cost = pieceCost(stop, b.pieces);
  const can = canBuild(stop, save, cardsLimit());
  const segs = Array.from({ length: PIECES_PER_CITY }, (_, i) => `<i class="${i < b.pieces ? 'on' : ''}"></i>`).join('');
  const canShare = typeof navigator.share === 'function';
  const city = cityName(stop);
  const action = b.complete
    ? `<div class="bd-head"><div><small>${esc(t('postcardLbl'))}</small><b class="ok">${esc(t('bagDoneShort'))}</b></div><span class="segs big">${segs}</span></div>
       ${canShare ? `<button class="btn light" data-a="share">${icon.share}${esc(t('share'))}</button>` : ''}`
    : b.cardDone
      ? `<div class="bd-head"><div><small>${esc(t('postcardLbl'))}</small><b class="ok">${esc(t('cardDoneTitle'))}</b></div><span class="segs big">${segs}</span></div>
         <div class="btn ghostwait" role="status">${esc(t('bagWaiting', { city }).toLocaleUpperCase(LANG))}</div>
         <p class="hint">${esc(t('bagWaitSub', { city, a: b.done, b: b.len }))}</p>`
      : `<div class="bd-head"><div><small>${esc(t('nextPiece'))} · ${b.pieces + 1}/${PIECES_PER_CITY}</small><b>${esc(pieceName(PIECES[b.pieces]).toLocaleUpperCase(LANG))}</b></div><span class="segs big">${segs}</span></div>
         <button class="btn green" data-a="build" ${can ? '' : 'disabled'}>${!published ? esc(t('cardsSoon')) : can ? `${esc(t('openPiece'))} · ${icon.star}${cost}` : esc(t('needStars', { n: cost - save.stars }))}</button>
         <p class="hint">${esc(t('starsHint'))}.</p>`;
  scr.innerHTML = `
    <div class="topbar"><button class="round" data-a="back" aria-label="${esc(t('bags'))}">${icon.back}</button><h1 class="scr-title">${esc(city.toLocaleUpperCase(LANG))}</h1><span class="pill stars">${icon.star}<b>${save.stars}</b></span><span class="sp"></span><div data-slot="coins"></div></div>
    <div class="bags-scroll">
      <div class="bd-stage">${bagHtml(stop, 'big', { pop })}</div>
      <section class="bd-info" aria-live="polite">${action}
        <div class="bd-rows"><div><span>${esc(t('bagLabel'))}</span><b>${b.label ? icon.check : esc(t('bagLabelLv', { a: b.done, b: b.len }))}</b></div>
        <div><span>${esc(t('bagRewardLbl'))}</span><b class="coin">${icon.coin}+${num(bagReward())}</b></div></div>
      </section>
    </div>
    ${tabbar('cards')}`;
  renderTopBars();
  bindPills(scr);
  requestAnimationFrame(() => {
    fitText(scr, '.scr-title', { min: 0.6, wrap: false, floor: 0.38 }); // ja "イスタンブール" beside back, stars and coins at 320 px
    fitText(scr, '.bd-head b', { min: 0.7 }); // ДОСТОПРИМЕЧАТЕЛЬНОСТЬ: smaller, never cut mid-word
  });
  scr.onclick = async (e) => {
    if (onTab(e)) return;
    const el = e.target as HTMLElement;
    if (el.closest('[data-a="back"]')) return showBags();
    if (el.closest('[data-a="build"]')) return buildPiece(stop, 'bag');
    const sh = el.closest('[data-a="share"]') as HTMLButtonElement | null;
    if (sh) {
      sh.disabled = true;
      await shareCard(stop);
      sh.disabled = false;
    }
  };
}

/** Builds the next piece of a stop's card with stars; the piece pops on the card (home or bag screen). */
function buildPiece(stop: number, from: 'home' | 'bag') {
  if (!canBuild(stop, save, cardsLimit())) return;
  const b = bagState(stop, save);
  const cost = pieceCost(stop, b.pieces);
  save.stars -= cost;
  while (save.cards.length <= stop) save.cards.push(0);
  save.cards[stop] = b.pieces + 1;
  save.built++;
  const finished = save.cards[stop] >= PIECES_PER_CITY;
  if (finished) {
    while (save.cardDates.length <= stop) save.cardDates.push('');
    save.cardDates[stop] = new Date().toISOString().slice(0, 10);
  }
  commit();
  track('build', { step: save.built, cost, lv: save.level, city: stop, piece: b.pieces, done: finished });
  sfx.build();
  haptic.success();
  if (from === 'home') {
    const box = document.querySelector('#screen.home .hcard');
    if (box) {
      box.innerHTML = homeCardHtml(stop, b.pieces);
      fitText(box, '.hpcfoot b', { min: 0.6, wrap: false });
    }
    // The top bar's stars are the ones to spend: show what is left.
    document.querySelectorAll('#screen.home .topbar > .pill:first-child b').forEach((el) => (el.textContent = String(save.stars)));
  } else showBag(stop, b.pieces);
  // "−7 ★" rises from the card.
  const card = document.querySelector('#screen .pcframe');
  if (card) {
    const f = document.createElement('span');
    f.className = 'starfly';
    f.innerHTML = `−${cost} ${icon.star}`;
    card.appendChild(f);
    setTimeout(() => f.remove(), 1100);
  }
  if (bagState(stop, save).complete && !save.bagsPaid.includes(stop)) setTimeout(() => bagDone(stop), 900);
}

/**
 * A bag finished (label and card): full screen, like a finished card in 1.2. Only coins (panel
 * `bagReward`); an ad doubles them. Paid once per bag.
 */
function bagDone(stop: number) {
  if (save.bagsPaid.includes(stop) || !bagState(stop, save).complete || $('#modal').childElementCount) return;
  const c = bagReward();
  save.bagsPaid = [...save.bagsPaid, stop];
  addCoins(c);
  commit();
  track('bag', { city: stop, coins: c });
  const m = modal(`<div class="cfall" aria-hidden="true"></div>
    <div class="hero bagm"><small class="bm-lbl">${esc(t('bagDoneTitle'))}</small><div class="ribbon gold">${esc(cityName(stop).toLocaleUpperCase(LANG))}</div>
      ${bagHtml(stop, 'bhero')}
      <div class="bm-coins">${icon.coin}<b data-count>+${num(c)}</b></div></div>
    <div class="panel bare">
      <button class="btn green" data-a="ok">${esc(t('claim'))}</button>
      ${c && rewardedAvailable() ? `<button class="btn light" data-a="double">${icon.ad}${esc(t('doubleShort'))}</button>` : ''}
    </div>`, false, () => {
    const scr = $('#screen');
    if (scr.className.startsWith('bags')) scr.className.includes('bagdetail') ? showBag(stop) : showBags();
  }, 'moment', { cls: 'bagdonem' });
  celebrate(m.el.querySelector('.cfall') as HTMLElement);
  sfx.star(2);
  haptic.success();
  m.on('ok', () => m.close());
  m.on('double', async (btn) => {
    btn.disabled = true;
    const ok = await showRewarded('double', save.level);
    track('ad_reward', { place: 'bag', ok, lv: save.level });
    if (!ok) {
      btn.disabled = false;
      return toast(t('adUnavailable'));
    }
    addCoins(c);
    $('[data-count]', m.el).textContent = `+${num(c * 2)}`;
    sfx.coin();
    btn.remove();
    save.lastAdAt = Date.now();
    commit();
  });
}

/** Shares a finished bag's postcard as a picture where the device allows it, else as text. */
async function shareCard(c: number) {
  const text = t('shareText', { city: cityLabel(c) });
  try {
    const svg = postcardSvg(c, PIECES_PER_CITY);
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" '));
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = 1000;
    cv.height = 640;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#F4F1E8';
    g.fillRect(0, 0, 1000, 640);
    g.drawImage(img, 20, 20, 960, 600);
    const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png'));
    const file = blob ? new File([blob], `tug-and-tag-${c + 1}.png`, { type: 'image/png' }) : null;
    if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text });
    else await navigator.share({ text });
    track('share', { city: c });
  } catch {
    // Cancelled by the player, or sharing not allowed here: nothing to do.
  }
}

// ---------------------------------------------------------------- levels (1.3.0, V2)

/** Stops opened or closed on the Levels screen this session (by default only the current one is open). */
const stopOpen = new Map<number, boolean>();

/** A smooth path through the points (Catmull-Rom as cubic Béziers), for the road between the levels. */
function roadPath(pts: { x: number; y: number }[]) {
  if (pts.length < 2) return '';
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    d += `C${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6} ${p2.x} ${p2.y}`;
  }
  return d;
}

/**
 * Levels (V2): one road. Each stop is a rounded panel (code, name, levels passed, stars, its label once
 * earned); under an open one its levels sit on a winding road with their stars, the big departure at
 * the end. The current stop opens by itself, passed ones are closed; the next stop shows locked and
 * nothing past it. A level opens its sheet.
 */
function showLevels(focus = save.level) {
  leaveGame();
  trackScreen('levels');
  const top = save.level;
  const cur = cityOf(top);
  const W0 = 358;
  const section = (c: number) => {
    const b = bagState(c, save);
    const got = Array.from({ length: b.len }, (_, i) => bestStars(b.first + i)).reduce((a, x) => a + x, 0);
    const code = stopCode(c);
    if (c > cur) {
      return `<section class="lvstop locked"><button class="sthead" data-stop="${c}" aria-disabled="true"><span class="st-l"><small>${esc(code)} · ${esc(t('stopNext').toLocaleUpperCase(LANG))}</small><b>${esc(cityName(c).toLocaleUpperCase(LANG))}</b><span class="st-sub">${esc(t('stopUnlock', { city: cityName(cur) }))}</span></span><span class="st-ic">${icon.lock}</span></button></section>
        <p class="lvhint">${esc(t('laterStops', { city: cityName(c) }))}</p>`;
    }
    const open = stopOpen.get(c) ?? c === cur;
    const head = `<button class="sthead ${b.label ? 'done' : ''}" data-stop="${c}" aria-expanded="${open}"><span class="st-l"><small>${b.label ? `${icon.check}${esc(code)} · ${esc(t('stopDone').toLocaleUpperCase(LANG))}` : `${esc(code)} · ${b.first}–${b.last}`}</small><b>${esc(cityName(c).toLocaleUpperCase(LANG))}</b><span class="st-sub">${b.done}/${b.len} <span class="stg">${icon.star}${got}${b.label ? `/${b.len * 3}` : ''}</span></span></span>
      ${b.label ? `<span class="minitag" style="--tc:${tagColor(c)}"><b>${esc(code)}</b></span>` : ''}<span class="st-ic chev">${icon.next}</span></button>`;
    if (!open) return `<section class="lvstop closed">${head}</section>`;
    // The road: nodes 84 p apart down a gentle wave; the big departure a little further. Heights are in
    // --p units so the spacing grows with the nodes on tablets (B-9); the width follows the column.
    const nums = Array.from({ length: b.len }, (_, i) => b.first + i);
    // A level with a ZOR / ÇOK ZOR tag above it gets a little more room, so the tag clears the stars above.
    let y = 50 - 84;
    const pts = nums.map((n, i) => {
      const tier = tierOf(n);
      y += 84 + (n === b.last ? 30 : tier === 'hard' || tier === 'super' ? 14 : 0);
      return { x: Math.round(W0 / 2 + Math.sin(i * 0.85) * 92), y };
    });
    const h = pts[pts.length - 1].y + 120;
    const doneTo = pts[Math.min(pts.length - 1, Math.max(0, top - b.first))];
    const passed = pts.filter((_, i) => b.first + i <= top);
    const nodes = nums.map((n, i) => {
      const p = pts[i];
      const locked = n > top || !canPlay(n);
      const st = bestStars(n);
      const tier = tierOf(n);
      const fin = n === b.last;
      const cls = ['node', fin ? 'big' : '', locked ? 'locked' : n === top ? 'current' : 'done'].join(' ');
      const stars = locked || n === top ? '' : `<span class="nst">${[0, 1, 2].map((k) => `<i class="${k < st ? 'on' : ''}">${icon.star}</i>`).join('')}</span>`;
      const tag = fin ? `<span class="ntag fin"><b>${esc(t('finaleLevel').toLocaleUpperCase(LANG))}</b><small>${esc(t('finaleOf', { city: cityName(c) }))}</small></span>`
        : n === top ? `<span class="ntag now ${p.x > W0 / 2 ? 'l' : 'r'}">${esc(t('nodeNext').toLocaleUpperCase(LANG))}</span>`
          : tier === 'hard' || tier === 'super' ? `<span class="ntag ${tier}">${esc(t(tier).toLocaleUpperCase(LANG))}</span>` : '';
      return `<button class="${cls}" data-lv="${n}" style="left:${(p.x / W0) * 100}%;top:calc(${p.y} * var(--p))" aria-label="${esc(t('level', { n }))}"><b>${n}</b>${stars}${tag}</button>`;
    }).join('');
    const road = roadPath(pts);
    const done = roadPath(passed.length > 1 ? passed : [pts[0], doneTo]);
    return `<section class="lvstop open">${head}
      <div class="road" style="height:calc(${h} * var(--p))"><svg viewBox="0 0 ${W0} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${road}" class="rd"/><path d="${road}" class="rdl"/>${passed.length > 1 ? `<path d="${done}" class="rdd"/>` : ''}</svg>${nodes}</div></section>`;
  };
  const cities = Array.from({ length: cur + 2 }, (_, c) => section(c)).join('');
  const scr = $('#screen');
  scr.hidden = false;
  scr.className = 'levels';
  scr.innerHTML = `
    <div class="topbar"><h1 class="scr-title">${esc(t('levels'))}</h1><span class="sp"></span><span class="pill stars">${icon.star}<b>${save.stars}</b></span><div data-slot="coins"></div></div>
    <div class="lvscroll">${cities}</div>
    ${tabbar('levels')}`;
  renderTopBars();
  bindPills(scr);
  requestAnimationFrame(() => fitText(scr, '.scr-title', { min: 0.6, wrap: false })); // B-15: "المستو…"
  scr.onclick = (e) => {
    if (onTab(e)) return;
    const el = e.target as HTMLElement;
    const hd = el.closest('[data-stop]') as HTMLElement | null;
    if (hd) {
      const c = Number(hd.dataset.stop);
      if (c > cur) {
        haptic.light();
        hd.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 240 });
        return;
      }
      stopOpen.set(c, !(stopOpen.get(c) ?? c === cur));
      const y = hd.getBoundingClientRect().top;
      showLevels(-1);
      // Keep the tapped panel where it was on screen.
      const again = document.querySelector<HTMLElement>(`#screen [data-stop="${c}"]`);
      const sc = document.querySelector<HTMLElement>('#screen .lvscroll');
      if (again && sc) sc.scrollTop += again.getBoundingClientRect().top - y;
      return;
    }
    const b = el.closest('[data-lv]') as HTMLElement | null;
    if (!b) return;
    const n = Number(b.dataset.lv);
    if (!canPlay(n)) {
      haptic.light();
      b.animate([{ translate: '0' }, { translate: '-5px' }, { translate: '5px' }, { translate: '0' }], { duration: 220 });
      return toast(n > openLimit() ? t('comingSoon') : t('levelLocked', { n: n - 1 }));
    }
    levelSheet(n);
  };
  if (focus < 0) return;
  const target = scr.querySelector(`[data-lv="${Math.min(focus, top)}"]`);
  requestAnimationFrame(() => target?.scrollIntoView({ block: 'center' }));
}

/** A level's sheet (from the Levels screen): its number, where it flies, its best stars, the 3-star tip and Play. */
function levelSheet(n: number) {
  const st = bestStars(n);
  const tier = tierOf(n);
  const tag = isFinale(n) ? `<em class="tg gold">${esc(t('finaleLevel'))}</em>` : tier === 'hard' || tier === 'super' ? `<em class="tg ${tier}">${esc(t(tier))}</em>` : '';
  const m = modal(`<h2>${esc(t('level', { n }))}</h2>
    <p class="ls-dest">${esc(destOf(n))} · <span class="lsst">${[0, 1, 2].map((k) => (k < st ? icon.star : icon.starEmpty)).join('')}</span>${tag}</p>
    <p class="ls-tip">${esc(t('starsTip'))}${st ? ` ${esc(t('replayNoReward'))}.` : ''}</p>
    <button class="btn green" data-a="play">${icon.play}${esc(t('play'))}</button>`, true, undefined, 'sheet', { cls: 'lvsheet' });
  m.on('play', () => {
    m.close();
    startLevel(n);
  });
}

// ---------------------------------------------------------------- level

/**
 * Starts level n of the path, or (opts.chal) level k of the weekly challenge: that one is built
 * from the challenge's own data, pays its own rewards and never moves the path forward.
 * opts.tryItem plays this one attempt with an item from the shop the player does not own yet.
 */
async function startLevel(n: number, opts: { chal?: { ch: Challenge; k: number }; tryItem?: string; dp?: Puzzle } = {}) {
  let level: LevelDef;
  if (opts.dp) {
    // The daily puzzle: the panel's level, with the level number the panel chose for that day.
    n = opts.dp.n;
    level = unpack(n, opts.dp.level);
  } else if (opts.chal) {
    const { ch, k } = opts.chal;
    n = ch.base + k;
    level = unpack(n, ch.levels[k - 1]);
  } else {
    if (!canPlay(n)) return;
    try {
      level = await getLevel(n);
    } catch (e) {
      // Levels past the first 100 come from the server: without a connection and a kept copy, wait.
      if (e instanceof LevelUnavailable) return toast(t('needNet'));
      throw e;
    }
  }
  trackScreen('game');
  // A challenge level counts as the player's own path level for ad pacing (as maybeInterstitial does).
  // Ads load once the level has opened and the player has tapped (see adsHoldForLevel): loading one
  // starts the ad SDK's own web views, which on a phone held the opening for a moment.
  adsHoldForLevel();
  warmAds(opts.chal || opts.dp ? save.level : n);
  current = level;
  chalPlay = opts.chal ?? null;
  dpPlay = opts.dp ?? null;
  endTry();
  tryItem = opts.tryItem ?? null;
  attempt = freshAttempt();
  introHere = new Set();
  openShown.clear();
  if (dpPlay) {
    puzzleStart(dpPlay);
  } else if (chalPlay) {
    track('chal', { cid: chalPlay.ch.id, k: chalPlay.k, act: 'start', tier: level.tier });
  } else {
    if (save.tryLevel !== n) {
      save.tryLevel = n;
      save.tries = 0;
    }
    save.tries++;
    commit();
    track('level_start', { lv: n, tier: level.tier, try: save.tries, streak: save.lossStreak, best: bestStars(n), lvv: levelVersion(n) });
  }
  const chal = chalPlay;
  const dp = dpPlay;
  const shownNo = chal ? chal.k : n;
  craneActive = false;
  $('#screen').hidden = true;
  closeModal();
  const hud = $('#hud');
  hud.hidden = false;
  const finale = !chal && !dp && isFinale(n);
  const tierCls = dp ? 'dp' : [finale ? 'finale' : level.tier === 'hard' || level.tier === 'super' ? level.tier : '', chal ? 'chal' : ''].join(' ').trim();
  const tierName = finale ? t('finaleLevel') : level.tier === 'hard' ? t('hard') : level.tier === 'super' ? t('super') : '';
  hud.innerHTML = `
    <div class="topbar"><button class="round" data-act="quit" aria-label="${esc(t('home'))}">${icon.back}</button>
    <div class="flt ${tierCls}">${dp ? dateBadge(dp) : `<span class="no" aria-label="${esc((chal ? `${t('chal')} · ${t('chalLevelN', { k: shownNo })}` : t('level', { n })) + (tierName ? ` · ${tierName}` : ''))}">${shownNo}</span>`}
      <span class="body"><span class="line"><span class="dest"></span><span class="left"></span></span><span class="line2"><span class="fsegs"></span><span class="nx" aria-hidden="true"></span></span></span></div>
    <div data-slot="coins"></div></div>
    <div id="cranebar" hidden><span>${t('craneMode')}</span><button class="ghost" data-act="cancelCrane">${t('cancel')}</button></div>`;
  bindPills(hud);
  hud.onclick = (e) => {
    const act = ((e.target as HTMLElement).closest('[data-act]') as HTMLElement | null)?.dataset.act;
    if (act === 'quit') confirmQuit();
    if (act === 'cancelCrane') setCrane(false);
  };
  $('#boosters').hidden = false;
  const hooks: SceneHooks = {
    onWin: () => void onWin(),
    onFail: () => showFail(),
    onProgress: () => {},
    onBoard: (info) => renderFlight(info),
    onCraneDone: () => {
      if (attempt.help.crane > 0) attempt.help.crane--;
      else save.boosters.crane = Math.max(0, save.boosters.crane - 1);
      attempt.boosters++;
      attempt.used.crane++;
      track('booster', { lv: statLv(), id: 'crane', src: craneSrc });
      commit();
      setCrane(false, true);
    },
    toast: (m) => toast(t(m), true),
    onLocked: (left) => toast(t('locked', { n: left }), true),
    onCombo: () => {},
    onFirstTap: () => {
      coach.tapped();
      adsRelease();
    },
    // Tapping a cart means the player is playing again: the open tip bubble closes.
    onCartTap: () => tips.dismiss(),
    // The first time a barrier lifts, a lock opens, a colour is revealed, fog clears, gates switch
    // or a turntable turns: say what just happened, on the spot, once.
    onOpen: (kind, box, cartId) => {
      const feature: Feature = kind === 'reveal' ? 'hidden' : kind;
      if (current?.id !== n || !introHere.has(feature)) return;
      if (openShown.has(kind)) return;
      openShown.add(kind);
      const T = { barrier: ['openBarrier', 'openBarrierDesc'], lock: ['openLock', 'openLockDesc'], reveal: ['openReveal', 'openRevealDesc'], fog: ['openCover', 'openCoverDesc'], gate: ['openGate', 'openGateDesc'], spin: ['openSpin', 'openSpinDesc'] } as const;
      tips.now(() => box, t(T[kind][0]), t(T[kind][1]), `open-${kind}`, cartId);
    },
    onTutorial: (what, cartId) => {
      if (what === 'depart') tips.departed(cartId);
      if (n !== 1 || chal || dp) return;
      if (what === 'board') coach.step(2);
      else coach.step(3);
    },
  };
  $('#game').style.visibility = '';
  boardFrozen = false;
  boardPaused = false;
  game.loop.wake();
  game.scene.stop('game');
  setSymbols(save.colorBlind);
  const look = outfitFor(tryItem && lookKind(tryItem) ? tryItem : null);
  game.scene.start('game', { level, hooks, city: chal || dp ? 0 : cityOf(n), look, trail: (tried('trail') as TrailId | null) ?? trailInUse(), tap: (tried('tap') as TapId | null) ?? tapInUse(), ...(chal || dp ? { finale: false, teach: false } : {}) });
  scene = game.scene.getScene('game') as GameScene;
  if (import.meta.env.DEV) (window as unknown as { __scene: GameScene }).__scene = scene;
  // The scene object is reused from level to level and its own events outlive a restart: drop the
  // previous level's handlers first, or each one would run once more per level played.
  scene.events.removeAllListeners('lockedDock');
  scene.events.removeAllListeners('unstick');
  scene.events.on('lockedDock', () => useBooster('dock'));
  scene.events.on('unstick', () => toast(t('unstick'), true));
  renderBoosters();
  // Dialogs first (tier splash, help pack); then tips on the board for anything new.
  const queue: (() => Promise<void>)[] = [];
  coach.reset();
  tips.reset();
  const sc = scene;
  // Tips for what this level introduces, and only for that: a feature is explained in the first
  // level that has it (worked out from the level data, see core/features.ts), never anywhere else.
  // Two new things in one level show one after the other.
  // Challenge levels teach nothing new (they come after the path's lessons) and unlock nothing.
  const fresh = chal || dp ? new Set<Feature>() : await introducedIn(n, level, getLevel);
  if (scene !== sc) return;
  introHere = fresh;
  const TIPS: [Feature, Parameters<GameScene['featureBox']>[0], string, string][] = [
    ['arrows', 'cart', 'tutorialArrow', 'tutorial1'], ['mini', 'mini', 'newMini', 'newMiniDesc'], ['van', 'van', 'newVan', 'newVanDesc'],
    ['diag', 'diag', 'newDiag', 'newDiagDesc'], ['hidden', 'hidden', 'newHidden', 'newHiddenDesc'], ['barrier', 'barrier', 'newBarrier', 'newBarrierDesc'],
    ['long', 'long', 'newLong', 'newLongDesc'], ['train', 'train', 'newTrain', 'newTrainDesc'], ['lock', 'lock', 'newLock', 'newLockDesc'],
    ['spin', 'spin', 'newSpin', 'newSpinDesc'], ['fog', 'fog', 'newCover', 'newCoverDesc'], ['gate', 'gate', 'newGate', 'newGateDesc'],
  ];
  for (const [f, kind, title, desc] of TIPS) {
    // Level 1 has its own coach, which already teaches the headlights.
    if (fresh.has(f) && !(n === 1 && f === 'arrows')) tips.add(() => sc.featureBox(kind), t(title as 'newMini'), t(desc as 'newMiniDesc'), f);
  }
  // The three bags next in line (in the flight panel): in the first level that shows them. Last,
  // after the level's other new things.
  if (fresh.has('queue') && n > 1) {
    tips.add(() => {
      // One box around the bag count and the three bags after it, so the ring frames them both.
      const parts = [...document.querySelectorAll('#hud .flt .left, #hud .flt .nx svg')];
      if (parts.length < 2) return null;
      const bs = parts.map(boxOf);
      const x0 = Math.min(...bs.map((q) => q.x)), y0 = Math.min(...bs.map((q) => q.y));
      const x1 = Math.max(...bs.map((q) => q.x + q.w)), y1 = Math.max(...bs.map((q) => q.y + q.h));
      return { x: x0 - 4, y: y0 - 4, w: x1 - x0 + 8, h: y1 - y0 + 8 };
    }, t('newQueue'), t('newQueueDesc'), 'queue');
  }
  // A newly unlocked booster: point at its button (one free use comes with it).
  for (const id of chal || dp ? [] : unlockFor(n)) {
    const b = BOOSTERS.find((x) => x.id === id)!;
    tips.add(() => {
      if (id === 'dock') return sc.plusBox();
      const el = boosterEl(id);
      return el ? boxOf(el) : null;
    }, b.name(), `${b.desc()} ${t('free1')}`, `booster-${id}`);
  }
  const pack = chal || dp ? null : helpPackFor(n);
  commit();
  if (pack) queue.unshift(() => helpStrip(pack));
  if (trialDone) {
    const done = trialDone;
    trialDone = null;
    queue.unshift(() => showTrialOver(done));
  }
  if (tryItem) {
    const id = tryItem;
    queue.push(async () => (discover().tryIt ? banner(itemName(id), t('tryBadge')) : banner(t('trying', { name: itemName(id) }))));
  }
  if (finale) queue.unshift(() => tierSplash('finale'));
  else if (!dp && (level.tier === 'hard' || level.tier === 'super')) queue.unshift(() => tierSplash(level.tier as 'hard' | 'super'));
  for (const q of queue) await q();
  if (scene !== sc) return;
  // The level 1 coach only on the path: a challenge or the daily puzzle may use level 1's number too.
  if (n === 1 && !chal && !dp) setTimeout(() => scene === sc && coach.step(1), 400);
  else setTimeout(() => scene === sc && tips.start(), 400);
}

/** The flight panel in the HUD: destination, bags still to load, a few bags further down the queue, and a bar per flight. */
let lastBoard: BoardInfo | null = null;
function renderFlight(info: BoardInfo) {
  lastBoard = info;
  const f = document.querySelector('#hud .flt');
  if (!f) return;
  const dest = $('.dest', f);
  // The flight's arrow points the reading way: ← in right-to-left languages.
  const destText = dpPlay ? t('dpTitle') : `${LANG === 'ar' ? '←' : '→'} ${info.dest}`;
  lastDest = info.dest;
  const left = $('.left', f);
  const leftText = t('bagsLeft', { n: info.left });
  // The title shrinks to fit (never "…"). When even its smallest size has no room beside "118 BAGS"
  // (a long title in a long language), the count becomes a bag and the number. Measured a frame
  // later (the HUD may not be laid out yet), and again only when the title or the count's length
  // changes, not on every move.
  const refit = dest.textContent !== destText || flight.len !== leftText.length;
  dest.textContent = destText;
  flight.len = leftText.length;
  flight.left = info.left;
  left.setAttribute('aria-label', leftText);
  const write = () => {
    left.classList.toggle('short', flight.short);
    if (flight.short) left.innerHTML = `${icon.bag}${num(flight.left)}`;
    else left.textContent = t('bagsLeft', { n: flight.left });
  };
  if (refit) {
    flight.short = false;
    write();
    const check = () => {
      if (!dest.isConnected || dest.textContent !== destText) return;
      fitText(f, '.dest', { wrap: false, min: 0.7, slack: 1 });
      if (flight.short || (dest.scrollWidth <= dest.clientWidth + 0.5 && !inkOver(dest) && naturalWidth(dest) <= dest.getBoundingClientRect().width - 1)) return;
      flight.short = true;
      write();
      fitText(f, '.dest', { wrap: false, min: 0.7, slack: 1 });
    };
    requestAnimationFrame(check);
    // Once more a little later: on Android the HUD (and a Korean or Chinese system font) can settle after the
    // first frame, and "→ 이즈미…" stayed cut beside the long count.
    setTimeout(check, 450);
  } else write();
  $('.nx', f).innerHTML = info.next.map(bagIcon).join('');
  const segs = $('.fsegs', f);
  if (segs.childElementCount !== info.total) segs.innerHTML = info.fill.map(() => '<i><b></b></i>').join('');
  info.fill.forEach((v, i) => (segs.children[i] as HTMLElement).style.setProperty('--f', String(v)));
}

/**
 * Help pack: no pop-up. The gifts are added at once, the gifted boosters glow, the extra dock is
 * outlined, and a green strip says what happened, then slides back up (a tap hides it sooner).
 */
function helpStrip(pack: { stage: number; items: BoosterId[]; dock: boolean }): Promise<void> {
  const lv = current!.id;
  track('help_pack', { lv, stage: pack.stage, try: save.tries, run, items: pack.items.join(','), dock: pack.dock });
  if (!scene) return Promise.resolve();
  for (const id of pack.items) attempt.help[id]++;
  attempt.helpStage = pack.stage;
  let dock = false;
  if (pack.dock && scene.addDock()) {
    // An extra dock is help, like any booster: the level then gives at most 2 stars.
    attempt.used.dock++;
    attempt.boosters++;
    dock = true;
  }
  renderBoosters();
  const names = pack.items.map((id) => BOOSTERS.find((x) => x.id === id)!.name() + ' +1');
  if (dock) names.push(t('helpDock'));
  if (!names.length) return Promise.resolve(); // every dock already open: nothing to give
  const el = document.createElement('button');
  el.className = 'strip';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span class="gi">${icon.gift}</span><span><b>${esc(t('helpTitle'))}</b><span>${esc(t('helpLine', { items: names.join(', ') }))}</span></span>`;
  $('#stage').appendChild(el);
  sfx.star(2);
  haptic.success();
  if (dock) {
    const g = new Guide('help');
    g.ring(grow(scene.docksBox(), 4), 'green');
    setTimeout(() => Guide.clear('help'), 2200);
  }
  const hide = () => {
    if (el.classList.contains('out')) return;
    el.classList.add('out');
    setTimeout(() => el.remove(), 400);
  };
  el.addEventListener('click', hide);
  setTimeout(hide, 3600);
  return new Promise((res) => setTimeout(res, 300));
}

/** Hard, super hard or the city's big departure: a luggage tag swings down, then goes on its own. */
function tierSplash(tier: 'hard' | 'super' | 'finale'): Promise<void> {
  return new Promise((res) => {
    const n = chalPlay ? chalPlay.k : current?.id ?? 0;
    const el = document.createElement('div');
    el.className = `tiersplash ${tier}`;
    el.setAttribute('role', 'status');
    el.innerHTML = `<div class="ltag"><i class="str"></i><div class="tb">${tier === 'finale'
      ? `<small>${esc(t('level', { n }))}</small><b>${esc(t('finaleLevel'))}</b><em>${esc(t('finaleSub'))}</em>`
      : `<small>${esc(t('tagHeavy'))}</small><b>${esc(t(tier === 'hard' ? 'hard' : 'super'))}</b><em>${esc(chalPlay ? t('chalLevelN', { k: n }) : t('level', { n }))}</em>`}</div></div>`;
    $('#stage').appendChild(el);
    setTimeout(() => haptic.medium(), 380);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => {
        el.remove();
        res();
      }, 300);
    }, tier === 'finale' ? 2000 : 1600);
  });
}

function renderBoosters() {
  const bar = $('#boosters');
  if (!current) return;
  // The extra dock is offered on the board itself (the + bay beside the docks), not in this bar.
  scene?.setDockOffer(save.boosters.dock + attempt.help.dock, save.unlocked.includes('dock') ? 0 : ECONOMY.unlock.dock);
  let total = 0;
  const items = BOOSTERS.filter((b) => b.id !== 'dock').map((b) => {
    const unlockAt = ECONOMY.unlock[b.id];
    const locked = !save.unlocked.includes(b.id);
    const gift = attempt.help[b.id];
    const n = save.boosters[b.id] + gift;
    if (!locked) total += n;
    const tag = locked
      ? `<span class="tag lock">${icon.lock}${unlockAt}</span>`
      : n > 0
        ? `<span class="tag n ${gift ? 'gift' : ''}">${n}</span>`
        : '';
    return `<button class="booster ${locked ? 'locked' : ''} ${gift ? 'gifted' : ''} ${b.id === 'crane' && craneActive ? 'active' : ''}" data-b="${b.id}" aria-label="${esc(`${b.name()} · ${locked ? `${t('level', { n: unlockAt })} 🔒` : n}`)}">${b.icon}<span class="bn" aria-hidden="true">${b.short()}</span><span aria-hidden="true">${tag}</span></button>`;
  }).join('');
  // One bubble in the corner; tapping it fans the boosters out above it, tapping one uses it.
  bar.classList.toggle('open', boostOpen || craneActive);
  bar.innerHTML = `<div class="bfan">${items}</div><button class="bubble ${craneActive ? 'active' : ''}" aria-expanded="${boostOpen}" aria-label="${esc(BOOSTERS.filter((b) => b.id !== 'dock').map((b) => b.name()).join(' · '))}">${icon.boost}${total > 0 ? `<span class="tag n">${total}</span>` : ''}</button>`;
  bar.onclick = (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('.bubble')) {
      if (craneActive) return setCrane(false);
      boostOpen = !boostOpen;
      haptic.light();
      return renderBoosters();
    }
    const id = (target.closest('[data-b]') as HTMLElement | null)?.dataset.b as BoosterId | undefined;
    if (!id) return;
    boostOpen = false;
    useBooster(id);
    renderBoosters();
  };
}

function setCrane(on: boolean, used = false) {
  craneActive = on;
  scene?.setCrane(on);
  $('#cranebar').hidden = !on;
  if (!on && !used) renderBoosters();
  renderBoosters();
}

function useBooster(id: BoosterId, src: BoosterSrc = 'stock') {
  if (!scene || !current) return;
  if (scene.sim.status !== 'play') return;
  if (!save.unlocked.includes(id)) {
    toast(t('level', { n: ECONOMY.unlock[id] }) + ' 🔒');
    return;
  }
  if (id === 'crane' && craneActive) return setCrane(false);
  if (id === 'sorter' && !scene.canSort()) return toast(t('useWhen'));
  if (id === 'dock' && scene.sim.dockCount >= 7) return toast(t('dockMax'));
  const fromHelp = attempt.help[id] > 0;
  if (!fromHelp && save.boosters[id] <= 0) return buyBooster(id);
  if (fromHelp) src = 'help';
  // Using a booster means the player is playing again, as a cart tap does: the open tip bubble
  // closes (the +1 dock tip would otherwise keep pointing where the + bay was).
  tips.dismiss();
  if (id === 'crane') {
    craneSrc = src;
    return setCrane(true);
  }
  const ok = id === 'sorter' ? scene.useSorter() : scene.addDock();
  if (ok) {
    if (fromHelp) attempt.help[id]--;
    else save.boosters[id]--;
    attempt.boosters++;
    attempt.used[id]++;
    track('booster', { lv: statLv(), id, src });
    commit();
    haptic.medium();
  } else if (id === 'sorter') toast(t('useWhen'));
  renderBoosters();
}

/** Out of a booster: a popover from its own button, the board stays in view. */
function buyBooster(id: BoosterId) {
  const b = BOOSTERS.find((x) => x.id === id)!;
  const price = ECONOMY.price[id];
  const m = modal(`
    <div class="pophead"><span class="bicon">${b.icon}</span><span><b>${b.name()}</b><small>${b.desc()}</small></span></div>
    <div class="popacts">
      <button class="btn green" data-a="coins" ${save.coins < price ? 'disabled' : ''}>${icon.coin}${price}</button>
      ${rewardedAvailable() ? `<button class="btn light" data-a="ad">${icon.ad}${id === 'dock' ? t('continueAd') : t('adOne')}</button>` : ''}
    </div>
    ${save.coins < price ? `<button class="link" data-a="shop">${t('notEnoughCoins')} · ${t('shop')}</button>` : ''}`, true, undefined, 'pop');
  // Point the card's tail at what opened it: the booster button below, or the + bay up by the docks.
  const card = m.el.firstElementChild as HTMLElement;
  const st = $('#stage').getBoundingClientRect();
  const plus = id === 'dock' ? scene?.plusBox() : null;
  if (plus) {
    // The board's stage is centred on a wider screen: game units to css px from its frame.
    const f = boardFrame();
    card.classList.add('below');
    card.style.setProperty('--pt', `${f.top - st.top + (plus.y + plus.h) * f.k + 14}px`);
    card.style.setProperty('--ax', `${f.left - st.left + (plus.x + plus.w / 2) * f.k - card.offsetLeft}px`);
  } else {
    const btn = boosterEl(id);
    if (btn) {
      const br = btn.getBoundingClientRect();
      // offsetLeft, not the bounding box: the card is still scaled down for its entrance here.
      card.style.setProperty('--pb', `${st.bottom - br.top + 14}px`);
      card.style.setProperty('--ax', `${br.left - st.left + br.width / 2 - card.offsetLeft}px`);
    }
  }
  m.on('coins', () => {
    if (spendCoins(price)) {
      save.boosters[id]++;
      commit();
      m.close();
      useBooster(id, 'coins');
    }
  });
  m.on('ad', async () => {
    const ok = await showRewarded('booster', statLv());
    track('ad_reward', { place: 'booster', id, ok, lv: statLv() });
    if (!ok) return toast(t('adUnavailable'));
    save.boosters[id]++;
    commit();
    m.close();
    useBooster(id, 'ad');
  });
  m.on('shop', () => {
    m.close();
    showShop();
  });
}

/**
 * One `level_end` event per attempt, whatever way it ended. The records' totals (bags loaded, carts
 * sent off) grow by what this attempt did, and the wins in a row go on or end: returns the records a
 * win beat (shown on the win screen).
 */
function endAttempt(res: 'win' | 'giveup' | 'quit', stars = 0): RecordHit[] {
  if (!current || !scene || attempt.ended) return [];
  attempt.ended = true;
  const sim = scene.sim;
  let bags = 0;
  for (let i = 0; i < sim.boarded.length; i++) bags += sim.boarded[i];
  const hits = levelEnded(res === 'win', bags, sim.departed);
  // Challenge and puzzle levels have their own events ('chal', 'dp'), so the path's level statistics stay clean.
  if (chalPlay || dpPlay) return hits;
  const st = scene.stats;
  track('level_end', {
    lv: current.id, tier: current.tier, try: save.tries, res, stars,
    sec: Math.round((Date.now() - attempt.startedAt) / 1000),
    taps: st.taps, blocked: st.blocked, locked: st.locked, full: st.full, minFree: st.minFree,
    left: scene.sim.cartsLeft(), carts: current.carts.length,
    fails: attempt.fails, cont: attempt.continues, adCont: attempt.adContinues,
    coinCont: attempt.coinContinues, iapCont: attempt.iapContinues,
    crane: attempt.used.crane, sorter: attempt.used.sorter, dock: attempt.used.dock,
    streak: save.lossStreak, help: attempt.helpStage, best: bestStars(current.id), lvv: levelVersion(current.id),
    first: st.firstTap, hints: st.hints,
  });
  noteLevel(res === 'win');
  return hits;
}

/** The win screen's "YENİ REKOR!" row: the most important record this win beat, if it may be announced. */
function recordRowHtml(hits: RecordHit[]) {
  const h = recordToShow(hits);
  if (!h) return '';
  const line = h.k === 'winStreak' ? t('recHitWins', { n: h.to }) : h.k === 'streak' ? t('recHitStreak', { n: h.to }) : h.k === 'dpSolved' ? t('recHitSolved', { n: h.to }) : t('recHitMoves', { n: h.to });
  return `<div class="newrec"><span class="rb">${icon.trophy}</span><span class="rt"><b>${esc(t('newRecord'))}</b><span>${esc(line)}</span></span><span class="rv"><s>${h.from}</s>${icon.arrow}<b>${h.to}</b></span></div>`;
}

/** The look the win screen suggests buying (panel `buyHint`), or null. */
function buyHintFor(level: number): string | null {
  const rules = discover();
  if (!rules.hint) return null;
  const items = shopState(save.owned).items.map((i) => ({ ...i, price: i.sale ?? i.price }));
  return hintLook(rules.hint, { level, today: dayNum(Date.now()), last: save.hintLast, coins: save.coins, featured: featuredId(rules.showcase, items, owns), items, owns });
}

function hintRowHtml(id: string) {
  const it = shopState(save.owned).items.find((i) => i.id === id)!;
  return `<button class="kzhint" data-a="hint">${lookArt(id, 'hint')}<span><b>${esc(t('hintCan', { name: itemName(id) }))}</b><small>${esc(t('hintLine', { p: num(it.sale ?? it.price), c: num(save.coins) }))}</small></span>${icon.next}</button>`;
}

async function onWin() {
  // Once per attempt: a second call (the scene finishing its last animation late) changes nothing.
  if (!current || !scene || attempt.ended) return;
  if (chalPlay) return onChalWin();
  if (dpPlay) return onDpWin();
  coach.reset();
  const lvl = current;
  // Stars reward playing without help; they buy the pieces of the city's postcard.
  const helps = attempt.continues + attempt.boosters;
  const stars = helps === 0 ? 3 : helps === 1 ? 2 : 1;
  // Pays once per star: a replay pays only for stars beyond the best so far (see recordWin).
  const hits = endAttempt('win', stars);
  hits.push(...streakWin().hits);
  const won = recordWin(lvl.id, lvl.tier, stars);
  const comboBonus = won.first ? Math.min(scene.comboBonus, Math.round(ECONOMY.winCoins[lvl.tier] * ECONOMY.comboCap)) : 0;
  // A city's last level (big departure) pays double.
  const reward = (won.coins + comboBonus) * (isFinale(lvl.id) ? 2 : 1);
  if (reward) addCoins(reward);
  save.stars += won.gained;
  save.stats.wins++;
  save.lossStreak = 0;
  const prevCity = cityOf(lvl.id);
  save.level = Math.max(save.level, lvl.id + 1);
  // The starter pack offer opens at the first win of the panel's level (15) or later (services/starter.ts).
  starterNoteWin(lvl.id);
  commit();
  // Next stop, said on the win screen itself instead of in another pop-up.
  const nextN = lvl.id + 1;
  const newCity = won.first && cityOf(nextN) !== prevCity;
  const nextTier = tierOf(nextN);
  const nextLine = won.first && canPlay(nextN)
    ? `<p class="nextline"><i></i>${esc(t('nextUp', { what: newCity ? cityName(cityOf(nextN)) : `${t('level', { n: nextN })} · ${destOf(nextN)}` }))}${nextTier === 'hard' || nextTier === 'super' ? `<em class="tg ${nextTier}">${esc(t(nextTier))}</em>` : ''}</p>`
    : '';
  // End of the tutorial levels: one line on the same screen.
  const ready = won.first && lvl.id === 3
    ? `<div class="readyrow"><span>${icon.check}</span><div><b>${esc(t('readyTitle'))}</b><small>${esc(t('readyDesc'))}</small></div></div>`
    : '';
  // "You can get the X look": only when no record and no tutorial line takes the extra row.
  const recRow = recordRowHtml(hits);
  const hint = recRow || ready || tryItem ? null : buyHintFor(lvl.id);
  const hintRow = hint ? hintRowHtml(hint) : '';
  if (hint) {
    save.hintLast = dayNum(Date.now());
    commit();
    track('cosm', { id: hint, act: 'hint' });
  }
  const tiles = [
    reward ? `<div class="tile">${icon.coin}<b data-count>+0</b></div>` : '',
    won.gained ? `<div class="tile">${icon.star}+${won.gained}</div>` : '',
  ].join('');
  // A stop's big departure passed for the first time: the win screen's layout, with the stop's label
  // swinging down onto its bag (1.3.0). Any other win: the usual win screen (shop celebrations play there).
  const big = won.first && isFinale(lvl.id);
  const m = big ? modal(`
    <div class="cfall" aria-hidden="true"></div>
    <div class="hero bigdep">
      <small class="bd-lbl">${esc(cityName(prevCity).toLocaleUpperCase(LANG))} · ${esc(t('level', { n: lvl.id }).toLocaleUpperCase(LANG))}</small>
      <div class="ribbon gold">${esc(t('finaleWin'))}</div>
      <div class="starrow">${[0, 1, 2].map((i) => `<span class="st" data-i="${i}">${icon.starEmpty}</span>`).join('')}</div>
      ${bagHtml(prevCity, 'bhero', { dropTag: true })}
      <p>${esc(t('labelStuck', { city: cityName(prevCity) }))}</p>
    </div>
    <div class="panel">
      <div class="tiles">${reward ? `<div class="tile gold">${icon.coin}<b data-count>+0</b><em>${esc(t('twice'))}</em></div>` : ''}${won.gained ? `<div class="tile">${icon.star}+${won.gained}</div>` : ''}</div>
      <button class="btn green" data-a="next">${t('next')}</button>
      <button class="link" data-a="tobag">${esc(t('toBag'))}</button>
    </div>`, false, undefined, 'moment', { cls: 'bigdepm' }) : modal(`
    <div class="cfall" aria-hidden="true"></div>
    <div class="hero">
      <div class="ribbon gold">${t('win')}</div>
      <div class="starrow">${[0, 1, 2].map((i) => `<span class="st" data-i="${i}">${icon.starEmpty}</span>`).join('')}</div>
      <p>${t('winSub')}</p>
      ${won.first ? '' : `<p class="best-line ${won.gained ? 'up' : ''}">${won.gained ? t('newBest', { n: won.gained }) : t('replayNoReward', { n: won.prev })}</p>`}
    </div>
    <div class="panel">
      ${tiles ? `<div class="tiles">${tiles}</div>` : ''}
      ${comboBonus ? `<p class="combo-line">${signed(`${t('comboBonus')}: +${comboBonus}`)}</p>` : ''}
      ${recRow}${ready}${hintRow}${nextLine}
      <button class="btn green" data-a="next">${t('next')}</button>
      ${reward && rewardedAvailable() ? `<button class="btn light" data-a="double">${icon.ad}${t('double')}</button>` : ''}
    </div>`, false, undefined, 'moment');
  celebrate(m.el.querySelector('.cfall') as HTMLElement, { level: lvl.id, stars });
  freezeBoard();
  maybeAskReview(lvl.id, stars, won.first);
  const counter = $('[data-count]', m.el);
  m.el.querySelectorAll<HTMLElement>('.st').forEach((el, i) => {
    if (i >= stars) return;
    setTimeout(() => {
      el.innerHTML = icon.star;
      el.classList.add('on');
      sfx.star(i);
      haptic.light();
    }, 450 + i * 280);
  });
  let shown = 0;
  const step = () => {
    shown = Math.min(reward, shown + Math.ceil(reward / 12));
    counter.textContent = `+${shown}`;
    if (shown < reward) setTimeout(step, 40);
  };
  if (reward) setTimeout(() => {
    if (!counter) return;
    step();
    sfx.coin();
    flyCoins(counter, document.querySelector('#hud [data-slot="coins"]'));
  }, 1200 + stars * 280);
  m.on('hint', () => {
    track('cosm', { id: hint!, act: 'hinttap' });
    showShop('look', hint!);
  });
  m.on('tobag', async () => {
    m.close();
    await maybeInterstitial(lvl.id);
    showBag(prevCity);
  });
  const goNext = async () => {
    m.close();
    await maybeInterstitial(lvl.id);
    // A replay goes back to the level map, where the new stars show.
    if (!won.first) showLevels(lvl.id);
    else if (newCity) {
      showHome();
      // The new stop's board, then (label and card both done) the finished bag.
      void cityBoard(cityOf(nextN)).then(() => bagState(prevCity, save).complete && bagDone(prevCity));
    } else if (lvl.id % 10 === 0 || !canPlay(nextN)) showHome();
    else startLevel(nextN);
  };
  m.on('next', goNext);
  m.on('double', async (btn) => {
    btn.disabled = true;
    const ok = await showRewarded('double', lvl.id);
    track('ad_reward', { place: 'double', ok, lv: lvl.id });
    if (!ok) {
      btn.disabled = false;
      return toast(t('adUnavailable'));
    }
    addCoins(reward);
    counter.textContent = `+${reward * 2}`;
    sfx.coin();
    flyCoins(counter, document.querySelector('#hud [data-slot="coins"]'));
    btn.remove();
    // The player already watched an ad this round: skip the next interstitial.
    save.lastAdAt = Date.now();
    commit();
  });
}

// ---------------------------------------------------------------- daily puzzle (1.2.0)

const intlLang = () => intlTag();
/** Noon of a puzzle's calendar date (so no time zone moves it to another day). */
const dateOf = (p: Puzzle) => new Date(`${p.date}T12:00:00`);

/** The HUD's yellow date badge in place of the level number ("ARA / 15"). */
function dateBadge(p: Puzzle) {
  const d = dateOf(p);
  const mon = new Intl.DateTimeFormat(intlLang(), { month: 'short' }).format(d).replace(/\.$/, '');
  const full = new Intl.DateTimeFormat(intlLang(), { day: 'numeric', month: 'long' }).format(d);
  return `<span class="no dpb" aria-label="${esc(`${t('dpTitle')} · ${full}`)}"><small>${esc(mon)}</small><b>${d.getDate()}</b></span>`;
}

const TIER_KEY = { easy: 'tierEasy', normal: 'tierNormal', hard: 'tierHard', super: 'tierSuper' } as const;

/**
 * The daily puzzle's boarding pass, from the bottom: its date and gate, how hard, how many bags,
 * that everyone plays the same one, the reward (×2 without help), this week's solved days and BAŞLA.
 * Solved today: no second go, the button says when the next one comes.
 */
function showPuzzle() {
  const p = puzzleToday();
  if (!p) return showHome();
  const pr = puzzleProgress(p);
  const lv = unpack(0, p.level);
  const d = dateOf(p);
  const loc = intlLang();
  const head = `${new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long' }).format(d)} · ${new Intl.DateTimeFormat(loc, { weekday: 'long' }).format(d)}`;
  const hardish = lv.tier === 'hard' || lv.tier === 'super';
  const mult = settings12().puzzle.mult;
  const u = untilNext();
  // This week, Monday first: solved days ticked, today ringed.
  const day = isoDayOf(p);
  const start = day - ((d.getDay() + 6) % 7);
  const week = Array.from({ length: 7 }, (_, i) => {
    const di = start + i;
    const wd = new Intl.DateTimeFormat(loc, { weekday: 'short' }).format(new Date(`${dayIso(di)}T12:00:00`)).replace(/\.$/, '');
    const solved = save.dpDays.includes(di);
    return `<span class="wd ${di === day ? 'now' : ''}"><small>${esc(wd)}</small>${solved ? icon.okc : '<i></i>'}</span>`;
  }).join('');
  const field = (k: string, v: string, cls = '') => `<span><small>${esc(k)}</small><b class="${cls}">${esc(v)}</b></span>`;
  const name = p.title?.[LANG] ?? p.title?.en;
  const m = modal(`<h2>${esc(t('dpTitle'))}</h2>${name ? `<p class="dpname">${esc(name)}</p>` : ''}
    <div class="bpass">
      <div class="bp-top"><span>${icon.cal}${esc(head)}</span></div>
      <div class="bp-body">
        <div class="bp-row">${field(t('dpDiff'), t(TIER_KEY[lv.tier]), hardish ? 'hot' : '')}${field(t('dpBags'), num(lv.queue.length))}${field(t('dpFor'), t('dpSame'))}</div>
        <div class="bp-row two">${field(t('dpReward'), t('dpRewardN', { n: num(puzzleReward()) }))}${field(t('dpClean'), t('dpCleanX', { k: mult }))}</div>
      </div>
      <div class="bp-tear" aria-hidden="true"></div>
      <div class="bp-foot"><span>${esc(t('dpEveryone'))}</span><span>${icon.clock}${esc(t('hrsMins', { h: u.h, m: u.m }))}</span></div>
    </div>
    <span class="sec-h">${esc(t('dpWeek'))}</span>
    <div class="dpweek">${week}</div>
    ${pr.stars ? `<button class="btn green" disabled>${esc(t('dpNext'))}</button>` : `<button class="btn green" data-a="start">${esc(t('dpStart'))}</button>`}`, true, undefined, 'sheet', { cls: 'dp12' });
  fitText(m.el, 'h2, .bp-top span:first-child, .bp-row b');
  m.on('start', () => {
    m.close();
    const now = puzzleToday();
    if (now && now.id === p.id) void startLevel(0, { dp: now });
    else showHome();
  });
}
const isoDayOf = (p: Puzzle) => Math.round(Date.parse(`${p.date}T00:00:00Z`) / 86_400_000);

/**
 * The daily puzzle solved: a yellow "solved" stamp with the date, its stars, the reward (×mult
 * without help), that it counted for the streak, the time to tomorrow's puzzle, home and share.
 * Pays once a day; the level path, its stars and the postcards are untouched.
 */
async function onDpWin() {
  const p = dpPlay!;
  coach.reset();
  const helps = attempt.continues + attempt.boosters;
  const stars = helps === 0 ? 3 : helps === 1 ? 2 : 1;
  const sec = Math.round((Date.now() - attempt.startedAt) / 1000);
  const moves = scene!.stats.taps;
  const hits = endAttempt('win', stars);
  const res = puzzleWin(p, stars, moves, sec);
  hits.push(...res.hits, ...streakWin().hits);
  save.stats.wins++;
  commit();
  const mult = settings12().puzzle.mult;
  const time = sec >= 60 ? t('minSec', { m: Math.floor(sec / 60), s: sec % 60 }) : t('secs', { s: sec });
  const line = res.clean ? (mult === 2 ? t('dpCleanLine', { time }) : t('dpCleanLineX', { time, k: mult })) : time;
  const date = dateOf(p).toLocaleDateString(intlLang(), { day: '2-digit', month: '2-digit', year: 'numeric' });
  const u = untilNext();
  const hint = notifySupported() && save.notify !== 'on' ? `<small>${esc(t('dpNotify'))}</small>` : '';
  const m = modal(`
    <div class="cfall" aria-hidden="true"></div>
    <div class="hero dphero">
      <div class="stamp" aria-label="${esc(`${t('dpTitle')} · ${t('dpSolved')} · ${date}`)}"><div><small>${esc(t('dpTitle'))}</small><b>${esc(t('dpSolved'))}</b><small>${esc(date)}</small></div></div>
      <div class="starrow">${[0, 1, 2].map((i) => `<span class="st" data-i="${i}">${icon.starEmpty}</span>`).join('')}</div>
      <p>${esc(line)}</p>
    </div>
    <div class="panel">
      <div class="tiles">${res.coins ? `<div class="tile">${icon.coin}<b data-count>+0</b></div>` : ''}<div class="tile">${icon.star}${stars}/3</div></div>
      ${recordRowHtml(hits)}
      ${streakShown() ? `<div class="skline dash">${icon.stag}<span>${esc(t('dpCounted', { n: save.streak.n }))}</span></div>` : ''}
      <div class="nextdp"><span><b>${esc(t('dpNext'))}</b>${hint}</span><span class="fl big" aria-hidden="true">${flaps(`${pad2(u.h)}:${pad2(u.m)}:${pad2(u.s)}`)}</span></div>
      <div class="btnrow"><button class="btn green" data-a="home">${esc(t('dpHome'))}</button><button class="btn light" data-a="share">${icon.share}${esc(t('share'))}</button></div>
    </div>`, false, undefined, 'moment', { cls: 'dpwin' });
  fitText(m.el, '.stamp b, .stamp small', { wrap: false });
  celebrate(m.el.querySelector('.cfall') as HTMLElement);
  freezeBoard();
  m.el.querySelectorAll<HTMLElement>('.st').forEach((el, i) => {
    if (i >= stars) return;
    setTimeout(() => {
      el.innerHTML = icon.star;
      el.classList.add('on');
      sfx.star(i);
      haptic.light();
    }, 650 + i * 250);
  });
  const counter = m.el.querySelector('[data-count]') as HTMLElement | null;
  if (counter) setTimeout(() => {
    counter.textContent = `+${num(res.coins)}`;
    sfx.coin();
    flyCoins(counter, document.querySelector('#hud [data-slot="coins"]'));
  }, 1300 + stars * 250);
  // The clock to tomorrow's puzzle: its text once a second while the screen is up (no animation).
  const fl = m.el.querySelector('.nextdp .fl') as HTMLElement;
  const tick = () => {
    if (!m.el.isConnected) return;
    const v = untilNext();
    fl.innerHTML = flaps(`${pad2(v.h)}:${pad2(v.m)}:${pad2(v.s)}`);
    setTimeout(tick, 1000 - (Date.now() % 1000) + 20);
  };
  setTimeout(tick, 1000);
  m.on('home', async () => {
    m.close();
    await maybeInterstitial(save.level, 'dp');
    showHome();
  });
  m.on('share', () => showDpShare(p, stars, res.tries));
}

/** The share card's squares: one per try, Wordle-like. Lost tries red, the solve green (no help) or yellow (with help). */
type Sq = 'x' | 'h' | 'c';
const SQ: Record<Sq, { emoji: string; c: string; d: string }> = {
  x: { emoji: '🟥', c: '#E5533D', d: '#9E2E1E' },
  h: { emoji: '🟨', c: '#FFC72C', d: '#B88A00' },
  c: { emoji: '🟩', c: '#43D693', d: '#23885B' },
};
/** At most 14 squares (13 lost tries + the solve); the line under them gives the exact try. */
function trySquares(tries: number, clean: boolean): Sq[] {
  const lost = Math.min(Math.max(0, tries - 1), 13);
  return [...Array<Sq>(lost).fill('x'), clean ? 'c' : 'h'];
}

/**
 * The puzzle's share card: the game's name, the date, the stars, the player's own tries as squares
 * and the result (moves, which try, with or without help). Tells how the player did, never the
 * solution. Drawn on a canvas only when the player shares it; the same squares go in the text.
 */
function showDpShare(p: Puzzle, stars: number, tries: number) {
  const pr = puzzleProgress(p);
  const d = dateOf(p);
  const dm = d.toLocaleDateString(intlLang(), { day: '2-digit', month: '2-digit' });
  const clean = stars === 3;
  const sqs = trySquares(tries, clean);
  const parts = [t('dpMoves', { n: pr.moves }), tries <= 1 ? t('dpFirstTry') : t('dpTryN', { n: tries }), clean ? t('dpNoHelp') : ''].filter(Boolean).join(' · ');
  const rows: Sq[][] = [];
  for (let i = 0; i < sqs.length; i += 7) rows.push(sqs.slice(i, i + 7));
  const text = `${t('dpShareText', { d: dm })}\n${rows.map((r) => r.map((k) => SQ[k].emoji).join('')).join('\n')}\n${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)} · ${parts}`;
  const m = modal(`
    <div class="hero sharehero">
      <div class="scard">
        <div class="sbrand">TUG <span>&amp; TAG</span></div>
        <div class="stitle">${esc(t('dpShareHead', { d: dm }))}</div>
        <div class="sstars">${[0, 1, 2].map((i) => (i < stars ? icon.star : icon.starEmpty)).join('')}</div>
        <div class="sgrid">${rows.map((r) => `<div>${r.map((k) => `<i style="--c:${SQ[k].c};--d:${SQ[k].d}"></i>`).join('')}</div>`).join('')}</div>
        <div class="sline">${esc(parts)}</div>
      </div>
      <div class="stext"><small>${esc(t('dpAsText'))}</small><span>${esc(text)}</span></div>
    </div>
    <div class="panel">
      <p class="snote">${esc(t('dpShareNote'))}</p>
      <button class="btn green" data-a="share">${icon.share}${esc(t('share'))}</button>
      <button class="btn light" data-a="close">${esc(t('close'))}</button>
    </div>`, true, undefined, 'moment', { cls: 'sharem', x: false });
  m.on('close', () => m.close());
  m.on('share', async (btn) => {
    btn.disabled = true;
    try {
      const file = await shareImage(dm, stars, rows, parts);
      if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text });
      else if (typeof navigator.share === 'function') await navigator.share({ text });
      else await navigator.clipboard?.writeText(text);
      track('share', { dp: p.id });
    } catch {
      // Cancelled by the player, or sharing not allowed here: nothing to do.
    }
    btn.disabled = false;
  });
}

/** The share card as a PNG (drawn only now, when the player shares). */
async function shareImage(dm: string, stars: number, rows: Sq[][], line: string): Promise<File | null> {
  await document.fonts?.ready;
  const W = 720, pad = 48, sq = 64, gap = 12;
  const H = 300 + rows.length * (sq + gap) + 90;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  if (!g) return null;
  const rr = (x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
  };
  g.fillStyle = '#161B26';
  g.fillRect(0, 0, W, H);
  rr(pad / 2, pad / 2, W - pad, H - pad, 36);
  g.fillStyle = '#1F2633';
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = '#FFC72C';
  g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const cond = (px: number) => `700 ${px}px 'Barlow Condensed', 'Arial Narrow', sans-serif`;
  g.font = cond(44);
  const a = 'TUG ', b = '& TAG';
  const wa = g.measureText(a).width, wb = g.measureText(b).width;
  g.textAlign = 'left';
  g.fillStyle = '#F4F1E8';
  g.fillText(a, W / 2 - (wa + wb) / 2, 104);
  g.fillStyle = '#FFC72C';
  g.fillText(b, W / 2 - (wa + wb) / 2 + wa, 104);
  g.textAlign = 'center';
  g.fillStyle = '#F4F1E8';
  g.font = cond(56);
  g.fillText(t('dpShareHead', { d: dm }).toLocaleUpperCase(LANG), W / 2, 176, W - 2 * pad - 20);
  // Stars
  const star = (cx: number, cy: number, r: number, on: boolean) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 ? r * 0.45 : r;
      g.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
    }
    g.closePath();
    g.fillStyle = on ? '#FFC72C' : '#39445A';
    g.fill();
  };
  [0, 1, 2].forEach((i) => star(W / 2 + (i - 1) * 64, 228, 26, i < stars));
  rows.forEach((r, j) => {
    const w = r.length * sq + (r.length - 1) * gap;
    r.forEach((c, i) => {
      const x = W / 2 - w / 2 + i * (sq + gap), y = 280 + j * (sq + gap);
      rr(x, y, sq, sq, 12);
      g.fillStyle = SQ[c].d;
      g.fill();
      rr(x, y, sq, sq - 8, 12);
      g.fillStyle = SQ[c].c;
      g.fill();
    });
  });
  g.font = `700 30px 'Barlow', system-ui, sans-serif`;
  g.fillStyle = '#A9B2C3';
  g.fillText(line, W / 2, 280 + rows.length * (sq + gap) + 44, W - 2 * pad - 20);
  const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png'));
  return blob ? new File([blob], `tug-and-tag-${dm.replace(/\D/g, '')}.png`, { type: 'image/png' }) : null;
}

// ---------------------------------------------------------------- records (1.2.0)

/**
 * "REKORLARIM": level reached and stars, wins in a row and the daily streak (best and now), the
 * daily puzzle's records and the totals. Every number is kept up to date as play goes (nothing is
 * worked out here but the stars' sum). Records beaten since the last visit carry a YENİ tag.
 */
function showRecords() {
  leaveGame();
  trackScreen('records');
  const fresh = new Set(save.recNew);
  recordsSeen();
  const passed = Math.max(0, save.level - 1);
  const stars = save.levelStars.reduce((a, b) => a + b, 0);
  const three = save.levelStars.filter((x) => x === 3).length;
  const sk = streakInfo();
  const card = (label: string, value: number | string, opts: { now?: number; best?: number; sub?: string; key?: string; wide?: boolean } = {}) => `
    <div class="rc ${opts.wide ? 'wide' : ''}">
      <span class="rh"><small>${esc(label)}</small>${opts.key && fresh.has(opts.key) ? `<em class="new">${esc(t('recNew'))}</em>` : ''}</span><b>${typeof value === 'number' ? num(value) : esc(value)}</b>
      ${opts.now !== undefined ? `<small>${esc(t('recNow', { n: opts.now }))}</small><span class="bar"><i style="width:${opts.best ? Math.round((Math.min(opts.now, opts.best) / opts.best) * 100) : 0}%"></i></span>` : ''}
      ${opts.sub ? `<small>${esc(opts.sub)}</small>` : ''}</div>`;
  const scr = $('#screen');
  scr.hidden = false;
  scr.className = 'records';
  scr.innerHTML = `
    <div class="topbar"><button class="round" data-go="home" aria-label="${esc(t('home'))}">${icon.back}</button><h1 class="scr-title">${esc(t('records'))}</h1><span class="rtro" aria-hidden="true">${icon.trophy}</span></div>
    <div class="recs">
      <div class="rc top"><span class="big">${num(save.level)}</span><span><b>${esc(t('recLevel'))}</b><small>${icon.star}${esc(t('recStars', { y: num(stars), all: num(passed * 3), n: num(three) }))}</small></span></div>
      <span class="rsec">${esc(t('recInRow'))}</span>
      ${card(t('recWins'), save.bestWinStreak, { now: save.winStreak, best: save.bestWinStreak, key: 'winStreak', wide: !streakShown() })}
      ${streakShown() ? card(t('recStreak'), save.streak.best, { now: sk.n, best: save.streak.best, key: 'streak' }) : ''}
      ${settings12().puzzle.on ? `<span class="rsec">${esc(t('dpTitle'))}</span>
      ${card(t('recDpSolved'), save.dp.solved, { key: 'dpSolved' })}
      ${card(t('recDpFirst'), save.dp.firstTry, { key: 'dpFirstTry' })}
      ${card(t('recDpMoves'), save.dp.bestMoves || '–', { sub: t('recDpMovesSub'), key: 'dpMoves', wide: true })}` : ''}
      <span class="rsec">${esc(t('recTotals'))}</span>
      <div class="rc wide tot">${totalsHtml()}</div>
    </div>`;
  cjkBreaks(scr, '.rc small, .rc b, .rsec');
  fitTitle($('.scr-title', scr));
  scr.onclick = (e) => {
    if ((e.target as HTMLElement).closest('[data-go="home"]')) showHome();
  };
}

/** "1.240 valiz yükledin, 312 araç zamanında kalktı." with the two numbers big. */
function totalsHtml() {
  const s = esc(t('recTotalsLine', { x: '\u0001', y: '\u0002' }));
  return s.replace('\u0001', `<b>${num(save.bags)}</b>`).replace('\u0002', `<b>${num(save.cars)}</b>`);
}

// ---------------------------------------------------------------- weekly challenge

/**
 * A challenge level won. Coins as for a path level of the same tier, twice that when won without
 * help (3 stars); a replay pays only what a better result adds. Finishing every level pays the
 * pack bonus once. Challenge stars do not buy postcard pieces.
 */
async function onChalWin() {
  const cp = chalPlay!;
  const lvl = current!;
  coach.reset();
  const helps = attempt.continues + attempt.boosters;
  const stars = helps === 0 ? 3 : helps === 1 ? 2 : 1;
  const hits = endAttempt('win', stars);
  hits.push(...streakWin().hits);
  const pr = chalProgress(cp.ch);
  const prev = pr.stars[cp.k - 1] ?? 0;
  const pay = (st: number) => (st ? coinsFor(lvl.tier, st) * (st === 3 ? 2 : 1) : 0);
  const reward = Math.max(0, pay(Math.max(prev, stars)) - pay(prev));
  if (stars > prev) {
    while (pr.stars.length < cp.k) pr.stars.push(0);
    while (pr.clean.length < cp.k) pr.clean.push(false);
    pr.stars[cp.k - 1] = stars;
    pr.clean[cp.k - 1] = stars === 3;
  }
  if (reward) addCoins(reward);
  save.stats.wins++;
  const all = cp.ch.levels.every((_, i) => (pr.stars[i] ?? 0) > 0);
  const bonus = all && !pr.bonus ? cp.ch.bonus : 0;
  const justDone = all && !pr.bonus;
  if (justDone) pr.bonus = true;
  if (bonus) addCoins(bonus);
  commit();
  track('chal', { cid: cp.ch.id, k: cp.k, act: 'win', clean: stars === 3, stars, coins: reward });
  if (justDone) track('chal', { cid: cp.ch.id, k: cp.k, act: 'done', bonus });
  // Next: the first level of the pack not won yet (after this one, then from the start).
  const order = [...cp.ch.levels.keys()].map((i) => (cp.k + i) % cp.ch.levels.length);
  const nextI = order.find((i) => !(pr.stars[i] > 0));
  const total = reward + bonus;
  const m = modal(`
    <div class="cfall" aria-hidden="true"></div>
    <div class="hero">
      <div class="ribbon gold">${t('win')}</div>
      <div class="starrow">${[0, 1, 2].map((i) => `<span class="st" data-i="${i}">${icon.starEmpty}</span>`).join('')}</div>
      <p>${esc(t('chal'))} · ${esc(t('chalLevelN', { k: cp.k }))}</p>
      ${stars === 3 && reward ? `<p class="best-line up">${esc(t('chalClean'))}</p>` : ''}
      ${!reward && prev ? `<p class="best-line">${esc(t('replayNoReward', { n: prev }))}</p>` : ''}
    </div>
    <div class="panel">
      ${total ? `<div class="tiles"><div class="tile">${icon.coin}<b data-count>+0</b></div></div>` : ''}
      ${recordRowHtml(hits)}
      ${justDone ? `<div class="readyrow"><span>${icon.check}</span><div><b>${esc(t('chalPackDone'))}</b><small>${esc(t('chalBonus'))}${bonus ? signed(`: +${num(bonus)}`) : ''}</small></div></div>` : ''}
      <button class="btn green" data-a="next">${esc(nextI === undefined ? t('chal') : t('chalNext'))}</button>
      ${reward && rewardedAvailable() ? `<button class="btn light" data-a="double">${icon.ad}${t('double')}</button>` : ''}
    </div>`, false, undefined, 'moment');
  celebrate(m.el.querySelector('.cfall') as HTMLElement, { level: cp.k, stars });
  freezeBoard();
  m.el.querySelectorAll<HTMLElement>('.st').forEach((el, i) => {
    if (i >= stars) return;
    setTimeout(() => {
      el.innerHTML = icon.star;
      el.classList.add('on');
      sfx.star(i);
      haptic.light();
    }, 450 + i * 280);
  });
  const counter = m.el.querySelector('[data-count]') as HTMLElement | null;
  if (counter) setTimeout(() => {
    counter.textContent = `+${num(total)}`;
    sfx.coin();
    flyCoins(counter, document.querySelector('#hud [data-slot="coins"]'));
  }, 1200 + stars * 280);
  m.on('next', async () => {
    m.close();
    await maybeInterstitial(save.level);
    const still = currentChallenge();
    if (nextI !== undefined && still && still.id === cp.ch.id) startLevel(0, { chal: { ch: still, k: nextI + 1 } });
    else showChallenge();
  });
  m.on('double', async (btn) => {
    btn.disabled = true;
    const ok = await showRewarded('double', 0);
    track('ad_reward', { place: 'double', ok, lv: 0 });
    if (!ok) {
      btn.disabled = false;
      return toast(t('adUnavailable'));
    }
    addCoins(reward);
    if (counter) counter.textContent = `+${num(total + reward)}`;
    sfx.coin();
    flyCoins(counter, document.querySelector('#hud [data-slot="coins"]'));
    btn.remove();
    save.lastAdAt = Date.now();
    commit();
  });
}

/** The challenge screen: what it pays, how long it runs, and its levels (any order, replays allowed). */
function showChallenge() {
  const ch = currentChallenge();
  leaveGame();
  if (!ch) {
    toast(t('chalEnded'));
    return showHome();
  }
  trackScreen('chal');
  const pr = chalProgress(ch);
  const done = chalDone(ch);
  const next = ch.levels.findIndex((_, i) => !(pr.stars[i] > 0));
  const cell = (k: number) => {
    const st = pr.stars[k - 1] ?? 0;
    const tier = ch.levels[k - 1].t === 'h' ? 'hard' : ch.levels[k - 1].t === 's' ? 'super' : '';
    const stars = [0, 1, 2].map((i) => `<i class="${i < st ? 'on' : ''}">${icon.star}</i>`).join('');
    return `<button class="lv ${st ? 'done' : ''} ${tier}" data-k="${k}" aria-label="${esc(t('chalLevelN', { k }))}"><b>${k}</b><span class="lvst">${stars}</span>${pr.clean[k - 1] ? '<i class="x2">×2</i>' : ''}</button>`;
  };
  const scr = $('#screen');
  scr.hidden = false;
  scr.className = 'levels chal';
  scr.innerHTML = `
    <div class="topbar"><button class="round" data-go="home" aria-label="${esc(t('home'))}">${icon.back}</button><h1 class="scr-title">${esc(t('chal'))}</h1><span class="sp"></span><div data-slot="coins"></div></div>
    <div class="lvscroll">
      <section class="chalhead">
        <b>${esc(ch.title || t('chal'))}</b>
        <span class="chal-left">${esc(leftText(ch.ends))}</span>
        <p>${esc(t('chalDesc', { n: num(ch.bonus) }))}</p>
        <div class="chalbar"><i style="width:${Math.round((done / ch.levels.length) * 100)}%"></i></div>
        <div class="chalmeta"><span>${done}/${ch.levels.length}</span><span class="${pr.bonus ? 'got' : ''}">${pr.bonus ? icon.check : icon.coin}${esc(t('chalBonus'))} ${signed(`+${num(ch.bonus)}`)}</span></div>
      </section>
      <section class="lvcity"><div class="lvgrid">${ch.levels.map((_, i) => cell(i + 1)).join('')}</div></section>
      ${done === ch.levels.length ? `<p class="lvhint">${esc(t('chalAllDone'))}</p>` : ''}
    </div>
    ${tabbar('play')}`;
  renderTopBars();
  bindPills(scr);
  fitTitle($('.scr-title', scr));
  scr.onclick = (e) => {
    if (onTab(e)) return;
    const el = e.target as HTMLElement;
    if (el.closest('[data-go="home"]')) return showHome();
    const b = el.closest('[data-k]') as HTMLElement | null;
    if (!b) return;
    const now = currentChallenge();
    if (!now || now.id !== ch.id) {
      toast(t('chalEnded'));
      return showHome();
    }
    startLevel(0, { chal: { ch: now, k: Number(b.dataset.k) } });
  };
}

/** Shrinks a screen title until it fits on its one line beside the coins (long words in some languages). */
/**
 * "Shrink, never cut" (long translations): each element matching `sel` in `root` whose text is wider
 * than its box gets a smaller font, down to `min` of its own size; if it still does not fit, it wraps
 * onto more lines (`wrap`, the default) instead of ending in "…". Lines break only between words,
 * never inside one ("Сортир/овщик"): a single word that is still too wide makes the font smaller
 * again, down to `floor` of its size. Measured once when shown and once more after the condensed
 * font has loaded; nothing runs while the screen stays open.
 */
/**
 * Whether a box's text is wider than its content box, to the fraction of a pixel. scrollWidth and
 * clientWidth are whole pixels: text 0.4 px too wide passed as fitting, and text-overflow then cut it
 * to "NEW YO…" (seen in the level's flight panel).
 */
/**
 * The width `el`'s text would take on one line, measured on a hidden copy beside it. Android's WebView cut
 * "→ 이즈미르" with "…" while scrollWidth and the text range both said it fit (Korean, 1.3.0).
 */
function naturalWidth(el: HTMLElement): number {
  const probe = el.cloneNode(true) as HTMLElement;
  probe.style.cssText += ';position:absolute;visibility:hidden;width:auto;max-width:none;min-width:0;overflow:visible;text-overflow:clip;white-space:nowrap;';
  (el.parentElement ?? document.body).append(probe);
  const w = probe.getBoundingClientRect().width;
  probe.remove();
  return w;
}

function inkOver(el: HTMLElement): boolean {
  const range = document.createRange();
  range.selectNodeContents(el);
  const ink = range.getBoundingClientRect().width;
  const cs = getComputedStyle(el);
  const box = el.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
  return ink > box + 0.05;
}

function fitText(root: ParentNode, sel: string, opts: { min?: number; wrap?: boolean; floor?: number; slack?: number } = {}) {
  const els = [...root.querySelectorAll<HTMLElement>(sel)];
  if (!els.length) return;
  // One-line text is also measured on a hidden copy: Android's WebView reports no overflow in scrollWidth
  // while it cuts the text with "…" ("→ 이즈미…"). `slack`: room to keep free (px) in a box that does not
  // follow its text (the flight title fills its line): the WebView cut it with 0.02 px to spare.
  const oneLine = (el: HTMLElement) => /^(nowrap|pre)$/.test(getComputedStyle(el).whiteSpace);
  const over = (el: HTMLElement) => el.scrollWidth > el.clientWidth + 0.5 || inkOver(el) || (oneLine(el) && naturalWidth(el) > el.getBoundingClientRect().width - (opts.slack ?? -0.5));
  const shrink = (el: HTMLElement, from: number, to: number) => {
    let size = from;
    el.style.fontSize = `${size}px`;
    while (over(el) && size > to) {
      size = Math.max(to, size - 0.5);
      el.style.fontSize = `${size}px`;
    }
  };
  const fit = () => {
    for (const el of els) {
      if (!el.isConnected) continue;
      el.style.fontSize = '';
      el.classList.remove('fit2');
      if (!over(el)) continue;
      const full = parseFloat(getComputedStyle(el).fontSize);
      const min = full * (opts.min ?? 0.62);
      const floor = Math.min(min, full * (opts.floor ?? 0.45));
      // One line, smaller (a first guess from the widths, then half a pixel at a time).
      shrink(el, Math.max(min, Math.floor(((full * el.clientWidth) / el.scrollWidth) * 2) / 2), min);
      if (!over(el)) continue;
      if (opts.wrap !== false) {
        // More lines, from the full size; a word wider than the box makes it smaller still.
        cjkBreaks(el, '*');
        el.classList.add('fit2');
        shrink(el, full, floor);
      } else shrink(el, min, floor);
    }
  };
  fit();
  void document.fonts?.ready.then(() => els.some((e) => e.isConnected) && fit());
}

function fitTitle(el: HTMLElement) {
  const fit = () => {
    el.style.fontSize = '';
    let size = parseFloat(getComputedStyle(el).fontSize);
    const min = size * 0.6;
    while ((el.scrollWidth > el.clientWidth || inkOver(el)) && size > min) {
      size -= 0.5;
      el.style.fontSize = `${size}px`;
    }
  };
  fit();
  // Measured again once the condensed font has loaded (its letters are narrower than the fallback's).
  void document.fonts?.ready.then(() => el.isConnected && fit());
}

/**
 * Under a full-screen win the board only shows through the dimmed backdrop. Its own confetti goes and,
 * one frame later, the game loop stops: the phone then draws the win screen alone instead of
 * redrawing the whole canvas under it every frame. Unlike a pause, closing the screen does not wake
 * it: startLevel does, leaveGame keeps it asleep.
 */
function freezeBoard() {
  scene?.calm();
  boardFrozen = true;
  sleepBoardSoon();
}

/**
 * Stop the game loop after one more frame, if the board should still be still then: that frame is
 * what stays on the canvas (without the win confetti, say, which calm() has just removed).
 */
function sleepBoardSoon() {
  game.events.once('postrender', () => {
    if (current && !inLevel()) game.loop.sleep();
  });
}

/** A pop-up opened over a level being played: the board waits under it instead of being redrawn. */
function pauseBoard() {
  if (!current || boardFrozen || boardPaused) return;
  boardPaused = true;
  sleepBoardSoon();
}

/** The last pop-up over the board closed: play goes on (a won board stays frozen). */
function resumeBoard() {
  if (!boardPaused) return;
  boardPaused = false;
  if (inLevel()) game.loop.wake();
}

/** The win celebration picked in the shop: confetti (standard), balloons or sky lanterns. */
function celebrate(box: HTMLElement, pass?: { level: number; stars: number }) {
  const kind = (tried('win') as WinId | null) ?? winInUse();
  if (isKzWin(kind)) {
    const info = pass && lastDest ? { dest: lastDest, level: pass.level, stars: pass.stars, gate: gateOf(pass.level), tx: {
      title: t('bpTitle'), level: t('bpLevel'), gate: t('bpGate'), seat: t('bpSeat'), to: t('bpTo'), boarded: t('bpBoarded'), ok: t('bpOk') } } : null;
    if (kzCelebrate(box, kind, info)) return clearAfter(box, 5800);
    return confetti(box);
  }
  if (kind === 'confetti') return confetti(box);
  box.style.setProperty('--fall', `${box.offsetHeight + 120}px`);
  const tints = ['#ff3b4f', '#2f7bff', '#ffcf1f', '#1fcf5e', '#a64dff', '#ff7a1a', '#ff4fa8', '#12c7b4'];
  const n = kind === 'balloons' ? 22 : 18;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    const r = Math.random;
    c.className = kind === 'balloons' ? 'bal' : 'lan';
    c.style.cssText = `left:${(4 + r() * 88).toFixed(1)}%;--c:${tints[i % tints.length]};--d:${(3.6 + r() * 1.8).toFixed(2)}s;--dl:${(r() * 1.8).toFixed(2)}s;--sx:${Math.round((r() - 0.5) * 60)}px;--sw:${(1.2 + r() * 0.8).toFixed(2)}s`;
    c.innerHTML = '<b></b>';
    box.appendChild(c);
  }
  clearAfter(box, 7300);
}

/** Pieces that have fallen (or risen) out of sight would otherwise keep swaying, unseen, until the screen closes. */
function clearAfter(box: HTMLElement, ms: number) {
  setTimeout(() => box.replaceChildren(), ms);
}

/** Confetti that falls the whole height of the screen, fluttering, behind the win panel. */
function confetti(box: HTMLElement) {
  const tints = ['#ff3b4f', '#2f7bff', '#ffcf1f', '#1fcf5e', '#a64dff', '#ff7a1a', '#ff4fa8', '#12c7b4'];
  box.style.setProperty('--fall', `${box.offsetHeight + 60}px`);
  const w = box.offsetWidth;
  for (let i = 0; i < 70; i++) {
    const c = document.createElement('i');
    const r = Math.random;
    c.style.cssText = `left:${r() * 100}%;--c:${tints[i % tints.length]};--d:${(2.6 + r() * 1.6).toFixed(2)}s;--dl:${(r() * 1.5).toFixed(2)}s;--f:${(0.25 + r() * 0.35).toFixed(2)}s;--sx:${Math.round((r() - 0.5) * w * 0.25)}px;--r:${Math.round(r() * 900 - 450)}deg`;
    if (i % 3 === 0) c.style.width = c.style.height = 'calc(9 * var(--p))';
    c.innerHTML = '<b></b>';
    box.appendChild(c);
  }
  clearAfter(box, 5800);
}

/**
 * A new city: its name turns up letter by letter on a departures board, then the board goes away
 * on its own (a tap skips it). Nothing to press.
 */
function cityBoard(g: number): Promise<void> {
  return new Promise((res) => {
    const name = cityName(g).toLocaleUpperCase(LANG);
    const chars = [...name];
    const first = cityFirst(g);
    const el = document.createElement('div');
    el.className = 'flapwrap';
    el.setAttribute('role', 'status');
    el.innerHTML = `<div class="flapboard"><div class="lbl"><span>${esc(t('newCity'))}</span><span>${gateOf(first)}</span></div>
      <div class="flaps" aria-label="${esc(name)}" style="--cw: calc(min(38, ${Math.floor(330 / Math.max(chars.length, 1)) - 4}) * var(--p))">${chars.map((ch, i) => `<span class="${ch === ' ' ? 'gap' : ''}" style="--i:${i}" aria-hidden="true">${esc(ch)}</span>`).join('')}</div>
      <div class="sub">${esc(t('level', { n: `${first}–${first + cityLen(g) - 1}` }))}<em>${esc(t('stBoarding'))}</em></div></div>`;
    $('#stage').appendChild(el);
    sfx.star(2);
    haptic.success();
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      el.classList.add('out');
      setTimeout(() => {
        el.remove();
        res();
      }, 300);
    };
    el.addEventListener('click', end);
    setTimeout(end, 1200 + chars.length * 70 + 1200);
  });
}

/** A few coins fly from one element to another (decoration only). */
function flyCoins(from: Element | null, to: Element | null, n = 8) {
  if (!from || !to) return;
  const stage = $('#stage');
  const sr = stage.getBoundingClientRect();
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.className = 'flycoin';
    c.innerHTML = icon.coin;
    const x0 = a.left - sr.left + a.width / 2 + (Math.random() - 0.5) * 40;
    const y0 = a.top - sr.top + a.height / 2 + (Math.random() - 0.5) * 20;
    c.style.left = `${x0}px`;
    c.style.top = `${y0}px`;
    stage.appendChild(c);
    const dx = b.left - sr.left + 18 - x0;
    const dy = b.top - sr.top + b.height / 2 - y0;
    setTimeout(() => {
      c.style.transform = `translate(${dx}px, ${dy}px) scale(.7)`;
      c.style.opacity = '0.9';
    }, 20 + i * 45);
    setTimeout(() => {
      c.remove();
      if (i === n - 1) {
        sfx.coin();
        to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 220 });
      }
    }, 700 + i * 45);
  }
}

/**
 * The daily puzzle's fail sheet: no coins and no shop offer, only what keeps the try going (an ad
 * for the one help that works), start again, or home. Tries are unlimited; help only costs stars.
 */
function dpFailCard(title: string, kind: 'crane' | 'dock' | 'sort' | null, hasAd: boolean): ModalHandle {
  const m = dpFailSheet(title, kind, hasAd);
  fitText(m.el, 'h2, .btn');
  return m;
}
function dpFailSheet(title: string, kind: 'crane' | 'dock' | 'sort' | null, hasAd: boolean): ModalHandle {
  const u = untilNext();
  const adText = kind === 'dock' ? t('dpAdDock') : kind === 'crane' ? t('continueCraneAd') : t('continueSortAd');
  return modal(`<h2>${esc(title)}</h2>
    <p>${esc(t('dpFail1', { time: new Date(nextPuzzleAt()).toLocaleTimeString(intlLang(), { hour: '2-digit', minute: '2-digit' }) }))} <b>${esc(t('dpFail2'))}</b></p>
    <div class="dptry">${icon.clock}<span>${esc(t('hrsMins', { h: u.h, m: u.m }))}</span></div>
    ${hasAd ? `<button class="btn green" data-a="ad">${icon.ad}${esc(adText)}</button>` : ''}
    <button class="btn ${hasAd ? 'light' : 'green'}" data-a="retry">${icon.again}${esc(t('dpRetry'))}</button>
    <button class="link u" data-a="levels">${esc(t('dpBack'))}</button>`, false, () => Guide.clear('fail'), 'sheet', { cls: 'dpfail', x: false });
}

function showFail() {
  if (!scene || !current) return;
  // Offer only what gets play going again: an extra dock, a sorted belt, or (garage jammed) a crane lift.
  const sim = scene.sim;
  const works = (p: typeof sim) => p.status === 'win' || (p.status === 'play' && p.canMove());
  const jam = sim.freeDocks() > 0 && sim.jammed();
  const dockProbe = sim.clone();
  const dockHelps = !jam && dockProbe.addDock() && works(dockProbe);
  const sortProbe = sim.clone();
  const sortHelps = !jam && !dockHelps && sortProbe.sortBelt() && works(sortProbe);
  const craneProbe = sim.clone();
  const craneHelps = jam && craneProbe.rescue() && works(craneProbe);
  const kind = craneHelps ? 'crane' : dockHelps ? 'dock' : sortHelps ? 'sort' : null;
  const docksFull = sim.freeDocks() === 0;
  const price = ECONOMY.continueCoins[Math.min(attempt.continues, ECONOMY.continueCoins.length - 1)];
  const rescue = RESCUE;
  const rescuePrice = kind ? priceOf(rescue.id) : null;
  attempt.fails++;
  if (dpPlay) puzzleFail(dpPlay);
  else if (chalPlay) track('chal', { cid: chalPlay.ch.id, k: chalPlay.k, act: 'fail', help: kind ?? 'none' });
  else track('level_fail', {
    lv: current.id, tier: current.tier, try: save.tries, n: attempt.fails,
    left: scene.sim.cartsLeft(), docks: scene.sim.dockCount, docksFull, dockHelps, help: kind ?? 'none', lvv: levelVersion(current.id),
    sec: Math.round((Date.now() - attempt.startedAt) / 1000),
  });
  // Show the problem on the board: the stuck cart and what holds it, the full docks, or the belt.
  tips.reset();
  coach.reset();
  const g = new Guide('fail');
  const sc = scene;
  let spot: Box | null = null;
  if (kind === 'crane') {
    const id = sim.craneTarget();
    const box = id >= 0 ? sc.cartBox(id) : null;
    const bl = id >= 0 ? sc.blockerBox(id) : null;
    spot = box && bl ? { x: Math.min(box.x, bl.x), y: Math.min(box.y, bl.y), w: 1, h: Math.max(box.y + box.h, bl.y + bl.h) - Math.min(box.y, bl.y) } : box;
    if (box) {
      const path = bl ? dottedPath(box.x + box.w / 2, box.y + box.h / 2, bl.x + bl.w / 2, bl.y + bl.h / 2, '#E5533C') : '';
      g.dim([grow(box, 6), ...(bl ? [grow(bl, 6)] : [])], undefined, 0.66, path);
      g.ring(grow(box, 10), 'red');
      if (bl) g.ring(grow(bl, 4), 'red');
    } else g.dim([]);
  } else if (kind === 'dock' || docksFull) {
    const b = sc.docksBox();
    spot = b;
    g.dim([b], undefined, 0.66);
    g.ring(b, 'red');
  } else if (kind === 'sort') {
    const b = sc.beltBox();
    spot = b;
    g.dim([b], undefined, 0.66);
  } else g.dim([], undefined, 0.66);
  const title = kind === 'crane' ? t('failJam') : docksFull ? t('fail') : t('failNoMove');
  const sub = kind === 'dock' ? t('failSub') : kind === 'crane' ? t('failJamSub') : kind === 'sort' ? t('failNoMoveSub') : t('failNoHelpSub');
  // How often and from which level the ad continue is offered comes from the panel (ads.cont; default from level 1, twice).
  const hasAd = !!kind && rewardedAvailable() && contAllowed(adRules().cont, dpPlay || chalPlay ? null : current.id, attempt.adContinues);
  const dp = dpPlay;
  // The player's own booster that does this help (+1 Dock, Crane, Sorter): free, so it comes first.
  const boostId: BoosterId | null = kind === 'dock' ? 'dock' : kind === 'crane' ? 'crane' : kind === 'sort' ? 'sorter' : null;
  const boostN = boostId && save.unlocked.includes(boostId) ? save.boosters[boostId] + attempt.help[boostId] : 0;
  const boostBtn = boostId && boostN > 0
    ? `<button class="btn green" data-a="boost">${BOOSTERS.find((b) => b.id === boostId)!.icon}${esc(t('useYours', { n: boostN }))}</button>` : '';
  // Rescue Pack: under the buttons; with no ad continue, no booster and too few coins it is the way on, above them.
  const rescueBig = !!rescuePrice && !hasAd && !boostBtn && save.coins < price;
  const rescueCard = rescuePrice ? rescueCardHtml({ ...packOf(rescue), price: rescuePrice }, rescueBig) : '';
  const m = dp ? dpFailCard(title, kind, hasAd) : modal(`
    <h2>${esc(title)}</h2><p>${esc(sub)}</p>
    ${rescueBig ? rescueCard : ''}
    <div class="acts">
    ${boostBtn}
    ${hasAd ? `<button class="btn ${boostBtn ? 'light' : 'green'}" data-a="ad">${icon.ad}${esc(kind === 'dock' ? t('continueAd') : kind === 'crane' ? t('continueCraneAd') : t('continueSortAd'))}</button>` : ''}
    ${kind ? `<button class="btn ${hasAd || rescueBig || boostBtn ? 'light' : 'green'}" data-a="coins" ${save.coins < price ? 'disabled' : ''}>${icon.coin}${price} · ${esc(kind === 'dock' ? t('continueCoins') : kind === 'crane' ? t('continueCraneCoins') : t('continueSortCoins'))}</button>` : ''}
    ${kind ? '' : `<button class="btn green" data-a="retry">${esc(t('retry'))}</button>`}
    </div>
    ${rescueBig ? '' : rescueCard}
    <div class="failfoot">${kind ? `<button class="link" data-a="retry">${esc(t('retryShort'))}</button>` : ''}<button class="link" data-a="levels">${esc(chalPlay ? t('chal') : t('levels'))}</button></div>`, false, () => {
    Guide.clear('fail');
    liftBoard(0);
  }, 'sheet', { cls: 'failsheet', x: false });
  // 1.3.0: every lost state is a bottom sheet without a close button. The trouble spot stays in sight:
  // when the sheet would cover it, the board slides up.
  requestAnimationFrame(() => liftBoard(spot ? spotBottom(spot) - (window.innerHeight - (m.el.firstElementChild as HTMLElement).offsetHeight) + 14 : 0));
  // The red rings pulse a few times (style.css) and again now and then while the card is up and on top.
  replayWhile(() => document.querySelectorAll('.ring.red'), () => m.el.isConnected && openModals[openModals.length - 1]?.wrap === m.el);
  const resume = (how: 'ad' | 'coins' | 'iap') => {
    m.close();
    attempt.continues++;
    if (how === 'coins') attempt.coinContinues++;
    if (how === 'iap') attempt.iapContinues++;
    scene!.rescue();
  };
  m.on('ad', async (btn) => {
    btn.disabled = true;
    const ok = await showRewarded('continue', statLv());
    btn.disabled = false;
    track('ad_reward', { place: 'continue', ok, lv: statLv() });
    if (!ok) return toast(t('adUnavailable'));
    attempt.adContinues++;
    resume('ad');
  });
  m.on('coins', () => {
    if (spendCoins(price)) resume('coins');
  });
  // The player's booster: the same help as a paid continue, without raising the next continue's price.
  m.on('boost', () => {
    if (!boostId || !scene) return;
    const fromHelp = attempt.help[boostId] > 0;
    if (!fromHelp && save.boosters[boostId] <= 0) return;
    m.close();
    if (fromHelp) attempt.help[boostId]--;
    else save.boosters[boostId]--;
    attempt.boosters++;
    attempt.used[boostId]++;
    track('booster', { lv: statLv(), id: boostId, src: fromHelp ? 'help' : 'stock', place: 'fail' });
    commit();
    scene.rescue();
    renderBoosters();
  });
  m.on('rescue', async (btn) => {
    btn.setAttribute('disabled', '');
    const r = await buy(rescue.id);
    btn.removeAttribute('disabled');
    track('shop', { act: 'buy', id: shopId(rescue.id), r, lv: statLv(), place: 'fail' });
    if (r === 'ok') resume('iap');
    else if (r === 'error') toast(t('buyFailed'));
  });
  const chal = chalPlay;
  const giveUp = () => {
    m.close();
    endAttempt('giveup');
    // A lost challenge or puzzle level does not count against the path (its losing streak drives help there).
    if (!chal && !dp) save.lossStreak++;
    save.stats.fails++;
    commit();
  };
  // Start the level again, or go and pick another one: right on the fail card.
  m.on('retry', () => {
    giveUp();
    if (dp) return void startLevel(0, { dp });
    if (chal) return void startLevel(0, { chal });
    retrying = true;
    startLevel(current!.id);
  });
  m.on('levels', () => {
    const n = current!.id;
    giveUp();
    if (dp) showHome();
    else if (chal) showChallenge();
    else showLevels(n);
  });
}

/** Bottom of a board box on screen, in css px. */
function spotBottom(b: Box) {
  const f = boardFrame();
  return f.top + (b.y + b.h) * f.k;
}

/** Slides the board (and its marks) up by px css pixels, 0 puts it back (a fail sheet over the trouble spot). */
function liftBoard(px: number) {
  document.body.style.setProperty('--lift', `${-Math.max(0, Math.round(px))}px`);
}

/** What "Restore purchases" says: nothing when the player cancelled the App Store sign-in. */
function restoreToast(r: RestoreResult) {
  if (r === 'ok') toast(t('restored'), 'ok');
  else if (r === 'none') toast(t('nothingRestored'));
  else if (r === 'error') toast(t('storeUnavailable'));
}

/**
 * The Android back button, one step back: close the top pop-up (one that cannot be closed, like
 * the fail card, stays and the press is used up), cancel the crane, ask before leaving a level,
 * or go home from another screen. false on the home screen: the caller sends the game to the
 * background then.
 */
export function onBack(): boolean {
  const top = openModals[openModals.length - 1]; // not Array.prototype.at (Safari 15.4+; the game runs from iOS 15)
  if (top) {
    if (top.closable) top.close();
    else top.back?.();
    return true;
  }
  // `current`, not inLevel(): a won board frozen under its win screen is still the level on screen
  // (e.g. Devam closed the screen but the next level could not load); leaving asks, as from play.
  // In play: a pop-up first (above), then an open tip bubble, then the crane, then the quit question.
  if (current) {
    if (tips.back()) return true;
    if (craneActive) setCrane(false);
    else confirmQuit();
    return true;
  }
  const scr = $('#screen');
  // The bag detail steps back to the shelf, like its own back arrow.
  if (!scr.hidden && scr.className.includes('bagdetail')) {
    showBags();
    return true;
  }
  if (!scr.hidden && scr.className !== 'home') {
    showHome();
    return true;
  }
  return false;
}

function confirmQuit() {
  const m = modal(`<h2>${t('quitTitle')}</h2><p>${t('quitConfirm')}</p>
    <button class="btn green" data-a="stay">${t('stay')}</button><button class="link" data-a="quit">${t('quit')}</button>`, true, undefined, '', { x: false, cls: 'confirm' });
  m.on('stay', () => m.close());
  m.on('quit', () => {
    m.close();
    const chal = chalPlay;
    const dp = dpPlay;
    if (scene && scene.sim.status !== 'win') {
      endAttempt('quit');
      if (dp) puzzleFail(dp);
      if (!chal && !dp) save.lossStreak++;
      save.stats.fails++;
      commit();
    }
    if (chal) showChallenge();
    else showHome();
  });
}

// ---------------------------------------------------------------- shop / settings / daily

type ShopTab = 'showcase' | 'coins' | 'look' | 'trails';
/** The Look tab's chips. */
type LookChip = 'set' | 'car' | 'bag' | 'belt';
let lookChip: LookChip = 'set';

/** New items (panel `items[id].new`) the player has not looked at yet, of the given kinds. */
const unseenItems = (kinds?: string[]) => unseen(discover(), shopState(save.owned).items, save.seenNew, owns, kinds);
/** The dot on the bottom menu's Shop tab. */
const shopDot = () => unseenItems().length > 0;
/** Effects tab kinds. */
const FX_KINDS = ['trail', 'tap', 'win'];
/** Look tab kinds. */
const LOOK_KINDS = ['car', 'bag', 'belt', 'set'];

/** Locale key of each item's name: "trail:snow" → trSnow, "tap:ripple" → tpRipple, "win:balloons" → wnBalloons, "car-old" → carOld. */
const NAME_PREFIX: Record<string, string> = { trail: 'tr', tap: 'tp', win: 'wn' };
const nameKey = (id: string) => {
  if (lookKind(id)) return id.replace(/-(\w)/g, (_, ch: string) => ch.toUpperCase()) as 'carOld';
  const [kind, k] = id.split(':');
  return (NAME_PREFIX[kind] + k[0].toUpperCase() + k.slice(1)) as 'trNone';
};
const itemName = (id: string) => t(nameKey(id));
/** The kind of a shop item: a look's (car, bag, belt, set) or an effect's (trail, tap, win). */
const kindOfItem = (id: string) => lookKind(id) ?? id.split(':')[0];
/** The line under an item's big view: each look has its own, effects one per kind. */
const DESC = { trail: 'trailDesc', tap: 'tapDesc', win: 'winDesc' } as unknown as Record<string, 'trailDesc'>;
const descOf = (id: string) => (lookKind(id) ? t(`${nameKey(id)}Desc` as 'carOldDesc') : t(DESC[kindOfItem(id)]));
/** An item's picture: the game's own drawing for a look, a live preview for effects. */
const itemArt = (id: string, big = false) => (lookKind(id) ? lookArt(id, big ? 'big' : 'card') : fxCanvas(id));

/**
 * The struck-through price beside what an item costs: a set with a part already owned shows its
 * missing parts bought one by one; anything on sale, its full price.
 */
const strike = (it: ShopItem) => (it.parts !== null ? `<s>${num(it.parts)}</s>` : it.sale !== null ? `<s>${num(it.price)}</s>` : '');

/** Discount badge: "-%50" in Turkish, "-50%" elsewhere. */
const offText = (it: ShopItem) => {
  const n = Math.round((1 - (it.sale ?? it.price) / it.price) * 100);
  return LANG === 'tr' ? `-%${n}` : `-${n}%`;
};

// ---------------------------------------------------------------- starter pack (1.3.0)

/** "23:59:59": the offer's time left. */
const hms = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor((s % 3600) / 60))}:${pad2(s % 60)}`;
};

/** What the sheet and the card show: the price (from the store), the look, its coins if owned, the value bought one by one. */
function starterInfo() {
  const owned = starterOwnsLook();
  const lookCoins = starterLookCoins();
  const value = starterValue(BOOSTERS.map((b) => ECONOMY.price[b.id]), lookCoins);
  return { owned, lookCoins, value, price: priceOf(STARTER_PACK.id) ?? '', look: STARTER.look as string };
}

/** "One-time" and the live countdown ("23:59:59 left", the words around the time from the locale). */
function starterChips() {
  const [before, after] = esc(t('starterLeft', { t: '\u0000' })).split('\u0000');
  return `<span class="spchips"><span class="sp-once">${esc(t('oneTime'))}</span><span class="sp-left">${icon.clock}${before ? `<small>${before}</small>` : ''}<b data-left>${hms(starterTimeLeft())}</b>${after ? `<small>${after}</small>` : ''}</span></span>`;
}

/** The Showcase's first card while the offer runs (docs: canvas BP11): a tap opens the sheet, its price button buys. */
function starterCardHtml() {
  if (starterTimeLeft() <= 0 || !priceOf(STARTER_PACK.id)) return '';
  const s = starterInfo();
  return `<div class="spcard" data-starter role="button" tabindex="0" aria-label="${esc(`${t('starterTitle')} · ${t('starterDesc', { coins: num(STARTER.coins), n: STARTER.boosters, look: itemName(s.look) })}`)}">
    <span class="spc-art">${lookArt(s.look, 'card')}</span>
    <span class="spc-body">${starterChips()}<b class="spc-title">${esc(t('starterTitle'))}</b><small class="spc-line">${esc(t('starterCardLine', { coins: num(STARTER.coins), b: s.value.boosterCount }))}</small>
      <span class="spc-row"><small>${esc(t('starterValue', { n: num(s.value.total) }))}</small><button class="spc-buy" data-buy="${STARTER_PACK.id}">${esc(s.price)}</button></span></span></div>`;
}

/** The live countdowns on screen tick each second; when the offer ends its card and sheet go. */
let starterTimer: ReturnType<typeof setInterval> | null = null;
function startStarterTicks() {
  if (starterTimer || !document.querySelector('[data-left]')) return;
  starterTimer = setInterval(() => {
    const left = starterTimeLeft();
    const els = document.querySelectorAll<HTMLElement>('[data-left]');
    els.forEach((el) => (el.textContent = hms(left)));
    if (left <= 0) {
      document.querySelectorAll('.spcard').forEach((c) => c.remove());
      starterSheetClose?.();
    }
    if (!els.length || left <= 0) {
      clearInterval(starterTimer!);
      starterTimer = null;
    }
  }, 1000);
}
let starterSheetClose: (() => void) | null = null;

/**
 * The starter pack's sheet (docs: canvas BP10): one-time and the countdown, its three parts (coins, a booster
 * of each kind ×3, the vehicle look; an owned look says it comes as coins), what it is worth bought one by one,
 * the store's price and when it goes. `place`: opened by itself on the home screen, or from the Showcase card.
 */
function showStarterSheet(place: 'sheet' | 'showcase', closeShop?: () => void) {
  const s = starterInfo();
  const lookName = itemName(s.look);
  const m = modal(`${starterChips()}
    <h2 class="sp-title">${esc(t('starterTitle'))}</h2>
    <div class="sp-grid">
      <div class="sp-tile sp-coins">${icon.coin}<span><b>${num(STARTER.coins)}</b><small>${esc(t('starterCoinsLbl'))}</small></span></div>
      <div class="sp-tile sp-look"><span class="sp-lookart">${lookArt(s.look, 'card')}</span><b>${esc(lookName)}</b><small>${esc(s.owned ? t('starterOwned', { look: lookName, coins: num(s.lookCoins) }) : t('starterLookLbl'))}</small></div>
      <div class="sp-tile sp-boost"><span class="sp-bs">${BOOSTERS.map((b) => `<span class="sp-b">${b.icon}<i>${STARTER.boosters}</i></span>`).join('')}</span><span><b>${esc(t('eachBooster', { n: STARTER.boosters }))}</b><small>${esc(BOOSTERS.map((b) => b.name()).join(' · '))}</small></span></div>
    </div>
    <div class="sp-value"><b>${icon.coin}${esc(t('starterValue', { n: num(s.value.total) }))}</b><small>${esc(t('starterValueSub', { coins: num(STARTER.coins), b: s.value.boosterCount, bc: num(s.value.boosters), lc: num(s.value.look) }))}</small></div>
    <button class="btn green sp-buy" data-a="buy" ${s.price ? '' : 'disabled'}>${esc(s.price || '—')}</button>
    <p class="sp-foot">${esc(t('starterFoot', { h: starterRules().hours }))}</p>`, true, () => {
    starterSheetClose = null;
    refreshShopTabCount();
  }, 'sheet', { cls: 'starter' });
  // The offer's time may have just started (its first sheet): the tab shows "24 sa" behind it at once (QA B-11).
  refreshShopTabCount();
  starterSheetClose = () => m.close();
  fitText(m.el, '.sp-title');
  startStarterTicks();
  m.on('buy', async () => {
    const btn = m.el.querySelector<HTMLButtonElement>('.sp-buy');
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    const r = await buy(STARTER_PACK.id);
    btn.disabled = false;
    track('shop', { act: 'buy', id: shopId(STARTER_PACK.id), r, lv: save.level, place });
    if (r === 'error') toast(t('buyFailed'));
    if (r === 'ok') {
      m.close();
      closeShop?.();
      if (!scene) showHome();
    }
  });
}

/**
 * Shop: coin packs and "no ads" (store purchases), then looks (vehicles, bags, belts, sets) and effects
 * bought with coins. Prices, what is for sale and campaigns (a discount, or free to claim) come from the panel;
 * a claimed or bought item is the player's for good.
 */
function showShop(tab: ShopTab = 'coins', open?: string) {
  const rules = discover();
  if (tab === 'showcase' && !rules.showcase) tab = 'look';
  if (open && lookKind(open)) lookChip = lookKind(open)!;
  const ready = storeReady();
  track('shop', { act: 'open', lv: save.level, ready, game: !!scene, tab });
  const noads = PRODUCTS.find((p) => p.kind === 'noads')!;
  const packs = PRODUCTS.filter((p) => p.kind === 'coins');
  const price = (id: string) => priceOf(id) ?? '—';
  const tabBtn = (id: ShopTab, label: string) => `<button class="stab" data-tab-s="${id}" role="tab">${esc(label)}</button>`;
  let stopSeen = () => {};
  const m = modal(`
    <div class="sheethead"><h2>${t('shop')}</h2><span class="have">${icon.coin}<b data-have>${num(save.coins)}</b></span></div>
    <div class="shoptabs${rules.showcase ? ' k4' : ''}" role="tablist">${rules.showcase ? tabBtn('showcase', t('shopShowcase')) : ''}${tabBtn('coins', t('shopCoins'))}${tabBtn('look', t('shopLook'))}${tabBtn('trails', t('shopTrails'))}</div>
    <div class="shopbody mscroll"></div>`, true, () => stopSeen(), 'sheet', { cls: 'shop' });
  const body = $('.shopbody', m.el);
  let cur: ShopTab = tab;
  // The No-Ads Pack first while it is for sale; the plain "Remove ads" under it is then "Remove ads only".
  const plus = adFreeOffered('noadsplus') ? packOf(NOADS_PLUS) : null;
  const packRow = (p: (typeof packs)[number], i: number) => `<button class="sitem" data-buy="${p.id}" ${priceOf(p.id) ? '' : 'disabled'}>
        <span class="si-icon coins p${i}">${icon.coin}</span><span class="si-text"><b>${t('coinPack', { n: num(p.coins) })}</b>${p.boosters ? `<small>${t('plusBoosters', { n: p.boosters })}</small>` : ''}</span>
        <em>${price(p.id)}</em></button>`;
  const today = dayNum(Date.now());
  const coinsHtml = () => `${ready ? '' : `<p class="warn">${t('storeUnavailable')}</p>`}
    <div class="shoplist rise">
      ${plus ? plusCardHtml(plus) : ''}
      <button class="sitem noads" data-buy="${noads.id}" ${save.noAds || !priceOf(noads.id) ? 'disabled' : ''}>
        <span class="si-icon">${icon.noads}</span><span class="si-text"><b>${t(plus ? 'noAdsOnly' : 'noAdsTitle')}</b><small>${t('noAdsDesc')}</small></span>
        <em>${save.noAds ? t('owned') : price(noads.id)}</em></button>
      ${packs.map(packRow).join('')}
    </div>
    <button class="link" data-a="restore">${t('restore')}</button>`;
  const cardHtml = (it: ShopItem) => {
    const mine = owns(it.id);
    const using = inUse(it.id);
    const cost = it.sale ?? it.price;
    const art = itemArt(it.id);
    const badge = mine ? '' : it.sale === 0 ? `<span class="cs-badge free">${esc(t('freeTag'))}</span>` : it.sale !== null ? `<span class="cs-badge off">${offText(it)}</span>` : '';
    const btn = using ? `<span class="cs-btn on">${esc(t('inUse'))}</span>`
      : mine ? `<span class="cs-btn use">${esc(t('use'))}</span>`
        : cost === 0 ? `<span class="cs-btn free">${esc(t('claimFree'))}</span>`
          : `<span class="cs-btn buy ${save.coins < cost ? 'short' : ''}">${strike(it)}${icon.coin}${num(cost)}</span>`;
    const fresh = isNewCard(rules, it, save.seenNew, owns, today) ? `<span class="cs-badge new">${esc(t('newBadge'))}</span>` : '';
    return `<button class="cosm ${using ? 'using' : ''} ${lookKind(it.id) ? 'look' : ''}" data-item="${it.id}" aria-label="${esc(itemName(it.id))}"><span class="cs-art ${it.kind}">${art}${badge}${fresh}</span><b>${esc(itemName(it.id))}</b>${btn}</button>`;
  };
  const priceBtn = (it: ShopItem) => {
    const cost = it.sale ?? it.price;
    if (owns(it.id)) return `<span class="cs-btn ${inUse(it.id) ? 'on' : 'use'}">${esc(t(inUse(it.id) ? 'inUse' : 'use'))}</span>`;
    return cost === 0 ? `<span class="cs-btn free">${esc(t('claimFree'))}</span>`
      : `<span class="cs-btn buy ${save.coins < cost ? 'short' : ''}">${icon.coin}${num(cost)}</span>`;
  };
  const showcase = () => showcaseHtml({
    items: shopState(save.owned).items, rules, owns, inUse, card: cardHtml, name: itemName, priceBtn,
    coinRows: (plus ? plusCardHtml(plus) : '') + packs.slice(0, 2).map(packRow).join(''),
    canTry: (id) => canTryItem(id, rules) !== 'no',
    art: (id) => itemArt(id, true),
    tx: { featured: t('featured'), newLooks: t('newLooks'), newEffects: t('newEffects'), allLooks: t('allLooks'), seeAll: t('seeAll'), coins: t('shopCoins'), allPacks: t('allPacks'), tryShort: t('tryShort') },
  });
  /** Dots on the Look and Effects tabs while they hold new items not seen yet. */
  const tabDots = () => {
    const want: Record<string, boolean> = { look: unseenItems(LOOK_KINDS).length > 0, trails: unseenItems(FX_KINDS).length > 0 };
    m.el.querySelectorAll<HTMLElement>('.stab[data-tab-s]').forEach((b) => {
      const on = !!want[b.dataset.tabS!];
      const dot = b.querySelector('.dot');
      if (on && !dot) b.insertAdjacentHTML('beforeend', '<i class="dot"></i>');
      if (!on && dot) dot.remove();
    });
  };
  const cosmHtml = (tabKind: 'look' | 'trail') => {
    const st = shopState(save.owned);
    const shown = (kind: string) => st.items.filter((i) => i.kind === kind && (i.on || owns(i.id)));
    // The Look tab: one kind at a time (Sets, Vehicle, Bag, Belt chips); the standard look of each slot
    // first, so the player can go back to it.
    if (tabKind === 'look') {
      const chip = (k: LookChip, label: string) => `<button class="lchip ${lookChip === k ? 'on' : ''}" data-chip="${k}">${esc(label)}</button>`;
      const list = shown(lookChip);
      const std = lookChip !== 'set' ? `<button class="cosm look std ${outfit()[lookChip] === '' ? 'using' : ''}" data-std="${lookChip}" aria-label="${esc(t('lookStd'))}"><span class="cs-art">${lookArt(`std-${lookChip}`)}</span><b>${esc(t('lookStd'))}</b><span class="cs-btn ${outfit()[lookChip] === '' ? 'on' : 'use'}">${esc(t(outfit()[lookChip] === '' ? 'inUse' : 'use'))}</span></button>` : '';
      const saleHereL = st.sale && list.some((i) => i.sale !== null && !owns(i.id));
      return `<div class="lchips" role="group">${chip('set', t('chipSets'))}${chip('car', t('chipCar'))}${chip('bag', t('chipBag'))}${chip('belt', t('chipBelt'))}</div>
        ${saleHereL ? `<div class="salebar"><b>${esc(st.sale!.banner || t('saleTitle'))}</b><span>${esc(leftText(st.sale!.ends))}</span></div>` : ''}
        <div class="cosmgrid">${std}${list.map(cardHtml).join('')}</div>`;
    }
    // The Effects tab: trails, then tap effects and win celebrations, each section only once
    // something in it is for sale (a section with only its free standard item stays hidden).
    const kinds = ['trail', 'tap', 'win'].filter((k) => k === 'trail' || shown(k).some((i) => !FREE_ITEMS.includes(i.id)));
    const all = kinds.flatMap(shown);
    const saleHere = st.sale && all.some((i) => i.sale !== null && !owns(i.id));
    const SEC = { trail: 'secTrails', tap: 'secTap', win: 'secWin' } as unknown as Record<string, 'secTrails'>;
    return `${saleHere ? `<div class="salebar"><b>${esc(st.sale!.banner || t('saleTitle'))}</b><span>${esc(leftText(st.sale!.ends))}</span></div>` : ''}
      ${kinds.map((k) => `${kinds.length > 1 ? `<h3 class="cs-sec">${esc(t(SEC[k]))}</h3>` : ''}<div class="cosmgrid">${shown(k).map(cardHtml).join('')}</div>`).join('')}`;
  };
  let starterCounted = false;
  const render = (next: ShopTab) => {
    cur = next;
    m.el.querySelectorAll<HTMLElement>('[data-tab-s]').forEach((b) => {
      b.classList.toggle('on', b.dataset.tabS === next);
      b.setAttribute('aria-selected', String(b.dataset.tabS === next));
    });
    body.innerHTML = next === 'coins' ? coinsHtml() : next === 'showcase' ? starterCardHtml() + showcase() : cosmHtml(next === 'look' ? 'look' : 'trail');
    // The starter pack's card leads the Showcase while the offer runs (counted once per shop opening).
    if (next === 'showcase' && body.querySelector('.spcard') && !starterCounted) {
      starterCounted = true;
      starterShow('showcase');
    }
    startStarterTicks();
    // In the Showcase the effect previews play 4 s each (one at a time) when they come into view, then hold
    // still: the shop opens there, and opening it should cost little (the Effects tab keeps them moving).
    startTrailPreviews(body, next === 'showcase' ? 4000 : 0);
    tabDots();
    const have = m.el.querySelector('[data-have]');
    if (have) have.textContent = num(save.coins);
    // The sheet was measured with the first tab: a longer tab must scroll (dragToClose's "fit" turns scrolling off).
    const card = m.el.firstElementChild as HTMLElement;
    body.scrollTop = 0;
    card.classList.toggle('fit', sheetFits(card));
    requestAnimationFrame(() => card.classList.toggle('fit', sheetFits(card)));
  };
  render(tab);
  if (open && !owns(open)) showItem(open, () => refreshCards(), (to) => render(to), () => m.close());
  // A new card counts as seen after a second at least half on screen (dots and "NEW" use it).
  if (rules.newDot) {
    stopSeen = watchSeen(body, (id) => !(id in save.seenNew) && unseenItems().includes(id), (id) => {
      save.seenNew = { ...save.seenNew, [id]: today };
      commit();
      tabDots();
    });
  }
  /**
   * After "use", a buy or a claim: only the cards' buttons and marks change. Each card keeps its
   * picture (and a running trail preview keeps going), so nothing on screen starts over.
   */
  const refreshCards = () => {
    const st = shopState(save.owned);
    body.querySelectorAll<HTMLElement>('.cosm[data-item]').forEach((old) => {
      const it = st.items.find((i) => i.id === old.dataset.item);
      if (!it) return;
      const tmp = document.createElement('div');
      tmp.innerHTML = cardHtml(it);
      const fresh = tmp.firstElementChild as HTMLElement;
      const oldPic = old.querySelector('.cs-art')?.firstElementChild;
      const newPic = fresh.querySelector('.cs-art')?.firstElementChild;
      if (oldPic && newPic) newPic.replaceWith(oldPic);
      old.replaceWith(fresh);
    });
    const feat = body.querySelector<HTMLElement>('.kzfeat[data-item]');
    const fi = feat && st.items.find((i) => i.id === feat.dataset.item);
    if (feat && fi) {
      feat.querySelector('[data-try]')?.remove();
      const btn = feat.querySelector('.cs-btn');
      if (btn) btn.outerHTML = priceBtn(fi);
    }
    const have = m.el.querySelector('[data-have]');
    if (have) have.textContent = num(save.coins);
  };
  const use = (id: string) => {
    setInUse(id);
    commit();
    track('cosm', { id, act: 'use' });
  };
  m.el.addEventListener('click', async (e) => {
    const el = e.target as HTMLElement;
    const tb = el.closest('[data-tab-s]') as HTMLElement | null;
    if (tb) return render(tb.dataset.tabS as ShopTab);
    const ch = el.closest('[data-chip]') as HTMLElement | null;
    if (ch) {
      lookChip = ch.dataset.chip as LookChip;
      return render('look');
    }
    const sd = el.closest('[data-std]') as HTMLElement | null;
    if (sd) {
      // Back to the standard vehicle, bag or belt.
      save[sd.dataset.std as Slot] = '';
      wantLooks(outfit());
      commit();
      track('cosm', { id: `std-${sd.dataset.std}`, act: 'use' });
      haptic.light();
      return render('look');
    }
    const tr = el.closest('[data-try]') as HTMLElement | null;
    if (tr) return startTry(tr.dataset.try!, () => m.close());
    const card = el.closest('[data-item]') as HTMLElement | null;
    if (card) {
      const id = card.dataset.item!;
      if (owns(id)) {
        use(id);
        haptic.light();
        // Wearing a set (or one of its parts) changes other cards and the standard card too.
        return lookKind(id) ? render(cur) : refreshCards();
      }
      return showItem(id, refreshCards, (to) => render(to), m.close);
    }
    const b = el.closest('[data-buy]') as HTMLButtonElement | null;
    if (!b && el.closest('[data-starter]')) return showStarterSheet('showcase', () => m.close());
    if (!b || b.disabled) return;
    b.disabled = true;
    const isPlus = b.dataset.buy === NOADS_PLUS.id;
    const isStarter = b.dataset.buy === STARTER_PACK.id;
    plusBuying = isPlus;
    const r = await buy(b.dataset.buy!).finally(() => (plusBuying = false));
    b.disabled = false;
    track('shop', { act: 'buy', id: shopId(b.dataset.buy!), r, lv: save.level, ...(isPlus ? { place: cur === 'showcase' ? 'showcase' : 'card' } : isStarter ? { place: 'showcase' } : {}) });
    if (r === 'error') toast(t('buyFailed'));
    if (r === 'ok') {
      m.close();
      if (!scene) showHome();
      if (plusToCelebrate) showPlusCelebration();
    }
  });
  m.on('restore', async () => {
    const had = save.noAds;
    const r = await restore();
    if (r === 'ok' && save.noAds && !had) toast(t('adFreeRestored'), 'ok');
    else restoreToast(r);
    if (save.noAds !== had) {
      m.close();
      if (!scene) showHome();
    }
  });
}

/** What a pack holds, with the store's price. */
const packOf = (p: ProductDef): Pack => ({ id: p.id, coins: p.coins, boosters: p.boosters, price: priceOf(p.id) ?? '' });
/** The pack is being bought: its celebration waits until the shop has closed. */
let plusBuying = false;
let plusToCelebrate = false;

/** After the first purchase of the pack: full screen, like a win, without confetti. */
function showPlusCelebration() {
  plusToCelebrate = false;
  const m = modal(plusCelebrationHtml(packOf(NOADS_PLUS)), false, undefined, 'moment', { cls: 'kzcelm' });
  sfx.star(2);
  haptic.success();
  m.on('ok', () => m.close());
}

/**
 * Whether "Try in a level" is offered for an item: 'yes', 'used' (`tryIt` on and this item was tried
 * already: once each, ever) or 'no'. With `tryIt` off looks can be tried any time; with it on
 * effects can be tried too when `tryIt.effects` is on. Only from the menus, never mid-level.
 */
function canTryItem(id: string, rules = discover()): 'yes' | 'used' | 'no' {
  if (scene || owns(id) || !canPlay(save.level)) return 'no';
  const r = rules.tryIt;
  if (!lookKind(id) && !(r && r.effects)) return 'no';
  if (!r) return 'yes';
  return canTryOnce(r, save.tried, id) ? 'yes' : 'used';
}

/** Plays the next path level once with the item (with `tryIt` on, the item is then tried for good). */
function startTry(id: string, closeShop: () => void) {
  if (canTryItem(id) !== 'yes') return;
  if (discover().tryIt) save.tried = markTried(save.tried, id);
  commit();
  track('cosm', { id, act: 'try' });
  closeShop();
  closeModal();
  startLevel(save.level, { tryItem: id });
}

/**
 * A look or effect not owned yet: a big picture (a look: a small piece of the play screen; colour dots
 * turn its vehicle), its line, its price, buy (or claim when free) and a try in one level.
 */
function showItem(id: string, refresh: () => void, toTab: (t: ShopTab) => void, closeShop: () => void) {
  const it = shopState(save.owned).items.find((i) => i.id === id);
  if (!it) return;
  const kind = kindOfItem(id);
  const cost = it.sale ?? it.price;
  const sale = shopState(save.owned).sale;
  const short = save.coins < cost;
  const tryState = canTryItem(id);
  const dots = kind === 'car' || kind === 'set'
    ? `<div class="cdots" role="group">${[0, 1, 2, 3, 4, 5, 6, 7].map((c) => `<button class="cdot ${c === 1 ? 'on' : ''}" data-color="${c}" style="--c:${BAG_COLORS[c]}" aria-label="${c + 1}"></button>`).join('')}</div>` : '';
  const m = modal(`
    <div class="cd-art ${kind}">${itemArt(id, true)}</div>${dots}
    <div class="cd-head"><h2>${esc(itemName(id))}</h2>${it.sale === 0 ? `<span class="cs-badge free">${esc(t('freeTag'))}</span>` : it.sale !== null ? `<span class="cs-badge off">${offText(it)}</span>` : ''}</div>
    <p>${esc(descOf(id))}</p>
    ${cost > 0 ? `<div class="cd-price">${strike(it)}<b>${icon.coin}${num(cost)}</b></div>` : ''}
    ${it.sale !== null && sale ? `<span class="cd-left">${esc(leftText(sale.ends))}</span>` : ''}
    ${short && cost > 0
      ? `<button class="btn green" data-a="coins">${esc(t('buyShort', { n: num(cost - save.coins) }))}</button>`
      : `<button class="btn green" data-a="get">${esc(cost === 0 ? t('claimFree') : t('buyFor', { p: num(cost) }))}</button>`}
    ${tryState === 'yes' ? `<button class="btn light kztry" data-a="try">${esc(t('tryIt'))}</button>` : ''}
    ${tryState === 'used' ? `<button class="btn light kztried" disabled>${esc(t('tried'))}</button>` : ''}`, true, undefined, 'sheet', { cls: 'cosmdetail' });
  // Colour dots: the picture's middle vehicle takes that colour.
  m.el.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((b) => b.addEventListener('click', () => {
    const img = m.el.querySelector<HTMLImageElement>('.cd-art img');
    if (img) drawLookArt(img, id, Number(b.dataset.color));
    m.el.querySelectorAll('.cdot').forEach((d) => d.classList.toggle('on', d === b));
  }));
  fitText(m.el, '.btn');
  startTrailPreviews(m.el);
  m.on('get', () => {
    if (owns(id)) return m.close();
    if (cost > 0 && !spendCoins(cost)) {
      m.close();
      return toTab('coins');
    }
    save.owned = grantLook(save.owned, id);
    setInUse(id);
    commit();
    track('cosm', { id, act: cost === 0 ? 'claim' : 'buy', price: cost, sale: it.sale !== null ? 1 : 0 });
    sfx.coin();
    haptic.success();
    toast(t('itsYours'), 'ok');
    m.close();
    refresh();
  });
  m.on('coins', () => {
    m.close();
    toTab('coins');
  });
  m.on('try', () => {
    m.close();
    startTry(id, closeShop);
  });
}

/**
 * After a tried item's attempt (panel `tryIt` on): "Trial over, did you like it?" with its look, the
 * player's coins and a buy button; short of coins, how many are missing and a way to the coin packs.
 * The other button keeps what the player uses now. No pressure: it shows once per try.
 */
function showTrialOver(id: string): Promise<void> {
  const it = shopState(save.owned).items.find((i) => i.id === id);
  if (!it || owns(id)) return Promise.resolve();
  const kind = kindOfItem(id);
  const cost = it.sale ?? it.price;
  const short = Math.max(0, cost - save.coins);
  // What the player keeps using instead: the look worn in that slot (or the standard one), or the effect in use.
  const worn = kind === 'set' ? '' : kind === 'car' || kind === 'bag' || kind === 'belt' ? outfit()[kind] : '';
  const keepName = lookKind(id)
    ? (worn ? itemName(worn) : t('lookStd'))
    : itemName(kind === 'trail' ? `trail:${trailInUse()}` : kind === 'tap' ? `tap:${tapInUse()}` : `win:${winInUse()}`);
  track('cosm', { id, act: 'trialover' });
  return new Promise((done) => {
    const m = modal(`
      <div class="cd-art ${kind}">${itemArt(id, true)}</div>
      <span class="kzover">${esc(t('trialOver'))}</span>
      <h2>${esc(t('likeIt'))}</h2>
      <div class="kzname"><b>${esc(itemName(id))}</b><span class="have">${icon.coin}<b>${num(save.coins)}</b></span></div>
      ${short > 0
        ? `<p class="kzshort">${esc(t('coinsShort', { n: num(short) }))}</p><button class="btn green" data-a="coins">${esc(t('getCoins'))}</button>`
        : `<button class="btn green" data-a="get">${esc(cost === 0 ? t('claimFree') : t('buyFor', { p: num(cost) }))}</button>`}
      <button class="btn light" data-a="keep">${esc(t('keepUsing', { name: keepName }))}</button>`, true, done, 'sheet', { cls: 'cosmdetail kztrial' });
    startTrailPreviews(m.el);
    m.on('get', () => {
      if (!owns(id) && (cost === 0 || spendCoins(cost))) {
        save.owned = grantLook(save.owned, id);
        setInUse(id);
        commit();
        track('cosm', { id, act: cost === 0 ? 'claim' : 'buy', price: cost, sale: it.sale !== null ? 1 : 0, from: 'trial' });
        sfx.coin();
        haptic.success();
        toast(t('itsYours'), 'ok');
      }
      m.close();
    });
    m.on('coins', () => {
      m.close();
      showShop('coins');
    });
    m.on('keep', () => m.close());
  });
}

function showSettings() {
  const m = modal(`
    <h2>${t('settings')}</h2>
    <span class="sec-h">${t('secGame')}</span>
    <label class="row"><span>${t('sound')}</span><input type="checkbox" data-k="sound" ${save.sound ? 'checked' : ''}><i class="switch"></i></label>
    <label class="row"><span>${t('music')}</span><input type="checkbox" data-k="music" ${save.music ? 'checked' : ''}><i class="switch"></i></label>
    <label class="row"><span>${t('haptics')}</span><input type="checkbox" data-k="haptics" ${save.haptics ? 'checked' : ''}><i class="switch"></i></label>
    <label class="row"><span>${t('colorBlind')}<small class="rowsub">${t('colorBlindDesc')}</small></span><input type="checkbox" data-k="colorBlind" ${save.colorBlind ? 'checked' : ''}><i class="switch"></i></label>
    ${notifySupported() && notifyRules() ? `<label class="row"><span>${t('notifications')}</span><input type="checkbox" data-notify ${save.notify === 'on' ? 'checked' : ''}><i class="switch"></i></label>` : ''}
    <label class="row"><span>${t('language')}</span><select data-lang>
      <option value="auto" ${save.lang === 'auto' ? 'selected' : ''}>${t('langAuto')}</option>
      ${LANGS.map((l) => `<option value="${l}" ${save.lang === l ? 'selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}
    </select></label>
    <span class="sec-h">${t('secPrivacy')}</span>
    <label class="row"><span>${t('shareStats')}<small class="rowsub">${t('shareStatsDesc')}</small></span><input type="checkbox" data-k="analytics" ${save.analytics ? 'checked' : ''}><i class="switch"></i></label>
    <div class="row pid"><span>${t('playerId')}<small class="rowsub">${t('playerIdDesc')}</small></span>
      <span class="pidline"><code>${esc(save.pid)}</code><button class="chipbtn" data-a="copyId">${t('copy')}</button></span></div>
    <div class="links"><button class="link" data-a="restore">${t('restore')}</button>${needsPrivacyOptions() ? `<button class="link" data-a="privacyOptions">${t('privacyOptions')}</button>` : ''}</div>
    <div class="links"><button class="link" data-a="privacy">${t('privacy')}</button><button class="link" data-a="support">${t('support')}</button><button class="link danger" data-a="reset">${t('resetProgress')}</button></div>
    <small class="ver">${t('version', { v: import.meta.env.MODE === 'staging' && !import.meta.env.DEV ? `${APP_VERSION_FULL} · TEST` : APP_VERSION_FULL })}</small>`, true, undefined, 'sheet', { cls: 'settings' });
  m.el.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement;
    if (inp.dataset.lang !== undefined) {
      save.lang = (inp as unknown as HTMLSelectElement).value as Lang | 'auto';
      commit();
      setLang(save.lang);
      m.close();
      showHome();
      showSettings();
      return;
    }
    if (inp.dataset.notify !== undefined) {
      if (!inp.checked) return void turnOff();
      void askPermission('settings').then((r) => {
        inp.checked = r === 'on';
        if (r === 'denied') toast(t('notifyDenied'));
      });
      return;
    }
    const k = inp.dataset.k as 'sound' | 'music' | 'haptics' | 'analytics' | 'colorBlind';
    if (k) {
      save[k] = inp.checked;
      commit();
      if (k === 'sound' || k === 'music') refreshAudio();
      // The game's textures are drawn again with (or without) symbols when the next level opens.
      if (k === 'colorBlind') setSymbols(inp.checked);
      // Turning statistics off stops sending (and drops what was not sent yet); the player ID stays,
      // so turning them on again carries on as the same player (user's choice, 2026-12-12). Only a
      // progress reset makes a new ID.
      if (k === 'analytics' && !inp.checked) void clearEvents();
    }
  });
  m.on('restore', async () => {
    restoreToast(await restore());
  });
  m.on('privacyOptions', () => void showPrivacyOptions());
  m.on('copyId', async () => {
    try {
      await navigator.clipboard.writeText(save.pid);
      toast(t('copied'), 'ok');
    } catch {
      // Clipboard not allowed here: the ID stays visible to copy by hand.
    }
  });
  m.on('privacy', () => void openUrl(PRIVACY_URL));
  m.on('support', () => void openUrl(SUPPORT_URL));
  m.on('reset', () => {
    const c = modal(`<div class="warnic">${icon.warn}</div><h2>${t('resetTitle')}</h2><p>${t('resetDesc')}</p>
      <button class="btn red" data-a="yes">${t('resetBtn')}</button><button class="link" data-a="no">${t('cancel')}</button>`, true, undefined, '', { x: false, cls: 'confirm' });
    c.on('no', () => c.close());
    c.on('yes', async () => {
      const noAds = save.noAds;
      await resetSave();
      save.noAds = noAds;
      commit();
      c.close();
      m.close();
      showHome();
    });
  });
}

async function openUrl(url: string) {
  if (IS_NATIVE) await Browser.open({ url });
  else window.open(url, '_blank', 'noopener');
}

// ---------------------------------------------------------------- daily ticket, chest, rescue (1.2.0)

const CHEST_KEY = { bronze: 'chestBronze', silver: 'chestSilver', gold: 'chestGold' } as const;
const chestName = (c: ChestDef) => t(CHEST_KEY[c.tier]);
const TICKET_ICON = { coins: icon.coin, crane: icon.crane, sorter: icon.sorter, dock: icon.dock };
const TICKET_KEY = { crane: 'tkCrane', sorter: 'tkSorter', dock: 'tkDock' } as const;
/** "80" for coins, else the item's name ("Vinç"). */
const ticketText = (kind: keyof typeof TICKET_ICON, n: number) => (kind === 'coins' ? num(n) : `${t(TICKET_KEY[kind])}${n > 1 ? ` ×${n}` : ''}`);

/**
 * The daily ticket sheet: the streak, the week's six tickets and the 7th-day chest, tomorrow's
 * ticket, and today's to take. The ticket does not need a win: it is there every day, and the
 * streak only says which day of the strip it is. While a missed day can still be saved, the
 * gift button opens the rescue first.
 */
function showDaily() {
  if (rescueOffered()) return showRescue();
  const sk = streakInfo();
  const can = ticketAvailable();
  const pos = sk.pos;
  const cyc = sk.cycle;
  // Streak hidden by the panel: six tickets, no streak line, no chest.
  const shown = streakShown();
  const chest = shown ? rewardOf(Math.ceil(pos / 7) * 7).chest! : null;
  const cell = (d: number) => {
    const tk = settings12().tickets[d - 1];
    const done = d < cyc || (d === cyc && !can);
    const cls = done ? 'done' : d === cyc ? 'today' : '';
    return `<div class="tk ${cls}"><small>${esc(t('dailyDay', { n: d }))}</small>${TICKET_ICON[tk.kind]}<b>${esc(ticketText(tk.kind, tk.n))}</b>${done ? `<span class="ok">${icon.okc}</span>` : ''}</div>`;
  };
  const chestDone = cyc === 7 && !can;
  const head = !shown ? '' : sk.n
    ? `<div class="sk"><span class="skn">${sk.n}</span><b>${esc(t('streakDays', { n: sk.n }))}</b></div>`
    : `<div class="sk none"><span class="skn">${icon.stag}</span><b>${esc(t('streakNone'))}</b></div>`;
  const today7 = rewardOf(pos);
  const label = today7.chest ? t('claimItem', { item: chestName(today7.chest) }) : today7.ticket!.kind === 'coins' ? t('claimCoins', { n: num(today7.ticket!.n) }) : t('claimItem', { item: ticketText(today7.ticket!.kind, today7.ticket!.n) });
  const m = modal(`<h2>${esc(t('daily'))}</h2>${head}
    <div class="tks ${chest ? '' : 'six'}">${[1, 2, 3, 4, 5, 6].map(cell).join('')}
      ${chest ? `<div class="tk chest ${chest.tier} ${chestDone ? 'done' : cyc === 7 && can ? 'today' : ''}">${chestIcon(chest.tier)}<span><small>${esc(t('dailyDay', { n: 7 }))}</small><b>${esc(chestName(chest))}</b></span>${chestDone ? `<span class="ok">${icon.okc}</span>` : ''}</div>` : ''}</div>
    <button class="btn green" data-a="claim" ${can ? '' : 'disabled'}>${esc(can ? label : t('claim'))}</button>`, true, undefined, 'sheet', { cls: 'daily12' });
  fitText(m.el, 'h2, .sk b, .tk b');
  const after = () => {
    showHome();
    // The first daily gift is when the game offers to say when the next one is ready (once).
    if (notifySupported() && save.notify === 'ask' && notifyRules()) setTimeout(askNotify, 450);
    else void reschedule();
  };
  m.on('claim', () => {
    const got = claimTicket();
    if (!got) return;
    sfx.coin();
    haptic.success();
    m.close();
    if (got.chest) return showChest(got.pos, got.chest, after);
    after();
  });
}

/**
 * The 7th day: the chest opens, full screen. Its tier grows with the streak's week (bronze, silver,
 * gold) and then stays gold. Already given when this shows; "2 KATI AL" adds it once more.
 */
// Development only: open the full-screen moments straight away, for the text-fit check of every language.
if (import.meta.env.DEV) {
  Object.assign(window, {
    __moments: {
      chest: (tier: ChestDef['tier']) => showChest(7, { tier, from: 1, coins: 150, crane: 1, sorter: 1, dock: 1 }, () => {}),
      gifts: () => showGifts([{ id: 1, coins: 1500, crane: 2, sorter: 1, dock: 1, note: '' }, { id: 2, coins: 500, crane: 0, sorter: 0, dock: 0, note: '' }]),
      city: (g: number) => cityBoard(g),
    },
  });
}

function showChest(pos: number, c: ChestDef, then: () => void) {
  const r: Reward = c;
  let x2 = false;
  const tiles = [
    r.coins ? `<div class="tile wide">${icon.coin}+${num(r.coins)}</div>` : '',
    r.crane ? `<div class="tile">${icon.crane}${r.crane}</div>` : '',
    r.sorter ? `<div class="tile">${icon.sorter}${r.sorter}</div>` : '',
    r.dock ? `<div class="tile">${icon.dock}${r.dock}</div>` : '',
  ].join('');
  const top = c.tier === 'gold';
  const adOk = settings12().chestAd && rewardedAvailable();
  const m = modal(`
    <div class="cfall" aria-hidden="true"></div>
    <div class="hero chesthero ${c.tier}">
      <small class="cdays">${esc(t('chestDays', { n: pos }))}</small>
      <div class="ribbon">${esc(t('chestWow', { name: chestName(c) }))}</div>
      <div class="chestart"><i class="rays" aria-hidden="true"></i>${chestIcon(c.tier, true)}</div>
    </div>
    <div class="panel">
      <div class="tiles">${tiles}</div>
      <div class="skline">${icon.stag}<span><b>${esc(t('chestNext', { n: pos + 1 }))}</b>${top ? `<small>${esc(t('chestTop'))}</small>` : ''}</span></div>
      <button class="btn green" data-a="ok">${esc(t('collect'))}</button>
      ${adOk ? `<button class="btn light" data-a="double">${icon.ad}${esc(t('doubleShort'))}</button>` : ''}
    </div>`, false, () => {
    chestClaimed(x2);
    then();
  }, 'moment', { cls: 'chestm' });
  confetti(m.el.querySelector('.cfall') as HTMLElement);
  sfx.star(2);
  setTimeout(() => haptic.medium(), 600);
  m.on('ok', () => m.close());
  m.on('double', async (btn) => {
    btn.disabled = true;
    const ok = await showRewarded('chest', 0);
    track('ad_reward', { place: 'chest', ok, lv: 0 });
    if (!ok) {
      btn.disabled = false;
      return toast(t('adUnavailable'));
    }
    doubleChest(r);
    x2 = true;
    save.lastAdAt = Date.now();
    commit();
    sfx.coin();
    btn.remove();
    m.el.querySelectorAll('.tile').forEach((el) => el.classList.add('x2'));
    m.el.querySelectorAll('.tile').forEach((el, i) => {
      const k = (['coins', 'crane', 'sorter', 'dock'] as const).filter((x) => r[x])[i];
      if (k) el.lastChild!.textContent = k === 'coins' ? `+${num(r.coins * 2)}` : String(r[k] * 2);
    });
  });
}

/**
 * Exactly one day missed: the streak can be saved today only, with an ad or coins (each switched
 * on or off in the panel), or let go ("Baştan başla"). Closing it means "later" (today).
 */
function showRescue() {
  const r = settings12().rescue;
  const n = save.streak.n;
  const m = modal(`<h2>${esc(t('rescueTitle'))}</h2>
    <div class="rsc"><span class="rtag">${icon.stag}</span><b>${esc(t('rescueDays', { n }))}<i aria-hidden="true"></i></b></div>
    <p class="rtext">${esc(t('rescueText', { n }))}</p>
    ${r.ad ? `<button class="btn green" data-a="ad">${icon.ad}${esc(t('rescueAd'))}</button>` : ''}
    ${r.coins ? `<button class="btn ${r.ad ? 'light' : 'green'}" data-a="coins" ${save.coins < r.price ? 'disabled' : ''}>${icon.coin}${esc(t('rescueCoins', { n: num(r.price) }))}</button>` : ''}
    <button class="link u" data-a="restart">${esc(t('rescueRestart'))}</button>`, true, undefined, 'sheet', { cls: 'rescue12' });
  fitText(m.el, 'h2');
  // Japanese and Chinese: the line may break only between phrases ("守りますか" stays whole).
  cjkBreaks(m.el, '.rtext');
  const saved = () => {
    sfx.star(2);
    haptic.success();
    m.close();
    toast(t('streakDays', { n }), 'ok');
    showHome();
  };
  m.on('ad', async (btn) => {
    btn.disabled = true;
    const ok = await showRewarded('rescue', 0);
    track('ad_reward', { place: 'rescue', ok, lv: 0 });
    btn.disabled = false;
    if (!ok) return toast(t('adUnavailable'));
    save.lastAdAt = Date.now();
    if (rescueStreak('ad')) saved();
  });
  m.on('coins', () => {
    if (!rescueOffered()) return m.close();
    if (!spendCoins(r.price)) return;
    if (rescueStreak('coin')) saved();
  });
  m.on('restart', () => {
    declineRescue();
    m.close();
    showHome();
  });
}

/** The game's own few words before the phone asks for permission (asked once; settings can turn it on later). */
function askNotify() {
  if ($('#modal').childElementCount || scene) return;
  const m = modal(`<div class="bicon big">${icon.gift}</div><h2>${esc(t('notifyTitle'))}</h2><p>${esc(t('notifyDesc'))}</p>
    <button class="btn green" data-a="yes">${esc(t('notifyYes'))}</button><button class="link" data-a="no">${esc(t('notifyNo'))}</button>`, false, undefined, '', { x: false, cls: 'confirm', back: 'no' });
  m.on('yes', async () => {
    m.close();
    const r = await askPermission('daily');
    if (r === 'denied') toast(t('notifyDenied'));
  });
  m.on('no', () => {
    save.notify = 'off';
    commit();
    track('notify', { k: 'daily', act: 'deny', pre: 1 });
    m.close();
  });
}

// ---------------------------------------------------------------- primitives

interface ModalHandle {
  el: HTMLElement;
  close: () => void;
  on: (action: string, fn: (btn: HTMLButtonElement) => void) => void;
}

type ModalKind = '' | 'top' | 'bottom' | 'sheet' | 'moment' | 'pop';

/**
 * One pop-up. kind says how it shows: '' a centred card (confirmations only), 'top' / 'bottom' the
 * fail card at that edge over a board the player should still see, 'sheet' a bottom sheet that
 * springs up and closes when dragged down, 'moment' a full-screen celebration, 'pop' a popover
 * the caller places next to the button that opened it. cls adds classes to the card; x: false
 * leaves out the close button (the backdrop still closes a closable one).
 */
/** The pop-ups on screen, newest last: the Android back button closes the top one. */
const openModals: { wrap: HTMLElement; closable: boolean; close: () => void; back?: () => void }[] = [];

/** `opts.back`: on a pop-up that cannot simply close, Android's back button presses this button (its data-a). */
function modal(inner: string, closable: boolean, onClose?: () => void, kind: ModalKind = '', opts: { cls?: string; x?: boolean; back?: string } = {}): ModalHandle {
  const root = $('#modal');
  const wrap = document.createElement('div');
  const edge = kind === 'top' || kind === 'bottom';
  wrap.className = `mwrap ${edge ? 'edge' : kind}`;
  const x = closable && opts.x !== false;
  const cardCls = [edge ? `failcard ${kind}` : kind, x ? '' : 'nox', opts.cls ?? ''].join(' ');
  wrap.innerHTML = `<div class="mcard ${cardCls}" role="dialog" aria-modal="true">${kind === 'sheet' ? '<i class="grab" aria-hidden="true"></i>' : ''}${x ? `<button class="mclose" aria-label="${t('close')}">${icon.close}</button>` : ''}${inner}</div>`;
  root.appendChild(wrap);
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => {
    wrap.classList.add('in');
    wakePreviews();
  });
  const handlers = new Map<string, (btn: HTMLButtonElement) => void>();
  let closed = false;
  const entry = {
    wrap, closable, close: () => close(),
    back: opts.back ? () => {
      const b = wrap.querySelector<HTMLButtonElement>(`[data-a="${opts.back}"]`);
      if (b && !b.disabled) handlers.get(opts.back!)?.(b);
    } : undefined,
  };
  openModals.push(entry);
  pauseBoard();
  const close = () => {
    if (closed) return;
    closed = true;
    openModals.splice(openModals.indexOf(entry), 1);
    if (!openModals.length) resumeBoard();
    wrap.classList.remove('in');
    wakePreviews();
    setTimeout(() => {
      wrap.remove();
      if (!root.childElementCount) document.body.classList.remove('modal-open');
    }, kind === 'sheet' ? 240 : 200);
    onClose?.();
  };
  wrap.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    // Not yet in (its first frame) or closing: the backdrop only stops taps (style.css), it closes nothing.
    if (!wrap.classList.contains('in')) return;
    if (target.closest('.mclose')) return close();
    if (closable && target === wrap) return close();
    const b = target.closest('[data-a]') as HTMLButtonElement | null;
    if (b && !b.disabled) handlers.get(b.dataset.a!)?.(b);
  });
  if (kind === 'sheet' && closable) dragToClose(wrap.firstElementChild as HTMLElement, close);
  // Full-screen moments: the big title shrinks or wraps between words, never runs off the screen.
  if (kind === 'moment') fitText(wrap, '.hero .ribbon, .pcm h3, .pcm .lbl, .cdays');
  return { el: wrap, close, on: (a, fn) => handlers.set(a, fn) };
}

/**
 * A sheet follows the finger down and closes past a short pull. Settings, shop and daily fit on the
 * screen, so the whole sheet can be dragged; only a sheet that overflows (a very long translation)
 * scrolls, and then the pull starts from its top. A drag never also counts as a tap.
 */
/**
 * Does a sheet's content fit without scrolling? A sheet with a fixed header (the shop) scrolls only
 * its `.mscroll` part; any other sheet scrolls as a whole.
 */
function sheetFits(card: HTMLElement) {
  const sc = card.querySelector<HTMLElement>('.mscroll') ?? card;
  return sc.scrollHeight <= sc.clientHeight + 1;
}

function dragToClose(card: HTMLElement, close: () => void) {
  const fits = () => sheetFits(card);
  card.classList.toggle('fit', fits());
  requestAnimationFrame(() => card.classList.toggle('fit', fits()));
  let y0 = -1;
  let dy = 0;
  card.addEventListener('pointerdown', (e) => {
    const fromTop = e.clientY - card.getBoundingClientRect().top;
    const sc = card.querySelector<HTMLElement>('.mscroll');
    // A list that scrolls under a fixed header: the finger scrolls it; the header drags the sheet.
    if (sc && !fits() && sc.contains(e.target as Node)) return;
    if (!sc && !fits() && (card.scrollTop > 0 || fromTop > 70)) return;
    y0 = e.clientY;
    dy = 0;
  });
  card.addEventListener('pointermove', (e) => {
    if (y0 < 0) return;
    dy = Math.max(0, e.clientY - y0);
    if (dy > 6) {
      card.classList.add('dragging');
      card.style.setProperty('--drag', `${dy}px`);
    }
  });
  const end = () => {
    if (y0 < 0) return;
    y0 = -1;
    card.classList.remove('dragging');
    if (dy > 6) {
      const eat = (ev: Event) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      card.addEventListener('click', eat, { capture: true, once: true });
      setTimeout(() => card.removeEventListener('click', eat, { capture: true }), 350);
    }
    if (dy > Math.min(110, card.offsetHeight * 0.22)) close();
    else card.style.setProperty('--drag', '0px');
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
}

function closeModal() {
  openModals.length = 0;
  // Only on the way to startLevel or leaveGame, which wake or stop the loop themselves.
  boardPaused = false;
  $('#modal').innerHTML = '';
  // Closing every dialog at once skips their onClose: drop the fail card's marks on the board too.
  Guide.clear('fail');
  liftBoard(0);
  document.body.classList.remove('modal-open');
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
/** A pill that drops from the top. true or 'warn': something went wrong in play (red); 'ok': done (green). */
export function toast(msg: string, kind: boolean | 'warn' | 'ok' = false) {
  const el = $('#toast');
  el.textContent = msg;
  const k = kind === true ? 'warn' : kind || '';
  el.className = '';
  void el.offsetWidth;
  el.className = `show ${k}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.className = k), 1600);
}

/**
 * Level 1 coach. The game keeps running; each idea is shown on the board itself:
 * 1 the cart to tap (the rest of the garage dims), the bags of its colour and the dock it will
 *   drive to; 2 bags boarding; 3 a full cart leaving; 4 keep docks free. A card under the garage
 *   carries the words, one step at a time.
 */
const coach = (() => {
  const KEYS = ['coach1', 'coach2', 'coach3', 'coach4'] as const;
  /** Each step stays at least this long, so quick play never skips one. */
  const DWELL = 2600;
  let shown = 0;
  let wanted = 0;
  let shownAt = 0;
  let el: HTMLElement | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  /** Step 1 on the board: spotlight on the suggested cart, rings on its bags, a path to a free dock. */
  const showTap = () => {
    if (!scene) return;
    const id = scene.suggest();
    const box = scene.cartBox(id);
    if (!box) return;
    const g = new Guide('coach');
    const d = scene.freeDockOnScreen();
    const dock = d >= 0 ? scene.dockBox(d) : null;
    // The route starts where the headlights point: that is the way the cart drives off.
    const h = scene.heading(id);
    const fx = box.x + box.w / 2 + h.dx * box.w * 0.62, fy = box.y + box.h / 2 + h.dy * box.h * 0.62;
    const path = dock ? dottedPath(fx, fy, dock.x + dock.w / 2, dock.y + dock.h + 4) : '';
    // Keep the cart and the light in front of it out of the dim.
    const lit = { x: Math.min(box.x, box.x + h.dx * box.w * 0.6), y: Math.min(box.y, box.y + h.dy * box.h * 0.6), w: box.w * (1 + Math.abs(h.dx) * 0.6), h: box.h * (1 + Math.abs(h.dy) * 0.6) };
    g.dim([grow(lit, 6)], grow(scene.garageBox(), 6), 0.55, path);
    g.ring(grow(box, 8));
    if (dock) g.ring(dock).classList.add('soft');
    g.hand(box.x + box.w * 0.55, box.y + box.h * 0.55);
    g.chip(t('tapHere'), box.x + box.w * 0.55 + 70, box.y + box.h * 0.7, 'big');
    // Rings follow the bags of the cart's colour as the belt moves.
    const color = scene.sim.revealed[id] ? current!.carts[id].color : -1;
    const rings: HTMLElement[] = [];
    if (color >= 0) g.follow(() => {
      if (!scene) return;
      const boxes = scene.bagBoxes(color);
      while (rings.length < boxes.length) rings.push(g.ring({ x: 0, y: 0, w: 0, h: 0 }, 'circle'));
      rings.forEach((r, i) => {
        const b = boxes[i];
        r.hidden = !b;
        if (b) Object.assign(r.style, { left: `${((b.x - 4) / 780) * 100}%`, top: `${((b.y - 4) / 1688) * 100}%`, width: `${((b.w + 8) / 780) * 100}%`, height: `${((b.h + 8) / 1688) * 100}%` });
      });
    });
  };
  const show = (k: number) => {
    if (!el) {
      el = document.createElement('div');
      el.className = 'coach';
      el.setAttribute('role', 'status');
      $('#stage').appendChild(el);
    }
    el.innerHTML = `<b>${k}/4</b><span></span>`;
    (el.querySelector('span') as HTMLElement).textContent = t(KEYS[k - 1]);
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
    shown = k;
    shownAt = Date.now();
    track('tutorial', { lv: current?.id ?? 0, step: k, sec: Math.round((Date.now() - attempt.startedAt) / 1000) });
    if (k === 1) showTap();
    else Guide.clear('coach');
    if (k === 4 && scene) {
      const g = new Guide('coach');
      g.ring(scene.docksBox());
    }
  };
  const pump = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (shown >= 4) {
      timer = setTimeout(() => api.reset(), 5200);
      return;
    }
    if (wanted <= shown) return;
    const wait = shown ? DWELL - (Date.now() - shownAt) : 0;
    if (wait > 0) {
      timer = setTimeout(pump, wait);
      return;
    }
    show(shown + 1);
    // After the departure tip, the last one follows on its own.
    if (shown === 3) wanted = 4;
    pump();
  };
  const api = {
    step(k: number) {
      if (k <= wanted) return;
      wanted = k;
      pump();
    },
    /** The player tapped a cart: the spotlight has done its job. */
    tapped() {
      if (shown === 1) Guide.clear('coach');
    },
    reset() {
      shown = wanted = 0;
      if (timer) clearTimeout(timer);
      timer = null;
      el?.remove();
      el = null;
      Guide.clear('coach');
    },
  };
  return api;
})();

/**
 * Tips for new mechanics and boosters, one at a time, next to the thing they explain. The game
 * keeps running; a tip closes when tapped or when the next cart leaves the garage.
 */
const tips = (() => {
  /** `cart`: the cart the tip points at, if any; when it drives off, the tip goes with it. */
  interface Tip { box: () => Box | null; title: string; desc: string; key: string; cart?: number }
  let queue: Tip[] = [];
  let shownAt = 0;
  let open = false;
  let openKey = '';
  let openCart: number | undefined;
  const report = (how: 'tap' | 'auto' | 'cart') => openKey && track('tip', { k: openKey, how, sec: Math.round((Date.now() - shownAt) / 1000), lv: current?.id ?? 0 });
  const strip = (s: string) => s.replace(/^[^:：]{1,24}[:：]\s*/, '');
  /** The player closed the bubble (its ×, or Android's back): read; the next waiting tip follows. */
  const closeByPlayer = () => {
    report('tap');
    openKey = '';
    setTimeout(next, 250);
  };
  const next = () => {
    open = false;
    Guide.clear('tip');
    while (queue.length) {
      const tp = queue.shift()!;
      const b = tp.box();
      if (!b) continue;
      const g = new Guide('tip');
      g.ring(grow(b, 6));
      g.tip(b, strip(tp.title), tp.desc, closeByPlayer, t('newTag'));
      open = true;
      openKey = tp.key;
      openCart = tp.cart;
      shownAt = Date.now();
      return;
    }
  };
  return {
    add(box: () => Box | null, title: string, desc: string, key: string) {
      queue.push({ box, title, desc, key });
    },
    /** Explain something that just happened on the board, right away (ahead of any waiting tip). */
    now(box: () => Box | null, title: string, desc: string, key: string, cart?: number) {
      queue.unshift({ box, title, desc, key, cart });
      if (open) report('auto');
      openKey = '';
      next();
    },
    start() {
      if (!open) next();
    },
    /** The player tapped a cart: the open tip closes (the next waiting one, if any, follows). */
    dismiss() {
      if (!open) return;
      report('cart');
      openKey = '';
      open = false;
      Guide.clear('tip');
      setTimeout(next, 250);
    },
    /** Android's back with a bubble open: closes it as its × does. false when none is open. */
    back(): boolean {
      if (!open) return false;
      open = false;
      Guide.clear('tip');
      closeByPlayer();
      return true;
    },
    /**
     * A cart drove off its dock: a tip about that cart goes at once (it would point at an empty
     * dock); any other tip that has been read for a while makes way.
     */
    departed(cart?: number) {
      if (open && ((cart !== undefined && cart === openCart) || Date.now() - shownAt > 3500)) {
        report('auto');
        openKey = '';
        next();
      }
    },
    reset() {
      queue = [];
      open = false;
      Guide.clear('tip');
    },
  };
})();

function banner(msg: string, badge?: string) {
  const el = document.createElement('div');
  el.className = 'banner';
  el.textContent = msg;
  if (badge) el.insertAdjacentHTML('afterbegin', `<b class="kzbadge">${esc(badge)}</b>`);
  $('#stage').appendChild(el);
  setTimeout(() => el.classList.add('out'), 2200);
  setTimeout(() => el.remove(), 2600);
}
