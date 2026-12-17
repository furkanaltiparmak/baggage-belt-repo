// Board-shaped themes (v3, docs/design/temalar-v3.md) in the game scene. For this screen and this board the
// theme's SVG (v3/svg.ts) becomes three textures while the level loads: the wallpaper (whole screen: safe
// areas, notch and the booster bar included), the board, and one atlas holding the moving pieces. A retry
// of the same level reuses them. Old theme pieces that do not cover the board stay (belt caps, dock
// ornaments, road verges, falling snow, the booster bar's CSS ornaments); the rest is removed (v3Prune).
import Phaser from 'phaser';
import type { Palette, ThemeId } from '../themes.ts';
import { addPieces, playPieces, type PieceTex } from './motion.ts';
import { v3Picture, v3Spec, type KzArt } from './svg.ts';
import type { Zone } from './zone.ts';

export type { Zone } from './zone.ts';
export { isV3, V3_THEMES } from './svg.ts';

interface Built { key: string; L: number; W: number; H: number; box: [number, number, number, number]; base: number; pieces: PieceTex[]; atlas: { w: number; h: number; frames: [number, number, number, number][] } | null }
const built = new WeakMap<Phaser.Scene, Built>();

const uri = (svg: string) => `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** Boxes of the moving pieces in screen units, measured by the browser (with room for strokes and blur). */
function measure(defs: string, markups: string[]): [number, number, number, number][] {
  const NS = 'http://www.w3.org/2000/svg';
  const host = document.createElementNS(NS, 'svg');
  host.setAttribute('style', 'position:absolute;left:-99999px;top:0;width:10px;height:10px;visibility:hidden');
  host.innerHTML = `<defs>${defs}</defs>` + markups.map((m) => `<g>${m}</g>`).join('');
  document.body.appendChild(host);
  const out = markups.map((m, i) => {
    const b = (host.children[i + 1] as SVGGraphicsElement).getBBox();
    const sw = Math.max(0, ...[...m.matchAll(/stroke-width="([\d.]+)"/g)].map((x) => Number(x[1])));
    const pad = Math.ceil(3 + sw / 2 + (/filter=/.test(m) ? 18 : 0));
    return [Math.floor(b.x - pad), Math.floor(b.y - pad), Math.ceil(b.width + pad * 2), Math.ceil(b.height + pad * 2)] as [number, number, number, number];
  });
  host.remove();
  return out;
}

/** Shelf packing: where each box goes in the atlas. */
function pack(sizes: [number, number][]) {
  const order = sizes.map((_, i) => i).sort((a, b) => sizes[b][1] - sizes[a][1]);
  const maxW = Math.max(1024, ...sizes.map((s) => s[0] + 2));
  const at: [number, number][] = [];
  let x = 0, y = 0, row = 0;
  for (const i of order) {
    const [w, h] = sizes[i];
    if (x + w + 2 > maxW) { x = 0; y += row + 2; row = 0; }
    at[i] = [x, y];
    x += w + 2;
    row = Math.max(row, h);
  }
  return { at, w: maxW, h: y + row };
}

/** Queues the pictures on the scene's loader; call from preload once the layout is known. */
export function v3Preload(s: Phaser.Scene, theme: ThemeId, Z: Zone, pal: Palette) {
  const spec = v3Spec(theme);
  const jsonKey = `kz-art-${theme}`;
  const go = () => {
    const pic = v3Picture(theme, Z, pal, spec.kzUpper ? (s.cache.json.get(jsonKey) as KzArt) : undefined);
    const key = `v3-${theme}-${hash(pic.wall + pic.board + pic.pieces.map((p) => p.markup).join(''))}`;
    let atlas: Built['atlas'] = null, pieces: PieceTex[] = [];
    if (pic.pieces.length) {
      const boxes = measure(pic.defs, pic.pieces.map((p) => p.markup));
      const pk = pack(boxes.map((b) => [b[2], b[3]]));
      const inner = pic.pieces.map((p, i) => `<g transform="translate(${pk.at[i][0] - boxes[i][0]} ${pk.at[i][1] - boxes[i][1]})">${p.markup}</g>`).join('');
      atlas = { w: pk.w, h: pk.h, frames: boxes.map((b, i) => [pk.at[i][0], pk.at[i][1], b[2], b[3]]) };
      pieces = pic.pieces.map((p, i) => ({ layer: p.layer, anims: p.anims, box: boxes[i], frame: String(i) }));
      if (!s.textures.exists(`${key}-a`)) s.load.svg(`${key}-a`, uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${pk.w}" height="${pk.h}" viewBox="0 0 ${pk.w} ${pk.h}"><defs>${pic.defs}</defs>${inner}</svg>`));
    }
    // Only this level's pictures stay in memory (a full-screen one is several MB).
    const keep = new Set([key, `${key}-b`, `${key}-a`]);
    for (const k of s.textures.getTextureKeys()) if (k.startsWith('v3-') && !keep.has(k)) s.textures.remove(k);
    if (!s.textures.exists(key)) s.load.svg(key, uri(pic.wall));
    if (!s.textures.exists(`${key}-b`)) s.load.svg(`${key}-b`, uri(pic.board));
    built.set(s, { key, L: pic.L, W: pic.W, H: pic.H, box: pic.box, base: pic.base, pieces, atlas });
  };
  if (spec.kzUpper && !s.cache.json.exists(jsonKey)) s.load.once(`filecomplete-json-${jsonKey}`, go);
  else go();
}

