// Play-test page for the admin panel (server/railway, /play/): plays one level and nothing else.
// No save, no statistics, no ads or purchases; boosters are unlimited. Built with
// `npm run build:play` into server/railway/play/; never part of the app.
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow-condensed/700.css';
import Phaser from 'phaser';
import { unpack, type Packed } from './core/pack.ts';
import type { LevelDef } from './core/types.ts';
import { GameScene, H, W, type SceneHooks } from './game/GameScene.ts';
import type { TrailId } from './game/effects.ts';
import { isBag, isBelt, isCar, type Outfit } from './core/cosmetics.ts';
import { unlockAudio } from './services/audio.ts';
import { setLang } from './ui/i18n.ts';
import { icon } from './ui/icons.ts';

const $ = (s: string) => document.querySelector(s) as HTMLElement;
const qs = new URLSearchParams(location.search);
const n = Number(qs.get('lv'));
const src = qs.get('src') ?? 'live';
// 1.3.0: looks instead of themes (?car=car-old&bag=bag-dots&belt=belt-neon).
const q = (k: string) => qs.get(k) ?? '';
const look: Outfit = { car: isCar(q('car')) ? q('car') as Outfit['car'] : '', bag: isBag(q('bag')) ? q('bag') as Outfit['bag'] : '', belt: isBelt(q('belt')) ? q('belt') as Outfit['belt'] : '' };
const trail = (qs.get('trail') ?? 'none') as TrailId;
const SRC_TR: Record<string, string> = { draft: 'TASLAK', live: 'OYUNDAKİ', pack: 'PAKET' };
const TIER_TR: Record<string, string> = { easy: 'Kolay', normal: 'Normal', hard: 'Zor', super: 'Çok zor' };
const back = () => (location.href = `/editor?lv=${n}`);

let game: Phaser.Game;
let scene: GameScene | null = null;
let level: LevelDef;
let crane = false;
let startedAt = 0;
let used = 0;
let tries = 0;

let toastTimer = 0;
function toast(msg: string) {
  const el = $('#toast');
  el.textContent = msg;
  el.className = 'game show';
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.className = 'game'), 1400);
}
const TOASTS = { blocked: 'Önü kapalı', docksFull: 'Rampalar dolu', needTwo: 'İki boş rampa gerekli', lastDock: 'Son rampa!' } as const;

function hud() {
  const tier = level.tier;
  $('#hud').innerHTML = `<div class="topbar">
    <button class="round" data-act="back" aria-label="Panele dön">${icon.back}</button>
    <div class="flt ${tier}"><span class="no">${n}</span><span class="body"><span class="line"><span class="dest">${TIER_TR[tier] ?? tier}<span class="pt-badge">${SRC_TR[src] ?? src}</span></span><span class="left" data-left></span></span><span class="line2"><span class="fsegs"></span></span></span></div>
    <button class="round" data-act="again" aria-label="Baştan başla">${icon.play}</button></div>
    <div id="cranebar" hidden><span>Vinç: kaldırılacak araca dokun</span><button class="ghost" data-act="cancelCrane">Vazgeç</button></div>`;
  $('#hud').onclick = (e) => {
    const act = ((e.target as HTMLElement).closest('[data-act]') as HTMLElement | null)?.dataset.act;
    if (act === 'back') back();
    if (act === 'again') start();
    if (act === 'cancelCrane') setCrane(false);
  };
}

function boosters() {
  const b = (id: string, name: string, svg: string) => `<button class="booster ${id === 'crane' && crane ? 'active' : ''}" data-b="${id}">${svg}<span class="bn">${name}</span><span class="tag inf">∞</span></button>`;
  const bar = $('#boosters');
  // Extra docks come from the + bay next to the docks; the bar keeps the crane and the belt sorter.
  bar.innerHTML = b('crane', 'Vinç', icon.crane) + b('sorter', 'Bant', icon.sorter);
  bar.onclick = (e) => {
    const id = ((e.target as HTMLElement).closest('[data-b]') as HTMLElement | null)?.dataset.b;
    if (!id || !scene || scene.sim.status !== 'play') return;
    if (id === 'crane') return setCrane(!crane);
    if (id === 'sorter') {
      if (!scene.canSort()) return toast('Şu an düzenlenecek bir şey yok');
      if (scene.useSorter()) used++;
    }
    if (id === 'dock') {
      if (scene.sim.dockCount >= 7) return toast('En fazla 7 rampa');
      if (scene.addDock()) used++;
    }
  };
}

