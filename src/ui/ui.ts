import { Browser } from '@capacitor/browser';
import type Phaser from 'phaser';
import { ECONOMY, IS_NATIVE, PRIVACY_URL, PRODUCTS, SUPPORT_URL } from '../config.ts';
import { getLevel } from '../core/levels.ts';
import type { LevelDef } from '../core/types.ts';
import type { GameScene, SceneHooks } from '../game/GameScene.ts';
import { maybeInterstitial, needsPrivacyOptions, rewardedAvailable, showPrivacyOptions, showRewarded } from '../services/ads.ts';
import { setMusic, sfx, unlockAudio } from '../services/audio.ts';
import { airportSvg, CITY_REWARD, cityLabel, costOf, PIECES, PIECES_PER_CITY, pieceName } from './airport.ts';
import {
  addCoins, bestStars, claimDaily, dailyAvailable, recordWin, spendCoins, unlockFor,
} from '../services/economy.ts';
import { tierFor } from '../core/tier.ts';
import { isFinale } from '../game/themes.ts';
import { haptic } from '../services/haptics.ts';
import { buy, onGrant, priceOf, restore, storeReady } from '../services/iap.ts';
import { commit, onSave, resetSave, save, type BoosterId } from '../services/save.ts';
import { CITIES, LANG_NAMES, LANGS, LEVELS_PER_CITY, num, setLang, t, type Lang } from './i18n.ts';
import { clearEvents, track } from '../services/analytics.ts';
import { icon } from './icons.ts';

declare const __APP_VERSION__: string;

const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

let game: Phaser.Game;
let scene: GameScene | null = null;
let current: LevelDef | null = null;
const freshAttempt = () => ({
  continues: 0, adContinues: 0, coinContinues: 0, iapContinues: 0, coinsEarned: 0, boosters: 0,
  fails: 0, startedAt: Date.now(), ended: false,
  used: { crane: 0, sorter: 0, dock: 0 } as Record<BoosterId, number>,
  /** Help pack boosters for this attempt only (never added to stock). */
  help: { crane: 0, sorter: 0, dock: 0 } as Record<BoosterId, number>,
  helpStage: 0,
});
let attempt = freshAttempt();
/** Where the crane being aimed came from, reported once it is used. */
let craneSrc: BoosterSrc = 'stock';
type BoosterSrc = 'stock' | 'coins' | 'ad' | 'help';
let craneActive = false;

const BOOSTERS: { id: BoosterId; icon: string; name: () => string; short: () => string; desc: () => string }[] = [
  { id: 'crane', icon: icon.crane, name: () => t('crane'), short: () => t('craneShort'), desc: () => t('craneDesc') },
  { id: 'sorter', icon: icon.sorter, name: () => t('sorter'), short: () => t('sorterShort'), desc: () => t('sorterDesc') },
  { id: 'dock', icon: icon.dock, name: () => t('dock'), short: () => t('dockShort'), desc: () => t('dockDesc') },
];

/** Help pack thresholds: offered at the start of the 4th and 6th try at the same level. */
const HELP_TRIES = [4, 6];

/**
 * Which help pack (if any) this attempt gets. Depends only on attempts at this level, never on
 * spending. Stage 1: one crane and one sorter (those unlocked), stage 2: the same plus a dock open
 * from the start. Each stage is offered once per level.
 */
function helpPackFor(n: number): { stage: number; items: BoosterId[]; dock: boolean } | null {
  if (save.helpLevel !== n) {
    save.helpLevel = n;
    save.helpStage = 0;
  }
  const stage = HELP_TRIES.filter((x) => save.tries >= x).length;
  if (stage <= save.helpStage) return null;
  save.helpStage = stage;
  const items = (['crane', 'sorter'] as BoosterId[]).filter((b) => save.unlocked.includes(b));
  return { stage, items, dock: stage >= 2 || items.length === 0 };
}

const cityOf = (level: number) => Math.floor((level - 1) / LEVELS_PER_CITY);
const cityName = (i: number) => CITIES[i % CITIES.length] + (i >= CITIES.length ? ` ${Math.floor(i / CITIES.length) + 1}` : '');

// ---------------------------------------------------------------- boot

export function initUi(g: Phaser.Game) {
  game = g;
  document.addEventListener('pointerdown', unlockAudio, { passive: true });
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (b && !b.disabled) sfx.ui();
  });
  onSave(renderTopBars);
  onGrant(() => toast(t('thanks')));
  showHome();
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