/** The wallpaper, its moving pieces, the board and the pieces over it, at the bottom of the scene. */
export function v3Background(s: Phaser.Scene, theme: ThemeId): number {
  const b = built.get(s);
  if (!b) return 1;
  s.add.rectangle(b.L - 400, -400, b.W + 800, b.H + 800, b.base).setOrigin(0).setDepth(0);
  if (s.textures.exists(b.key)) s.add.image(b.L, 0, b.key).setOrigin(0).setDepth(0);
  const ak = `${b.key}-a`;
  const hasAtlas = !!b.atlas && s.textures.exists(ak);
  if (hasAtlas) {
    const tex = s.textures.get(ak);
    b.atlas!.frames.forEach((f, i) => { if (!tex.has(String(i))) tex.add(String(i), 0, f[0], f[1], f[2], f[3]); });
  }
  let live = hasAtlas ? addPieces(s, ak, b.pieces.filter((p) => p.layer === 0)) : [];
  if (s.textures.exists(`${b.key}-b`)) s.add.image(b.box[0], b.box[1], `${b.key}-b`).setOrigin(0).setDepth(0);
  if (hasAtlas) live = live.concat(addPieces(s, ak, b.pieces.filter((p) => p.layer === 1)));
  playPieces(s, live);
  return v3Spec(theme).roadAlpha ?? 0.92;
}

/** The theme's own touches on the road (after the road is drawn). */
export function v3Road(theme: ThemeId, g: Phaser.GameObjects.Graphics, y: number, L: number, R: number) {
  v3Spec(theme).road?.(g, y, L, R);
}

/**
 * Removes what the old theme code just added (display list from index `from` on) that the new picture
 * replaces (the designer's rules, prototype v3engine.js): its ground, the 1.2.0 picture and frame, big
 * full-screen drawings, and anything over the board or entirely below it. Falling particles, containers
 * (unless the theme says hideContainers), texts over the board's level and keep-listed textures stay.
 */
export function v3Prune(s: Phaser.Scene, from: number, g: Zone['g'], theme: ThemeId) {
  const spec = v3Spec(theme);
  const box = { x0: g.x - 6, y0: g.y - 6, x1: g.x + g.w + 6, y1: g.y + g.h + 6 };
  for (const o of s.children.list.slice(from)) {
    if (o instanceof Phaser.GameObjects.Container && !spec.hideContainers) continue;
    if (o instanceof Phaser.GameObjects.Text && o.depth >= 5) continue;
    const key = (o as Phaser.GameObjects.Image).texture?.key ?? '';
    if (spec.keep?.some((k) => key.startsWith(k))) continue;
    let drop = false;
    if (o instanceof Phaser.GameObjects.Particles.ParticleEmitter) drop = !!spec.hideParticles;
    else if (/^kz-(bg|frame|a-)/.test(key)) drop = true;
    else {
      const gb = (o as Phaser.GameObjects.Image).getBounds?.();
      if (gb && isFinite(gb.x) && gb.width > 0) {
        const hits = gb.right > box.x0 && gb.left < box.x1 && gb.bottom > box.y0 && gb.top < box.y1;
        drop = hits || gb.top >= box.y1 - 12 || (gb.height > 360 && gb.width > 600);
      }
    }
    if (drop) {
      s.tweens.killTweensOf(o);
      o.destroy();
    }
  }
}
