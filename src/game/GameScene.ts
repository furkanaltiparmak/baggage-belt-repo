import Phaser from 'phaser';
import { Sim } from '../core/sim.ts';
import { hint } from '../core/solver.ts';
import { CAP, DIR_DEG, DX, DY, MAX_DOCKS, isDiagonal, type Dir, type LevelDef, type SimEvent } from '../core/types.ts';

const headingOf = (d: Dir) => Phaser.Math.DegToRad(DIR_DEG[d]);
import { sfx } from '../services/audio.ts';
import { haptic } from '../services/haptics.ts';
import { BAG_H, CART_H, COLORS, FONT, SEATS, makeTextures, shade } from './textures.ts';
import { DESTINATIONS, t } from '../ui/i18n.ts';

export const W = 780;
export const H = 1688;

/** Vertical layout, in game units (the canvas is 780 × 1688 and scaled to fit). */
const L = {
  beltCx: 390,
  beltCy: 478,
  beltHalf: 182,
  beltR: 150,
  chuteY: 318,
  dockY: 770,
  dockH: 128,
  roadY: 880,
  garageTop: 918,
  garageBottom: 1500,
  garageMaxW: 720,
};

export interface SceneHooks {
  onWin: () => void;
  onFail: () => void;
  onFlight: (index: number, total: number) => void;
  onProgress: (left: number, total: number) => void;
  onCraneDone: () => void;
  toast: (msg: 'blocked' | 'docksFull' | 'needTwo' | 'lastDock') => void;
  onFirstTap: () => void;
  onLocked: (left: number) => void;
  onCombo: (n: number) => void;
}

interface Mover {
  obj: Phaser.GameObjects.Container;
  pts: Phaser.Math.Vector2[];
  seg: number;
  segPos: number;
  speed: number;
  done: () => void;
}

const REDUCED_MOTION = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Terminal hall per city: deep twilight tones (Night Terminal design system), so the belt and bags glow. */
const HALL_TINTS = [0x1b2a6e, 0x3a2152, 0x2c1f6b, 0x0f3f50, 0x3a2f12, 0x431c33, 0x1d2676, 0x1d3d24];
/** Scene palette: deep indigo ground so the bright suitcases and carts pop. */
const P = {
  apron: 0x2a2f6b, apronTop: 0x343a82, road: 0xffd23f,
  rim: 0x6c7cff, band: 0x22264f, inner: 0xffc93c, core: 0xf1f4ff, slat: 0x363b78,
  chute: 0x6c7cff, chuteIn: 0x3e4bc2,
  dock: 0x5867d6, dockIn: 0x4150b8, dockLocked: 0xa7b1f2, dockLockedIn: 0xc7cdf7,
  garage: 0x232857, cell: 0x30367a, green: 0x2ee86a,
};

export class GameScene extends Phaser.Scene {
  sim!: Sim;
  lvl!: LevelDef;
  hooks!: SceneHooks;
  city = 0;

  private carts = new Map<number, Phaser.GameObjects.Container>();
  private bags = new Map<number, Phaser.GameObjects.Image>();
  private slotOfBag = new Map<number, number>();
  private beltOffset = 0;
  private beltLen = 0;
  private slats!: Phaser.GameObjects.Graphics;
  private dockLayer!: Phaser.GameObjects.Graphics;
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
  private movers: Mover[] = [];
  private cs = 90;
  private gx0 = 0;
  private gy0 = 0;
  private crane = false;
  private idleSince = 0;
  private hintTween: Phaser.Tweens.Tween | null = null;
  private hintCart = -1;
  private hand: Phaser.GameObjects.Image | null = null;
  private boardTitle!: Phaser.GameObjects.Text;
  private boardSub!: Phaser.GameObjects.Text;
  private boardBar!: Phaser.GameObjects.Graphics;
  private chuteText!: Phaser.GameObjects.Text;
  private planeIcon!: Phaser.GameObjects.Image;
  private tapped = false;
  private landed = new Set<number>();
  private visDeparted = 0;
  private trainStart = new Map<number, number>();
  private combo = 0;
  private lastDepartAt = -9999;
  comboBonus = 0;
  /** What the player did in this attempt, for gameplay statistics. */
  stats = { taps: 0, blocked: 0, locked: 0, full: 0, minFree: 0 };
  private danger!: Phaser.GameObjects.Graphics;
  private dangerOn = false;
  private warnedLast = false;
  private ended = false;