function setCrane(on: boolean) {
  crane = on;
  scene?.setCrane(on);
  $('#cranebar').hidden = !on;
  boosters();
}

function result(win: boolean) {
  const sec = Math.round((Date.now() - startedAt) / 1000);
  const card = document.createElement('div');
  card.className = `pt-card ${win ? 'win' : 'fail'}`;
  card.innerHTML = `<div><h2>${win ? 'Kazandın' : 'Kaybettin'}</h2>
    <p>${sec} sn · ${used ? `${used} joker` : 'jokersiz'} · ${tries}. deneme</p>
    <button class="btn green" data-act="again">Tekrar oyna</button><button class="btn light" data-act="back">Panele dön</button></div>`;
  card.onclick = (e) => {
    const act = ((e.target as HTMLElement).closest('[data-act]') as HTMLElement | null)?.dataset.act;
    if (act === 'again') start();
    if (act === 'back') back();
  };
  $('#stage').appendChild(card);
}

function start() {
  document.querySelectorAll('.pt-card').forEach((c) => c.remove());
  crane = false;
  used = 0;
  tries++;
  startedAt = Date.now();
  hud();
  boosters();
  const hooks: SceneHooks = {
    onWin: () => result(true),
    onFail: () => result(false),
    onProgress: (left) => {
      const el = document.querySelector('[data-left]');
      if (el) el.textContent = `${left} araç`;
    },
    onCraneDone: () => {
      used++;
      setCrane(false);
    },
    toast: (m) => toast(TOASTS[m]),
    onFirstTap: () => {},
    onLocked: (left) => toast(`Kilit: ${left} araç daha`),
    onCombo: () => {},
  };
  game.scene.stop('game');
  game.scene.start('game', { level: structuredClone(level), hooks, city: Math.floor((n - 1) / 20), look, trail });
  scene = game.scene.getScene('game') as GameScene;
  // ?slow=0.2 (design screenshots): carts and their trails in slow motion.
  scene.slow = Math.min(1, Math.max(0.05, Number(qs.get('slow')) || 1));
  (window as unknown as { __scene: GameScene }).__scene = scene;
  // ?still=1 (design screenshots): skip the opening fade.
  if (qs.get('still') === '1') scene.events.on('update', () => scene?.cameras.main.resetFX());
  scene.events.removeAllListeners('lockedDock');
  scene.events.on('lockedDock', () => scene?.addDock() && used++);
}

async function boot() {
  setLang('tr');
  const r = await fetch(`/play/level.json?lv=${n}&src=${encodeURIComponent(src)}`, { credentials: 'same-origin' });
  if (!r.ok) {
    $('#boot').innerHTML = `<p style="padding:2em;text-align:center">Bölüm yüklenemedi (${r.status}). <a href="/editor?lv=${n}" style="color:var(--sign)">Panele dön</a></p>`;
    return;
  }
  const data = (await r.json()) as { packed: Packed };
  level = unpack(n, data.packed);
  await Promise.race([
    Promise.all(['700 20px "Barlow Condensed"', '600 20px Barlow', '700 20px Barlow'].map((f) => document.fonts.load(f))),
    new Promise((res) => setTimeout(res, 1500)),
  ]).catch(() => {});
  addEventListener('pointerdown', () => unlockAudio(), { once: true });
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: H,
    transparent: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, roundPixels: false },
    fps: { target: 60, limit: 60 },
    disableContextMenu: true,
    banner: false,
    audio: { noAudio: true },
  });
  game.events.once('ready', () => {
    game.scene.add('game', GameScene, false);
    $('#boot').remove();
    start();
  });
}

void boot();
