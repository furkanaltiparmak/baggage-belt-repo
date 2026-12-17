// Board-shaped themes (v3, docs/design/temalar-v3.md) in the game scene. For this screen and this board the
// theme's SVG (v3/svg.ts) becomes three textures while the level loads: the wallpaper (whole screen: safe
// areas, notch and the booster bar included), the board, and one atlas holding the moving pieces. A retry
// of the same level reuses them. Old theme pieces that do not cover the board stay (belt caps, dock
// ornaments, road verges, falling snow, the booster bar's CSS ornaments); the rest is removed (v3Prune).
import Phaser from 'phaser';
import type { Palette, ThemeId } from '../themes.ts';
import { addLayer, playPieces, stillOld, type PieceTex } from './motion.ts';
import { systems, type Anim } from './smil.ts';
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

/** Whether a piece's whole sweep (its box moved by its translations) crosses the board, and it does not travel far. */
function overBoard(anims: Anim[], b: [number, number, number, number], g: Zone['g']) {
  let dx0 = 0, dx1 = 0, dy0 = 0, dy1 = 0;
  for (const a of anims) if (a.kind === 'translate') for (const v of a.values) {
    dx0 = Math.min(dx0, v[0]); dx1 = Math.max(dx1, v[0]); dy0 = Math.min(dy0, v[1] ?? 0); dy1 = Math.max(dy1, v[1] ?? 0);
  }
  if (dy1 - dy0 > 100 || dx1 - dx0 > 200) return false;
  const ix = Math.min(b[0] + b[2] + dx1, g.x + g.w) - Math.max(b[0] + dx0, g.x);
  const iy = Math.min(b[1] + b[3] + dy1, g.y + g.h) - Math.max(b[1] + dy0, g.y);
  return ix > 2 && iy > 2;
}

