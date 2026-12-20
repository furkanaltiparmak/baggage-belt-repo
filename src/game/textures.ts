import Phaser from 'phaser';

import { COLORS, DARK, symbolsOn } from './palette.ts';
import { BAG_H, BAG_W, CART_H, CART_W, drawBag, drawCover, drawVehicle, LONG_H, LONG_W, VEHICLE_KINDS, type Pen } from './art.ts';
import type { BagId, CarId } from '../core/cosmetics.ts';

export { COLORS, DARK };
export { shade, symbol, symFill, BAG_W, BAG_H, CART_W, CART_H, LONG_W, LONG_H, SEATS, SEATS_MINI, SEATS_VAN, SEATS_LONG, SEATS_TRAILER, type Seat } from './art.ts';
export const FONT = '"Barlow Condensed", "Arial Narrow", system-ui, -apple-system, sans-serif';
/** Bags on the belt are drawn at this scale (53 game units). */
export const BAG_SCALE = 0.66;

const V = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

/** The looks the vehicle and bag textures are drawn in (core/cosmetics.ts; '' = standard). */
export interface TexLooks { car: CarId | ''; bag: BagId | '' }
/** The looks the player wears, set at start-up (main.ts): the warm-up scene draws those first. */
let wanted: TexLooks = { car: '', bag: '' };
export const wantLooks = (l: TexLooks) => (wanted = { car: l.car, bag: l.bag });
export const wantedLooks = () => wanted;
/** What the textures now in the cache were drawn with (they are drawn again when it changes). */
let madeWith: string | null = null;
const keyOf = (looks: TexLooks) => `${symbolsOn() ? 1 : 0}|${looks.car}|${looks.bag}`;
/**
 * True when the bag and vehicle textures need drawing: the first time, or when colour-blind mode or the
 * looks changed since. Each look's set is drawn once when it is put on (about 50 small textures), never
 * per level; a level with the same looks reuses them.
 */
export const texturesStale = (scene: Phaser.Scene, looks: TexLooks) => !scene.textures.exists('bag-0') || madeWith !== keyOf(looks);

