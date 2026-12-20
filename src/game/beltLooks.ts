// 1.3.0 belt-and-dock looks (core/cosmetics.ts BELTS): the belt's colours and slats, the covers at its
// ends and the dock bays' frame change together. Nothing is drawn on top of the belt (the bags stay in
// full view), and the neon look uses none of the bag colours (white and lilac).
import type Phaser from 'phaser';
import type { BeltId } from '../core/cosmetics.ts';
import type { Palette } from './board.ts';

export interface BeltLook {
  /** Colours over the board's own (board.ts). */
  pal: Partial<Palette>;
  /** Slat texture key (made by makeBeltTextures) and its tint (white: drawn in colour). */
  slat: string;
  slatTint: number;
  /** Units between slats along the belt. */
  slatGap: number;
  /** Dock bay frame: line colour, dashed or solid, rivets along it, bumpers at its ends, a soft glow. */
  bay: { color: number; dash: boolean; rivets: boolean; bumpers: boolean; glow: boolean; stripe: [number, number] };
  /** Two thin rails along the belt (the rail look). */
  rails: boolean;
  /** Covers at the belt ends: fill and their stripe. */
  hoodStripe: number;
}

export const STANDARD_BELT: BeltLook = {
  pal: {}, slat: 'slat', slatTint: 0x353c55, slatGap: 30,
  bay: { color: 0xffc72c, dash: false, rivets: false, bumpers: false, glow: false, stripe: [0xffc72c, 0x111318] },
  rails: false, hoodStripe: 0xffc72c,
};

export const BELT_LOOKS: Record<BeltId, BeltLook> = {
  'belt-rubber': {
    pal: { beltEdge: 0x07080c, belt: 0x17181f, beltIn: 0x111218, hood: 0x07080c },
    slat: 'slat-chevron', slatTint: 0x2c2e38, slatGap: 26,
    bay: { color: 0xffc72c, dash: true, rivets: false, bumpers: false, glow: false, stripe: [0xffc72c, 0x111318] },
    rails: false, hoodStripe: 0xffc72c,
  },
  'belt-wood': {
    pal: { beltEdge: 0x3e2614, belt: 0x8a5a32, beltIn: 0x7a4e2b, hood: 0x3e2614 },
    slat: 'slat-plank', slatTint: 0xffffff, slatGap: 18,
    bay: { color: 0xc8935a, dash: true, rivets: false, bumpers: false, glow: false, stripe: [0xc8935a, 0x3e2614] },
    rails: false, hoodStripe: 0xc8935a,
  },
  'belt-roller': {
    pal: { beltEdge: 0x2c323c, belt: 0x4a525e, beltIn: 0x3c434e, hood: 0x2c323c },
    slat: 'slat-roller', slatTint: 0xffffff, slatGap: 16,
    bay: { color: 0xd0d6e0, dash: false, rivets: true, bumpers: false, glow: false, stripe: [0xd0d6e0, 0x2c323c] },
    rails: false, hoodStripe: 0xd0d6e0,
  },
  'belt-rail': {
    pal: { beltEdge: 0x1c1612, belt: 0x2e2620, beltIn: 0x2a221c, hood: 0x1c1612 },
    slat: 'slat-tie', slatTint: 0xffffff, slatGap: 20,
    bay: { color: 0xffc72c, dash: false, rivets: false, bumpers: true, glow: false, stripe: [0xffc72c, 0x111318] },
    rails: true, hoodStripe: 0xffc72c,
  },
  'belt-neon': {
    pal: { beltEdge: 0xd9ccff, belt: 0x10101e, beltIn: 0x0c0c18, hood: 0x0c0c18 },
    slat: 'slat', slatTint: 0x3a3560, slatGap: 30,
    bay: { color: 0xeee8ff, dash: false, rivets: false, bumpers: false, glow: true, stripe: [0xeee8ff, 0x3a3560] },
    rails: false, hoodStripe: 0xd9ccff,
  },
};

export const beltLook = (id: BeltId | '') => (id ? BELT_LOOKS[id] : STANDARD_BELT);

/** The looks' slat textures (made once per game, all small). */
export function makeBeltTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('slat-plank')) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  // Rubber: a chevron pointing the way the belt runs (white, tinted).
  g.fillStyle(0xffffff, 1);
  g.fillPoints([{ x: 0, y: 0 }, { x: 17, y: 5 }, { x: 34, y: 0 }, { x: 34, y: 4 }, { x: 17, y: 9 }, { x: 0, y: 4 }], true);
  g.generateTexture('slat-chevron', 34, 9);
  // Wood: a plank with a darker seam.
  g.clear();
  g.fillStyle(0xa8743f, 1).fillRect(0, 0, 50, 14);
  g.fillStyle(0xc08a52, 1).fillRect(0, 1, 50, 5);
  g.fillStyle(0x5e3a1c, 1).fillRect(0, 12, 50, 2);
  g.generateTexture('slat-plank', 50, 14);
  // Roller: a steel cylinder with its highlight.
  g.clear();
  g.fillStyle(0x8c95a3, 1).fillRoundedRect(0, 0, 48, 10, 5);
  g.fillStyle(0xdfe4ec, 1).fillRoundedRect(2, 1.5, 44, 3.4, 1.7);
  g.fillStyle(0x5d6573, 1).fillRect(2, 8, 44, 1.5);
  g.generateTexture('slat-roller', 48, 10);
  // Rail: a wooden tie.
  g.clear();
  g.fillStyle(0x6a4a30, 1).fillRect(0, 0, 54, 8);
  g.fillStyle(0x86603e, 1).fillRect(0, 1, 54, 2.5);
  g.generateTexture('slat-tie', 54, 8);
  g.destroy();
}