/** A moving piece as it stands at the start of its motion. */
function firstFrame(p: { markup: string; anims: Anim[] }) {
  let op = '', tf = '';
  for (const a of p.anims) {
    const v = a.values[0];
    if (a.kind === 'opacity') op = ` opacity="${v[0]}"`;
    else if (a.kind === 'translate') tf += ` translate(${v[0]} ${v[1] ?? 0})`;
    else if (a.kind === 'rotate') tf += ` rotate(${v.join(' ')})`;
    else tf += ` scale(${v.join(' ')})`;
  }
  return `<g${op}${tf ? ` transform="${tf.trim()}"` : ''}>${p.markup}</g>`;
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
    let wall = pic.wall;
    let moving = pic.pieces;
    let boxes = moving.length ? measure(pic.defs, moving.map((p) => p.markup)) : [];
    // A front piece (a lantern, a firefly, a mote) whose motion keeps it over the board stands still, drawn
    // into the wallpaper inside the board clip like the rest of the front pieces (v3/clip.ts). Pieces that
    // fall or drift across the screen (leaves, petals, snow) keep moving.
    const still = moving.map((p, i) => p.front === true && overBoard(p.anims, boxes[i], Z.g));
    if (still.some(Boolean)) {
      wall = wall.replace(/<\/svg>$/, `<g clip-path="url(#ntOffB)">${moving.filter((_, i) => still[i]).map(firstFrame).join('')}</g></svg>`);
      boxes = boxes.filter((_, i) => !still[i]);
      moving = moving.filter((_, i) => !still[i]);
    }
    if (moving.length) {
      const pk = pack(boxes.map((b) => [b[2], b[3]]));
      const inner = moving.map((p, i) => `<g transform="translate(${pk.at[i][0] - boxes[i][0]} ${pk.at[i][1] - boxes[i][1]})">${p.markup}</g>`).join('');
      atlas = { w: pk.w, h: pk.h, frames: boxes.map((b, i) => [pk.at[i][0], pk.at[i][1], b[2], b[3]]) };
      pieces = moving.map((p, i) => ({ layer: p.layer, anims: p.anims, box: boxes[i], frame: String(i) }));
      if (!s.textures.exists(`${key}-a`)) s.load.svg(`${key}-a`, uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${pk.w}" height="${pk.h}" viewBox="0 0 ${pk.w} ${pk.h}"><defs>${pic.defs}</defs>${inner}</svg>`));
    }
    // Only this level's pictures stay in memory (a full-screen one is several MB).
    const keep = new Set([key, `${key}-b`, `${key}-a`]);
    for (const k of s.textures.getTextureKeys()) if (k.startsWith('v3-') && !keep.has(k)) s.textures.remove(k);
    if (!s.textures.exists(key)) s.load.svg(key, uri(wall));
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
  const sys = systems(b.pieces);
  let live = hasAtlas ? addLayer(s, ak, b.pieces, sys, 0) : [];
  if (s.textures.exists(`${b.key}-b`)) s.add.image(b.box[0], b.box[1], `${b.key}-b`).setOrigin(0).setDepth(0);
  if (hasAtlas) live = live.concat(addLayer(s, ak, b.pieces, sys, 1));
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
 * full-screen drawings, and anything over the board or entirely below it. Containers (unless the theme
 * says hideContainers), texts over the board's level and keep-listed textures stay.
 * Old particles: only the snowfall stays (kept by the designer for Snow and Christmas); the falling petals,
 * leaves and hearts of the 1.1 seasonal themes are dropped, their v3 picture has its own. The old aurora
 * band goes too (v3 Aurora draws its own curtains). Returns what stays, for v3Still.
 */
export function v3Prune(s: Phaser.Scene, from: number, g: Zone['g'], theme: ThemeId): Phaser.GameObjects.GameObject[] {
  const spec = v3Spec(theme);
  const box = { x0: g.x - 6, y0: g.y - 6, x1: g.x + g.w + 6, y1: g.y + g.h + 6 };
  // Whether a piece at this box goes: on the board, below it, or huge.
  const offBoard = (l: number, t: number, w: number, h: number) =>
    (l + w > box.x0 && l < box.x1 && t + h > box.y0 && t < box.y1) || t >= box.y1 - 12 || (h > 360 && w > 600);
  const kept: Phaser.GameObjects.GameObject[] = [];
  for (const o of s.children.list.slice(from)) {
    const key = (o as Phaser.GameObjects.Image).texture?.key ?? '';
    let drop = false;
    if (o instanceof Phaser.GameObjects.Container) drop = !!spec.hideContainers;
    else if (o instanceof Phaser.GameObjects.Text && o.depth >= 5) drop = false;
    else if (spec.keep?.some((k) => key.startsWith(k))) drop = false;
    else if (o instanceof Phaser.GameObjects.Particles.ParticleEmitter) drop = !!spec.hideParticles || key !== 'dc-flake';
    else if (/^kz-(bg|frame|a-)|^d2-aurora$/.test(key)) drop = true;
    else if (o instanceof Phaser.GameObjects.Blitter) {
      // A string of blinking lights (blink.ts): each light by the same rule as a lone image.
      for (const bob of o.children.list.slice()) {
        if (offBoard(o.x + bob.x, o.y + bob.y, o.frame.width, o.frame.height)) bob.destroy();
      }
      drop = o.children.length === 0;
    } else {
      const gb = (o as Phaser.GameObjects.Image).getBounds?.();
      if (gb && isFinite(gb.x) && gb.width > 0) drop = offBoard(gb.left, gb.top, gb.width, gb.height);
    }
    if (drop) {
      s.tweens.killTweensOf(o);
      o.destroy();
    } else kept.push(o);
  }
  return kept;
}

/** The old theme layer kept under the picture stops with the v3 pieces (reduce motion, Low Power Mode). */
export function v3Still(s: Phaser.Scene, kept: Phaser.GameObjects.GameObject[]) {
  stillOld(s, kept);
}