  constructor() {
    super('game');
  }

  init(data: { level: LevelDef; hooks: SceneHooks; city: number }) {
    this.lvl = data.level;
    this.hooks = data.hooks;
    this.city = data.city;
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
    this.stats = { taps: 0, blocked: 0, locked: 0, full: 0, minFree: this.lvl.docks };
  }

  preload() {
    if (!this.textures.exists('bag-0')) makeTextures(this);
  }

  create() {
    this.drawBackground();
    this.drawBelt();
    this.drawBoard();
    this.dockLayer = this.add.graphics();
    this.drawDocks(false);
    this.danger = this.add.graphics().setDepth(2).setAlpha(0);
    this.layoutGarage();
    this.drawGarage();
    for (const c of this.lvl.carts) this.makeCart(c.id);
    for (let s = 0; s < this.sim.belt.length; s++) {
      const it = this.sim.belt[s];
      if (it) this.makeBag(it.uid, it.color, s);
    }
    this.sim.takeEvents();
    this.updateChute();
    this.updateBoard();
    this.idleSince = this.time.now;
    this.hooks.onProgress(this.sim.cartsLeft(), this.lvl.carts.length);
    this.input.on('pointerdown', () => (this.idleSince = this.time.now));
    if (this.lvl.id <= 2) this.time.delayedCall(700, () => this.showHand());
    this.cameras.main.fadeIn(250, 255, 255, 255);
  }

  // ---------- Layout helpers ----------

