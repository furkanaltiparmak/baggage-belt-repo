import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
// Arabic letters (1.3.0): Cairo 600/700, Arabic subset only (~14 KB each); OFL 1.1, docs/lisanslar/Cairo-OFL.txt.
import '@fontsource/cairo/arabic-600.css';
import '@fontsource/cairo/arabic-700.css';
import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import Phaser from 'phaser';
import { IS_ANDROID, IS_NATIVE } from './config.ts';
import { GameScene, H, W, WarmScene } from './game/GameScene.ts';
import { paletteVars, setSymbols } from './game/palette.ts';
import { wantLooks } from './game/textures.ts';
import { outfitOf } from './core/cosmetics.ts';
import { watchScale } from './ui/scale.ts';
import { watchCjk } from './ui/cjkdom.ts';
import { initAds, retryAdsConsent } from './services/ads.ts';
import { setMuted } from './services/audio.ts';
import { initIap } from './services/iap.ts';
import { commit, flush, loadSave, save } from './services/save.ts';
import { setLang } from './ui/i18n.ts';
import { flushEvents, initAnalytics, listenErrors, sessionEnd, sessionStart, track } from './services/analytics.ts';
import { initAttr } from './services/attr.ts';
import { initUi, inLevel, onBack } from './ui/ui.ts';
import { initRemoteLevels } from './services/remoteLevels.ts';
import { initNotify, reschedule } from './services/notify.ts';
import { checkGifts } from './services/gifts.ts';

/**
 * The game's size for the screen: the whole of it, W × H at least (more at the sides or below on a
 * wider or taller screen; GameScene.view). A canvas past about 1.7 million pixels drew at half the
 * frame rate in testing (Chrome's software GL, as on emulators), so a bigger one is drawn at a lower
 * resolution and the scene's camera zooms out to match (GameScene.fitView).
 */
const MAX_PIXELS = 1_600_000;
function gameSize(): [number, number] {
  const el = document.getElementById('game')!;
  const vw = el.clientWidth || W, vh = el.clientHeight || H;
  const z = Math.min(vw / W, vh / H);
  const ww = vw / z, wh = vh / z;
  const k = Math.min(1, Math.sqrt(MAX_PIXELS / (ww * wh)));
  return [Math.round(ww * k), Math.round(wh * k)];
}

/**
 * The first screen (index.html #boot) is the system launch screen drawn again in HTML, in the same place.
 * Once its logo font is ready (a short wait at most) the native splash goes at once and the tag's swing and
 * the loading bar start, so the hand-over shows no jump; when the game is ready the bar fills and it fades.
 */
let bootGo = 0;
async function showBoot() {
  const el = document.getElementById('boot');
  if (!el) return;
  await Promise.race([document.fonts.load('700 44px "Barlow Condensed"').catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
  await new Promise((r) => requestAnimationFrame(r));
  el.classList.add('go');
  bootGo = performance.now();
  if (IS_NATIVE) void SplashScreen.hide({ fadeOutDuration: 0 });
}
function endBoot() {
  const el = document.getElementById('boot');
  if (IS_NATIVE) void SplashScreen.hide({ fadeOutDuration: 0 });
  if (!el) return;
  el.classList.add('go', 'done');
  // The tag's one swing (0.8 s) plays to its end before the screen fades; with reduced motion there is none.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const swingLeft = still || !bootGo ? 0 : Math.max(0, bootGo + 850 - performance.now());
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 220);
  }, Math.max(200, swingLeft));
}

