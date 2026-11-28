import { Browser } from '@capacitor/browser';
import type Phaser from 'phaser';
import { ECONOMY, IS_NATIVE, PRIVACY_URL, PRODUCTS, SUPPORT_URL } from '../config.ts';
import { getLevel } from '../core/levels.ts';
import type { LevelDef } from '../core/types.ts';
import type { GameScene, SceneHooks } from '../game/GameScene.ts';
import { maybeInterstitial, needsPrivacyOptions, rewardedAvailable, showPrivacyOptions, showRewarded } from '../services/ads.ts';
import { sfx, unlockAudio } from '../services/audio.ts';
import {
  addCoins, addLives, claimDaily, dailyAvailable, loseLife, nextLifeIn, refreshLives, spendCoins, unlockFor,
} from '../services/economy.ts';
import { haptic } from '../services/haptics.ts';
import { buy, onGrant, priceOf, restore, storeReady } from '../services/iap.ts';
import { commit, onSave, resetSave, save, type BoosterId } from '../services/save.ts';
import { CITIES, LEVELS_PER_CITY, t } from './i18n.ts';
import { icon } from './icons.ts';

declare const __APP_VERSION__: string;

const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

let game: Phaser.Game;
let scene: GameScene | null = null;
let current: LevelDef | null = null;
let attempt = { continues: 0, adContinues: 0, coinsEarned: 0 };
let craneActive = false;

const BOOSTERS: { id: BoosterId; icon: string; name: () => string; short: () => string; desc: () => string }[] = [
  { id: 'crane', icon: icon.crane, name: () => t('crane'), short: () => t('craneShort'), desc: () => t('craneDesc') },
  { id: 'sorter', icon: icon.sorter, name: () => t('sorter'), short: () => t('sorterShort'), desc: () => t('sorterDesc') },
  { id: 'dock', icon: icon.dock, name: () => t('dock'), short: () => t('dockShort'), desc: () => t('dockDesc') },
];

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
  setInterval(renderTopBars, 1000);
  showHome();
}