  private beltPoint(u: number): Phaser.Math.Vector2 {
    const { beltCx: cx, beltCy: cy, beltHalf: hl, beltR: r } = L;
    const per = 4 * hl + 2 * Math.PI * r;
    let s = (((u % 1) + 1) % 1) * per;
    if (s < 2 * hl) return new Phaser.Math.Vector2(cx - hl + s, cy - r);
    s -= 2 * hl;
    if (s < Math.PI * r) {
      const a = -Math.PI / 2 + s / r;
      return new Phaser.Math.Vector2(cx + hl + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    s -= Math.PI * r;
    if (s < 2 * hl) return new Phaser.Math.Vector2(cx + hl - s, cy + r);
    s -= 2 * hl;
    const a = Math.PI / 2 + s / r;
    return new Phaser.Math.Vector2(cx - hl + Math.cos(a) * r, cy + Math.sin(a) * r);
  }

  private slotPos(slot: number): Phaser.Math.Vector2 {
    return this.beltPoint(slot / this.lvl.beltCap + this.beltOffset);
  }

  private visibleDocks() {
    return Math.min(MAX_DOCKS, this.sim.dockCount + (this.sim.dockCount < MAX_DOCKS ? 1 : 0));
  }

  private dockW() {
    return Math.min(150, 740 / this.visibleDocks());
  }

  private dockPos(d: number): Phaser.Math.Vector2 {
    const n = this.visibleDocks();
    const w = this.dockW();
    return new Phaser.Math.Vector2(390 + (d - (n - 1) / 2) * w, L.dockY);
  }

  private dockScale() {
    return Math.min(1, (this.dockW() - 18) / 84);
  }

  private layoutGarage() {
    const { cols, rows } = this.lvl;
    const availW = L.garageMaxW - 120;
    const availH = L.garageBottom - L.garageTop - 90;
    this.cs = Math.min(104, availW / cols, availH / rows);
    this.gx0 = 390 - (cols * this.cs) / 2;
    this.gy0 = L.garageTop + 30 + (availH - rows * this.cs) / 2;
  }

  private cellPos(x: number, y: number) {
    return new Phaser.Math.Vector2(this.gx0 + (x + 0.5) * this.cs, this.gy0 + (y + 0.5) * this.cs);
  }

  /** A diagonal cart is drawn a little smaller so its corners stay inside its cell. */
  private cartScale(id = -1) {
    const diag = id >= 0 && isDiagonal(this.lvl.carts[id].dir);
    return ((this.cs * 0.9) / CART_H) * (diag ? 0.8 : 1);
  }

  // ---------- Static drawing ----------

  private drawBackground() {
    const g = this.add.graphics();
    const hall = HALL_TINTS[this.city % HALL_TINTS.length];
    g.fillStyle(hall, 1).fillRect(0, 0, W, L.roadY - 40);
    // soft light from above, then floor tiles
    for (let i = 0; i < 6; i++) g.fillStyle(0xffffff, 0.025).fillEllipse(W / 2, L.beltCy, 900 - i * 120, 700 - i * 90);
    g.lineStyle(2, shade(hall, 0.1), 0.6);
    for (let x = 0; x <= W; x += 78) g.lineBetween(x, 0, x, L.roadY - 40);
    for (let y = 0; y <= L.roadY - 40; y += 78) g.lineBetween(0, y, W, y);
    // apron / garage
    g.fillStyle(P.apron, 1).fillRect(0, L.roadY - 40, W, H - L.roadY + 40);
    g.fillStyle(P.apronTop, 1).fillRect(0, L.roadY - 40, W, 80);
    g.lineStyle(4, P.road, 0.95);
    for (let x = 20; x < W; x += 60) g.lineBetween(x, L.roadY, x + 30, L.roadY);
    g.fillStyle(0x000000, 0.12).fillRect(0, L.roadY - 40, W, 6);
  }

  private drawBelt() {
    const { beltCx: cx, beltCy: cy, beltHalf: hl, beltR: r } = L;
    this.beltLen = 4 * hl + 2 * Math.PI * r;
    const g = this.add.graphics();
    const loop = (rr: number) => {
      g.beginPath();
      g.arc(cx + hl, cy, rr, -Math.PI / 2, Math.PI / 2, false);
      g.arc(cx - hl, cy, rr, Math.PI / 2, (3 * Math.PI) / 2, false);
      g.closePath();
    };
    g.fillStyle(0x000000, 0.12);
    g.fillRoundedRect(cx - hl - r - 58, cy - r - 46, 2 * (hl + r) + 116, 2 * r + 108, r + 50);
    g.fillStyle(P.rim, 1);
    loop(r + 54);
    g.fillPath();
    g.fillStyle(P.band, 1);
    loop(r + 44);
    g.fillPath();
    g.fillStyle(P.inner, 1);
    loop(r - 44);
    g.fillPath();
    g.fillStyle(P.core, 1);
    loop(r - 52);
    g.fillPath();
    this.slats = this.add.graphics();
    // chute
    const c = this.add.graphics();
    c.fillStyle(0x000000, 0.15).fillRoundedRect(cx - 74, L.chuteY - 98, 148, 70, 14);
    c.fillStyle(P.chute, 1).fillRoundedRect(cx - 78, L.chuteY - 104, 156, 70, 14);
    c.fillStyle(P.chuteIn, 1).fillRoundedRect(cx - 60, L.chuteY - 92, 120, 46, 10);
    for (let i = 0; i < 6; i++) {
      c.fillStyle(i % 2 ? 0x1f2937 : 0xfacc15, 1).fillRect(cx - 60 + i * 20, L.chuteY - 46, 20, 8);
    }
    this.chuteText = this.add.text(cx, L.chuteY - 70, '', { fontFamily: FONT, fontSize: '30px', color: '#ffffff', fontStyle: '800' }).setOrigin(0.5);
  }

  private drawBoard() {
    const { beltCx: cx, beltCy: cy } = L;
    const g = this.add.graphics();
    g.fillStyle(0x1e293b, 1).fillRoundedRect(cx - 168, cy - 82, 336, 164, 22);
    g.fillStyle(0x0f172a, 1).fillRoundedRect(cx - 158, cy - 72, 316, 144, 16);
    this.planeIcon = this.add.image(cx - 104, cy - 28, 'plane').setScale(0.6).setTint(0xfacc15);
    this.boardTitle = this.add.text(cx + 30, cy - 30, '', { fontFamily: FONT, fontSize: '34px', color: '#facc15', fontStyle: '800' }).setOrigin(0.5);
    this.boardSub = this.add.text(cx, cy + 14, '', { fontFamily: FONT, fontSize: '24px', color: '#cbd5e1', fontStyle: '700' }).setOrigin(0.5);
    this.boardBar = this.add.graphics();
  }

  destination(i: number) {
    return DESTINATIONS[(this.lvl.id * 3 + i * 7) % DESTINATIONS.length];
  }

  flightCode(i: number) {
    return `BB ${(this.lvl.id * 37 + i * 11) % 900 + 100}`;
  }

  private updateBoard() {
    // Follows what the player sees (bags landed in seats), not the rules, which run ahead.
    const f = this.lvl.flights;
    let idx = 0;
    while (idx < f.length - 1 && this.flightLanded(idx) >= f[idx] - (idx ? f[idx - 1] : 0)) idx++;
    const start = idx === 0 ? 0 : f[idx - 1];
    const p = Math.min(1, this.flightLanded(idx) / (f[idx] - start));
    this.boardTitle.setText(this.flightCode(idx));
    this.boardSub.setText(`→ ${this.destination(idx)}   ${Math.min(idx + 1, f.length)}/${f.length}`);
    const { beltCx: cx, beltCy: cy } = L;
    this.boardBar.clear();
    this.boardBar.fillStyle(0x334155, 1).fillRoundedRect(cx - 130, cy + 40, 260, 16, 8);
    if (p > 0) this.boardBar.fillStyle(P.green, 1).fillRoundedRect(cx - 130, cy + 40, Math.max(16, 260 * p), 16, 8);
  }

  private flightLanded(idx: number) {
    const f = this.lvl.flights;
    const start = idx === 0 ? 0 : f[idx - 1];
    let n = 0;
    for (const u of this.landed) if (u >= start && u < f[idx]) n++;
    return n;
  }

  private updateChute() {
    const n = this.sim.queue.length - this.sim.qi;
    this.chuteText.setText(n > 0 ? `+${n}` : '✓');
  }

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
    for (let d = 0; d < n; d++) {
      const p = this.dockPos(d);
      const locked = d >= this.sim.dockCount;
      const x = p.x - w / 2 + 6, y = p.y - L.dockH / 2, ww = w - 12;
      g.fillStyle(0x000000, 0.12).fillRoundedRect(x + 3, y + 6, ww, L.dockH, 16);
      g.fillStyle(locked ? P.dockLocked : P.dock, 1).fillRoundedRect(x, y, ww, L.dockH, 16);
      g.fillStyle(locked ? P.dockLockedIn : P.dockIn, 1).fillRoundedRect(x + 6, y + 6, ww - 12, L.dockH - 30, 12);
      const stripes = Math.floor((ww - 12) / 16);
      for (let i = 0; i < stripes; i++) {
        g.fillStyle(locked ? (i % 2 ? 0x98a2e8 : 0xe0e4fb) : i % 2 ? 0x1f2937 : 0xffd23f, 1);
        g.fillRect(x + 6 + i * 16, y + L.dockH - 20, 16, 10);
      }
      if (locked) {
        const t = this.add.text(p.x, p.y - 8, '+', { fontFamily: FONT, fontSize: '60px', color: '#5867d6', fontStyle: '900' }).setOrigin(0.5);
        // The free extra dock gently pulses so players notice it can be opened.
        this.tweens.add({ targets: t, scale: 1.18, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        this.dockLabels.push(t);
        const zone = this.add.zone(p.x, p.y, ww, L.dockH).setInteractive();
        zone.on('pointerdown', (p: Phaser.Input.Pointer) => this.onCanvas(p) && this.events.emit('lockedDock'));
        this.dockLabels.push(zone);
      }
      if (animate && d === this.sim.dockCount - 1) {
        const fx = this.add.circle(p.x, p.y, 20, 0xffd23f, 0.9).setDepth(8);
        this.tweens.add({ targets: fx, radius: 90, alpha: 0, duration: 500, onComplete: () => fx.destroy() });
        this.sparkle(p.x, p.y, [0xffd23f, 0xffffff, 0x6c7cff], 14);
      }
    }
  }

  private drawGarage() {
    const g = this.add.graphics();
    const { cols, rows } = this.lvl;
    const cs = this.cs;
    const pad = cs * 0.75;
    g.fillStyle(P.garage, 1).fillRoundedRect(this.gx0 - pad, this.gy0 - pad * 0.6, cols * cs + pad * 2, rows * cs + pad * 1.6, 28);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const p = this.cellPos(x, y);
        g.fillStyle(P.cell, 1).fillRoundedRect(p.x - cs / 2 + 4, p.y - cs / 2 + 4, cs - 8, cs - 8, 12);
      }
    g.lineStyle(3, 0xffffff, 0.12);
    for (let x = 0; x <= cols; x++) g.lineBetween(this.gx0 + x * cs, this.gy0 + 6, this.gx0 + x * cs, this.gy0 + rows * cs - 6);
  }

  // ---------- Objects ----------

  private makeCart(id: number) {
    const def = this.lvl.carts[id];
    const p = this.cellPos(def.x, def.y);
    const hidden = !this.sim.revealed[id];
    const kind = def.role === 2 ? 'trailer' : 'cart';
    const body = this.add.image(0, 0, hidden ? `${kind}-h` : `${kind}-${def.color}`);
    const seats = SEATS.map((s) => this.add.image(s.x, s.y, `bag-${def.color}`).setScale(0.36).setVisible(false));
    const parts: Phaser.GameObjects.GameObject[] = [body, ...seats];
    const q = this.add.container(0, 2, [this.add.image(0, 0, 'qmark-bg'), this.add.text(0, 1, '?', { fontFamily: FONT, fontSize: '28px', color: '#ffffff', fontStyle: '900' }).setOrigin(0.5)]);
    q.setVisible(hidden);
    parts.push(q);
    const lockText = this.add.text(0, 12, String(def.lock), { fontFamily: FONT, fontSize: '26px', color: '#78350f', fontStyle: '900' }).setOrigin(0.5);
    const lockUi = this.add.container(0, 0, [this.add.image(0, 0, 'padlock'), lockText]);
    lockUi.setVisible(def.lock > 0);
    lockUi.setRotation(-headingOf(def.dir));
    parts.push(lockUi);
    const c = this.add.container(p.x, p.y, parts);
    c.setData({ id, body, seats, q, lockUi, lockText, filled: 0 });
    c.setScale(this.cartScale(id));
    c.setRotation(headingOf(def.dir));
    q.setRotation(-headingOf(def.dir));
    c.setSize(84, 96);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', (p: Phaser.Input.Pointer) => this.onCanvas(p) && this.tapCart(id));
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
      g.fillStyle(0xfacc15, 0.9).fillRoundedRect(x0, y0, w, h, 14);
      g.fillStyle(P.cell, 1).fillRoundedRect(x0 + 5, y0 + 5, w - 10, h - 10, 11);
      g.lineStyle(cs * 0.09, 0x1f2430, 1).lineBetween(a.x, a.y, b.x, b.y);
      c.setDepth(1);
      c.setData('plate', g);
    }
    if (def.role === 2) c.setDepth(1);
  }

  private makeBag(uid: number, color: number, slot: number) {
    const p = this.slotPos(slot);
    const b = this.add.image(p.x, p.y, `bag-${color}`).setScale(0.95);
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
    if (this.sim.status === 'play') this.stats.minFree = Math.min(this.stats.minFree, this.sim.freeDocks());
  }

  private tapCart(id: number) {
    if (this.ended || this.sim.status !== 'play' || !this.sim.inGarage[id]) return;
    this.clearHint();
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
      if (ui) this.tweens.add({ targets: ui, angle: { from: -18, to: 18 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => ui.setAngle(0) });
      this.stats.locked++;
      this.hooks.onLocked(Math.max(1, lead.lock - this.sim.departed));
      return;
    }
    if (!this.sim.isOpen(id)) {
      sfx.blocked();
      haptic.error();
      this.shakeCart(id);
      const blocker = this.sim.blockerOf(id);
      const bc = this.carts.get(blocker);
      if (bc) {
        const body = bc.getData('body') as Phaser.GameObjects.Image;
        body.setTint(0xff9a9a);
        this.time.delayedCall(260, () => body.clearTint());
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
    this.tweens.add({ targets: body, scaleX: 1.14, scaleY: 0.86, duration: 70, yoyo: true, ease: 'Quad.out', onComplete: () => body.setScale(1) });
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

  /** Nudge a cart (and its train partner) along its arrow, as a "can't go" cue. */
  private shakeCart(id: number) {
    const def = this.lvl.carts[id];
    const ids = def.role ? [id, def.link] : [id];
    for (const cid of ids) {
      const c = this.carts.get(cid);
      if (!c) continue;
      const dir = this.lvl.carts[cid].dir;
      const bx = c.x, by = c.y;
      this.tweens.add({
        targets: c, x: bx + DX[dir] * 8, y: by + DY[dir] * 8, duration: 70, yoyo: true, repeat: 1,
        onComplete: () => c.setPosition(bx, by),
      });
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

  /** Continue after a fail (extra dock if that helps, else belt sorter). */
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
          (c.getData('lockUi') as Phaser.GameObjects.Container).setVisible(false);
          (c.getData('plate') as Phaser.GameObjects.Graphics | undefined)?.destroy();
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
              this.movers.push({ obj: c, pts, seg: 1, segPos: 0, speed, done: () => this.parkAt(c, e.dock) });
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
          if (cartId !== null) this.at(start, () => this.flyBagToCart(e.uid, cartId, e.seat));
          break;
        }
        case 'depart': {
          const start = this.dockBoardEnd[e.dock] + 140;
          this.dockFreeAt[e.dock] = start + 300;
          this.bump(start + 600);
          this.at(start, () => this.departCart(e.cartId, e.dock));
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
  }

  private exitPath(id: number, target: Phaser.Math.Vector2): Phaser.Math.Vector2[] {
    const own = this.lvl.carts[id];
    // A trailer drives to where its tug stood, then follows the tug's route.
    const def = own.role === 2 ? this.lvl.carts[own.link] : own;
    const cs = this.cs;
    const p = this.cellPos(def.x, def.y);
    const pts = own.role === 2 ? [this.cellPos(own.x, own.y), p.clone()] : [p.clone()];
    const left = this.gx0 - cs * 0.42;
    const right = this.gx0 + this.lvl.cols * cs + cs * 0.42;
    const bottom = this.gy0 + this.lvl.rows * cs + cs * 0.42;
    const road = L.roadY;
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
    c.setPosition(p.x, p.y).setRotation(0).setScale(this.dockScale());
    (c.getData('q') as Phaser.GameObjects.Container).setRotation(0);
    this.tweens.add({ targets: c, y: p.y + 6, duration: 90, yoyo: true });
  }

  private revealCart(id: number) {
    const c = this.carts.get(id);
    if (!c) return;
    const def = this.lvl.carts[id];
    (c.getData('body') as Phaser.GameObjects.Image).setTexture(`${def.role === 2 ? 'trailer' : 'cart'}-${def.color}`);
    (c.getData('q') as Phaser.GameObjects.Container).setVisible(false);
    const s = c.scale;
    this.tweens.add({ targets: c, scale: s * 1.18, duration: 120, yoyo: true, ease: 'Quad.out' });
  }

  private flyBagToCart(uid: number, cartId: number, seat: number) {
    const b = this.bags.get(uid);
    if (!b || !this.carts.has(cartId)) return;
    this.slotOfBag.delete(uid);
    const c = this.carts.get(cartId)!;
    const from = new Phaser.Math.Vector2(b.x, b.y);
    const ctrl = new Phaser.Math.Vector2((from.x + c.x) / 2, Math.min(from.y, c.y) - 120);
    const seatScale = c.scale;
    b.setDepth(20);
    const curve = new Phaser.Curves.QuadraticBezier(from, ctrl, new Phaser.Math.Vector2(c.x, c.y));
    const state = { t: 0 };
    this.tweens.add({
      targets: state, t: 1, duration: 340, ease: 'Sine.in',
      onUpdate: () => {
        const target = new Phaser.Math.Vector2(c.x + SEATS[seat].x * seatScale, c.y + SEATS[seat].y * seatScale);
        curve.p2.copy(target);
        const pt = curve.getPoint(state.t);
        b.setPosition(pt.x, pt.y);
        b.setScale(0.95 - state.t * (0.95 - 0.36 * seatScale));
      },
      onComplete: () => {
        b.destroy();
        this.bags.delete(uid);
        this.landed.add(uid);
        const seats = c.getData('seats') as Phaser.GameObjects.Image[];
        seats[seat].setVisible(true).setScale(0.5);
        this.tweens.add({ targets: seats[seat], scale: 0.36, duration: 160, ease: 'Back.out' });
        this.tweens.add({ targets: c, scaleY: c.scale * 0.9, duration: 70, yoyo: true });
        sfx.board(seat);
        if (seat === CAP - 1) sfx.full();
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
    const target = new Phaser.Math.Vector2(L.beltCx - 104, L.beltCy - 28);
    const color = COLORS[this.lvl.carts[cartId].color];
    this.sparkle(c.x, c.y, [color, shade(color, 0.5), 0xffffff], 16);
    this.tweens.add({ targets: c, y: c.y - 30, duration: 120, ease: 'Quad.out' });
    this.tweens.add({
      targets: c, x: target.x, y: target.y, scale: c.scale * 0.35, alpha: 0, delay: 120, duration: 480, ease: 'Quad.in',
      onComplete: () => {
        c.destroy();
        this.carts.delete(cartId);
        this.tweens.add({ targets: this.planeIcon, scale: 0.7, duration: 90, yoyo: true });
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

  private comboPopup(n: number) {
    const label = this.add
      .text(L.beltCx, L.beltCy - 120, t('combo', { n }), { fontFamily: FONT, fontSize: `${40 + Math.min(n, 6) * 4}px`, color: '#ffffff', fontStyle: '900', stroke: '#f97316', strokeThickness: 10 })
      .setOrigin(0.5)
      .setDepth(70)
      .setScale(0.4);
    this.tweens.add({ targets: label, scale: 1, duration: 220, ease: 'Back.out' });
    this.tweens.add({ targets: label, y: label.y - 60, alpha: 0, delay: 500, duration: 450, onComplete: () => label.destroy() });
    sfx.combo(n);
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
      g.fillStyle(0xef4444, 1).fillRoundedRect(390 - (n * w) / 2, L.dockY - L.dockH / 2 - 10, n * w, L.dockH + 20, 22);
      g.setAlpha(0);
      this.tweens.add({ targets: g, alpha: 0.22, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      if (!this.warnedLast) {
        this.warnedLast = true;
        this.hooks.toast('lastDock');
      }
    } else g.setAlpha(0);
  }

  private dropBag(uid: number, color: number, slot: number) {
    const from = new Phaser.Math.Vector2(L.beltCx, L.chuteY - 50);
    const b = this.add.image(from.x, from.y, `bag-${color}`).setScale(0.4).setDepth(6);
    this.bags.set(uid, b);
    const state = { t: 0 };
    this.tweens.add({
      targets: state, t: 1, duration: 300, ease: 'Quad.in',
      onUpdate: () => {
        const p = this.slotPos(slot);
        b.setPosition(Phaser.Math.Linear(from.x, p.x, state.t), Phaser.Math.Linear(from.y, p.y, state.t) - Math.sin(state.t * Math.PI) * 40);
        b.setScale(0.4 + 0.55 * state.t);
      },
      onComplete: () => {
        this.slotOfBag.set(uid, slot);
        b.setDepth(5);
        this.tweens.add({ targets: b, scaleX: 1.08, scaleY: 0.84, duration: 80, yoyo: true, ease: 'Quad.out' });
        sfx.drop();
      },
    });
    this.updateChute();
  }

  private swapBag(fromUid: number, toUid: number, slot: number) {
    const old = this.bags.get(fromUid);
    if (old) {
      this.slotOfBag.delete(fromUid);
      this.bags.delete(fromUid);
      this.tweens.add({ targets: old, x: L.beltCx, y: L.chuteY - 50, scale: 0.3, alpha: 0, duration: 300, ease: 'Quad.in', onComplete: () => old.destroy() });
    }
    const it = this.sim.belt[slot];
    const color = it && it.uid === toUid ? it.color : this.lvl.queue[toUid];
    this.time.delayedCall(120, () => this.dropBag(toUid, color, slot));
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
      if (c) this.tweens.add({ targets: c, angle: { from: -4, to: 4 }, duration: 60, yoyo: true, repeat: 3, onComplete: () => c.setAngle(0) });
    }
  }

  private flightGone(index: number) {
    sfx.plane();
    this.updateBoard();
    this.hooks.onFlight(index, this.lvl.flights.length);
    // One stamp at a time: a flight that leaves while the last stamp is still up only updates the board.
    if (this.stampUp) return;
    this.stampUp = true;
    this.time.delayedCall(1450, () => (this.stampUp = false));
    // Stamp: a rounded badge with a light rim, so the word reads on any background.
    const label = this.add.text(0, 2, t('departed'), { fontFamily: FONT, fontSize: '40px', color: '#ffffff', fontStyle: '900' }).setOrigin(0.5);
    label.setShadow(0, 3, 'rgba(0,60,30,0.45)', 0, false, true);
    const bw = label.width + 64, bh = 78;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.28).fillRoundedRect(-bw / 2 + 4, -bh / 2 + 8, bw, bh, 39);
    bg.fillStyle(0xffffff, 1).fillRoundedRect(-bw / 2 - 5, -bh / 2 - 5, bw + 10, bh + 10, 44);
    bg.fillStyle(0x14b85c, 1).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 39);
    bg.fillStyle(0x3fe88a, 1).fillRoundedRect(-bw / 2, -bh / 2, bw, bh * 0.55, { tl: 39, tr: 39, bl: 0, br: 0 });
    bg.fillStyle(0xffffff, 0.22).fillRoundedRect(-bw / 2 + 14, -bh / 2 + 8, bw - 28, 12, 6);
    const stamp = this.add.container(L.beltCx, L.beltCy - 4, [bg, label]).setDepth(40).setAngle(-8).setScale(1.8).setAlpha(0);
    this.tweens.add({ targets: stamp, scale: 1, alpha: 1, duration: 260, ease: 'Back.out' });
    this.sparkle(L.beltCx, L.beltCy, [0x3fe88a, 0xffffff, 0xffd23f], 12);
    this.tweens.add({ targets: [this.boardTitle, this.boardSub], alpha: 0, duration: 150 });
    this.tweens.add({ targets: stamp, alpha: 0, delay: 1100, duration: 300, onComplete: () => stamp.destroy() });
    this.tweens.add({ targets: [this.boardTitle, this.boardSub], alpha: 1, delay: 1300, duration: 250 });
    const plane = this.add.image(-120, L.beltCy - 200, 'plane').setDepth(50).setScale(1.2);
    this.tweens.add({ targets: plane, x: W + 160, y: L.beltCy - 330, duration: 1500, ease: 'Sine.in', onComplete: () => plane.destroy() });
  }

  private celebrate() {
    sfx.win();
    haptic.success();
    const emitter = this.add.particles(0, 0, 'confetti', {
      x: { min: 0, max: W },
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

  // ---------- Frame update ----------

  update(_t: number, dtMs: number) {
    const dt = Math.min(dtMs, 50) / 1000;
    this.beltOffset = (this.beltOffset + (dt * 70) / this.beltLen) % 1;
    for (const [uid, slot] of this.slotOfBag) {
      const b = this.bags.get(uid);
      if (b) {
        const p = this.slotPos(slot);
        b.setPosition(p.x, p.y);
      }
    }
    // belt slats
    const g = this.slats;
    g.clear();
    g.lineStyle(3, P.slat, 1);
    const n = 44;
    for (let i = 0; i < n; i++) {
      const u = i / n + this.beltOffset;
      const p = this.beltPoint(u);
      const q = this.beltPoint(u + 0.002);
      const nx = -(q.y - p.y), ny = q.x - p.x;
      const len = Math.hypot(nx, ny) || 1;
      g.lineBetween(p.x - (nx / len) * 40, p.y - (ny / len) * 40, p.x + (nx / len) * 40, p.y + (ny / len) * 40);
    }
    // movers
    for (let i = this.movers.length - 1; i >= 0; i--) {
      const m = this.movers[i];
      let adv = m.speed * dt;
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
      if (m.seg >= m.pts.length) {
        this.movers.splice(i, 1);
        m.done();
      }
    }
    // gentle hint after a long pause
    if (!this.ended && !this.crane && !this.hintTween && !this.hand && this.time.now - this.idleSince > 9000 && this.sim.status === 'play') {
      const id = hint(this.sim);
      const c = this.carts.get(id);
      if (c) {
        this.hintCart = id;
        this.hintTween = this.tweens.add({ targets: c, scale: this.cartScale(this.hintCart) * 1.12, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
    }
  }
}

export const BAG_HEIGHT = BAG_H;
