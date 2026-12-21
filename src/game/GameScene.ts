import Phaser from 'phaser';
import { Sim } from '../core/sim.ts';
import { hint } from '../core/solver.ts';
import { HIDDEN_NEXT } from '../core/features.ts';
import { cityCode, cityOf } from '../core/cities.ts';
import { cityCodeFor, cityNameFor } from '../services/remoteLevels.ts';
import { BARRIER, DIR_DEG, DX, DY, GATE, MAX_DOCKS, capOf, isDiagonal, type Dir, type LevelDef, type SimEvent } from '../core/types.ts';
import { blockedCue, rock, tarpTurnDeg, underTarp } from './coverRules.ts';
import { sfx } from '../services/audio.ts';
import { haptic } from '../services/haptics.ts';
import {
  BAG_SCALE, CART_H, CART_W, COLORS, FONT, SEATS, SEATS_LONG, SEATS_MINI, SEATS_TRAILER, SEATS_VAN, makeTextures, shade, symbol, symFill, texturesStale, wantedLooks, type Seat,
} from './textures.ts';
import { symbolsOn } from './palette.ts';
import { bake, BakedLayer } from './bake.ts';
import { DESTINATIONS, t } from '../ui/i18n.ts';
import { isFinale } from '../core/cities.ts';
import { BOARD, type Palette } from './board.ts';
import { beltLook, makeBeltTextures, STANDARD_BELT, type BeltLook } from './beltLooks.ts';
import type { Outfit } from '../core/cosmetics.ts';
import { makeDecorTextures, makeTrail, tapEffect, type TapId, type TrailId } from './effects.ts';
import { isKzTap, kzTap, makeKzFx } from './kz/fx.ts';

const headingOf = (d: Dir) => Phaser.Math.DegToRad(DIR_DEG[d]);
/** The tarp's turn inside its vehicle (coverRules.ts): opposite headings look alike under it. */
const tarpTurn = (d: Dir) => Phaser.Math.DegToRad(tarpTurnDeg(d));
/** Tint of the glow under a cart that can go, and of a cart's body while it is blocked. */
const OPEN_GLOW = 0xfff0b8;
const BLOCKED_DIM = 0xe4e6ec;

export const W = 780;
export const H = 1688;

/** Belt: width of the track and the corner radius of the horseshoe, in game units. */
const BELT_W = 58;
const BELT_R = 36;
const BELT_X0 = 38;
const BELT_X1 = 742;
/** Dock bays sit inside the horseshoe, between these x values. */
const DOCKS_X0 = 74;
const DOCKS_X1 = 706;
const DOCK_H = 192;
const HOOD_W = 72;
const HOOD_H = 44;

/**
 * Vertical layout, worked out when the level starts: the belt sits right under the flight panel
 * (which moves down on phones with a notch), the docks inside the belt, the road under them and
 * the garage takes all the room left down to the booster buttons.
 */
interface Layout {
  /** Centre line of the belt's top run, and of the ends of its two legs (under the covers). */
  beltTop: number;
  beltEnd: number;
  dockTop: number;
  dockY: number;
  roadY: number;
  garageTop: number;
  garageBottom: number;
  /** Top of the booster buttons. */
  barTop: number;
}

/** Board changes worth explaining the first time a player sees them. */
export type OpenKind = 'barrier' | 'lock' | 'reveal' | 'fog' | 'gate' | 'spin';

/** What the flight panel in the HUD shows. */
export interface BoardInfo {
  code: string;
  dest: string;
  /** Flight being loaded (0-based) and how many there are. */
  idx: number;
  total: number;
  /** How full each flight is, 0..1. */
  fill: number[];
  /** Bags still to load onto carts. */
  left: number;
  /** Colours of a few bags further down the queue (the next three stay hidden). */
  next: number[];
}

export interface SceneHooks {
  onWin: () => void;
  onFail: () => void;
  onProgress: (left: number, total: number) => void;
  onCraneDone: () => void;
  toast: (msg: 'blocked' | 'docksFull' | 'needTwo' | 'lastDock') => void;
  onFirstTap: () => void;
  /** Any tap on a cart still in the garage (whether it can leave or not). */
  onCartTap?: () => void;
  onLocked: (left: number) => void;
  onCombo: (n: number) => void;
  /** Tutorial cues, at the moment the player sees them: the first bag boards, the first cart departs. */
  onTutorial?: (what: 'board' | 'depart', cartId?: number) => void;
  /** Something on the board changed for the first time in this level (the UI explains it once ever). */
  onOpen?: (kind: OpenKind, box: Box, cartId?: number) => void;
  onBoard?: (info: BoardInfo) => void;
}

/** A box on screen in game units (the stage is W × H). */
export interface Box { x: number; y: number; w: number; h: number }

interface Mover {
  obj: Phaser.GameObjects.Container;
  pts: Phaser.Math.Vector2[];
  seg: number;
  segPos: number;
  speed: number;
  done: () => void;
  /** Departure trail bought in the shop (effects.ts). */
  trail?: ReturnType<typeof makeTrail>;
}

const REDUCED_MOTION = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Bags the panel keeps hidden before the preview starts (they are about to drop). */

export class GameScene extends Phaser.Scene {
  sim!: Sim;
  lvl!: LevelDef;
  hooks!: SceneHooks;
  city = 0;
  /** Looks worn (core/cosmetics.ts): vehicle, bag, belt; '' = standard. */
  look: Outfit = { car: '', bag: '', belt: '' };
  private belt: BeltLook = STANDARD_BELT;
  /** Departure trail and tap effect picked in the shop. */
  trailId: TrailId = 'none';
  tapId: TapId = 'none';
  /** This level is a city's big departure (gold lights, gold accent). */
  finale = false;
  /** Path levels teach (level 2's pointing hand, the idle hint up to level 10); a challenge or the daily puzzle does not. */
  teach = true;
  /** Slow motion for design screenshots of moving carts (1 = normal; the game never changes it). */
  slow = 1;
  /** The board colours (board.ts; a belt cosmetic recolours the belt). */
  pal!: Palette;
  private lay!: Layout;

  private carts = new Map<number, Phaser.GameObjects.Container>();
  private barrierObjs: (Phaser.GameObjects.Container | null)[] = [];
  private gateObjs: Phaser.GameObjects.Container[] = [];
  private bags = new Map<number, Phaser.GameObjects.Image>();
  private slotOfBag = new Map<number, number>();
  private beltOffset = 0;
  private beltLen = 0;
  /** Belt slats: one image each, only moved per frame (redrawing a Graphics every frame cost CPU). */
  private slats: Phaser.GameObjects.Image[] = [];
  /** What the + bay next to the docks offers: extra docks in stock, or the level that unlocks them. */
  private dockOffer = { count: 0, lockedAt: 0 };
  /** Frame-rate cap now in force: 60 while something moves, 30 while the board just waits. */
  private fpsNow = 60;
  /** Screen frames per game frame at the current rate (see setFps). */
  private stepFrames = 1;
  /** The screen's refresh interval in ms, learnt from the gaps between animation frames (90 Hz: 11.1). */
  private frameMs = 1000 / 60;
  private dockLayer!: Phaser.GameObjects.Graphics;
  /** The dock bays as a picture, drawn again from dockLayer whenever the bays change (see bake.ts). */
  private dockBake!: BakedLayer;
  private dockLabels: Phaser.GameObjects.GameObject[] = [];
  private dockCart: (number | null)[] = [];
  private dockFreeAt: number[] = [];
  private dockReadyAt: number[] = [];
  private dockBoardEnd: number[] = [];
  private dockLastBoard: number[] = [];
  private slotReadyAt: number[] = [];
  private lastSpawnAt = 0;
  private maxEnd = 0;
  private stampUp = false;
  private comboLabel: Phaser.GameObjects.Text | null = null;
  private lastDepartStart = 0;
  private movers: Mover[] = [];
  private cs = 90;
  private gx0 = 0;
  private gy0 = 0;
  private crane = false;
  private confettiFx?: Phaser.GameObjects.Particles.ParticleEmitter;
  private idleSince = 0;
  private hintTween: Phaser.Tweens.Tween | null = null;
  private hintCart = -1;
  private hand: Phaser.GameObjects.Image | null = null;
  /** Queue position of the next bag to drop on screen (the rules run ahead of the animation). */
  private visQi = 0;
  private tapped = false;
  private landed = new Set<number>();
  private visDeparted = 0;
  private trainStart = new Map<number, number>();
  private combo = 0;
  private lastDepartAt = -9999;
  comboBonus = 0;
  private startedAt = 0;
  /** What the player did in this attempt, for gameplay statistics. */
  stats = { taps: 0, blocked: 0, locked: 0, full: 0, minFree: 0, firstTap: -1, hints: 0 };
  private danger!: Phaser.GameObjects.Graphics;
  private dangerOn = false;
  private warnedLast = false;
  private ended = false;
  /** Destination of the flight being loaded (the HUD's "→ BERLIN"), for the split-flap trail. */
  private destNow = '';

  constructor() {
    super('game');
  }

  init(data: { level: LevelDef; hooks: SceneHooks; city: number; look?: Outfit; trail?: TrailId; tap?: TapId; finale?: boolean; teach?: boolean }) {
    this.trailId = data.trail ?? 'none';
    this.tapId = data.tap ?? 'none';
    this.lvl = data.level;
    this.hooks = data.hooks;
    this.city = data.city;
    // A challenge level is never a city's big departure, whatever its number (ui.ts passes finale: false).
    this.finale = data.finale ?? isFinale(this.lvl.id);
    this.teach = data.teach ?? true;
    this.look = data.look ?? { car: '', bag: '', belt: '' };
    this.belt = beltLook(this.look.belt);
    this.pal = { ...BOARD, ...this.belt.pal };
    this.sim = new Sim(this.lvl);
    // Send a tapped cart to a dock that is empty on screen right now, not one whose last cart is
    // still boarding or driving off (the rules already count that dock as free).
    this.sim.dockPicker = (free) => {
      const now = this.time.now;
      let best = free[0];
      for (const d of free) {
        const readyBest = this.dockFreeAt[best] <= now, ready = this.dockFreeAt[d] <= now;
        if (ready && !readyBest) best = d;
        else if (!ready && !readyBest && this.dockFreeAt[d] < this.dockFreeAt[best]) best = d;
      }
      return best;
    };
    this.carts.clear();
    this.barrierObjs = [];
    this.gateObjs = [];
    this.bags.clear();
    this.slotOfBag.clear();
    this.movers = [];
    this.dockCart = new Array(MAX_DOCKS).fill(null);
    this.dockFreeAt = new Array(MAX_DOCKS).fill(0);
    this.dockReadyAt = new Array(MAX_DOCKS).fill(0);
    this.dockBoardEnd = new Array(MAX_DOCKS).fill(0);
    this.dockLastBoard = new Array(MAX_DOCKS).fill(0);
    this.slotReadyAt = new Array(this.lvl.beltCap).fill(0);
    this.lastSpawnAt = 0;
    this.maxEnd = 0;
    this.stampUp = false;
    this.comboLabel = null;
    this.crane = false;
    this.tapped = false;
    this.ended = false;
    this.hintCart = -1;
    this.hand = null;
    this.hintTween = null;
    this.landed = new Set();
    this.visDeparted = 0;
    this.trainStart = new Map();
    this.combo = 0;
    this.lastDepartAt = -9999;
    this.comboBonus = 0;
    this.dangerOn = false;
    this.warnedLast = false;
    this.stats = { taps: 0, blocked: 0, locked: 0, full: 0, minFree: this.lvl.docks, firstTap: -1, hints: 0 };
    this.startedAt = Date.now();
  }

