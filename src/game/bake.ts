import Phaser from 'phaser';

/**
 * Static drawings as pictures. Under WebGL Phaser rebuilds a Graphics object's shapes on every frame
 * (each arc becomes ~100 points, each fill is triangulated again), which was most of a frame's work
 * on a big level. A drawing that does not change is drawn once into a texture here (with the canvas
 * renderer, as Graphics.generateTexture does) and shown as an Image in the same place: same depth,
 * same place in the display list or container, same position, angle, scale, alpha and visibility,
 * with its origin where the Graphics' own (0, 0) was, so tweens on angle or scale turn it the same way.
 */

const C = { ARC: 0, BEGIN_PATH: 1, CLOSE_PATH: 2, FILL_RECT: 3, LINE_TO: 4, MOVE_TO: 5, LINE_STYLE: 6, FILL_STYLE: 7, FILL_PATH: 8, STROKE_PATH: 9, FILL_TRIANGLE: 10, STROKE_TRIANGLE: 11 } as const;

export interface Box { x: number; y: number; w: number; h: number }

/**
 * What a Graphics object covers, in its own coordinates, from its commands, with room for half the
 * widest line and the edge smoothing. null when it uses something this does not follow (transforms,
 * gradients, textures): such a drawing stays a Graphics.
 */
export function graphicsBounds(g: Phaser.GameObjects.Graphics): Box | null {
  const b = g.commandBuffer as number[];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  let line = 0;
  const add = (x: number, y: number, r = 0) => {
    x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r);
    x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r);
  };
  for (let i = 0; i < b.length;) {
    switch (b[i]) {
      case C.ARC: add(b[i + 1], b[i + 2], b[i + 3]); i += 8; break;
      case C.BEGIN_PATH: case C.CLOSE_PATH: case C.FILL_PATH: case C.STROKE_PATH: i += 1; break;
      case C.FILL_RECT: add(b[i + 1], b[i + 2]); add(b[i + 1] + b[i + 3], b[i + 2] + b[i + 4]); i += 5; break;
      case C.LINE_TO: case C.MOVE_TO: add(b[i + 1], b[i + 2]); i += 3; break;
      case C.LINE_STYLE: line = Math.max(line, b[i + 1]); i += 4; break;
      case C.FILL_STYLE: i += 3; break;
      case C.FILL_TRIANGLE: case C.STROKE_TRIANGLE: add(b[i + 1], b[i + 2]); add(b[i + 3], b[i + 4]); add(b[i + 5], b[i + 6]); i += 7; break;
      default: return null;
    }
  }
  if (x0 === Infinity) return null;
  const m = line / 2 + 2;
  x0 = Math.floor(x0 - m); y0 = Math.floor(y0 - m);
  return { x: x0, y: y0, w: Math.ceil(x1 + m) - x0, h: Math.ceil(y1 + m) - y0 };
}

let serial = 0;

/** Development only: `window.__noBake = true` before a level starts draws it the old way, to compare. */
const bakingOff = () => import.meta.env.DEV && !!(window as unknown as { __noBake?: boolean }).__noBake;

/** A drawing on the scene itself only shows inside what the camera sees: no texture beyond it (a 900 px light ray). */
function clip(g: Phaser.GameObjects.Graphics, box: Box | null): Box | null {
  if (!box || g.parentContainer || g.x || g.y || g.rotation || g.scaleX !== 1 || g.scaleY !== 1) return box;
  const cam = g.scene.cameras.main;
  const { width, height } = g.scene.sys.scale;
  const z = cam.zoom || 1;
  const x0 = Math.max(cam.scrollX, box.x), y0 = Math.max(cam.scrollY, box.y);
  const x1 = Math.min(cam.scrollX + width / z, box.x + box.w), y1 = Math.min(cam.scrollY + height / z, box.y + box.h);
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

/** Draws `g`'s commands, unmoved and unturned, into a new canvas texture covering `box`. Returns its key. */
function drawToTexture(scene: Phaser.Scene, g: Phaser.GameObjects.Graphics, box: Box, key: string): string {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, box.w, box.h)!;
  const cam = (Phaser.GameObjects.Graphics as unknown as { TargetCamera: Phaser.Cameras.Scene2D.BaseCamera }).TargetCamera;
  const keep = { x: g.x, y: g.y, rotation: g.rotation, scaleX: g.scaleX, scaleY: g.scaleY, alpha: g.alpha, visible: g.visible };
  g.setPosition(0, 0).setRotation(0).setScale(1).setAlpha(1).setVisible(true);
  cam.setScene(scene);
  cam.setViewport(0, 0, box.w, box.h);
  cam.scrollX = box.x;
  cam.scrollY = box.y;
  (g as unknown as { renderCanvas: (...a: unknown[]) => void }).renderCanvas(scene.sys.game.renderer, g, cam, null, tex.getContext(), false);
  tex.refresh();
  g.setPosition(keep.x, keep.y).setRotation(keep.rotation).setScale(keep.scaleX, keep.scaleY).setAlpha(keep.alpha).setVisible(keep.visible);
  return key;
}