export function showHome() {
  scene = null;
  current = null;
  if (game.scene.isActive('game')) game.scene.stop('game');
  $('#hud').hidden = true;
  $('#boosters').hidden = true;
  const lvl = save.level;
  const city = cityOf(lvl);
  const inCity = ((lvl - 1) % LEVELS_PER_CITY) + 1;
  const scr = $('#screen');
  scr.hidden = false;
  scr.className = `home city-${city % 8}`;
  getLevel(lvl).then((L) => {
    const badge = $('.play .badge', scr);
    if (badge && isFinale(lvl)) {
      badge.textContent = t('finaleLevel');
      badge.hidden = false;
      $('.play', scr).classList.add('finale');
    } else if (badge && L.tier !== 'easy' && L.tier !== 'normal') {
      badge.textContent = L.tier === 'hard' ? t('hard') : t('super');
      badge.hidden = false;
      $('.play', scr).classList.add(L.tier);
    }
  });
  scr.innerHTML = `
    <div class="topbar"><button class="pill" data-go="levels" aria-label="${t('levels')}">${icon.star}<b>${save.levelStars.reduce((a, b) => a + b, 0)}</b></button><div data-slot="coins"></div><button class="round" data-go="settings" aria-label="${t('settings')}">${icon.gear}</button></div>
    <div class="sky"><i class="glow g1"></i><i class="glow g2"></i><i class="starfield"></i><i class="rays"></i>${[1, 2, 3, 4].map((i) => `<i class="twinkle tw${i}"></i>`).join('')}<div class="fly">${planeSvg()}</div><i class="runway"></i></div>
    <div class="logo"><div class="logo-bags">${[0, 1, 2, 3].map((i) => `<span class="lb lb${i}">${icon.bag}</span>`).join('')}</div><h1>${t('title')}</h1><p>${t('tagline')}</p></div>
    ${airportCard()}
    <button class="play big" data-go="play"><span class="badge" hidden></span><span class="pl-main">${icon.play}${t('level', { n: lvl })}</span><small class="pl-sub">${esc(cityName(city))} · ${inCity}/${LEVELS_PER_CITY}</small><i class="pl-bar" style="--p:${(inCity - 1) / LEVELS_PER_CITY}"></i></button>
    <div class="homerow">
      <button class="tile" data-go="levels">${icon.levels}<span>${t('levels')}</span></button>
      <button class="tile" data-go="shop">${icon.shop}<span>${t('shop')}</span></button>
      <button class="tile" data-go="daily">${icon.gift}<span>${t('daily')}</span>${dailyAvailable() ? '<i class="dot"></i>' : ''}</button>
      ${save.noAds ? '' : `<button class="tile" data-go="noads">${icon.noads}<span>${t('noAdsTitle')}</span></button>`}
    </div>`;
  renderTopBars();
  bindPills(scr);
  scr.onclick = (e) => {
    const go = ((e.target as HTMLElement).closest('[data-go]') as HTMLElement | null)?.dataset.go;
    if (go === 'play') startLevel(save.level);
    if (go === 'settings') showSettings();
    if (go === 'shop' || go === 'noads') showShop();
    if (go === 'daily') showDaily();
    if (go === 'airport') showAirport();
    if (go === 'levels') showLevels();
  };
  if (dailyAvailable() && save.level > 2) setTimeout(() => !scene && !$('#modal').childElementCount && showDaily(), 600);
}

function airportCard() {
  const b = save.built;
  const city = Math.floor(b / PIECES_PER_CITY);
  const inCity = b % PIECES_PER_CITY;
  const cost = costOf(b);
  const can = save.stars >= cost;
  return `<button class="airportcard" data-go="airport">
    ${airportSvg(city, inCity)}
    <div class="ac-row"><b>${esc(t('airport'))}</b><span class="stars-pill">${icon.star}${save.stars}</span></div>
    <div class="ac-row sub"><span>${esc(cityLabel(city))} · ${inCity}/${PIECES_PER_CITY}</span>
      <em class="${can ? 'ready' : ''}">${can ? `${t('build')} ${icon.star}${cost}` : t('needStars', { n: cost - save.stars })}</em></div>
  </button>`;
}

function showAirport() {
  const render = (pop = -1) => {
    const b = save.built;
    const city = Math.floor(b / PIECES_PER_CITY);
    const inCity = b % PIECES_PER_CITY;
    const piece = PIECES[inCity];
    const cost = costOf(b);
    return `<h2>${esc(cityLabel(city))}</h2>
      <div class="airport-big">${airportSvg(city, inCity, pop)}</div>
      <div class="buildrow"><div><small>${inCity + 1}/${PIECES_PER_CITY}</small><b>${esc(pieceName(piece))}</b></div>
        <span class="stars-pill big">${icon.star}${save.stars}</span></div>
      <button class="btn green" data-a="build" ${save.stars < cost ? 'disabled' : ''}>${t('build')} · ${icon.star}${cost}</button>
      <small>${t('starsHint')}</small>`;
  };
  const m = modal(render(), true, () => !scene && showHome());
  const card = m.el.querySelector('.mcard') as HTMLElement;
  m.on('build', () => {
    const b = save.built;
    const cost = costOf(b);
    if (save.stars < cost) return;
    save.stars -= cost;
    save.built++;
    commit();
    track('build', { step: save.built, cost, lv: save.level });
    sfx.build();
    haptic.success();
    const finishedCity = save.built % PIECES_PER_CITY === 0;
    if (finishedCity) {
      // Show the completed airport, then reward and move on.
      const city = Math.floor(b / PIECES_PER_CITY);
      card.querySelector('.airport-big')!.innerHTML = airportSvg(city, PIECES_PER_CITY, PIECES_PER_CITY - 1);
      card.querySelector('[data-a=build]')!.setAttribute('disabled', '');
      setTimeout(async () => {
        m.close();
        addCoins(CITY_REWARD);
        await infoModal(t('airportDone', { city: cityLabel(city) }), t('airportDoneSub', { n: CITY_REWARD }), `<div class="cityart">${airportSvg(city, PIECES_PER_CITY)}</div>`);
        showAirport();
      }, 1100);
      return;
    }
    const keepClose = card.querySelector('.mclose')?.outerHTML ?? '';
    card.innerHTML = keepClose + render(save.built % PIECES_PER_CITY - 1);
  });
}

