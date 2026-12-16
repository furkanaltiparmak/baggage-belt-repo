import type { Palette } from '../themes.ts';
import type { BoardSpec } from './board.ts';
import type { Kit, Zone } from './kit.ts';

/** Falling or rising specks in the margins: at most 20 on screen (docs/design/temalar-v3.md). */
export interface Specks {
  /** Texture made by makeDecorTextures (fx-dot, fx-flake, fx-petal, fx-leaf, fx-heart, fx-star). */
  tex: string;
  count: number;
  /** Where they start: [x, y, w, h] boxes, in screen units. */
  zones: [number, number, number, number][];
  vx: [number, number]; vy: [number, number];
  /** Seconds each lives. */
  life: number;
  scale: [number, number]; alpha: [number, number];
  tint?: number[];
  spin?: boolean;
}

export interface V3Theme {
  /** Colour under everything (shows only where the picture does not reach, e.g. while the screen turns). */
  base: number;
  /** Opacity of the service road over the picture. */
  roadAlpha?: number;
  /** 1.2.0 themes: the old belt-area art goes back in where the picture has <!--UPPER-->. */
  kzUpper?: boolean;
  board: BoardSpec;
  /** The picture behind everything (screen units). */
  draw(K: Kit, Z: Zone, pal: Palette): string;
  /** Things in front of the frame but never over cells. */
  over?(K: Kit, Z: Zone, pal: Palette): string;
  specks?(Z: Zone): Specks | null;
}