/**
 * Replaces a finished, unchanging Graphics with an Image of it and destroys the Graphics. Returns the
 * Image, or the Graphics itself when it cannot be pictured (nothing drawn, or commands not followed).
 * Call it after the drawing is complete and before any tween targets the Graphics.
 */
export function bake(scene: Phaser.Scene, g: Phaser.GameObjects.Graphics): Phaser.GameObjects.Image | Phaser.GameObjects.Graphics {
  if (bakingOff()) return g;
  const box = clip(g, graphicsBounds(g));
  if (!box || box.w <= 0 || box.h <= 0) return g;
  const key = drawToTexture(scene, g, box, `baked-${++serial}`);
  const img = scene.make.image({ x: g.x, y: g.y, key }, false);
  img.setOrigin(-box.x / box.w, -box.y / box.h);
  img.setRotation(g.rotation).setScale(g.scaleX, g.scaleY).setAlpha(g.alpha).setVisible(g.visible).setScrollFactor(g.scrollFactorX, g.scrollFactorY);
  const parent = g.parentContainer;
  if (parent) {
    parent.replace(g as unknown as Phaser.GameObjects.GameObject, img, true);
  } else {
    const list = scene.children;
    const at = list.getIndex(g);
    list.add(img);
    if (at >= 0) list.moveTo(img, at);
    img.setDepth(g.depth);
    g.destroy();
  }
  // The texture goes with the picture (the next level makes its own).
  img.once(Phaser.GameObjects.Events.DESTROY, () => scene.textures.exists(key) && scene.textures.remove(key));
  return img;
}

/**
 * For a drawing that is redrawn now and then (the dock bays): the Graphics stays as the place to draw
 * into, hidden, and `show` keeps one Image of its latest drawing in its place. Call `refresh` after
 * each redraw.
 */
export class BakedLayer {
  private img: Phaser.GameObjects.Image | null = null;
  private readonly key = `baked-layer-${++serial}`;
  constructor(private scene: Phaser.Scene, private g: Phaser.GameObjects.Graphics) {}

  refresh() {
    const { scene, g } = this;
    const box = bakingOff() ? null : clip(g, graphicsBounds(g));
    if (!box || box.w <= 0 || box.h <= 0) {
      // Nothing (or nothing followable) drawn: show the Graphics itself.
      this.img?.setVisible(false);
      g.setVisible(true);
      return;
    }
    // A fresh texture each time: an Image keeps a texture's first size.
    const key = `${this.key}-${++serial}`;
    drawToTexture(scene, g, box, key);
    const old = this.img;
    const img = scene.add.image(g.x, g.y, key).setOrigin(-box.x / box.w, -box.y / box.h);
    const list = scene.children;
    list.moveTo(img, list.getIndex(g));
    img.setDepth(g.depth);
    g.setVisible(false);
    if (old) {
      const oldKey = old.texture.key;
      old.destroy();
      if (scene.textures.exists(oldKey)) scene.textures.remove(oldKey);
    }
    this.img = img;
    img.once(Phaser.GameObjects.Events.DESTROY, () => scene.textures.exists(key) && scene.textures.remove(key));
  }
}