// ---------------------------------------------------------------- level map

/**
 * Every level by city. Level 1 is open from the start; winning a level opens the next one, and a
 * finished level shows its best stars. Replays are allowed at any time.
 */
function showLevels(focus = save.level) {
  scene = null;
  current = null;
  if (game.scene.isActive('game')) game.scene.stop('game');
  closeModal();
  $('#hud').hidden = true;
  $('#boosters').hidden = true;
  const top = save.level;
  const cities = cityOf(top) + 2;
  const cell = (n: number) => {
    const locked = n > top;
    const st = bestStars(n);
    const tier = tierFor(n);
    const cls = ['lv', locked ? 'locked' : st ? 'done' : '', n === top ? 'current' : '', isFinale(n) ? 'finale' : tier === 'hard' || tier === 'super' ? tier : ''].join(' ');
    const stars = [0, 1, 2].map((i) => `<i class="${i < st ? 'on' : ''}">${icon.star}</i>`).join('');
    return `<button class="${cls}" data-lv="${n}" aria-disabled="${locked}" aria-label="${esc(t('level', { n }))}">
      ${locked ? `<span class="lk">${icon.lock}</span>` : ''}<b>${n}</b><span class="lvst">${locked ? '' : stars}</span></button>`;
  };
  const sections = Array.from({ length: cities }, (_, c) => {
    const first = c * LEVELS_PER_CITY + 1;
    const nums = Array.from({ length: LEVELS_PER_CITY }, (_, i) => first + i);
    const got = nums.reduce((a, n) => a + bestStars(n), 0);
    const open = first <= top;
    return `<section class="lvcity ${open ? '' : 'closed'}">
      <header><b>${esc(cityName(c))}</b><span>${icon.star}${got}/${LEVELS_PER_CITY * 3}</span></header>
      <div class="lvgrid">${nums.map(cell).join('')}</div></section>`;
  }).join('');
  const total = save.levelStars.reduce((a, b) => a + b, 0);
  const scr = $('#screen');
  scr.hidden = false;
  scr.className = 'levels';
  scr.innerHTML = `
    <div class="topbar"><button class="round" data-go="home" aria-label="${t('home')}">${icon.back}</button>
      <div class="lvtitle"><b>${t('levels')}</b><span>${icon.star}${total}</span></div><div data-slot="coins"></div></div>
    <div class="lvscroll">${sections}<p class="lvhint">${t('levelsHint')}</p></div>`;
  renderTopBars();
  bindPills(scr);
  scr.onclick = (e) => {
    const el = e.target as HTMLElement;
    if (el.closest('[data-go="home"]')) return showHome();
    const b = el.closest('[data-lv]') as HTMLElement | null;
    if (!b) return;
    const n = Number(b.dataset.lv);
    if (n > save.level) {
      haptic.light();
      b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 220 });
      return toast(t('levelLocked', { n: n - 1 }));
    }
    startLevel(n);
  };
  const target = scr.querySelector(`[data-lv="${Math.min(focus, top)}"]`);
  requestAnimationFrame(() => target?.scrollIntoView({ block: 'center' }));
}

function planeSvg() {
  return `<svg viewBox="0 0 128 68"><rect x="6" y="22" width="104" height="22" rx="11" fill="#fff"/><path d="M108 33h18l-16-9zM110 44l16-11h-18z" fill="#fff"/><path d="M40 30h38L50 4zM40 38h38L52 64zM6 30h18L6 10z" fill="#dbe7f5"/>${[0, 1, 2, 3, 4, 5].map((k) => `<circle cx="${30 + k * 12}" cy="30" r="3" fill="#3b82f6"/>`).join('')}</svg>`;
}

// ---------------------------------------------------------------- level