export function makeTextures(scene: Phaser.Scene, looks: TexLooks = { car: '', bag: '' }) {
  const syms = symbolsOn();
  madeWith = keyOf(looks);
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const pen = g as unknown as Pen;
  /** generateTexture draws over a texture that already exists: drop the old one first. */
  const gen = (key: string, w: number, h: number) => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    g.generateTexture(key, w, h);
  };

  // ---- Suitcases (art.ts drawBag).
  COLORS.forEach((_, i) => {
    g.clear();
    drawBag(pen, i, looks.bag, syms);
    gen(`bag-${i}`, BAG_W, BAG_H);
  });

  // ---- Vehicles (art.ts drawVehicle): each kind in the 8 colours and grey ("?"), and its tarp.
  for (const kind of VEHICLE_KINDS) {
    const [w, h] = kind === 'long' ? [LONG_W, LONG_H] : [CART_W, CART_H];
    COLORS.forEach((_, i) => {
      g.clear();
      drawVehicle(pen, kind, i, looks.car, syms);
      gen(`${kind}-${i}`, w, h);
    });
    g.clear();
    drawVehicle(pen, kind, null, looks.car, syms);
    gen(`${kind}-h`, w, h);
    g.clear();
    drawCover(pen, kind);
    gen(`cover-${kind}`, w, h);
  }

  // ---- Soft halo under a cart that can drive out right now (white, tinted by the scene).
  g.clear();
  for (let i = 0; i < 10; i++) {
    g.fillStyle(0xffffff, 0.05 + i * 0.012);
    g.fillRoundedRect(i * 4, i * 4, 128 - i * 8, 128 - i * 8, 40 - i * 2.5);
  }
  gen('halo', 128, 128);

  // ---- Headlight beam: a soft cone in front of a vehicle, so its heading reads at a glance.
  // Drawn pointing up (towards y = 0), the near edge at the bottom; brighter close to the lamps.
  g.clear();
  const BW = 120, BH = 46;
  for (let i = 0; i < 8; i++) {
    const t0 = i / 8;
    const yTop = BH * (1 - (i + 1) / 8), yBot = BH * (1 - t0);
    const half = (y: number) => 34 + (26 * (BH - y)) / BH;
    g.fillStyle(0xfff3c4, 0.42 * (1 - t0) ** 1.4);
    g.fillPoints([V(BW / 2 - half(yBot), yBot), V(BW / 2 + half(yBot), yBot), V(BW / 2 + half(yTop), yTop), V(BW / 2 - half(yTop), yTop)], true);
  }
  gen('beam', BW, BH);

  // ---- One belt slat: white, tinted with the theme colour; moved along the belt every frame.
  g.clear();
  g.fillStyle(0xffffff, 1).fillRoundedRect(0, 0, 34, 3, 1.5);
  gen('slat', 34, 3);

  // ---- A filled seat: a little bag seen from above, light grey so the bag colour's tint keeps a
  // lighter top and a darker bottom edge.
  g.clear();
  g.fillStyle(0x8c8c8c, 1).fillRoundedRect(0, 0, 64, 32, 9);
  g.fillStyle(0xe8e8e8, 1).fillRoundedRect(1.5, 1, 61, 26, 8);
  g.fillStyle(0xffffff, 1).fillRoundedRect(6, 3.5, 52, 7, 3.5);
  gen('slot', 64, 32);

  // ---- Customs padlock
  g.clear();
  g.lineStyle(7, 0x283142, 1).strokeRoundedRect(13, 4, 26, 30, 12);
  g.fillStyle(0xffc72c, 1).fillRoundedRect(4, 22, 44, 34, 9);
  g.fillStyle(0xb88a00, 1).fillRoundedRect(4, 46, 44, 10, { tl: 0, tr: 0, bl: 9, br: 9 });
  g.lineStyle(3, 0x111318, 1).strokeRoundedRect(4, 22, 44, 34, 9);
  gen('padlock', 52, 60);

  // ---- Mystery mark
  g.clear();
  g.fillStyle(0xf4f1e8, 1).fillCircle(20, 20, 18);
  g.fillStyle(0x283142, 1).fillCircle(20, 20, 14);
  gen('qmark-bg', 40, 40);

  // ---- Particles
  g.clear();
  g.fillStyle(0xffffff, 1).fillRect(0, 0, 12, 7);
  gen('confetti', 12, 7);
  g.clear();
  g.fillStyle(0xffffff, 1).fillCircle(8, 8, 8);
  gen('dot', 16, 16);

  // ---- Plane (side view, pointing right) for a flight leaving
  g.clear();
  g.fillStyle(0xf4f1e8, 1);
  g.fillRoundedRect(6, 22, 104, 22, 11);
  g.fillTriangle(108, 33, 126, 33, 110, 24);
  g.fillTriangle(110, 44, 126, 33, 108, 33);
  g.fillStyle(0xc3cad6, 1);
  g.fillTriangle(40, 30, 78, 30, 50, 4);
  g.fillTriangle(40, 38, 78, 38, 52, 64);
  g.fillTriangle(6, 30, 24, 30, 6, 10);
  g.fillStyle(0x283142, 1);
  for (let n = 0; n < 6; n++) g.fillCircle(30 + n * 12, 30, 3);
  gen('plane', 128, 68);

  // ---- Pointer hand
  g.clear();
  g.fillStyle(0x000000, 0.2).fillRoundedRect(22, 30, 34, 44, 14);
  g.fillStyle(0xf4f1e8, 1);
  g.fillRoundedRect(26, 2, 16, 46, 8);
  g.fillRoundedRect(18, 30, 44, 40, 16);
  g.lineStyle(3, 0x111318, 1);
  g.strokeRoundedRect(26, 2, 16, 46, 8);
  g.strokeRoundedRect(18, 30, 44, 40, 16);
  g.fillStyle(0xf4f1e8, 1).fillRect(28, 30, 12, 6);
  gen('hand', 66, 76);

  g.destroy();
}