function fmtTime(ms: number) {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function livesPill() {
  refreshLives();
  const left = nextLifeIn();
  return `<button class="pill" data-act="lives">${icon.heart}<b>${save.lives}</b><span class="sub">${left ? fmtTime(left) : t('fullLives')}</span></button>`;
}
function coinsPill() {
  return `<button class="pill" data-act="shop">${icon.coin}<b>${save.coins.toLocaleString()}</b><span class="plus">${icon.plus}</span></button>`;
}

function renderTopBars() {
  const l = $('[data-slot="lives"]');
  if (l) l.innerHTML = livesPill();
  document.querySelectorAll('[data-slot="coins"]').forEach((c) => (c.innerHTML = coinsPill()));
  if (scene) renderBoosters();
}

function bindPills(root: HTMLElement) {
  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'shop') showShop();
    if (act === 'lives') showLives();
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
    if (badge && L.tier !== 'easy' && L.tier !== 'normal') {
      badge.textContent = L.tier === 'hard' ? t('hard') : t('super');
      badge.hidden = false;
      $('.play', scr).classList.add(L.tier);
    }
  });
  scr.innerHTML = `
    <div class="topbar"><div data-slot="lives"></div><div data-slot="coins"></div><button class="round" data-go="settings" aria-label="${t('settings')}">${icon.gear}</button></div>
    <div class="sky"><i class="cloud c1"></i><i class="cloud c2"></i><i class="cloud c3"></i><div class="fly">${planeSvg()}</div></div>
    <div class="logo"><div class="logo-bags">${[0, 1, 2, 3].map((i) => `<span class="lb lb${i}">${icon.bag}</span>`).join('')}</div><h1>${t('title')}</h1><p>${t('tagline')}</p></div>
    <div class="citycard">
      <div class="cc-top"><span>${esc(t('city', { city: cityName(city) }))}</span><b>${esc(t('cityProgress', { a: inCity - 1, b: LEVELS_PER_CITY }))}</b></div>
      <div class="bar"><i style="width:${((inCity - 1) / LEVELS_PER_CITY) * 100}%"></i></div>
    </div>
    <button class="play big" data-go="play"><span class="badge" hidden></span><span>${t('level', { n: lvl })}</span></button>
    <div class="homerow">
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
  };
  if (dailyAvailable() && save.level > 2) setTimeout(() => !scene && !$('#modal').childElementCount && showDaily(), 600);
}

function planeSvg() {
  return `<svg viewBox="0 0 128 68"><rect x="6" y="22" width="104" height="22" rx="11" fill="#fff"/><path d="M108 33h18l-16-9zM110 44l16-11h-18z" fill="#fff"/><path d="M40 30h38L50 4zM40 38h38L52 64zM6 30h18L6 10z" fill="#dbe7f5"/>${[0, 1, 2, 3, 4, 5].map((k) => `<circle cx="${30 + k * 12}" cy="30" r="3" fill="#3b82f6"/>`).join('')}</svg>`;
}

// ---------------------------------------------------------------- level

async function startLevel(n: number) {
  refreshLives();
  if (save.lives <= 0) return showLives();
  const level = await getLevel(n);
  current = level;
  attempt = { continues: 0, adContinues: 0, coinsEarned: 0 };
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
      save.boosters.crane = Math.max(0, save.boosters.crane - 1);
      commit();
      setCrane(false, true);
    },
    toast: (m) => toast(t(m), true),
    onFirstTap: () => {
      if (n === 1) setTimeout(() => banner(t('tutorial2')), 900);
    },
  };
  game.scene.stop('game');
  game.scene.start('game', { level, hooks, city: cityOf(n) });
  scene = game.scene.getScene('game') as GameScene;
  scene.events.removeAllListeners('lockedDock');
  scene.events.on('lockedDock', () => useBooster('dock'));
  renderBoosters();
  // Intros: newly unlocked boosters, first tutorial, first mystery cart.
  const queue: (() => Promise<void>)[] = [];
  for (const b of unlockFor(n)) queue.push(() => boosterIntro(b));
  if (n === 1) setTimeout(() => banner(t('tutorial1')), 500);
  if (level.carts.some((c) => c.dir !== 0) && !localStorage.getItem('seen-arrows')) {
    localStorage.setItem('seen-arrows', '1');
    if (n > 1) setTimeout(() => banner(t('tutorialArrow')), 500);
  }
  if (level.carts.some((c) => c.hidden) && !localStorage.getItem('seen-hidden')) {
    localStorage.setItem('seen-hidden', '1');
    queue.push(() => infoModal(t('newHidden'), t('newHiddenDesc'), '<div class="qcart">?</div>'));
  }
  if (level.tier === 'hard' || level.tier === 'super') queue.unshift(() => tierSplash(level.tier as 'hard' | 'super'));
  for (const q of queue) await q();
}

function tierSplash(tier: 'hard' | 'super'): Promise<void> {
  return new Promise((res) => {
    const el = document.createElement('div');
    el.className = `tiersplash ${tier}`;
    el.innerHTML = `<div><span>☠</span><b>${tier === 'hard' ? t('hardLevel') : t('superLevel')}</b></div>`;
    $('#stage').appendChild(el);
    haptic.medium();
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => {
        el.remove();
        res();
      }, 300);
    }, 1300);
  });
}

function renderBoosters() {
  const bar = $('#boosters');
  if (!current) return;
  bar.innerHTML = BOOSTERS.map((b) => {
    const unlockAt = ECONOMY.unlock[b.id];
    const locked = !save.unlocked.includes(b.id);
    const n = save.boosters[b.id];
    const tag = locked
      ? `<span class="tag lock">${icon.lock}${unlockAt}</span>`
      : n > 0
        ? `<span class="tag n">${n}</span>`
        : `<span class="tag buy">${icon.plus}</span>`;
    return `<button class="booster ${locked ? 'locked' : ''} ${b.id === 'crane' && craneActive ? 'active' : ''}" data-b="${b.id}">${b.icon}<span class="bn">${b.short()}</span>${tag}</button>`;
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

function useBooster(id: BoosterId) {
  if (!scene || !current) return;
  if (scene.sim.status !== 'play') return;
  if (!save.unlocked.includes(id)) {
    toast(t('level', { n: ECONOMY.unlock[id] }) + ' 🔒');
    return;
  }
  if (id === 'crane' && craneActive) return setCrane(false);
  if (id === 'sorter' && !scene.canSort()) return toast(t('useWhen'));
  if (id === 'dock' && scene.sim.dockCount >= 7) return toast(t('dockMax'));
  if (save.boosters[id] <= 0) return buyBooster(id);
  if (id === 'crane') return setCrane(true);
  const ok = id === 'sorter' ? scene.useSorter() : scene.addDock();
  if (ok) {
    save.boosters[id]--;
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
      useBooster(id);
    }
  });
  m.on('ad', async () => {
    const ok = await showRewarded();
    if (!ok) return toast(t('adUnavailable'));
    save.boosters[id]++;
    commit();
    m.close();
    useBooster(id);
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

async function onWin() {
  if (!current) return;
  const lvl = current;
  const reward = ECONOMY.winCoins[lvl.tier];
  addCoins(reward);
  save.stats.wins++;
  const prevCity = cityOf(lvl.id);
  save.level = Math.max(save.level, lvl.id + 1);
  commit();
  const m = modal(`
    <div class="ribbon gold">${t('win')}</div><p>${t('winSub')}</p>
    <div class="reward">${icon.coin}<b data-count>+0</b></div>
    <button class="btn green" data-a="next">${t('next')}</button>
    ${rewardedAvailable() ? `<button class="btn blue" data-a="double">${icon.ad}${t('double')}</button>` : ''}`, false);
  const counter = $('[data-count]', m.el);
  let shown = 0;
  const step = () => {
    shown = Math.min(reward, shown + Math.ceil(reward / 12));
    counter.textContent = `+${shown}`;
    if (shown < reward) setTimeout(step, 40);
  };
  setTimeout(() => {
    step();
    sfx.coin();
  }, 300);
  const goNext = async () => {
    m.close();
    await maybeInterstitial(lvl.id);
    if (cityOf(lvl.id + 1) !== prevCity) {
      await infoModal(t('newCity'), t('city', { city: cityName(cityOf(lvl.id + 1)) }), `<div class="cityart">${planeSvg()}</div>`);
      showHome();
    } else if (lvl.id % 10 === 0) showHome();
    else startLevel(lvl.id + 1);
  };
  m.on('next', goNext);
  m.on('double', async (btn) => {
    btn.disabled = true;
    const ok = await showRewarded();
    if (!ok) {
      btn.disabled = false;
      return toast(t('adUnavailable'));
    }
    addCoins(reward);
    counter.textContent = `+${reward * 2}`;
    sfx.coin();
    btn.remove();
    // The player already watched an ad this round: skip the next interstitial.
    save.lastAdAt = Date.now();
    commit();
  });
}

function showFail() {
  if (!scene || !current) return;
  const maxed = scene.sim.dockCount >= 7;
  const price = ECONOMY.continueCoins[Math.min(attempt.continues, ECONOMY.continueCoins.length - 1)];
  const rescue = PRODUCTS.find((p) => p.kind === 'rescue')!;
  const rescuePrice = priceOf(rescue.id);
  const m = modal(`
    <div class="ribbon red">${t('fail')}</div><p>${t('failSub')}</p>
    <div class="faildocks">${Array.from({ length: Math.min(scene.sim.dockCount, 6) }, () => '<i></i>').join('')}<i class="add">${icon.plus}</i></div>
    ${rewardedAvailable() && attempt.adContinues < 2 ? `<button class="btn blue" data-a="ad">${icon.ad}${t('continueAd')}</button>` : ''}
    <button class="btn green" data-a="coins" ${save.coins < price ? 'disabled' : ''}>${icon.coin}${price} · ${t('continueCoins')}</button>
    ${rescuePrice ? `<button class="offer" data-a="rescue"><b>${t('rescueOffer')}</b><span>${t('rescueDesc')}</span><em>${rescuePrice}</em></button>` : ''}
    <button class="link" data-a="giveup">${t('giveUp')}</button><small>${t('giveUpLife')}</small>`, false);
  const resume = () => {
    m.close();
    attempt.continues++;
    if (maxed) scene!.useSorter();
    else scene!.addDock();
  };
  m.on('ad', async (btn) => {
    btn.disabled = true;
    const ok = await showRewarded();
    btn.disabled = false;
    if (!ok) return toast(t('adUnavailable'));
    attempt.adContinues++;
    resume();
  });
  m.on('coins', () => {
    if (spendCoins(price)) resume();
  });
  m.on('rescue', async (btn) => {
    btn.setAttribute('disabled', '');
    const r = await buy(rescue.id);
    btn.removeAttribute('disabled');
    if (r === 'ok') resume();
    else if (r === 'error') toast(t('buyFailed'));
  });
  m.on('giveup', () => {
    m.close();
    loseLife();
    save.stats.fails++;
    commit();
    showRetry();
  });
}

function showRetry() {
  refreshLives();
  const m = modal(`
    <div class="ribbon red">${t('fail')}</div>
    <div class="lifebig">${icon.heart}<b>${save.lives}</b></div>
    <button class="btn green" data-a="retry">${t('retry')}</button>
    <button class="link" data-a="home">${t('home')}</button>`, false);
  m.on('retry', () => {
    m.close();
    if (save.lives > 0) startLevel(current!.id);
    else {
      showHome();
      showLives();
    }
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
      loseLife();
      save.stats.fails++;
      commit();
    }
    showHome();
  });
}

// ---------------------------------------------------------------- lives / shop / settings / daily

function showLives() {
  refreshLives();
  const full = save.lives >= ECONOMY.maxLives;
  const m = modal(`
    <h2>${save.lives > 0 ? t('lives') : t('noLives')}</h2>
    <div class="lifebig">${icon.heart}<b>${save.lives}</b></div>
    <p data-timer>${full ? t('fullLives') : t('nextLife', { t: fmtTime(nextLifeIn()) })}</p>
    ${full ? '' : `${rewardedAvailable() ? `<button class="btn blue" data-a="ad">${icon.ad}${t('oneLifeAd')}</button>` : ''}
    <button class="btn green" data-a="refill" ${save.coins < ECONOMY.refillCoins ? 'disabled' : ''}>${icon.coin}${ECONOMY.refillCoins} · ${t('refill')}</button>`}`, true);
  const iv = setInterval(() => {
    const el = $('[data-timer]', m.el);
    if (!el) return clearInterval(iv);
    const left = nextLifeIn();
    el.textContent = left ? t('nextLife', { t: fmtTime(left) }) : t('fullLives');
  }, 1000);
  m.on('ad', async () => {
    if (!(await showRewarded())) return toast(t('adUnavailable'));
    addLives(1);
    m.close();
  });
  m.on('refill', () => {
    if (spendCoins(ECONOMY.refillCoins)) {
      addLives(ECONOMY.maxLives);
      m.close();
    }
  });
}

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
        <span class="si-icon coins c${i}">${icon.coin}</span><span class="si-text"><b>${t('coinPack', { n: p.coins.toLocaleString() })}</b>${p.boosters ? `<small>${t('plusBoosters', { n: p.boosters })}</small>` : ''}</span>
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
    <label class="row"><span>${t('haptics')}</span><input type="checkbox" data-k="haptics" ${save.haptics ? 'checked' : ''}><i class="switch"></i></label>
    <button class="btn light" data-a="restore">${t('restore')}</button>
    ${needsPrivacyOptions() ? `<button class="btn light" data-a="privacyOptions">${t('privacyOptions')}</button>` : ''}
    <div class="links"><button class="link" data-a="privacy">${t('privacy')}</button><button class="link" data-a="support">${t('support')}</button></div>
    <button class="link danger" data-a="reset">${t('resetProgress')}</button>
    <small>${t('version', { v: __APP_VERSION__ })}</small>`, true);
  m.el.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement;
    const k = inp.dataset.k as 'sound' | 'haptics';
    if (k) {
      save[k] = inp.checked;
      commit();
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

function banner(msg: string) {
  const el = document.createElement('div');
  el.className = 'banner';
  el.textContent = msg;
  $('#stage').appendChild(el);
  setTimeout(() => el.classList.add('out'), 2200);
  setTimeout(() => el.remove(), 2600);
}
