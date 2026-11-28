import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import Phaser from 'phaser';
import { IS_NATIVE } from './config.ts';
import { GameScene, H, W } from './game/GameScene.ts';
import { initAds } from './services/ads.ts';
import { setMuted } from './services/audio.ts';
import { initIap } from './services/iap.ts';
import { commit, flush, loadSave, save } from './services/save.ts';
import { setLang } from './ui/i18n.ts';
import { flushEvents, initAnalytics, track } from './services/analytics.ts';
import { initUi } from './ui/ui.ts';

async function boot() {
  await loadSave();
  setLang(save.lang);
  await initAnalytics();
  track('app_open', { lv: save.level, wins: save.stats.wins });
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: H,
    transparent: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, roundPixels: false, powerPreference: 'high-performance' },
    fps: { target: 60 },
    disableContextMenu: true,
    banner: false,
    input: { activePointers: 2 },
    // All sound is our own Web Audio (services/audio.ts): no second audio context from Phaser.
    audio: { noAudio: true },
  });
  game.events.once('ready', () => {
    game.scene.add('game', GameScene, false);
    initUi(game);
    // Development-only test hook (stripped from production builds by Vite).
    if (import.meta.env.DEV) Object.assign(window, { __dbg: { game, save, commit } });
    document.getElementById('boot')?.remove();
    if (IS_NATIVE) void SplashScreen.hide({ fadeOutDuration: 250 });
    // Consent / ATT prompts and store setup after the first screen is up.
    setTimeout(() => void initAds(), 800);
    void initIap();
  });

  if (IS_NATIVE) {
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    App.addListener('appStateChange', ({ isActive }) => {
      setMuted(!isActive);
      if (isActive) {
        game.loop.wake();
      } else {
        game.loop.sleep();
        void flush();
        void flushEvents();
      }
    });
  } else {
    document.addEventListener('visibilitychange', () => {
      setMuted(document.hidden);
      if (document.hidden) {
        void flush();
        void flushEvents();
      }
    });
  }
}

void boot();