async function startLevel(n: number) {
  if (n > save.level) return;
  const level = await getLevel(n);
  current = level;
  attempt = freshAttempt();
  if (save.tryLevel !== n) {
    save.tryLevel = n;
    save.tries = 0;
  }
  save.tries++;
  commit();
  track('level_start', { lv: n, tier: level.tier, try: save.tries, streak: save.lossStreak, best: bestStars(n) });
  craneActive = false;
  $('#screen').hidden = true;
  closeModal();
  const hud = $('#hud');
  hud.hidden = false;
  const tierBadge = level.tier === 'hard' ? `<span class="tier hard">${t('hard')}</span>` : level.tier === 'super' ? `<span class="tier super">${t('super')}</span>` : '';
  hud.innerHTML = `
    <div class="topbar"><button class="round" data-act="quit" aria-label="${t('home')}">${icon.home}</button>
    <div class="lvl"><b>${t('level', { n })}</b>${tierBadge}</div><div data-slot="coins"></div></div>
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
    onFlight: (i, total) => i < total - 1 && banner(t('flightGone', { code: scene!.flightCode(i) })),
    onProgress: () => {},
    onCraneDone: () => {
      if (attempt.help.crane > 0) attempt.help.crane--;
      else save.boosters.crane = Math.max(0, save.boosters.crane - 1);
      attempt.boosters++;
      attempt.used.crane++;
      track('booster', { lv: n, id: 'crane', src: craneSrc });
      commit();
      setCrane(false, true);
    },
    toast: (m) => toast(t(m), true),
    onLocked: (left) => toast(t('locked', { n: left }), true),
    onCombo: () => {},
    onFirstTap: () => {},
    onTutorial: (what) => {
      if (n !== 1) return;
      if (what === 'board') coach.step(2);
      else coach.step(3);
    },
  };
  game.scene.stop('game');
  game.scene.start('game', { level, hooks, city: cityOf(n) });
  scene = game.scene.getScene('game') as GameScene;
  if (import.meta.env.DEV) (window as unknown as { __scene: GameScene }).__scene = scene;
  scene.events.removeAllListeners('lockedDock');
  scene.events.on('lockedDock', () => useBooster('dock'));
  renderBoosters();
  // Intros: newly unlocked boosters, first tutorial, first mystery cart.
  const queue: (() => Promise<void>)[] = [];
  for (const b of unlockFor(n)) queue.push(() => boosterIntro(b));
  coach.reset();
  if (n === 1) setTimeout(() => coach.step(1), 500);
  if (level.carts.some((c) => c.dir !== 0) && !localStorage.getItem('seen-arrows')) {
    localStorage.setItem('seen-arrows', '1');
    if (n > 1) setTimeout(() => banner(t('tutorialArrow')), 500);
  }
  if (level.carts.some((c) => c.hidden) && !localStorage.getItem('seen-hidden')) {
    localStorage.setItem('seen-hidden', '1');
    queue.push(() => infoModal(t('newHidden'), t('newHiddenDesc'), '<div class="qcart">?</div>'));
  }
  if (level.carts.some((c) => c.lock) && !localStorage.getItem('seen-lock')) {
    localStorage.setItem('seen-lock', '1');
    queue.push(() => infoModal(t('newLock'), t('newLockDesc'), `<div class="introart lock">${icon.lock}<b>3</b></div>`));
  }
  if (level.carts.some((c) => c.dir >= 4) && !localStorage.getItem('seen-diag')) {
    localStorage.setItem('seen-diag', '1');
    queue.push(() => infoModal(t('newDiag'), t('newDiagDesc'), `<div class="introart diag"><i class="c"></i><i class="t"></i><i class="go">${icon.play}</i><i class="c"></i></div>`));
  }
  const intro = (key: string, has: boolean, title: string, desc: string, art: string) => {
    if (!has || localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
    queue.push(() => infoModal(title, desc, art));
  };
  // The real vehicle sprites, next to a normal 3-seat cart for comparison.
  const vehicle = (key: string) => `<img class="vehicle" alt="" src="${game.textures.getBase64(key)}">`;
  intro('seen-mini', level.carts.some((c) => c.role === 0 && c.seats === 2), t('newMini'), t('newMiniDesc'), `<div class="introart vehicles">${vehicle('mini-5')}<small>2</small>${vehicle('cart-1')}<small>3</small></div>`);
  intro('seen-van', level.carts.some((c) => c.role === 0 && c.seats === 4), t('newVan'), t('newVanDesc'), `<div class="introart vehicles">${vehicle('van-3')}<small>4</small>${vehicle('cart-1')}<small>3</small></div>`);
  intro('seen-barrier', !!level.barriers?.length, t('newBarrier'), t('newBarrierDesc'), `<div class="introart barrier"><i></i><b></b></div>`);
  intro('seen-long', level.carts.some((c) => c.role === 3), t('newLong'), t('newLongDesc'), `<div class="introart long"><i></i></div>`);
  intro('seen-spin', level.carts.some((c) => c.spin), t('newSpin'), t('newSpinDesc'), `<div class="introart spin"><i></i></div>`);
  intro('seen-fog', level.carts.some((c) => c.fog), t('newFog'), t('newFogDesc'), `<div class="introart fog"><i></i><b></b></div>`);
  intro('seen-gate', !!level.gates?.length, t('newGate'), t('newGateDesc'), `<div class="introart gate"><i></i><b></b></div>`);
  if (level.carts.some((c) => c.role === 1) && !localStorage.getItem('seen-train')) {
    localStorage.setItem('seen-train', '1');
    queue.push(() => infoModal(t('newTrain'), t('newTrainDesc'), `<div class="introart train"><i></i><i></i></div>`));
  }
  const pack = helpPackFor(n);
  commit();
  if (pack) queue.unshift(() => helpPackModal(pack));
  if (isFinale(n)) queue.unshift(() => tierSplash('finale'));
  else if (level.tier === 'hard' || level.tier === 'super') queue.unshift(() => tierSplash(level.tier as 'hard' | 'super'));
  for (const q of queue) await q();
}

function helpPackModal(pack: { stage: number; items: BoosterId[]; dock: boolean }): Promise<void> {
  const lv = current!.id;
  track('help_pack', { lv, stage: pack.stage, try: save.tries, items: pack.items.join(','), dock: pack.dock });
  return new Promise((res) => {
    const gifts = pack.items.map((id) => {
      const b = BOOSTERS.find((x) => x.id === id)!;
      return `<div class="hp-item">${b.icon}<b>${esc(b.name())}</b><i>×1</i></div>`;
    });
    if (pack.dock) gifts.push(`<div class="hp-item dock">${icon.dock}<b>${esc(t('helpDock'))}</b></div>`);
    const m = modal(`
      <div class="hp-burst"></div>
      <div class="ribbon green">${t('helpTitle')}</div>
      <div class="bicon big gift-box">${icon.gift}</div>
      <p>${t('helpDesc')}</p>
      <div class="hp-list">${gifts.join('')}</div>
      <button class="btn green" data-a="go">${t('helpGo')}</button>
      <small>${t('helpNote')}</small>`, false, res);
    sfx.star(2);
    haptic.success();
    m.on('go', () => {
      if (current?.id !== lv || !scene) return m.close();
      for (const id of pack.items) attempt.help[id]++;
      attempt.helpStage = pack.stage;
      if (pack.dock && scene.addDock()) {
        // An extra dock is help, like any booster: the level then gives at most 2 stars.
        attempt.used.dock++;
        attempt.boosters++;
      }
      renderBoosters();
      m.close();
    });
  });
}

function tierSplash(tier: 'hard' | 'super' | 'finale'): Promise<void> {
  return new Promise((res) => {
    const el = document.createElement('div');
    el.className = `tiersplash ${tier}`;
    el.innerHTML = tier === 'finale'
      ? `<div><span>✈</span><b>${t('finaleLevel')}</b><small>${t('finaleSub')}</small></div>`
      : `<div><span>☠</span><b>${tier === 'hard' ? t('hardLevel') : t('superLevel')}</b></div>`;
    $('#stage').appendChild(el);
    haptic.medium();
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => {
        el.remove();
        res();
      }, 300);
    }, tier === 'finale' ? 1800 : 1300);
  });
}

function renderBoosters() {
  const bar = $('#boosters');
  if (!current) return;
  bar.innerHTML = BOOSTERS.map((b) => {
    const unlockAt = ECONOMY.unlock[b.id];
    const locked = !save.unlocked.includes(b.id);
    const gift = attempt.help[b.id];
    const n = save.boosters[b.id] + gift;
    const tag = locked
      ? `<span class="tag lock">${icon.lock}${unlockAt}</span>`
      : n > 0
        ? `<span class="tag n ${gift ? 'gift' : ''}">${gift ? icon.gift : ''}${n}</span>`
        : `<span class="tag buy">${icon.plus}</span>`;
    return `<button class="booster ${locked ? 'locked' : ''} ${gift ? 'gifted' : ''} ${b.id === 'crane' && craneActive ? 'active' : ''}" data-b="${b.id}">${b.icon}<span class="bn">${b.short()}</span>${tag}</button>`;
  }).join('');
  bar.onclick = (e) => {
    const id = ((e.target as HTMLElement).closest('[data-b]') as HTMLElement | null)?.dataset.b as BoosterId | undefined;
    if (id) useBooster(id);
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
    track('booster', { lv: current.id, id, src });
    commit();
    haptic.medium();
  } else if (id === 'sorter') toast(t('useWhen'));
  renderBoosters();
}

function buyBooster(id: BoosterId) {
  const b = BOOSTERS.find((x) => x.id === id)!;
  const price = ECONOMY.price[id];
  const m = modal(`
    <div class="bicon">${b.icon}</div><h2>${b.name()}</h2><p>${b.desc()}</p>
    <button class="btn green" data-a="coins" ${save.coins < price ? 'disabled' : ''}>${icon.coin}${t('buyFor', { p: price })}</button>
    ${rewardedAvailable() ? `<button class="btn blue" data-a="ad">${icon.ad}${id === 'dock' ? t('continueAd') : '+1'}</button>` : ''}
    ${save.coins < price ? `<button class="link" data-a="shop">${t('notEnoughCoins')} · ${t('shop')}</button>` : ''}`, true);
  m.on('coins', () => {
    if (spendCoins(price)) {
      save.boosters[id]++;
      commit();
      m.close();
      useBooster(id, 'coins');
    }
  });
  m.on('ad', async () => {
    const ok = await showRewarded();
    track('ad_reward', { place: 'booster', id, ok, lv: current?.id ?? 0 });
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

function boosterIntro(id: BoosterId): Promise<void> {
  const b = BOOSTERS.find((x) => x.id === id)!;
  return new Promise((res) => {
    const m = modal(`<div class="ribbon">${t('newBooster')}</div><div class="bicon big">${b.icon}</div><h2>${b.name()}</h2><p>${b.desc()}</p><p class="gift">${icon.gift}${t('free2')}</p><button class="btn green" data-a="ok">${t('gotIt')}</button>`, false, res);
    m.on('ok', () => m.close());
  });
}

function infoModal(title: string, desc: string, art: string): Promise<void> {
  return new Promise((res) => {
    const m = modal(`${art}<h2>${esc(title)}</h2><p>${esc(desc)}</p><button class="btn green" data-a="ok">${t('gotIt')}</button>`, false, res);
    m.on('ok', () => m.close());
  });
}

/** One `level_end` event per attempt, whatever way it ended. */
function endAttempt(res: 'win' | 'giveup' | 'quit', stars = 0) {
  if (!current || !scene || attempt.ended) return;
  attempt.ended = true;
  const st = scene.stats;
  track('level_end', {
    lv: current.id, tier: current.tier, try: save.tries, res, stars,
    sec: Math.round((Date.now() - attempt.startedAt) / 1000),
    taps: st.taps, blocked: st.blocked, locked: st.locked, full: st.full, minFree: st.minFree,
    left: scene.sim.cartsLeft(), carts: current.carts.length,
    fails: attempt.fails, cont: attempt.continues, adCont: attempt.adContinues,
    coinCont: attempt.coinContinues, iapCont: attempt.iapContinues,
    crane: attempt.used.crane, sorter: attempt.used.sorter, dock: attempt.used.dock,
    streak: save.lossStreak, help: attempt.helpStage, best: bestStars(current.id),
  });
}

async function onWin() {
  if (!current || !scene) return;
  coach.reset();
  const lvl = current;
  // Stars reward playing without help; they build the airport.
  const helps = attempt.continues + attempt.boosters;
  const stars = helps === 0 ? 3 : helps === 1 ? 2 : 1;
  // Pays once per star: a replay pays only for stars beyond the best so far (see recordWin).
  endAttempt('win', stars);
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
  commit();
  const m = modal(`
    <div class="ribbon gold">${t('win')}</div>
    <div class="starrow">${[0, 1, 2].map((i) => `<span class="st" data-i="${i}">${icon.starEmpty}</span>`).join('')}</div>
    <p>${t('winSub')}</p>
    ${won.first ? '' : `<p class="best-line ${won.gained ? 'up' : ''}">${won.gained ? t('newBest', { n: won.gained }) : t('replayNoReward', { n: won.prev })}</p>`}
    ${reward ? `<div class="reward">${icon.coin}<b data-count>+0</b></div>` : ''}
    ${comboBonus ? `<p class="combo-line">${t('comboBonus')}: +${comboBonus}</p>` : ''}
    ${won.gained ? `<p class="star-line">+${won.gained} ${icon.star} · ${esc(t('airport'))}</p>` : ''}
    <button class="btn green" data-a="next">${t('next')}</button>
    ${reward && rewardedAvailable() ? `<button class="btn blue" data-a="double">${icon.ad}${t('double')}</button>` : ''}`, false);
  const card = m.el.querySelector('.mcard') as HTMLElement;
  const tints = ['#ff3b4f', '#2f7bff', '#ffcf1f', '#1fcf5e', '#a64dff', '#ff7a1a', '#ff4fa8', '#12c7b4'];
  const cf = document.createElement('div');
  cf.className = 'cfwrap';
  card.appendChild(cf);
  for (let i = 0; i < 26; i++) {
    const c = document.createElement('i');
    c.className = 'cf';
    c.style.cssText = `left:${Math.random() * 100}%;background:${tints[i % tints.length]};--dx:${(Math.random() - 0.5) * 6}em;--r:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 0.5}s`;
    cf.appendChild(c);
  }
  const counter = $('[data-count]', m.el);
  m.el.querySelectorAll<HTMLElement>('.st').forEach((el, i) => {
    if (i >= stars) return;
    setTimeout(() => {
      el.innerHTML = icon.star;
      el.classList.add('on');
      sfx.star(i);
      haptic.light();
    }, 350 + i * 260);
  });
  let shown = 0;
  const step = () => {
    shown = Math.min(reward, shown + Math.ceil(reward / 12));
    counter.textContent = `+${shown}`;
    if (shown < reward) setTimeout(step, 40);
  };
  if (reward) setTimeout(() => {
    step();
    sfx.coin();
    flyCoins(counter, document.querySelector('#hud [data-slot="coins"]'));
  }, 350 + stars * 260);
  const goNext = async () => {
    m.close();
    // End of the tutorial levels: tell the player the real game starts now.
    if (won.first && lvl.id === 3) await infoModal(t('readyTitle'), t('readyDesc'), `<div class="introart ready">${planeSvg()}</div>`);
    await maybeInterstitial(lvl.id);
    // A replay goes back to the level map, where the new stars show.
    if (!won.first) showLevels(lvl.id);
    else if (cityOf(lvl.id + 1) !== prevCity) {
      await infoModal(t('newCity'), t('city', { city: cityName(cityOf(lvl.id + 1)) }), `<div class="cityart">${planeSvg()}</div>`);
      showHome();
    } else if (lvl.id % 10 === 0) showHome();
    else startLevel(lvl.id + 1);
  };
  m.on('next', goNext);
  m.on('double', async (btn) => {
    btn.disabled = true;
    const ok = await showRewarded();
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

function showFail() {
  if (!scene || !current) return;
  // Out of docks: an extra dock helps. Otherwise (locks, a train that needs two docks) sort the belt.
  const probe = scene.sim.clone();
  const dockHelps = probe.addDock() && probe.canMove();
  const docksFull = scene.sim.freeDocks() === 0;
  const price = ECONOMY.continueCoins[Math.min(attempt.continues, ECONOMY.continueCoins.length - 1)];
  const rescue = PRODUCTS.find((p) => p.kind === 'rescue')!;
  const rescuePrice = priceOf(rescue.id);
  attempt.fails++;
  track('level_fail', {
    lv: current.id, tier: current.tier, try: save.tries, n: attempt.fails,
    left: scene.sim.cartsLeft(), docks: scene.sim.dockCount, docksFull, dockHelps,
    sec: Math.round((Date.now() - attempt.startedAt) / 1000),
  });
  const m = modal(`
    <div class="ribbon red">${docksFull ? t('fail') : t('failNoMove')}</div><p>${dockHelps ? t('failSub') : t('failNoMoveSub')}</p>
    <div class="faildocks">${Array.from({ length: Math.min(scene.sim.dockCount, 6) }, () => '<i></i>').join('')}<i class="add">${icon.plus}</i></div>
    ${rewardedAvailable() && attempt.adContinues < 2 ? `<button class="btn blue" data-a="ad">${icon.ad}${dockHelps ? t('continueAd') : t('continueSortAd')}</button>` : ''}
    <button class="btn green" data-a="coins" ${save.coins < price ? 'disabled' : ''}>${icon.coin}${price} · ${dockHelps ? t('continueCoins') : t('continueSortCoins')}</button>
    ${rescuePrice ? `<button class="offer" data-a="rescue"><b>${t('rescueOffer')}</b><span>${t('rescueDesc')}</span><em>${rescuePrice}</em></button>` : ''}
    <button class="link" data-a="giveup">${t('giveUp')}</button>`, false);
  const resume = (how: 'ad' | 'coins' | 'iap') => {
    m.close();
    attempt.continues++;
    if (how === 'coins') attempt.coinContinues++;
    if (how === 'iap') attempt.iapContinues++;
    scene!.rescue();
  };
  m.on('ad', async (btn) => {
    btn.disabled = true;
    const ok = await showRewarded();
    btn.disabled = false;
    track('ad_reward', { place: 'continue', ok, lv: current?.id ?? 0 });
    if (!ok) return toast(t('adUnavailable'));
    attempt.adContinues++;
    resume('ad');
  });
  m.on('coins', () => {
    if (spendCoins(price)) resume('coins');
  });
  m.on('rescue', async (btn) => {
    btn.setAttribute('disabled', '');
    const r = await buy(rescue.id);
    btn.removeAttribute('disabled');
    if (r === 'ok') resume('iap');
    else if (r === 'error') toast(t('buyFailed'));
  });
  m.on('giveup', () => {
    m.close();
    endAttempt('giveup');
    save.lossStreak++;
    save.stats.fails++;
    commit();
    showRetry();
  });
}

function showRetry() {
  const m = modal(`
    <div class="ribbon red">${t('fail')}</div>
    <p>${t('retrySub')}</p>
    <button class="btn green" data-a="retry">${t('retry')}</button>
    <button class="link" data-a="levels">${t('levels')}</button>
    <button class="link" data-a="home">${t('home')}</button>`, false);
  m.on('retry', () => {
    m.close();
    startLevel(current!.id);
  });
  m.on('levels', () => {
    m.close();
    showLevels(current?.id);
  });
  m.on('home', () => {
    m.close();
    showHome();
  });
}

function confirmQuit() {
  const m = modal(`<h2>${t('home')}?</h2><p>${t('quitConfirm')}</p>
    <button class="btn green" data-a="stay">${t('stay')}</button><button class="link" data-a="quit">${t('quit')}</button>`, true);
  m.on('stay', () => m.close());
  m.on('quit', () => {
    m.close();
    if (scene && scene.sim.status !== 'win') {
      endAttempt('quit');
      save.lossStreak++;
      save.stats.fails++;
      commit();
    }
    showHome();
  });
}

// ---------------------------------------------------------------- shop / settings / daily

function showShop() {
  const ready = storeReady();
  const noads = PRODUCTS.find((p) => p.kind === 'noads')!;
  const packs = PRODUCTS.filter((p) => p.kind === 'coins');
  const price = (id: string) => priceOf(id) ?? '—';
  const m = modal(`
    <h2>${t('shop')}</h2>
    ${ready ? '' : `<p class="warn">${t('storeUnavailable')}</p>`}
    <div class="shoplist">
      <button class="sitem noads" data-buy="${noads.id}" ${save.noAds || !priceOf(noads.id) ? 'disabled' : ''}>
        <span class="si-icon">${icon.noads}</span><span class="si-text"><b>${t('noAdsTitle')}</b><small>${t('noAdsDesc')}</small></span>
        <em>${save.noAds ? t('owned') : price(noads.id)}</em></button>
      ${packs.map((p, i) => `<button class="sitem" data-buy="${p.id}" ${priceOf(p.id) ? '' : 'disabled'}>
        <span class="si-icon coins p${i}">${icon.coin}</span><span class="si-text"><b>${t('coinPack', { n: num(p.coins) })}</b>${p.boosters ? `<small>${t('plusBoosters', { n: p.boosters })}</small>` : ''}</span>
        <em>${price(p.id)}</em></button>`).join('')}
    </div>
    <button class="link" data-a="restore">${t('restore')}</button>`, true);
  m.el.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest('[data-buy]') as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    b.disabled = true;
    const r = await buy(b.dataset.buy!);
    b.disabled = false;
    if (r === 'error') toast(t('buyFailed'));
    if (r === 'ok') {
      m.close();
      if (!scene) showHome();
    }
  });
  m.on('restore', async () => {
    const had = save.noAds;
    const owned = await restore();
    toast(owned ? t('restored') : t('nothingRestored'));
    if (owned !== had) {
      m.close();
      if (!scene) showHome();
    }
  });
}

function showSettings() {
  const m = modal(`
    <h2>${t('settings')}</h2>
    <label class="row"><span>${t('sound')}</span><input type="checkbox" data-k="sound" ${save.sound ? 'checked' : ''}><i class="switch"></i></label>
    <label class="row"><span>${t('music')}</span><input type="checkbox" data-k="music" ${save.music ? 'checked' : ''}><i class="switch"></i></label>
    <label class="row"><span>${t('haptics')}</span><input type="checkbox" data-k="haptics" ${save.haptics ? 'checked' : ''}><i class="switch"></i></label>
    <label class="row"><span>${t('language')}</span><select data-lang>
      <option value="auto" ${save.lang === 'auto' ? 'selected' : ''}>${t('langAuto')}</option>
      ${LANGS.map((l) => `<option value="${l}" ${save.lang === l ? 'selected' : ''}>${LANG_NAMES[l]}</option>`).join('')}
    </select></label>
    <label class="row"><span>${t('shareStats')}<small class="rowsub">${t('shareStatsDesc')}</small></span><input type="checkbox" data-k="analytics" ${save.analytics ? 'checked' : ''}><i class="switch"></i></label>
    <button class="btn light" data-a="restore">${t('restore')}</button>
    ${needsPrivacyOptions() ? `<button class="btn light" data-a="privacyOptions">${t('privacyOptions')}</button>` : ''}
    <div class="links"><button class="link" data-a="privacy">${t('privacy')}</button><button class="link" data-a="support">${t('support')}</button></div>
    <button class="link danger" data-a="reset">${t('resetProgress')}</button>
    <small>${t('version', { v: __APP_VERSION__ })}</small>`, true);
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
    const k = inp.dataset.k as 'sound' | 'music' | 'haptics' | 'analytics';
    if (k) {
      save[k] = inp.checked;
      commit();
      if (k === 'sound' || k === 'music') setMusic(save.sound && save.music);
      if (k === 'analytics' && !inp.checked) void clearEvents();
    }
  });
  m.on('restore', async () => {
    const owned = await restore();
    toast(owned ? t('restored') : t('nothingRestored'));
  });
  m.on('privacyOptions', () => void showPrivacyOptions());
  m.on('privacy', () => void openUrl(PRIVACY_URL));
  m.on('support', () => void openUrl(SUPPORT_URL));
  m.on('reset', () => {
    const c = modal(`<p>${t('resetConfirm')}</p><button class="btn red" data-a="yes">${t('resetProgress')}</button><button class="link" data-a="no">${t('cancel')}</button>`, true);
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

function showDaily() {
  const idx = save.dailyIndex % ECONOMY.daily.length;
  const can = dailyAvailable();
  const cell = (r: (typeof ECONOMY.daily)[number], i: number) => {
    const art = typeof r === 'number' ? `${icon.coin}<b>${r}</b>` : `${r === 'crane' ? icon.crane : icon.sorter}<b>1</b>`;
    const cls = i < idx || (i === idx && !can) ? 'done' : i === idx ? 'today' : '';
    return `<div class="dcell ${cls}"><small>${t('dailyDay', { n: i + 1 })}</small>${art}${cls === 'done' ? `<i class="ok">${icon.check}</i>` : ''}</div>`;
  };
  const m = modal(`<h2>${t('daily')}</h2><div class="daily">${ECONOMY.daily.map(cell).join('')}</div>
    <button class="btn green" data-a="claim" ${can ? '' : 'disabled'}>${t('claim')}</button>`, true);
  m.on('claim', () => {
    claimDaily();
    sfx.coin();
    haptic.success();
    m.close();
    showHome();
  });
}

// ---------------------------------------------------------------- primitives

interface ModalHandle {
  el: HTMLElement;
  close: () => void;
  on: (action: string, fn: (btn: HTMLButtonElement) => void) => void;
}

function modal(inner: string, closable: boolean, onClose?: () => void): ModalHandle {
  const root = $('#modal');
  const wrap = document.createElement('div');
  wrap.className = 'mwrap';
  wrap.innerHTML = `<div class="mcard">${closable ? `<button class="mclose" aria-label="${t('close')}">${icon.close}</button>` : ''}${inner}</div>`;
  root.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('in'));
  const handlers = new Map<string, (btn: HTMLButtonElement) => void>();
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    wrap.classList.remove('in');
    setTimeout(() => wrap.remove(), 200);
    onClose?.();
  };
  wrap.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('.mclose')) return close();
    if (closable && target === wrap) return close();
    const b = target.closest('[data-a]') as HTMLButtonElement | null;
    if (b && !b.disabled) handlers.get(b.dataset.a!)?.(b);
  });
  return { el: wrap, close, on: (a, fn) => handlers.set(a, fn) };
}

function closeModal() {
  $('#modal').innerHTML = '';
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
export function toast(msg: string, game = false) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = game ? 'show game' : 'show';
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.className = ''), 1400);
}

/**
 * Level 1 coach: one card that walks a new player through the four ideas of the game, each step
 * shown when the player reaches it (tap, bags board, a full cart departs, keep docks free).
 */
const coach = (() => {
  const KEYS = ['coach1', 'coach2', 'coach3', 'coach4'] as const;
  /** Each tip stays at least this long, so quick play never skips one. */
  const DWELL = 2600;
  let shown = 0;
  let wanted = 0;
  let shownAt = 0;
  let el: HTMLElement | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const show = (k: number) => {
    if (!el) {
      el = document.createElement('div');
      el.className = 'coach';
      $('#stage').appendChild(el);
    }
    el.innerHTML = `<b>${k}/4</b><span></span>`;
    (el.querySelector('span') as HTMLElement).textContent = t(KEYS[k - 1]);
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
    shown = k;
    shownAt = Date.now();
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
    reset() {
      shown = wanted = 0;
      if (timer) clearTimeout(timer);
      timer = null;
      el?.remove();
      el = null;
    },
  };
  return api;
})();

function banner(msg: string) {
  const el = document.createElement('div');
  el.className = 'banner';
  el.textContent = msg;
  $('#stage').appendChild(el);
  setTimeout(() => el.classList.add('out'), 2200);
  setTimeout(() => el.remove(), 2600);
}