  preload() {
    this.layH = H;
    this.fitView();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.fitView, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.fitView, this));
    this.layH = this.view.H;
    if (texturesStale(this, this.look)) makeTextures(this, this.look);
  }

  create() {
    this.lay = this.layout();
    this.layoutGarage();
    makeDecorTextures(this);
    makeBeltTextures(this);
    makeKzFx(this, this.trailId, this.tapId);
    this.drawBackground();
    this.drawBelt();
    this.dockLayer = this.add.graphics();
    this.dockBake = new BakedLayer(this, this.dockLayer);
    this.drawDocks(false);
    this.danger = this.add.graphics().setDepth(2).setAlpha(0);
    this.drawGarage();
    for (const c of this.lvl.carts) this.makeCart(c.id);
    this.updateOpenLook();
    for (let s = 0; s < this.sim.belt.length; s++) {
      const it = this.sim.belt[s];
      if (it) this.makeBag(it.uid, it.color, s);
    }
    this.sim.takeEvents();
    this.visQi = this.sim.qi;
    this.updateBoard();
    // The scene clock only takes the game's time on the first update (it reads 0 here), so the idle
    // timer starts there; reading it here made every level look long idle from the start.
    this.idleSince = -1;
    this.fpsNow = 0;
    this.setFps(60);
    this.hooks.onProgress(this.sim.cartsLeft(), this.lvl.carts.length);
    this.input.on('pointerdown', () => (this.idleSince = this.time.now));
    // Level 1 has the coach; level 2 still gets a pointing hand on a good first move.
    if (this.teach && this.lvl.id === 2) this.time.delayedCall(700, () => this.showHand());
    this.cameras.main.fadeIn(200, 24, 26, 46);
  }


  // ---------- Layout helpers ----------

  /**
   * What the screen shows, in game units. The board is laid out on the W × H stage; a screen wider than
   * that shows more ground on both sides (the stage stays in the middle: x from L to R), a taller one
   * more below (down to H of the view). The camera scrolls so that game x 0 sits L units from the left.
   */
  view = { L: 0, R: W, H };

  /** Height of the world the level was laid out in (layout() uses the whole view's height). */
  private layH = H;

  private fitView() {
    // A big screen's canvas is drawn at a lower resolution (main.ts gameSize): zoom out to match. A
    // screen that changes during a level (turned, or a foldable opened) keeps the level's layout:
    // the camera shows all of it, with more ground round it.
    const k = Math.min(1, this.scale.width / W, this.scale.height / this.layH);
    const vw = this.scale.width / k, vh = this.scale.height / k;
    const ox = Math.max(0, (vw - W) / 2);
    this.view = { L: -ox, R: W + ox, H: Math.max(this.layH, vh) };
    this.cameras.main.setSize(this.scale.width, this.scale.height).setOrigin(0, 0).setZoom(k).setScroll(-ox, 0);
  }

  /** Safe-area inset (css px) at the top or bottom of the screen. */
  private inset(side: 'top' | 'bottom') {
    const probe = document.createElement('div');
    probe.style.cssText = `position:absolute;visibility:hidden;height:env(safe-area-inset-${side},0px)`;
    document.body.appendChild(probe);
    const v = probe.offsetHeight;
    probe.remove();
    return v;
  }

  /** A CSS length (it may use --p, --top, --sab) in css px, measured on the stage. */
  private cssPx(expr: string) {
    const probe = document.createElement('div');
    probe.style.cssText = `position:absolute;visibility:hidden;height:${expr}`;
    (document.getElementById('stage') ?? document.body).appendChild(probe);
    const v = probe.offsetHeight;
    probe.remove();
    return v;
  }

  /** Places the belt, docks, road and garage for this screen (see Layout). */
  private layout(): Layout {
    const canvas = this.game.canvas.getBoundingClientRect();
    const u = canvas.height / this.view.H || 0.5;
    // Bottom of the HUD flight panel: keep in step with .topbar in style.css (top: --top + 6 design px,
    // 44 tall). 1.3.0: measured in css px, since a design px is width / 390 (phone) or / 600 (tablet).
    const hudBottom = this.cssPx('calc(var(--top) + 50 * var(--p))') / u + 12;
    const beltTop = hudBottom + 14 + BELT_W / 2;
    const dockTop = beltTop + BELT_W / 2 + 22;
    const beltEnd = dockTop + DOCK_H + 18;
    const roadY = beltEnd + HOOD_H / 2 + 22;
    const garageTop = roadY + 20 + 38;
    // Top of the booster buttons: keep in step with #boosters / .booster in style.css.
    const below = Math.max(0, (window.innerHeight - canvas.bottom) / u);
    // (padding below them: the whole bottom safe area, at least 12 px; nothing tappable goes under it).
    const barTop = this.view.H + below - this.cssPx('max(var(--sab), calc(12 * var(--p)))') / u - 40;
    return { beltTop, beltEnd, dockTop, dockY: dockTop + DOCK_H / 2 - 12, roadY, garageTop, garageBottom: Math.min(this.view.H - 140, barTop - 18), barTop };
  }

  /** Point `u` (0..1) along the belt: up the left leg, across the top, down the right leg. */
  private beltPoint(u: number): Phaser.Math.Vector2 {
    const { beltTop: yt, beltEnd: ye } = this.lay;
    const r = BELT_R, xl = BELT_X0, xr = BELT_X1;
    const leg = ye - (yt + r), arc = (Math.PI * r) / 2, top = xr - xl - 2 * r;
    let s = (((u % 1) + 1) % 1) * (2 * leg + 2 * arc + top);
    if (s < leg) return new Phaser.Math.Vector2(xl, ye - s);
    s -= leg;
    if (s < arc) {
      const a = Math.PI + s / r;
      return new Phaser.Math.Vector2(xl + r + Math.cos(a) * r, yt + r + Math.sin(a) * r);
    }
    s -= arc;
    if (s < top) return new Phaser.Math.Vector2(xl + r + s, yt);
    s -= top;
    if (s < arc) {
      const a = -Math.PI / 2 + s / r;
      return new Phaser.Math.Vector2(xr - r + Math.cos(a) * r, yt + r + Math.sin(a) * r);
    }
    s -= arc;
    return new Phaser.Math.Vector2(xr, yt + r + s);
  }

  private beltLength() {
    const { beltTop: yt, beltEnd: ye } = this.lay;
    return 2 * (ye - yt - BELT_R) + Math.PI * BELT_R + (BELT_X1 - BELT_X0 - 2 * BELT_R);
  }


  private slotPos(slot: number): Phaser.Math.Vector2 {
    return this.beltPoint(slot / this.lvl.beltCap + this.beltOffset);
  }

  private visibleDocks() {
    return Math.min(MAX_DOCKS, this.sim.dockCount + (this.sim.dockCount < MAX_DOCKS ? 1 : 0));
  }

  private dockW() {
    return Math.min(130, (DOCKS_X1 - DOCKS_X0) / this.visibleDocks());
  }


  private dockPos(d: number): Phaser.Math.Vector2 {
    const n = this.visibleDocks();
    const w = this.dockW();
    return new Phaser.Math.Vector2(390 + (d - (n - 1) / 2) * w, this.lay.dockY);
  }


  private dockScale() {
    return Math.min(0.8, (this.dockW() - 22) / CART_W);
  }




  /** Frame around the garage grid, in cells. */
  private static readonly FRAME = 0.12;


  private layoutGarage() {
    const { cols, rows } = this.lvl;
    const f = 2 * GameScene.FRAME;
    const availW = 724;
    const availH = this.lay.garageBottom - this.lay.garageTop;
    // Leave room at both sides for the lanes carts drive out on: a lane runs 0.42 cells outside the
    // grid and a cart driving up it is about 0.3 cells wide each side, so with gx0 = 390 - cols·cs/2
    // the whole cart stays on screen when 390 - cols·cs/2 - 0.42cs >= 0.3cs + 4.
    const lanes = 772 / (cols + 1.44);
    this.cs = Math.min(140, availW / (cols + f), lanes, availH / (rows + f));
    this.gx0 = 390 - (cols * this.cs) / 2;
    // Hang the garage right under the road; any room left stays above the boosters.
    this.gy0 = this.lay.garageTop + Math.min(24, Math.max(0, (availH - (rows + f) * this.cs) / 2)) + GameScene.FRAME * this.cs;
  }


  private cellPos(x: number, y: number) {
    return new Phaser.Math.Vector2(this.gx0 + (x + 0.5) * this.cs, this.gy0 + (y + 0.5) * this.cs);
  }

  private kindOf(id: number) {
    const c = this.lvl.carts[id];
    if (c.role === 2) return 'trailer';
    if (c.role === 3) return 'long';
    return c.role === 0 && c.seats === 2 ? 'mini' : c.role === 0 && c.seats === 4 ? 'van' : 'cart';
  }

  private seatsOf(id: number): Seat[] {
    const kind = this.kindOf(id);
    return kind === 'long' ? SEATS_LONG : kind === 'mini' ? SEATS_MINI : kind === 'van' ? SEATS_VAN : kind === 'trailer' ? SEATS_TRAILER : SEATS;
  }


  /** Where a cart stands in the garage: a long cart sits between its two cells. */
  private cartHome(id: number) {
    const d = this.lvl.carts[id];
    const p = this.cellPos(d.x, d.y);
    if (d.role !== 3) return p;
    const q = this.cellPos(d.x - DX[d.dir], d.y - DY[d.dir]);
    return new Phaser.Math.Vector2((p.x + q.x) / 2, (p.y + q.y) / 2);
  }

  /**
   * Every cart is drawn the same size. A diagonal one is only a touch smaller: its corners reach
   * into the empty corners of the cells around it, which stay clear of the other carts.
   */
  private cartScale(id = -1) {
    const diag = id >= 0 && isDiagonal(this.lvl.carts[id].dir);
    return ((this.cs * 0.9) / CART_H) * (diag ? 0.94 : 1);
  }

  // ---------- Static drawing ----------

  private drawBackground() {
    const { L, R, H: vh } = this.view;
    // The ground: a touch lighter at the top, deeper towards the bottom. A 2 × 64 px texture stretched
    // over the screen (the texture filter smooths it into a gradient), not a full-screen picture: the
    // same look for a few hundred bytes of texture memory instead of several megabytes.
    const key = `ground-${this.pal.ground.toString(16)}`;
    if (!this.textures.exists(key)) {
      const N = 64;
      const tex = this.textures.createCanvas(key, 2, N)!;
      const ctx = tex.getContext();
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1);
        const c = shade(this.pal.ground, t < 0.35 ? 0.05 * (1 - t / 0.35) : -0.3 * ((t - 0.35) / 0.65));
        ctx.fillStyle = `#${c.toString(16).padStart(6, '0')}`;
        ctx.fillRect(0, i, 2, 1);
      }
      tex.refresh();
    }
    this.add.image(L, 0, key).setOrigin(0, 0).setDisplaySize(R - L, vh).setDepth(-1);
    const g = this.add.graphics();
    // Service road between the docks and the garage, with a dashed centre line (in step with the
    // stage's own dashes, which start at x = 6 every 68 units).
    const y = this.lay.roadY;
    g.fillStyle(this.pal.road, 1).fillRect(L, y - 20, R - L, 40);
    g.fillStyle(this.pal.roadLine, 1);
    for (let x = 6 - Math.ceil((6 - L) / 68) * 68; x < R; x += 68) g.fillRect(x, y - 3, 36, 6);
    if (this.finale) {
      // Big departure: a few gold lights along the road.
      for (let i = 0; i < 12; i++) {
        const st = this.add.circle(30 + i * 66, y - 26, 4, 0xffc72c, 0.8).setDepth(0);
        if (!REDUCED_MOTION) this.tweens.add({ targets: st, alpha: 0.2, duration: 700, yoyo: true, repeat: -1, delay: i * 90 });
      }
    }
    bake(this, g);
  }


  /** The horseshoe path, for stroking. */
  private beltPath(g: Phaser.GameObjects.Graphics, off = 0) {
    const { beltTop: yt, beltEnd: ye } = this.lay;
    // off: a line that far outside (negative: inside) the belt's centre line.
    const x0 = BELT_X0 - off, x1 = BELT_X1 + off, top = yt - off, r = BELT_R + off;
    g.beginPath();
    g.moveTo(x0, ye);
    g.lineTo(x0, top + r);
    g.arc(x0 + r, top + r, r, Math.PI, Math.PI * 1.5, false);
    g.lineTo(x1 - r, top);
    g.arc(x1 - r, top + r, r, -Math.PI / 2, 0, false);
    g.lineTo(x1, ye);
    g.strokePath();
  }

  /**
   * The belt: a dark edge, the track and a darker inner lane, open at the bottom of both legs,
   * where covers hide the bags while they go round underneath.
   */
  private drawBelt() {
    this.beltLen = this.beltLength();
    const g = this.add.graphics();
    g.lineStyle(BELT_W + 8, this.pal.beltEdge, 1);
    this.beltPath(g);
    g.lineStyle(BELT_W, this.pal.belt, 1);
    this.beltPath(g);
    g.lineStyle(BELT_W - 16, this.pal.beltIn, 1);
    this.beltPath(g);
    if (this.belt.bay.glow) {
      // Neon: a soft white-lilac light along the belt's outer edge.
      g.lineStyle(BELT_W + 20, this.pal.beltEdge, 0.08);
      this.beltPath(g);
      g.lineStyle(BELT_W + 12, this.pal.beltEdge, 0.12);
      this.beltPath(g);
      g.lineStyle(BELT_W + 8, this.pal.beltEdge, 1);
      this.beltPath(g);
      g.lineStyle(BELT_W, this.pal.belt, 1);
      this.beltPath(g);
      g.lineStyle(BELT_W - 16, this.pal.beltIn, 1);
      this.beltPath(g);
    }
    bake(this, g);
    const L = this.belt;
    this.slats = Array.from({ length: Math.round(this.beltLen / L.slatGap) }, () => this.add.image(0, 0, L.slat).setTint(L.slatTint));
    if (L.rails) {
      // Rail: two thin steel rails over the ties (drawn once, above the moving ties).
      const rails = this.add.graphics().setDepth(1);
      for (const off of [-13, 13]) {
        rails.lineStyle(5, 0x8e96a3, 1);
        this.beltPath(rails, off);
        rails.lineStyle(1.6, 0xdfe4ec, 1);
        this.beltPath(rails, off - 1);
      }
      bake(this, rails);
    }
    const hoods = this.add.graphics().setDepth(7);
    for (const x of [BELT_X0, BELT_X1]) {
      const y = this.lay.beltEnd;
      hoods.fillStyle(this.pal.hood, 1).fillRoundedRect(x - HOOD_W / 2, y - HOOD_H / 2, HOOD_W, HOOD_H, 8);
      hoods.fillStyle(this.belt.hoodStripe, 1);
      for (let k = 0; k < 5; k++) hoods.fillRect(x - HOOD_W / 2 + 8 + k * 12, y + HOOD_H / 2 - 12, 7, 5);
    }
    bake(this, hoods);
  }










  destination(i: number) {
    return DESTINATIONS[(this.lvl.id * 3 + i * 7) % DESTINATIONS.length];
  }

  /** "IST 342": the code of the city the level departs from (its city on the path), then the flight number. */
  flightCode(i: number) {
    const c = cityOf(this.lvl.id);
    // The panel's code first; without one, the app's own (core/cities.ts).
    return `${cityCodeFor(c) ?? cityCode(c, cityNameFor(c, 'en'))} ${(this.lvl.id * 37 + i * 11) % 900 + 100}`;
  }

  private updateBoard() {
    // Follows what the player sees (bags landed in seats), not the rules, which run ahead.
    const f = this.lvl.flights;
    let idx = 0;
    while (idx < f.length - 1 && this.flightLanded(idx) >= f[idx] - (idx ? f[idx - 1] : 0)) idx++;
    const fill = f.map((end, i) => Math.min(1, this.flightLanded(i) / Math.max(1, end - (i ? f[i - 1] : 0))));
    const next: number[] = [];
    for (let k = HIDDEN_NEXT; k < HIDDEN_NEXT + 3; k++) {
      const it = this.sim.queue[this.visQi + k];
      if (it) next.push(it.color);
    }
    this.destNow = this.destination(idx);
    this.hooks.onBoard?.({
      code: this.flightCode(idx), dest: this.destNow, idx, total: f.length, fill,
      left: this.lvl.queue.length - this.landed.size, next,
    });
  }


  private flightLanded(idx: number) {
    const f = this.lvl.flights;
    const start = idx === 0 ? 0 : f[idx - 1];
    let n = 0;
    for (const u of this.landed) if (u >= start && u < f[idx]) n++;
    return n;
  }



  /** Dock bays: an open-topped bay with a yellow edge; the next locked one shows a "+". */
  private drawDocks(animate: boolean) {
    const g = this.dockLayer;
    g.clear();
    this.dockLabels.forEach((o) => {
      this.tweens.killTweensOf(o);
      o.destroy();
    });
    this.dockLabels = [];
    const n = this.visibleDocks();
    const w = this.dockW();
    const top = this.lay.dockTop;
    // Hazard stripe along the top of the bays.
    const x0 = 390 - (n * w) / 2 + 5, x1 = 390 + (n * w) / 2 - 5;
    const bay = this.belt.bay;
    for (let x = x0, i = 0; x < x1; x += 20, i++) g.fillStyle(bay.stripe[i % 2], 1).fillRect(x, top - 8, Math.min(20, x1 - x), 8);
    for (let d = 0; d < n; d++) {
      const p = this.dockPos(d);
      const locked = d >= this.sim.dockCount;
      const x = p.x - w / 2 + 5, ww = w - 10, h = DOCK_H;
      if (locked) {
        g.lineStyle(4, this.pal.bayLocked, 1);
        for (let yy = top; yy < top + h - 10; yy += 16) g.lineBetween(x, yy, x, Math.min(yy + 9, top + h - 10)).lineBetween(x + ww, yy, x + ww, Math.min(yy + 9, top + h - 10));
        for (let xx = x; xx < x + ww; xx += 16) g.lineBetween(xx, top + h, Math.min(xx + 9, x + ww), top + h);
        const bs = Math.min(76, ww - 16);
        const offer = d === this.sim.dockCount;
        const by = offer ? p.y - 12 : p.y;
        g.fillStyle(offer ? 0x2c3547 : 0x283142, 1).fillRoundedRect(p.x - bs / 2, by - bs / 2, bs, bs, 14);
        if (offer) g.lineStyle(3, 0xffc72c, 0.9).strokeRoundedRect(p.x - bs / 2, by - bs / 2, bs, bs, 14);
        g.fillStyle(offer ? 0xffc72c : 0xc3cad6, 1).fillRoundedRect(p.x - 3, by - 15, 6, 30, 3).fillRoundedRect(p.x - 15, by - 3, 30, 6, 3);
        const zone = this.add.zone(p.x, top + h / 2, ww, h).setInteractive();
        zone.on('pointerdown', (ptr: Phaser.Input.Pointer) => this.onCanvas(ptr) && this.events.emit('lockedDock'));
        this.dockLabels.push(zone);
        // The extra-dock booster lives here: a count of those in stock, or the level that unlocks them.
        const { count, lockedAt } = this.dockOffer;
        const badge = offer ? (lockedAt ? `🔒${lockedAt}` : count > 0 ? String(count) : '') : '';
        if (badge) {
          const bt = this.add.text(p.x + bs / 2 - 4, by - bs / 2 + 4, badge, { fontFamily: FONT, fontSize: '22px', color: lockedAt ? '#C3CAD6' : '#111318', fontStyle: '700' }).setOrigin(0.5).setDepth(6);
          const bw = Math.max(34, bt.width + 14);
          g.fillStyle(lockedAt ? 0x39445a : 0xffc72c, 1).fillRoundedRect(bt.x - bw / 2, bt.y - 16, bw, 32, 16);
          this.dockLabels.push(bt);
        }
      } else {
        // The bay's floor: a faint wash of the bay colour, a little deeper at the back.
        const br = 20;
        g.fillStyle(this.pal.bay, 0.05).fillRoundedRect(x, top, ww, h, { tl: 0, tr: 0, bl: br, br });
        g.fillStyle(this.pal.bay, 0.05).fillRoundedRect(x + 6, top + h * 0.45, ww - 12, h * 0.55 - 6, { tl: 10, tr: 10, bl: br - 6, br: br - 6 });
        const frame = () => {
          g.beginPath();
          g.moveTo(x, top);
          g.lineTo(x, top + h - br);
          g.arc(x + br, top + h - br, br, Math.PI, Math.PI / 2, true);
          g.lineTo(x + ww - br, top + h);
          g.arc(x + ww - br, top + h - br, br, Math.PI / 2, 0, true);
          g.lineTo(x + ww, top);
          g.strokePath();
        };
        if (bay.glow) {
          g.lineStyle(14, bay.color, 0.1);
          frame();
        }
        g.lineStyle(5, bay.color, 1);
        frame();
        if (bay.dash) {
          // Dashed: short gaps cut into the frame in the floor's colour (hazard tape on rubber, planks on wood).
          g.lineStyle(6, bay.color === 0xffc72c ? 0x111318 : this.pal.ground, 1);
          for (let yy = top + 10; yy < top + h - br - 6; yy += 22) g.lineBetween(x, yy, x, yy + 7).lineBetween(x + ww, yy, x + ww, yy + 7);
          for (let xx = x + br + 4; xx < x + ww - br - 6; xx += 22) g.lineBetween(xx, top + h, xx + 7, top + h);
        }
        if (bay.rivets) {
          g.fillStyle(0x8c95a3, 1);
          for (let yy = top + 14; yy < top + h - br; yy += 26) g.fillCircle(x, yy, 3.2).fillCircle(x + ww, yy, 3.2);
        }
        if (bay.bumpers) {
          // Buffers where the frame starts, like the end of a track.
          g.fillStyle(0x111318, 1).fillRoundedRect(x - 7, top - 2, 14, 12, 3).fillRoundedRect(x + ww - 7, top - 2, 14, 12, 3);
          g.fillStyle(0xe5533c, 1).fillRoundedRect(x - 5, top, 10, 5, 2).fillRoundedRect(x + ww - 5, top, 10, 5, 2);
        }
      }
      const offerLabel = locked && d === this.sim.dockCount;
      const bayHex = `#${bay.color.toString(16).padStart(6, '0')}`;
      const label = this.add.text(p.x, top + h - 18, offerLabel ? t('dockShort') : `R${d + 1}`, { fontFamily: FONT, fontSize: offerLabel ? '19px' : '24px', color: offerLabel ? '#FFC72C' : locked ? '#6B778E' : bayHex, fontStyle: '700' }).setOrigin(0.5);
      this.dockLabels.push(label);
      if (animate && d === this.sim.dockCount - 1) {
        const fx = this.add.circle(p.x, p.y, 20, 0xffc72c, 0.9).setDepth(8);
        this.tweens.add({ targets: fx, radius: 90, alpha: 0, duration: 500, onComplete: () => fx.destroy() });
        this.sparkle(p.x, p.y, [0xffc72c, 0xffffff], 14);
      }
    }
    this.dockBake.refresh();
  }


  private drawGarage() {
    const g = this.add.graphics();
    const { cols, rows } = this.lvl;
    const cs = this.cs;
    const pad = cs * GameScene.FRAME;
    const x0 = this.gx0 - pad, y0 = this.gy0 - pad, w = cols * cs + pad * 2, h = rows * cs + pad * 2;
    // No garage floor of its own: the bays sit straight on the ground (no plate, shadow or frame).
    // Parking bays: soft rounded tiles a shade lighter than the floor, no painted lines.
    const inset = 4;
    g.fillStyle(this.pal.cellEdge, 0.3);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const p = this.cellPos(x, y);
        g.fillRoundedRect(p.x - cs / 2 + inset, p.y - cs / 2 + inset, cs - inset * 2, cs - inset * 2, cs * 0.24);
      }
    // Turntables under spinning carts: a disc with two curved arrows.
    for (const c of this.lvl.carts) {
      if (!c.spin) continue;
      const p = this.cellPos(c.x, c.y);
      g.fillStyle(0x2b3446, 1).fillCircle(p.x, p.y, cs * 0.47);
      g.lineStyle(4, 0xffc72c, 0.9);
      g.beginPath().arc(p.x, p.y, cs * 0.43, -2.6, -0.6).strokePath();
      g.beginPath().arc(p.x, p.y, cs * 0.43, 0.55, 2.55).strokePath();
      g.fillStyle(0xffc72c, 1);
      g.fillTriangle(p.x + cs * 0.38, p.y - cs * 0.3, p.x + cs * 0.48, p.y - cs * 0.12, p.x + cs * 0.28, p.y - cs * 0.14);
      g.fillTriangle(p.x - cs * 0.38, p.y + cs * 0.3, p.x - cs * 0.48, p.y + cs * 0.12, p.x - cs * 0.28, p.y + cs * 0.14);
    }
    bake(this, g);
    (this.lvl.barriers ?? []).forEach((b, i) => this.barrierObjs.push(this.makeBarrier(b.x, b.y, b.color, i)));
    (this.lvl.gates ?? []).forEach((gt, i) => this.gateObjs.push(this.makeGate(gt.x, gt.y, !!this.sim.gateOpen[i])));
  }


  /** A coloured barrier: a striped bar with a light in its colour (with the colour's symbol in colour-blind mode). */
  private makeBarrier(x: number, y: number, color: number, i: number) {
    const p = this.cellPos(x, y);
    const cs = this.cs;
    const g = this.add.graphics();
    const w = cs * 0.8, h = cs * 0.2;
    g.fillStyle(0x1a1f2b, 1).fillRoundedRect(-cs * 0.46, -cs * 0.46, cs * 0.92, cs * 0.92, cs * 0.12);
    g.fillStyle(0xf4f1e8, 1).fillRoundedRect(-w / 2, -h / 2 + cs * 0.12, w, h, h / 2);
    g.fillStyle(0x111318, 1);
    for (let k = 0; k < 4; k++) g.fillRect(-w / 2 + w * 0.12 + k * (w / 4), -h / 2 + cs * 0.12, w / 9, h);
    g.fillStyle(COLORS[color], 1).fillCircle(0, -cs * 0.12, cs * 0.22);
    g.lineStyle(4, 0x111318, 1).strokeCircle(0, -cs * 0.12, cs * 0.22);
    if (symbolsOn()) {
      g.fillStyle(symFill(color), 1);
      symbol(g, color, 0, -cs * 0.12, cs * 0.11);
    } else {
      g.fillStyle(0xffffff, 0.35).fillCircle(-cs * 0.06, -cs * 0.18, cs * 0.07);
    }
    const o = this.add.container(p.x, p.y, [g]).setDepth(1.5);
    bake(this, g);
    o.setData('i', i);
    return o;
  }


  /** A gate: two posts and a striped boom that swings up when open, with a lamp. */
  private makeGate(x: number, y: number, open: boolean) {
    const p = this.cellPos(x, y);
    const cs = this.cs;
    const base = this.add.graphics();
    base.fillStyle(0x1a1f2b, 1).fillRoundedRect(-cs * 0.46, -cs * 0.46, cs * 0.92, cs * 0.92, cs * 0.12);
    base.fillStyle(0x8a93a6, 1).fillRoundedRect(-cs * 0.4, -cs * 0.26, cs * 0.1, cs * 0.6, 4).fillRoundedRect(cs * 0.3, -cs * 0.26, cs * 0.1, cs * 0.6, 4);
    const bar = this.add.graphics();
    const len = cs * 0.72;
    bar.fillStyle(0xffc72c, 1).fillRoundedRect(0, -cs * 0.1, len, cs * 0.2, 5);
    bar.fillStyle(0x111318, 1);
    for (let k = 0; k < 4; k++) bar.fillRect(cs * 0.06 + k * len * 0.24, -cs * 0.1, len * 0.1, cs * 0.2);
    bar.setPosition(-cs * 0.35, 0).setAngle(open ? -80 : 0);
    const lamp = this.add.circle(-cs * 0.35, -cs * 0.34, cs * 0.07, open ? 0x2fb37a : 0xe5533c);
    const o = this.add.container(p.x, p.y, [base, bar, lamp]).setDepth(1.5);
    bake(this, base);
    o.setData({ bar: bake(this, bar), lamp });
    return o;
  }


  private setGate(i: number, open: boolean) {
    const o = this.gateObjs[i];
    if (!o) return;
    const bar = o.getData('bar') as Phaser.GameObjects.Image;
    this.tweens.add({ targets: bar, angle: open ? -80 : 0, duration: 260, ease: 'Back.out' });
    (o.getData('lamp') as Phaser.GameObjects.Arc).setFillStyle(open ? 0x2fb37a : 0xe5533c);
    const g = this.lvl.gates?.[i];
    if (g) this.opened('gate', this.cellBox(g.x, g.y));
  }


  private liftBarrier(i: number) {
    const o = this.barrierObjs[i];
    if (!o) return;
    this.barrierObjs[i] = null;
    this.tweens.killTweensOf(o);
    sfx.unlock();
    this.sparkle(o.x, o.y, [0xffffff, 0xffc72c], 10);
    this.tweens.add({ targets: o, y: o.y - 40, alpha: 0, scale: 0.6, duration: 320, ease: 'Quad.in', onComplete: () => o.destroy() });
    const b = this.lvl.barriers?.[i];
    if (b) this.opened('barrier', this.cellBox(b.x, b.y));
  }


  // ---------- Objects ----------

  private makeCart(id: number) {
    const def = this.lvl.carts[id];
    const p = this.cartHome(id);
    const hidden = !this.sim.revealed[id];
    const kind = this.kindOf(id);
    const body = this.add.image(0, 0, hidden ? `${kind}-h` : `${kind}-${def.color}`);
    // Headlights shine the way the vehicle will drive (a trailer just follows its tug).
    const front = { mini: -42, cart: -54, van: -54, long: -118, trailer: 0 }[kind];
    const beam = this.add.image(0, front - 21, 'beam').setVisible(kind !== 'trailer');
    // A soft glow under a cart that can drive out right now (updateOpenLook).
    const haloS = { mini: [0.95, 1], cart: [1.1, 1.1], van: [1.14, 1.1], long: [1.1, 2.05], trailer: [1.1, 1.1] }[kind];
    const halo = this.add.image(0, kind === 'long' ? 0 : -1, 'halo').setScale(haloS[0], haloS[1]).setTint(OPEN_GLOW).setVisible(false);
    // Filled seats: the bag's colour fills the slot it sat down in.
    const seats = this.seatsOf(id).map((s) => this.add.image(s.x, s.y, 'slot').setDisplaySize(s.w - 2, s.h - 2).setTint(COLORS[def.color]).setVisible(false));
    const parts: Phaser.GameObjects.GameObject[] = [halo, beam, body, ...seats];
    // The "?" badge and the padlock are drawn only on carts that have them: each text is a canvas and
    // a texture of its own, and making two for every cart was the largest part of a level's opening.
    const covered = !!def.fog && hidden;
    const q = this.add.container(0, kind === 'trailer' ? 0 : -36, hidden && !covered ? [this.add.image(0, 0, 'qmark-bg').setScale(1.1), this.add.text(0, 1, '?', { fontFamily: FONT, fontSize: '32px', color: '#F4F1E8', fontStyle: '700' }).setOrigin(0.5)] : []);
    q.setVisible(hidden && !covered);
    parts.push(q);
    // Covered vehicle (1.3.0, in place of the fog): a tarp over it hides its colour, its headlights and
    // its way until its way out is clear. Its own texture per kind, the same in every vehicle look.
    const tarp = covered ? this.add.image(0, 0, `cover-${kind}`) : null;
    if (tarp) {
      // Under the tarp nothing of the vehicle shows: not its body (whose lights stick out past the tarp's
      // ends when it rocks), not its headlights. The tarp is the whole picture until it comes off.
      tarp.setRotation(tarpTurn(def.dir)).setData('rest', tarpTurn(def.dir));
      parts.push(tarp);
      beam.setVisible(underTarp.beam);
      body.setVisible(underTarp.body);
    }
    const lockText = def.lock > 0 ? this.add.text(0, 12, String(def.lock), { fontFamily: FONT, fontSize: '28px', color: '#111318', fontStyle: '700' }).setOrigin(0.5) : null;
    const lockUi = this.add.container(0, 0, lockText ? [this.add.image(0, 0, 'padlock').setScale(1.2), lockText] : []);
    lockUi.setVisible(def.lock > 0);
    lockUi.setRotation(-headingOf(def.dir));
    parts.push(lockUi);
    const c = this.add.container(p.x, p.y, parts);
    c.setData({ id, body, beam, halo, seats, q, lockUi, lockText, filled: 0, open: null, tarp });
    c.setScale(this.cartScale(id));
    c.setRotation(headingOf(def.dir));
    q.setRotation(-headingOf(def.dir));
    c.setSize(CART_W, def.role === 3 ? CART_H * 2 : CART_H);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', (ptr: Phaser.Input.Pointer) => this.onCanvas(ptr) && this.tapCart(id));
    this.carts.set(id, c);
    if (def.role === 1) {
      // Train plate: a hazard-striped base under tug + trailer, with a tow bar between them.
      const tr = this.lvl.carts[def.link];
      const a = this.cellPos(def.x, def.y);
      const b = this.cellPos(tr.x, tr.y);
      const cs = this.cs;
      const g = this.add.graphics().setDepth(0.5);
      const x0 = Math.min(a.x, b.x) - cs / 2 + 3, y0 = Math.min(a.y, b.y) - cs / 2 + 3;
      const w = Math.abs(a.x - b.x) + cs - 6, h = Math.abs(a.y - b.y) + cs - 6;
      g.lineStyle(4, 0xffc72c, 0.9).strokeRoundedRect(x0, y0, w, h, 14);
      g.lineStyle(cs * 0.08, 0x5b6478, 1).lineBetween(a.x, a.y, b.x, b.y);
      c.setDepth(1);
      c.setData('plate', bake(this, g));
    }
    if (def.role === 2) c.setDepth(1);
  }


  private makeBag(uid: number, color: number, slot: number) {
    const p = this.slotPos(slot);
    const b = this.add.image(p.x, p.y, `bag-${color}`).setScale(BAG_SCALE);
    b.setDepth(5);
    this.bags.set(uid, b);
    this.slotOfBag.set(uid, slot);
  }


  // ---------- Input ----------

  setCrane(on: boolean) {
    this.crane = on;
    this.carts.forEach((c, id) => {
      if (!this.sim.inGarage[id]) return;
      if (on) this.tweens.add({ targets: c, scale: this.cartScale(id) * 1.06, yoyo: true, repeat: -1, duration: 420, ease: 'Sine.inOut' });
      else {
        this.tweens.killTweensOf(c);
        c.setScale(this.cartScale(id));
      }
    });
  }

  /**
   * Phaser also hit-tests presses that land on HTML over the canvas (a modal's button), so a tap
   * on a dialog could reach a cart underneath. Only presses that started on the canvas count.
   */
  private onCanvas(p: Phaser.Input.Pointer) {
    return !p.downElement || p.downElement === this.game.canvas;
  }

  private noteSend() {
    this.stats.taps++;
    if (this.stats.firstTap < 0) this.stats.firstTap = Math.round((Date.now() - this.startedAt) / 100) / 10;
    if (this.sim.status === 'play') this.stats.minFree = Math.min(this.stats.minFree, this.sim.freeDocks());
  }

  private tapCart(id: number) {
    if (this.ended || this.sim.status !== 'play' || !this.sim.inGarage[id]) return;
    this.clearHint();
    this.hooks.onCartTap?.();
    if (this.tapId !== 'none' && !REDUCED_MOTION) {
      const c = this.carts.get(id);
      if (c && isKzTap(this.tapId)) kzTap(this, this.tapId, c);
      else if (c) tapEffect(this, this.tapId, c.x, c.y);
    }
    if (!this.tapped) {
      this.tapped = true;
      this.hooks.onFirstTap();
    }
    const need = this.sim.need(id);
    const free = this.sim.freeDocks();
    if (free < need) {
      this.stats.full++;
      this.hooks.toast(free === 0 ? 'docksFull' : 'needTwo');
      this.shakeCart(id);
      return;
    }
    if (this.crane) {
      this.setCrane(false);
      this.sim.send(id, true);
      this.noteSend();
      this.hooks.onCraneDone();
      sfx.booster();
      haptic.medium();
      this.play(this.sim.takeEvents());
      return;
    }
    if (this.sim.isLocked(id)) {
      sfx.blocked();
      haptic.error();
      const def = this.lvl.carts[id];
      const lead = def.role === 2 ? this.lvl.carts[def.link] : def;
      const lc = this.carts.get(lead.id);
      const ui = lc?.getData('lockUi') as Phaser.GameObjects.Container | undefined;
      if (ui) this.wobble(ui, -headingOf(this.sim.dirs[lead.id] as Dir), 0.31);
      this.stats.locked++;
      this.hooks.onLocked(Math.max(1, lead.lock - this.sim.departed));
      return;
    }
    if (!this.sim.isOpen(id)) {
      sfx.blocked();
      haptic.error();
      this.shakeCart(id);
      // A covered vehicle keeps its way secret (coverRules.ts): no flash on what stands in front of it,
      // no wobble of the gate or barrier.
      const cue = blockedCue(this.isCovered(id));
      const blocker = this.sim.blockerOf(id);
      const fixture = !cue.wobbleFixture ? null : blocker >= GATE ? this.gateObjs[blocker - GATE] : blocker >= BARRIER ? this.barrierObjs[blocker - BARRIER] : null;
      if (fixture) this.wobble(fixture, 0, 0.14, 70);
      const bc = cue.flashBlocker ? this.carts.get(blocker) : undefined;
      if (bc) {
        const body = bc.getData('body') as Phaser.GameObjects.Image;
        body.setTint(0xff9a9a);
        this.time.delayedCall(260, () => this.cartTint(blocker));
      }
      this.stats.blocked++;
      this.hooks.toast('blocked');
      return;
    }
    sfx.tap();
    haptic.light();
    this.squash(id);
    this.sim.send(id);
    this.noteSend();
    this.play(this.sim.takeEvents());
  }

  /** Quick squash-and-stretch on the tapped cart, so a tap always answers at once. */
  private squash(id: number) {
    // Squash the body image, not the container: the container's scale is animated on its way out.
    const body = this.carts.get(id)?.getData('body') as Phaser.GameObjects.Image | undefined;
    if (!body) return;
    this.tweens.killTweensOf(body);
    body.setScale(1);
    // Squash, stretch, settle: about a quarter of a second, while the cart is already on its way.
    this.tweens.chain({
      targets: body,
      tweens: [
        { scaleX: 1.16, scaleY: 0.84, duration: 60, ease: 'Quad.out' },
        { scaleX: 0.93, scaleY: 1.09, duration: 80, ease: 'Sine.inOut' },
        { scaleX: 1, scaleY: 1, duration: 120, ease: 'Back.out' },
      ],
      onComplete: () => body.setScale(1),
    });
  }

  /** A small burst of coloured dots (decoration only). */
  private sparkle(x: number, y: number, tints: number[], n = 12) {
    if (REDUCED_MOTION) return;
    const e = this.add.particles(x, y, 'dot', {
      speed: { min: 120, max: 320 }, angle: { min: 0, max: 360 }, lifespan: 520,
      scale: { start: 0.7, end: 0 }, alpha: { start: 1, end: 0 }, tint: tints, gravityY: 260,
      emitting: false,
    }).setDepth(45);
    e.explode(n);
    this.time.delayedCall(700, () => e.destroy());
  }

  /** A short pop of confetti in a cart's colours when it leaves full (decoration only). */
  private confettiPop(x: number, y: number, tints: number[], n = 12) {
    if (REDUCED_MOTION) return;
    const e = this.add.particles(x, y, 'confetti', {
      speed: { min: 180, max: 400 }, angle: { min: 215, max: 325 }, lifespan: 760,
      rotate: { start: 0, end: 540 }, scale: { start: 1, end: 0.6 }, alpha: { start: 1, end: 0 },
      tint: tints, gravityY: 700, emitting: false,
    }).setDepth(45);
    e.explode(n);
    this.time.delayedCall(900, () => e.destroy());
  }

  /**
   * A quick "no" rock of a tarp, a padlock, a gate or a parked cart: from its resting turn `rest` to
   * ±`amp` radians and back, `repeat` times, ending exactly at rest. A new one stops the last first,
   * so taps in a row never stack and the turn never drifts (the rest is given, not read mid-rock).
   */
  private wobble(o: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject, rest: number, amp: number, duration = 60, repeat = 2, scale = 1) {
    this.stopWobble(o, rest);
    o.setData('rest', rest);
    o.setData('wobbleScale', scale !== 1);
    const r = rock(rest, amp, o.rotation);
    o.setData('wobble', this.tweens.add({
      targets: o, rotation: { from: r.from, to: r.to }, ...(scale !== 1 ? { scaleX: scale, scaleY: scale } : {}),
      duration, yoyo: true, repeat, ease: 'Sine.inOut',
      onComplete: () => { o.setRotation(r.end); if (scale !== 1) o.setScale(1); },
    }));
  }

  private stopWobble(o: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject, rest: number) {
    (o.getData('wobble') as Phaser.Tweens.Tween | undefined)?.stop();
    o.setRotation(rest);
    // Only what the rock itself scaled goes back to 1 (a parked cart keeps its dock size).
    if (o.getData('wobbleScale')) o.setScale(1);
  }

  /** Still under its tarp: its colour and its way are not shown yet. */
  isCovered(id: number): boolean {
    return !!this.carts.get(id)?.getData('tarp');
  }

  /**
   * Nudge a cart (and its train partner) along its arrow, as a "can't go" cue. A covered one only
   * rocks in place (its tarp twitches), the same whichever way it faces.
   */
  private shakeCart(id: number) {
    const def = this.lvl.carts[id];
    const ids = def.role ? [id, def.link] : [id];
    if (ids.some((cid) => blockedCue(this.isCovered(cid)).move === 'rock')) {
      for (const cid of ids) {
        const c = this.carts.get(cid);
        const tarp = c?.getData('tarp') as Phaser.GameObjects.Image | null;
        const target = tarp ?? (c?.getData('body') as Phaser.GameObjects.Image | undefined);
        if (!target) continue;
        // Always from its resting turn (kept on the tarp), never from where the last twitch left it:
        // quick taps stacked twitches and the tarp turned round.
        const rest = (target.getData('rest') as number | undefined) ?? 0;
        if (REDUCED_MOTION) {
          this.stopWobble(target, rest);
          target.setData('wobbleScale', true);
          target.setData('wobble', this.tweens.add({ targets: target, scaleX: 0.96, scaleY: 0.96, duration: 90, yoyo: true, onComplete: () => target.setScale(1) }));
        } else this.wobble(target, rest, 0.06, 60, 1, 1.03);
      }
      return;
    }
    for (const cid of ids) {
      const c = this.carts.get(cid);
      if (!c) continue;
      const dir = this.sim.dirs[cid] as Dir;
      // Always from the parking spot, never from where the last nudge left it: quick repeated taps
      // started each nudge mid-way through the previous one and walked the cart off its cell.
      const home = this.cartHome(cid);
      (c.getData('nudge') as Phaser.Tweens.Tween | undefined)?.stop();
      c.setPosition(home.x, home.y);
      c.setData('nudge', this.tweens.add({
        targets: c, x: home.x + DX[dir] * 8, y: home.y + DY[dir] * 8, duration: 70, yoyo: true, repeat: 1,
        onComplete: () => c.setPosition(home.x, home.y),
      }));
    }
  }

  // ---------- Boosters ----------

  useSorter(): boolean {
    if (!this.sim.sortBelt()) return false;
    sfx.booster();
    this.play(this.sim.takeEvents());
    return true;
  }

  addDock(): boolean {
    if (!this.sim.addDock()) return false;
    this.ended = false;
    this.play(this.sim.takeEvents());
    return true;
  }

  /** Continue after a fail: crane lift if the garage is jammed, extra dock if that helps, else belt sorter. */
  rescue(): boolean {
    if (!this.sim.rescue()) return false;
    this.ended = false;
    sfx.booster();
    this.play(this.sim.takeEvents());
    return true;
  }

  canSort() {
    for (let d = 0; d < this.sim.dockCount; d++) if (this.sim.docks[d]) return true;
    return false;
  }

  // ---------- Event playback ----------

  private at(t: number, fn: () => void) {
    this.time.delayedCall(Math.max(0, t - this.time.now), fn);
  }

  private bump(t: number) {
    this.maxEnd = Math.max(this.maxEnd, t);
  }

  private play(events: SimEvent[]) {
    const now = this.time.now;
    this.time.delayedCall(0, () => this.afterPlay());
    for (const e of events) {
      switch (e.t) {
        case 'reveal': {
          this.at(now + 120, () => this.revealCart(e.cartId));
          break;
        }
        case 'exit': {
          const c = this.carts.get(e.cartId)!;
          this.tweens.killTweensOf(c);
          c.disableInteractive();
          c.setData('open', null);
          (c.getData('halo') as Phaser.GameObjects.Image).setVisible(false);
          (c.getData('body') as Phaser.GameObjects.Image).clearTint();
          (c.getData('beam') as Phaser.GameObjects.Image).setAlpha(1);
          (c.getData('lockUi') as Phaser.GameObjects.Container).setVisible(false);
          (c.getData('plate') as Phaser.GameObjects.GameObject | undefined)?.destroy();
          const def = this.lvl.carts[e.cartId];
          const target = this.dockPos(e.dock);
          const pts = e.crane ? [new Phaser.Math.Vector2(c.x, c.y), target] : this.exitPath(e.cartId, target);
          let len = 0;
          for (let i = 1; i < pts.length; i++) len += pts[i].distance(pts[i - 1]);
          const speed = e.crane ? 1300 : 1700;
          const dur = (len / speed) * 1000 + (e.crane ? 250 : 0);
          let start = Math.max(now, this.dockFreeAt[e.dock] - dur);
          // A trailer never leaves before its tug.
          if (def.role === 1) this.trainStart.set(e.cartId, start);
          if (def.role === 2) start = Math.max(start, (this.trainStart.get(def.link) ?? start) + 60);
          const arrive = start + dur;
          this.dockCart[e.dock] = e.cartId;
          this.dockReadyAt[e.dock] = arrive;
          this.dockBoardEnd[e.dock] = arrive;
          this.dockLastBoard[e.dock] = arrive - 80;
          this.bump(arrive);
          this.at(start, () => {
            c.setDepth(10);
            if (e.crane) {
              this.tweens.add({ targets: c, scale: this.cartScale() * 1.25, duration: 200, ease: 'Back.out' });
              this.tweens.add({ targets: c, rotation: 0, duration: dur });
              this.time.delayedCall(200, () =>
                this.tweens.add({
                  targets: c, x: target.x, y: target.y, scale: this.dockScale(), duration: dur - 200, ease: 'Sine.inOut',
                  onComplete: () => this.parkAt(c, e.dock),
                }),
              );
            } else {
              const trail = this.trailId !== 'none' && !REDUCED_MOTION ? makeTrail(this, this.trailId, this.slow, () => this.destNow) : undefined;
              this.movers.push({ obj: c, pts, seg: 1, segPos: 0, speed, trail, done: () => { trail?.stop(); this.parkAt(c, e.dock); } });
              this.tweens.add({ targets: c, scale: this.dockScale(), duration: dur });
            }
          });
          break;
        }
        case 'board': {
          const start = Math.max(now, this.dockReadyAt[e.dock], this.dockLastBoard[e.dock] + 90, this.slotReadyAt[e.slot]);
          this.dockLastBoard[e.dock] = start;
          const end = start + 360;
          this.slotReadyAt[e.slot] = start + 40;
          this.dockBoardEnd[e.dock] = Math.max(this.dockBoardEnd[e.dock], end);
          this.bump(end);
          // The dock may get its next cart before this animation runs: bind the cart now.
          const cartId = this.dockCart[e.dock];
          if (cartId !== null) this.at(start, () => {
            this.flyBagToCart(e.uid, cartId, e.seat);
            this.hooks.onTutorial?.('board');
          });
          break;
        }
        case 'depart': {
          const start = this.dockBoardEnd[e.dock] + 140;
          this.lastDepartStart = start;
          this.dockFreeAt[e.dock] = start + 300;
          this.bump(start + 600);
          this.at(start, () => {
            this.departCart(e.cartId, e.dock);
            this.hooks.onTutorial?.('depart', e.cartId);
          });
          break;
        }
        case 'spawn': {
          const start = Math.max(now, this.slotReadyAt[e.slot] + 80, this.lastSpawnAt + 70);
          this.lastSpawnAt = start;
          this.slotReadyAt[e.slot] = start + 320;
          this.bump(start + 320);
          this.at(start, () => this.dropBag(e.uid, e.color, e.slot));
          break;
        }
        case 'sort': {
          e.moves.forEach((m, i) => {
            const start = Math.max(now + i * 60, this.slotReadyAt[m.slot]);
            this.slotReadyAt[m.slot] = Math.max(this.slotReadyAt[m.slot], start + 420);
            this.bump(start + 420);
            this.at(start, () => this.swapBag(m.from, m.to, m.slot));
          });
          break;
        }
        case 'turn': {
          for (const id of e.ids) {
            const c = this.carts.get(id);
            if (!c) continue;
            const to = headingOf(this.sim.dirs[id] as Dir);
            this.at(now + 160, () => {
              this.tweens.add({ targets: c, rotation: c.rotation + Math.PI / 2, duration: 300, ease: 'Back.out', onComplete: () => {
                c.setRotation(to);
                const tp = c.getData('tarp') as Phaser.GameObjects.Image | null;
                tp?.setRotation(tarpTurn(this.sim.dirs[id] as Dir)).setData('rest', tarpTurn(this.sim.dirs[id] as Dir));
                (c.getData('lockUi') as Phaser.GameObjects.Container).setData('rest', -to);
              } });
              // Not if the player has just sent it off: it would point at a cart in flight.
              if (!this.dockCart.includes(id)) this.opened('spin', this.cartBox(id));
              for (const k of ['q', 'lockUi']) {
                const o = c.getData(k) as Phaser.GameObjects.Container;
                this.tweens.add({ targets: o, rotation: -to, duration: 300 });
              }
            });
          }
          break;
        }
        case 'unstick': {
          // Fired once per extra move; tell the player only once.
          if (events.indexOf(e) === events.findIndex((x) => x.t === 'unstick')) this.at(now + 60, () => this.events.emit('unstick'));
          break;
        }
        case 'gates': {
          e.open.forEach((o, i) => this.at(now + 120, () => this.setGate(i, o)));
          break;
        }
        case 'barrier': {
          // Lifts as the cart of its colour flies off.
          for (const i of e.idx) this.at(Math.max(now, this.lastDepartStart + 250), () => this.liftBarrier(i));
          break;
        }
        case 'dockAdded': {
          this.relayoutDocks();
          break;
        }
        case 'flight': {
          // Several flights can fill in one go: celebrate them once, with the last one.
          const later = events.slice(events.indexOf(e) + 1).some((x) => x.t === 'flight');
          if (later) break;
          const t = Math.max(now, this.maxEnd) + 100;
          this.bump(t + 300);
          this.at(t, () => this.flightGone(e.index));
          break;
        }
        case 'win': {
          this.ended = true;
          this.at(Math.max(now, this.maxEnd) + 450, () => this.celebrate());
          break;
        }
        case 'fail': {
          this.ended = true;
          this.at(Math.max(now, this.maxEnd) + 350, () => {
            if (this.sim.status === 'fail') {
              sfx.fail();
              haptic.error();
              this.flashDocks();
              this.hooks.onFail();
            } else this.ended = false;
          });
          break;
        }
      }
    }
  }

  private afterPlay() {
    this.updateDanger();
    this.updateOpenLook();
  }

  /**
   * A cart that can drive out now glows softly and shows its full colour; carts still blocked (or
   * locked) are a little dimmer, so the next move reads at a glance.
   */
  private updateOpenLook() {
    for (const [id, c] of this.carts) {
      if (!this.sim.inGarage[id]) continue;
      const open = this.sim.isOpen(id);
      if (c.getData('open') === open) continue;
      c.setData('open', open);
      const halo = c.getData('halo') as Phaser.GameObjects.Image;
      this.tweens.killTweensOf(halo);
      halo.setVisible(open);
      if (open && !REDUCED_MOTION) {
        halo.setAlpha(0);
        this.tweens.add({ targets: halo, alpha: 1, duration: 260, ease: 'Quad.out' });
      } else halo.setAlpha(1);
      this.cartTint(id);
    }
  }

  /** The body's resting tint: full colour when it can go (or has left the garage), dimmed while blocked; its headlights too. */
  private cartTint(id: number) {
    const c = this.carts.get(id);
    if (!c) return;
    const body = c.getData('body') as Phaser.GameObjects.Image;
    const blocked = this.sim.inGarage[id] && c.getData('open') === false;
    if (blocked) body.setTint(BLOCKED_DIM);
    else body.clearTint();
    (c.getData('beam') as Phaser.GameObjects.Image).setAlpha(blocked ? 0.45 : 1);
  }

  private exitPath(id: number, target: Phaser.Math.Vector2): Phaser.Math.Vector2[] {
    const own = this.lvl.carts[id];
    // A trailer drives to where its tug stood, then follows the tug's route.
    const lead = own.role === 2 ? this.lvl.carts[own.link] : own;
    // Current heading: a cart on a turntable may have turned since the level started.
    const def = { ...lead, dir: this.sim.dirs[lead.id] as Dir };
    const cs = this.cs;
    const p = this.cellPos(def.x, def.y);
    const pts = own.role === 2 ? [this.cellPos(own.x, own.y), p.clone()] : own.role === 3 ? [this.cartHome(id), p.clone()] : [p.clone()];
    const edge = cs * 0.3 + 4;
    const left = Math.max(edge, this.gx0 - cs * 0.42);
    const right = Math.min(W - edge, this.gx0 + this.lvl.cols * cs + cs * 0.42);
    const bottom = this.gy0 + this.lvl.rows * cs + cs * 0.42;
    const road = this.lay.roadY;
    if (def.dir === 0) pts.push(new Phaser.Math.Vector2(p.x, road));
    else if (def.dir === 1 || def.dir === 3) {
      const lx = def.dir === 1 ? right : left;
      pts.push(new Phaser.Math.Vector2(lx, p.y), new Phaser.Math.Vector2(lx, road));
    } else if (isDiagonal(def.dir)) {
      // Drive diagonally until the edge of the garage, then join the lanes like the others.
      const dx = DX[def.dir], dy = DY[def.dir];
      const top = this.gy0 - cs * 0.42;
      const tx = dx > 0 ? (right - p.x) / dx : (p.x - left) / -dx;
      const ty = dy < 0 ? (p.y - top) / -dy : (bottom - p.y) / dy;
      const k = Math.min(tx, ty);
      const q = new Phaser.Math.Vector2(p.x + dx * k, p.y + dy * k);
      const lx = dx > 0 ? right : left;
      pts.push(q);
      if (ty <= tx && dy < 0) pts.push(new Phaser.Math.Vector2(q.x, road));
      else if (tx < ty) pts.push(new Phaser.Math.Vector2(lx, road));
      else pts.push(new Phaser.Math.Vector2(lx, bottom), new Phaser.Math.Vector2(lx, road));
    } else {
      const lx = p.x > 390 ? right : left;
      pts.push(new Phaser.Math.Vector2(p.x, bottom), new Phaser.Math.Vector2(lx, bottom), new Phaser.Math.Vector2(lx, road));
    }
    pts.push(new Phaser.Math.Vector2(target.x, road), new Phaser.Math.Vector2(target.x, target.y));
    // Drop zero-length segments.
    return pts.filter((q, i) => i === 0 || q.distance(pts[i - 1]) > 1);
  }

  private parkAt(c: Phaser.GameObjects.Container, dock: number) {
    const p = this.dockPos(dock);
    c.setPosition(p.x, p.y).setRotation(0).setScale(this.dockScale() * (this.lvl.carts[c.getData('id') as number].role === 3 ? 0.6 : 1));
    (c.getData('beam') as Phaser.GameObjects.Image).setVisible(false);
    (c.getData('q') as Phaser.GameObjects.Container).setRotation(0);
    this.tweens.add({ targets: c, y: p.y + 6, duration: 90, yoyo: true });
  }

  private revealCart(id: number) {
    const c = this.carts.get(id);
    if (!c) return;
    const def = this.lvl.carts[id];
    const kind = def.fog ? 'fog' : 'reveal';
    // Where the cart is on screen decides where the tip points, not the rules, which run ahead (a
    // crane-lifted cart may already have filled and left its dock in them).
    const d = this.dockCart.indexOf(id);
    if (d < 0) {
      // Revealed where it stands: the tip points at its cell. Should the player send it off in the
      // meantime, it waits for its dock instead (never the cell it left, never a cart in flight).
      this.time.delayedCall(350, () => {
        const d2 = this.dockCart.indexOf(id);
        if (d2 < 0) this.opened(kind, this.cartBox(id), id);
        else this.openedOnDock(kind, id, d2);
      });
    } else {
      this.openedOnDock(kind, id, d);
    }
    (c.getData('body') as Phaser.GameObjects.Image).setTexture(`${this.kindOf(id)}-${def.color}`);
    (c.getData('q') as Phaser.GameObjects.Container).setVisible(false);
    const tarp = c.getData('tarp') as Phaser.GameObjects.Image | null;
    if (tarp) {
      c.setData('tarp', null);
      (c.getData('body') as Phaser.GameObjects.Image).setVisible(true);
      this.blowTarp(c, tarp);
      (c.getData('beam') as Phaser.GameObjects.Image).setVisible(this.kindOf(id) !== 'trailer' && this.dockCart.indexOf(id) < 0);
    }
    const s = c.scale;
    this.tweens.add({ targets: c, scale: s * 1.18, duration: 120, yoyo: true, ease: 'Quad.out' });
  }

  /**
   * The tarp comes off: its ropes snap (a quick tug, 0–120 ms), it flies off to the top right turning
   * over (120–420 ms) and fades while the vehicle shows. With "reduce motion" it only fades.
   */
  private blowTarp(c: Phaser.GameObjects.Container, tarp: Phaser.GameObjects.Image) {
    // Out of the vehicle into the world, where it stood, so it can fly on its own.
    const m = tarp.getWorldTransformMatrix();
    const fly = this.add.image(m.tx, m.ty, tarp.texture.key).setRotation(c.rotation + tarp.rotation).setScale(c.scaleX, c.scaleY).setDepth(30);
    c.remove(tarp, true);
    if (REDUCED_MOTION) {
      this.tweens.add({ targets: fly, alpha: 0, duration: 260, onComplete: () => fly.destroy() });
      return;
    }
    const s = fly.scaleX;
    this.tweens.chain({
      targets: fly,
      tweens: [
        { scaleX: s * 1.06, scaleY: s * 0.95, duration: 60, ease: 'Quad.out', yoyo: true },
        { x: fly.x + 150, y: fly.y - 240, rotation: fly.rotation + 2.6, scaleX: s * 0.75, scaleY: s * 0.75, duration: 300, ease: 'Quad.in' },
        { alpha: 0, duration: 160 },
      ],
      onComplete: () => fly.destroy(),
    });
  }

  private flyBagToCart(uid: number, cartId: number, seat: number) {
    const b = this.bags.get(uid);
    if (!b || !this.carts.has(cartId)) return;
    this.slotOfBag.delete(uid);
    const c = this.carts.get(cartId)!;
    const from = new Phaser.Math.Vector2(b.x, b.y);
    const ctrl = new Phaser.Math.Vector2((from.x + c.x) / 2, Math.min(from.y, c.y) - 90);
    b.setDepth(20);
    const curve = new Phaser.Curves.QuadraticBezier(from, ctrl, new Phaser.Math.Vector2(c.x, c.y));
    const state = { t: 0 };
    this.tweens.add({
      targets: state, t: 1, duration: 340, ease: 'Sine.in',
      onUpdate: () => {
        const st = this.seatsOf(cartId)[seat];
        const target = new Phaser.Math.Vector2(c.x + st.x * c.scale, c.y + st.y * c.scale);
        curve.p2.copy(target);
        const pt = curve.getPoint(state.t);
        b.setPosition(pt.x, pt.y);
        // A hop off the belt: it swells as it jumps, then shrinks into its seat.
        b.setScale(BAG_SCALE * (1 - state.t * 0.55) * (1 + 0.28 * Math.sin(Math.min(1, state.t * 1.6) * Math.PI)));
      },
      onComplete: () => {
        b.destroy();
        this.bags.delete(uid);
        this.landed.add(uid);
        const seats = c.getData('seats') as Phaser.GameObjects.Image[];
        const s = seats[seat];
        const sx = s.scaleX, sy = s.scaleY;
        s.setVisible(true).setScale(sx * 1.55, sy * 1.55);
        this.tweens.add({ targets: s, scaleX: sx, scaleY: sy, duration: 240, ease: 'Back.out(2.6)' });
        this.tweens.add({ targets: c, scaleY: c.scale * 0.92, duration: 70, yoyo: true });
        sfx.board(seat);
        if (seat === capOf(this.lvl.carts[cartId]) - 1) sfx.full();
        this.updateBoard();
      },
    });
  }


  private departCart(cartId: number, dock: number) {
    const c = this.carts.get(cartId);
    if (!c) return;
    if (this.dockCart[dock] === cartId) this.dockCart[dock] = null;
    sfx.depart();
    haptic.light();
    // Full: a little hop, then it backs out of the dock onto the service road, turns towards the
    // nearer side and drives off the map. Slower than a fly-away, so the eye can follow it.
    const color = COLORS[this.lvl.carts[cartId].color];
    this.sparkle(c.x, c.y, [color, shade(color, 0.5), 0xffffff], 10);
    this.confettiPop(c.x, c.y - 10, [color, shade(color, 0.45), 0xffffff, 0xffc72c]);
    const q = c.getData('q') as Phaser.GameObjects.Container;
    const beam = c.getData('beam') as Phaser.GameObjects.Image;
    const road = this.lay.roadY;
    const right = c.x >= 390;
    const turn = right ? Math.PI / 2 : -Math.PI / 2;
    const offX = right ? this.view.R + 140 : this.view.L - 140;
    const keepSeatsUpright = () => q.setRotation(-c.rotation);
    // The shop trail also follows the cart off the map: the longest drive the player sees.
    let trail: ReturnType<typeof makeTrail> | undefined;
    const trailOn = () => {
      if (!trail && this.trailId !== 'none' && !REDUCED_MOTION) trail = makeTrail(this, this.trailId, this.slow, () => this.destNow);
    };
    const trailAt = () => trail?.update(c.x, c.y, c.rotation, this.time.now);
    this.tweens.chain({
      targets: c,
      tweens: [
        { y: c.y - 22, duration: 140, ease: 'Quad.out', yoyo: true },
        { y: road, duration: 380, ease: 'Sine.inOut' },
        {
          rotation: turn, duration: 260, ease: 'Sine.inOut', onUpdate: () => { keepSeatsUpright(); trailAt(); },
          onStart: () => { beam.setVisible(this.kindOf(cartId) !== 'trailer'); trailOn(); },
        },
        { x: offX, duration: 580, ease: 'Quad.in', onUpdate: () => { keepSeatsUpright(); trailAt(); } },
      ],
      onComplete: () => {
        trail?.stop();
        c.destroy();
        this.carts.delete(cartId);
      },
    });
    this.hooks.onProgress(this.sim.cartsLeft(), this.lvl.carts.length);
    this.visDeparted++;
    this.updateLocks();
    const now = this.time.now;
    this.combo = now - this.lastDepartAt < 1400 ? this.combo + 1 : 1;
    this.lastDepartAt = now;
    if (this.combo >= 2) {
      this.comboBonus += this.combo;
      this.comboPopup(this.combo);
      this.hooks.onCombo(this.combo);
    }
  }


  /**
   * "COMBO ×n" rises from the docks. With a departure stamp up (same place) it shows just above the
   * stamp and rises less, so both stay readable; a stamp that comes while it is up lifts it there.
   */
  private comboPopup(n: number) {
    const above = this.stampUp;
    const label = this.add
      .text(390, above ? this.comboAboveY() : this.lay.dockY - 30, t('combo', { n }), { fontFamily: FONT, fontSize: `${48 + Math.min(n, 6) * 4}px`, color: '#FFC72C', fontStyle: '700', stroke: '#111318', strokeThickness: 10 })
      .setOrigin(0.5)
      .setDepth(70)
      .setScale(0.4);
    this.tweens.add({ targets: label, scale: 1, duration: 220, ease: 'Back.out' });
    this.tweens.add({ targets: label, y: label.y - (above ? 30 : 60), alpha: 0, delay: 500, duration: 450, onComplete: () => label.destroy() });
    this.comboLabel = label;
    label.once(Phaser.GameObjects.Events.DESTROY, () => this.comboLabel === label && (this.comboLabel = null));
    sfx.combo(n);
  }

  /** Where a combo shows while a departure stamp is up: its middle just over the stamp's top edge. */
  private comboAboveY() {
    return this.lay.dockY - 84;
  }

  /** A stamp came while a combo is up: the combo moves above it, then fades as usual. */
  private liftCombo() {
    const label = this.comboLabel;
    if (!label?.active) return;
    this.tweens.killTweensOf(label);
    const y = this.comboAboveY();
    this.tweens.add({ targets: label, y, scale: 1, duration: 160, ease: 'Quad.out' });
    this.tweens.add({ targets: label, y: y - 30, alpha: 0, delay: 500, duration: 450, onComplete: () => label.destroy() });
  }


  /** Lock counters follow what the player sees: they tick down as carts visibly depart. */
  private updateLocks() {
    for (const [id, c] of this.carts) {
      const def = this.lvl.carts[id];
      if (!def.lock || !this.sim.inGarage[id]) continue;
      const ui = c.getData('lockUi') as Phaser.GameObjects.Container;
      if (!ui.visible) continue;
      const left = def.lock - this.visDeparted;
      if (left > 0) {
        (c.getData('lockText') as Phaser.GameObjects.Text).setText(String(left));
        this.tweens.add({ targets: ui, scale: 1.2, duration: 90, yoyo: true });
      } else {
        sfx.unlock();
        this.tweens.add({ targets: ui, scale: 1.8, alpha: 0, y: ui.y - 20, duration: 320, ease: 'Quad.out', onComplete: () => ui.setVisible(false) });
        this.opened('lock', this.cartBox(id));
      }
    }
  }

  private updateDanger() {
    const on = this.sim.status === 'play' && this.sim.freeDocks() === 1 && this.sim.cartsLeft() > this.sim.dockCount;
    if (on === this.dangerOn) return;
    this.dangerOn = on;
    const g = this.danger;
    this.tweens.killTweensOf(g);
    if (on) {
      g.clear();
      const n = this.visibleDocks();
      const w = this.dockW();
      g.fillStyle(0xe5533c, 1).fillRoundedRect(390 - (n * w) / 2 - 4, this.lay.dockTop - 12, n * w + 8, DOCK_H + 20, 18);
      // Pulses red; with "reduce motion" it stays lit instead.
      g.setAlpha(REDUCED_MOTION ? 0.16 : 0);
      if (!REDUCED_MOTION) this.tweens.add({ targets: g, alpha: 0.2, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      if (!this.warnedLast) {
        this.warnedLast = true;
        this.hooks.toast('lastDock');
      }
    } else g.setAlpha(0);
  }


  /** Where new bags come in: from under the flight panel, onto the middle of the belt's top run. */
  private chute() {
    return new Phaser.Math.Vector2(390, this.lay.beltTop - 70);
  }

  private dropBag(uid: number, color: number, slot: number, fromQueue = true) {
    if (fromQueue) this.visQi++;
    const from = this.chute();
    const b = this.add.image(from.x, from.y, `bag-${color}`).setScale(0.25).setDepth(6);
    this.bags.set(uid, b);
    const state = { t: 0 };
    this.tweens.add({
      targets: state, t: 1, duration: 300, ease: 'Quad.in',
      onUpdate: () => {
        const p = this.slotPos(slot);
        b.setPosition(Phaser.Math.Linear(from.x, p.x, state.t), Phaser.Math.Linear(from.y, p.y, state.t) - Math.sin(state.t * Math.PI) * 30);
        b.setScale(0.25 + (BAG_SCALE - 0.25) * state.t);
      },
      onComplete: () => {
        this.slotOfBag.set(uid, slot);
        b.setDepth(5);
        this.tweens.add({ targets: b, scaleX: BAG_SCALE * 1.08, scaleY: BAG_SCALE * 0.86, duration: 80, yoyo: true, ease: 'Quad.out' });
        sfx.drop();
      },
    });
    this.updateBoard();
  }


  private swapBag(fromUid: number, toUid: number, slot: number) {
    const old = this.bags.get(fromUid);
    if (old) {
      this.slotOfBag.delete(fromUid);
      this.bags.delete(fromUid);
      const c = this.chute();
      this.tweens.add({ targets: old, x: c.x, y: c.y, scale: 0.2, alpha: 0, duration: 300, ease: 'Quad.in', onComplete: () => old.destroy() });
    }
    const it = this.sim.belt[slot];
    const color = it && it.uid === toUid ? it.color : this.lvl.queue[toUid];
    this.time.delayedCall(120, () => this.dropBag(toUid, color, slot, false));
  }


  private relayoutDocks() {
    this.drawDocks(true);
    for (let d = 0; d < this.sim.dockCount; d++) {
      const id = this.dockCart[d];
      if (id === null) continue;
      const c = this.carts.get(id);
      if (!c) continue;
      const p = this.dockPos(d);
      this.tweens.add({ targets: c, x: p.x, y: p.y, scale: this.dockScale(), duration: 250 });
    }
  }

  private flashDocks() {
    for (let d = 0; d < this.sim.dockCount; d++) {
      const id = this.dockCart[d];
      const c = id !== null ? this.carts.get(id) : null;
      if (c) this.wobble(c, 0, 0.07, 60, 3);
    }
  }

  private flightGone(index: number) {
    sfx.plane();
    this.updateBoard();
    // One stamp at a time: a flight that leaves while the last stamp is still up only updates the panel.
    if (this.stampUp) return;
    this.stampUp = true;
    this.time.delayedCall(1450, () => (this.stampUp = false));
    this.liftCombo();
    // A departures-board stamp: yellow sign, dark condensed letters, the flight's code (as on the
    // board) and a tick. It is the only notice a flight gets during play; the sign fits the code.
    // The tick is drawn, not typed: "✓" is not in the game's font, and the fallback font's glyph
    // (iOS) left a wide gap after it. Code, gap and tick sit in the middle of the sign.
    const label = this.add.text(0, 2, this.flightCode(index), { fontFamily: FONT, fontSize: '52px', color: '#111318', fontStyle: '700' }).setOrigin(0, 0.5);
    const TICK = 34, GAP = 14;
    const cw = label.width + GAP + TICK;
    label.setX(-cw / 2);
    const bw = cw + 56, bh = 84;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.35).fillRoundedRect(-bw / 2 + 4, -bh / 2 + 8, bw, bh, 12);
    bg.fillStyle(0xffc72c, 1).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);
    bg.lineStyle(4, 0x111318, 1).strokeRoundedRect(-bw / 2 + 8, -bh / 2 + 8, bw - 16, bh - 16, 8);
    const tx = cw / 2 - TICK;
    bg.lineStyle(8, 0x111318, 1).beginPath().moveTo(tx + 2, 2).lineTo(tx + 12, 13).lineTo(tx + TICK - 1, -15).strokePath();
    const y = this.lay.dockY;
    const stamp = this.add.container(390, y, [bg, label]).setDepth(40).setAngle(-6).setScale(1.6).setAlpha(0);
    this.tweens.add({ targets: stamp, scale: 1, alpha: 1, duration: 240, ease: 'Back.out' });
    this.sparkle(390, y, [0xffc72c, 0xffffff], 12);
    this.tweens.add({ targets: stamp, alpha: 0, delay: 1100, duration: 300, onComplete: () => stamp.destroy() });
    if (!REDUCED_MOTION) {
      const plane = this.add.image(this.view.L - 120, this.lay.dockTop + 30, 'plane').setDepth(50).setScale(1.1);
      this.tweens.add({ targets: plane, x: this.view.R + 160, y: this.lay.beltTop - 40, duration: 1500, ease: 'Sine.in', onComplete: () => plane.destroy() });
    }
  }


  private celebrate() {
    sfx.win();
    haptic.success();
    const emitter = this.confettiFx = this.add.particles(0, 0, 'confetti', {
      x: { min: this.view.L, max: this.view.R },
      y: -20,
      lifespan: 2600,
      speedY: { min: 300, max: 600 },
      speedX: { min: -120, max: 120 },
      rotate: { start: 0, end: 720 },
      scale: { min: 0.8, max: 1.6 },
      tint: COLORS,
      gravityY: 200,
      quantity: 6,
      frequency: 30,
      duration: 900,
    });
    emitter.setDepth(60);
    this.time.delayedCall(650, () => this.hooks.onWin());
  }

  /** The win screen is up over the board: its confetti goes (the screen has its own) before the loop sleeps. */
  calm() {
    this.confettiFx?.destroy();
    this.confettiFx = undefined;
  }

  // ---------- Hints ----------

  private showHand() {
    const id = hint(this.sim);
    const c = this.carts.get(id);
    if (!c || this.tapped) return;
    this.hand = this.add.image(c.x + 30, c.y + 40, 'hand').setDepth(80).setOrigin(0.4, 0.05);
    this.tweens.add({ targets: this.hand, x: c.x + 14, y: c.y + 14, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  private clearHint() {
    this.idleSince = this.time.now;
    if (this.hand) {
      this.hand.destroy();
      this.hand = null;
    }
    if (this.hintTween) {
      this.hintTween.stop();
      this.hintTween = null;
      const c = this.carts.get(this.hintCart);
      if (c && this.sim.inGarage[this.hintCart]) c.setScale(this.cartScale(this.hintCart));
    }
  }

  // ---------- Boxes for guidance (coach, mechanic tips, fail help), in game units ----------

  /** The cell(s) a cart in the garage stands on. */
  cartBox(id: number): Box | null {
    const c = this.carts.get(id);
    if (!c) return null;
    const def = this.lvl.carts[id];
    const cs = this.cs;
    if (def.role === 3) {
      const a = this.cellPos(def.x, def.y), b = this.cellPos(def.x - DX[def.dir], def.y - DY[def.dir]);
      return { x: Math.min(a.x, b.x) - cs / 2, y: Math.min(a.y, b.y) - cs / 2, w: Math.abs(a.x - b.x) + cs, h: Math.abs(a.y - b.y) + cs };
    }
    return { x: c.x - cs / 2, y: c.y - cs / 2, w: cs, h: cs };
  }

  dockBox(d: number): Box {
    const p = this.dockPos(d);
    const w = this.dockW();
    return { x: p.x - w / 2 + 3, y: this.lay.dockTop - 4, w: w - 6, h: DOCK_H + 8 };
  }

  docksBox(): Box {
    const n = this.visibleDocks();
    const w = this.dockW();
    return { x: 390 - (n * w) / 2, y: this.lay.dockTop - 12, w: n * w, h: DOCK_H + 20 };
  }

  beltBox(): Box {
    return { x: BELT_X0 - BELT_W / 2 - 4, y: this.lay.beltTop - BELT_W / 2 - 4, w: BELT_X1 - BELT_X0 + BELT_W + 8, h: this.lay.beltEnd - this.lay.beltTop + BELT_W };
  }

  garageBox(): Box {
    const pad = this.cs * GameScene.FRAME;
    return { x: this.gx0 - pad, y: this.gy0 - pad, w: this.lvl.cols * this.cs + pad * 2, h: this.lvl.rows * this.cs + pad * 2 };
  }

  /** Bags of one colour now on the belt (visible ones only). */
  bagBoxes(color: number): Box[] {
    const out: Box[] = [];
    for (const [uid, slot] of this.slotOfBag) {
      const it = this.sim.belt[slot];
      const b = this.bags.get(uid);
      if (!b || !it || it.color !== color || b.y > this.lay.beltEnd - HOOD_H / 2) continue;
      out.push({ x: b.x - 26, y: b.y - 26, w: 52, h: 52 });
    }
    return out;
  }

  /** What stands in the way of a cart: another cart, a barrier or a gate (or null). */
  blockerBox(id: number): Box | null {
    const bl = this.sim.blockerOf(id);
    if (bl < 0) return null;
    const cs = this.cs;
    const at = (x: number, y: number) => {
      const p = this.cellPos(x, y);
      return { x: p.x - cs / 2, y: p.y - cs / 2, w: cs, h: cs };
    };
    if (bl >= GATE) {
      const g = this.lvl.gates?.[bl - GATE];
      return g ? at(g.x, g.y) : null;
    }
    if (bl >= BARRIER) {
      const b = this.lvl.barriers?.[bl - BARRIER];
      return b ? at(b.x, b.y) : null;
    }
    return this.cartBox(bl);
  }

  /** First fixture (gate, barrier, turntable) of a kind, or a cart with a feature, for "new" tips. */
  /** Update what the + bay shows (called by the UI whenever the booster stock changes). */
  setDockOffer(count: number, lockedAt: number) {
    if (count === this.dockOffer.count && lockedAt === this.dockOffer.lockedAt) return;
    this.dockOffer = { count, lockedAt };
    // While a level is still loading (its scene not created yet) the layer is the last level's,
    // already destroyed: create() draws the docks with this offer then.
    if (this.dockLayer && this.sys.settings.status === Phaser.Scenes.RUNNING) this.drawDocks(false);
  }

  /** The + bay that adds a dock, in game coordinates (null when all docks are open). */
  plusBox(): Box | null {
    if (this.sim.dockCount >= MAX_DOCKS) return null;
    const p = this.dockPos(this.sim.dockCount);
    const w = this.dockW();
    return { x: p.x - w / 2 + 5, y: this.lay.dockTop, w: w - 10, h: DOCK_H };
  }

  /** The box of one garage cell, in game coordinates. */
  private cellBox(x: number, y: number): Box {
    const p = this.cellPos(x, y);
    return { x: p.x - this.cs / 2, y: p.y - this.cs / 2, w: this.cs, h: this.cs };
  }

  /**
   * A tip about a cart that left the garage: once it has landed on its dock, pointing at that dock.
   * It always shows: a cart leaves its dock at the earliest ~500 ms after landing (its bags board
   * first), and then takes the tip with it (tips.departed). The check is only a safety net; a level
   * left meanwhile drops the timer with the scene's clock.
   */
  private openedOnDock(kind: OpenKind, id: number, d: number) {
    this.at(Math.max(this.time.now + 350, this.dockReadyAt[d] + 150), () => {
      if (!this.ended && this.dockCart[d] === id) this.opened(kind, this.dockBox(d), id);
    });
  }

  /** `cartId`: the cart the tip is about, when it is about one (its tip goes when that cart leaves). */
  private opened(kind: OpenKind, box: Box | null, cartId?: number) {
    if (box) this.hooks.onOpen?.(kind, box, cartId);
  }

  featureBox(kind: 'gate' | 'barrier' | 'spin' | 'lock' | 'hidden' | 'fog' | 'long' | 'train' | 'mini' | 'van' | 'diag' | 'cart'): Box | null {
    const cs = this.cs;
    const cell = (x: number, y: number) => {
      const p = this.cellPos(x, y);
      return { x: p.x - cs / 2, y: p.y - cs / 2, w: cs, h: cs };
    };
    if (kind === 'gate') return this.lvl.gates?.length ? cell(this.lvl.gates[0].x, this.lvl.gates[0].y) : null;
    if (kind === 'barrier') {
      const i = this.barrierObjs.findIndex((o) => o);
      return i >= 0 ? cell(this.lvl.barriers![i].x, this.lvl.barriers![i].y) : null;
    }
    const match = (c: LevelDef['carts'][number]) =>
      kind === 'spin' ? !!c.spin : kind === 'lock' ? c.lock > 0 : kind === 'hidden' ? !!c.hidden && !c.fog : kind === 'fog' ? !!c.fog
        : kind === 'long' ? c.role === 3 : kind === 'train' ? c.role === 1 : kind === 'mini' ? c.role === 0 && c.seats === 2
          : kind === 'van' ? c.role === 0 && c.seats === 4 : kind === 'cart' ? c.dir !== 0 && c.role !== 2 : isDiagonal(c.dir);
    // Prefer one the player can reach now, so the tip points at something to try.
    const list = this.lvl.carts.filter((c) => this.sim.inGarage[c.id] && match(c));
    const pick = list.find((c) => this.sim.isOpen(c.id)) ?? list[0];
    if (!pick) return null;
    if (pick.role === 1) {
      const a = this.cartBox(pick.id), b = this.cartBox(pick.link);
      if (!a || !b) return a;
      const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
      return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
    }
    return this.cartBox(pick.id);
  }

  /** Unit step a cart drives along (its heading now; a turntable may have turned it). */
  heading(id: number) {
    const d = this.sim.dirs[id] as Dir;
    return { dx: DX[d], dy: DY[d] };
  }

  /** A good cart to send now (the same one the idle hint picks). */
  suggest(): number {
    return hint(this.sim);
  }

  /** A dock that is free on screen now (for the coach's arrow), or -1. */
  freeDockOnScreen(): number {
    const now = this.time.now;
    for (let d = 0; d < this.sim.dockCount; d++) if (!this.sim.docks[d] && this.dockFreeAt[d] <= now && this.dockCart[d] === null) return d;
    return -1;
  }

  get visibleCarts() {
    return [...this.carts.keys()];
  }

  // ---------- Frame update ----------

  update(_t: number, dtMs: number) {
    const dt = Math.min(dtMs, 50) / 1000;
    // The last gap between two screen frames (not between game frames): what the display runs at.
    const raw = (this.game.loop as unknown as { rawDelta: number }).rawDelta;
    if (raw > 4 && raw < 40) this.frameMs += (raw - this.frameMs) * 0.1;
    if (this.idleSince < 0) this.idleSince = this.time.now;
    // "Reduce motion": the belt stands still, its bags half a slot clear of the covers at both ends so
    // every one stays in sight.
    this.beltOffset = REDUCED_MOTION ? 0.5 / this.lvl.beltCap : (this.beltOffset + (dt * 70) / this.beltLen) % 1;
    for (const [uid, slot] of this.slotOfBag) {
      const b = this.bags.get(uid);
      if (b) {
        const p = this.slotPos(slot);
        b.setPosition(p.x, p.y);
      }
    }
    // belt slats
    const n = this.slats.length;
    for (let i = 0; i < n; i++) {
      const u = i / n + this.beltOffset;
      const p = this.beltPoint(u);
      const q = this.beltPoint(u + 0.002);
      this.slats[i].setPosition(p.x, p.y).setRotation(Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2);
    }
    // movers
    for (let i = this.movers.length - 1; i >= 0; i--) {
      const m = this.movers[i];
      let adv = m.speed * dt * this.slow;
      while (adv > 0 && m.seg < m.pts.length) {
        const a = m.pts[m.seg - 1], b = m.pts[m.seg];
        const segLen = a.distance(b);
        const left = segLen - m.segPos;
        const step = Math.min(adv, left);
        m.segPos += step;
        adv -= step;
        const k = segLen ? m.segPos / segLen : 1;
        m.obj.setPosition(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
        const want = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
        m.obj.rotation = Phaser.Math.Angle.RotateTo(m.obj.rotation, want, 0.35);
        (m.obj.getData('q') as Phaser.GameObjects.Container).setRotation(-m.obj.rotation);
        if (m.segPos >= segLen) {
          m.seg++;
          m.segPos = 0;
        }
      }
      m.trail?.update(m.obj.x, m.obj.y, m.obj.rotation, this.time.now);
      if (m.seg >= m.pts.length) {
        this.movers.splice(i, 1);
        m.done();
      }
    }
    // Gentle hint after a long pause, only while the player is learning (levels 1–10).
    if (this.teach && this.lvl.id <= 10 && !this.ended && !this.crane && !this.hintTween && !this.hand && this.time.now - this.idleSince > 9000 && this.sim.status === 'play') {
      const id = hint(this.sim);
      const c = this.carts.get(id);
      if (c) {
        this.hintCart = id;
        this.stats.hints++;
        this.hintTween = this.tweens.add({ targets: c, scale: this.cartScale(this.hintCart) * 1.12, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
    }
    this.pace();
  }

  /**
   * Battery: while the player is only thinking (no touch for a moment, nothing driving, no one-off
   * animation playing) the belt is all that moves, and 30 frames a second look the same. Any touch,
   * cart or animation brings back 60 on the next frame. Looping background motion (belt, decor,
   * blinking lights) does not count as busy; the pointing hand and the hint pulse, which the player
   * is meant to watch, do.
   */
  private pace() {
    const busy = this.movers.length > 0 || this.time.now - this.idleSince < 2500 || this.crane || !!this.hand || !!this.hintTween
      || this.tweens.getTweens().some((tw) => tw.isPlaying() && !(tw as Phaser.Tweens.Tween).isInfinite);
    this.setFps(busy ? 60 : 30);
  }

  /**
   * Game frames come on whole screen frames: every k-th one, k the widest step that still gives at least `fps`
   * at full speed, the least that keeps it at most `fps` when idle (60 Hz: 1 then 2 for 30; 120 Hz:
   * 2 then 4; 90 Hz: every frame, 90, then every third, 30: a 60 cap there would give an uneven 45 or
   * a juddering 60; 45 Hz: 45, then every second, 22.5). Phaser's limiter forgets what is left over
   * after each step, so the limit sits half a screen frame under k frames: early or late frames
   * (jitter) still step on the k-th one.
   */
  private setFps(fps: number) {
    // Full speed: at least `fps` (90 Hz plays at 90). The idle rate: at most `fps` (45 Hz idles at 22.5, not 45).
    const r = 1000 / fps / this.frameMs;
    const k = Math.max(1, fps >= 60 ? Math.floor(r + 0.1) : Math.ceil(r - 0.1));
    if (fps === this.fpsNow && k === this.stepFrames) return;
    this.fpsNow = fps;
    this.stepFrames = k;
    const loop = this.game.loop as unknown as { fpsLimit: number; _limitRate: number };
    loop.fpsLimit = fps;
    loop._limitRate = (k - 0.5) * this.frameMs;
  }
}

/**
 * Does the first level's one-off work ahead of time, on the home screen: the cart, bag and effect
 * textures. Made as the first level opened, they held that opening (and the hard-level tag swinging
 * in) for a moment on slower phones.
 */
export class WarmScene extends Phaser.Scene {
  constructor() {
    super('warm');
  }

  create() {
    if (texturesStale(this, wantedLooks())) makeTextures(this, wantedLooks());
    makeDecorTextures(this);
    makeBeltTextures(this);
    this.scene.stop();
  }
}