async function boot() {
  watchScale();
  void showBoot();
  // The bag colours as CSS variables (palette.ts): the HTML screens use the game's own tones.
  for (const [k, v] of Object.entries(paletteVars())) document.documentElement.style.setProperty(k, v);
  await loadSave();
  setSymbols(save.colorBlind);
  wantLooks(outfitOf(save, (id) => save.owned.includes(id)));
  setLang(save.lang);
  watchCjk(); // ja/zh paragraphs and tips break between phrases (B-14)
  await initAnalytics();
  listenErrors();
  await initRemoteLevels();
  initNotify();
  track('app_open', { lv: save.level, wins: save.stats.wins });
  // The game canvas draws text with Barlow: load it first (bundled, no network), but never wait long.
  await Promise.race([
    Promise.all(['700 20px "Barlow Condensed"', '600 20px Barlow', '700 20px Barlow'].map((f) => document.fonts.load(f))),
    new Promise((r) => setTimeout(r, 1500)),
  ]).catch(() => {});
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: gameSize()[0],
    height: gameSize()[1],
    transparent: true,
    // Sized by gameSize (and again when the screen changes); style.css stretches the canvas over the stage.
    scale: { mode: Phaser.Scale.NONE },
    render: { antialias: true, roundPixels: false, powerPreference: 'default' },
    // A hard cap (the target alone lets 120 Hz screens draw twice as often); the scene drops to 30 when idle.
    fps: { target: 60, limit: 60 },
    disableContextMenu: true,
    banner: false,
    input: { activePointers: 2 },
    // All sound is our own Web Audio (services/audio.ts): no second audio context from Phaser.
    audio: { noAudio: true },
  });
  // Same jitter allowance as GameScene.setFps: an exact 16.67 ms limit drops frames that come early.
  (game.loop as unknown as { _limitRate: number })._limitRate = 1000 / 60 - 1;
  window.addEventListener('resize', () => {
    const [w, h] = gameSize();
    if (w !== game.scale.width || h !== game.scale.height) game.scale.resize(w, h);
  });
  game.events.once('ready', () => {
    game.scene.add('game', GameScene, false);
    initUi(game);
    // The first level's textures are made while the home screen sits idle, not as that level opens.
    game.scene.add('warm', WarmScene, false);
    setTimeout(() => {
      if (!inLevel() && !game.textures.exists('bag-0')) game.scene.start('warm');
    }, 1200);
    // Phaser starts its loop right after 'ready', so the first home screen's leaveGame() came too
    // early to stop it: put it to sleep on the first frame unless a level is already running.
    // Ask the UI, not the scene manager: a level started right after launch is still "starting"
    // there on this frame, and sleeping then left its board blank.
    game.events.once('poststep', () => {
      if (!inLevel()) game.loop.sleep();
    });
    // Development-only test hook (stripped from production builds by Vite).
    if (import.meta.env.DEV) Object.assign(window, { __dbg: { game, save, commit } });
    endBoot();
    // Consent / ATT prompts and store setup after the first screen is up.
    setTimeout(() => void initAds(), 800);
    void initIap();
    initAttr();
  });

  if (IS_NATIVE) {
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    // Android's back button steps back through the game (ui.ts onBack); on the home screen it sends
    // the game to the background, as other apps do, instead of closing it.
    if (IS_ANDROID) App.addListener('backButton', () => {
      if (!onBack()) void App.minimizeApp();
    });
    App.addListener('appStateChange', ({ isActive }) => {
      setMuted(!isActive, 'background');
      if (isActive) {
        sessionStart();
        // Only a level needs the loop; menus keep it asleep (ui.ts leaveGame).
        if (inLevel()) game.loop.wake();
        // A gift sent from the panel while the game was in the background.
        void checkGifts();
        // Ads consent that could not be asked at launch (no network, etc.).
        retryAdsConsent();
      } else {
        sessionEnd();
        game.loop.sleep();
        // "Miss you" days count from now: set the notifications again as the game goes away.
        void reschedule();
        void flush();
        void flushEvents();
      }
    });
  } else {
    document.addEventListener('visibilitychange', () => {
      setMuted(document.hidden, 'background');
      if (!document.hidden) sessionStart();
      if (document.hidden) {
        sessionEnd();
        void flush();
        void flushEvents();
      }
    });
  }
}

void boot();
