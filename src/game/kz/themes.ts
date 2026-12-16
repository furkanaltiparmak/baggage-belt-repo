// Artwork of the 1.2.0 cosmetic themes on the play screen (docs/design/kozmetik-seti.md, "Katmanlar").
// The art (kz/art/<id>.json, from scripts/kozmetik/art.py) was drawn for level 49's layout; here it is
// cut to this screen's: the belt area and the road move with the docks, the side walls run down to the
// bottom band, the band stands on the booster bar, the garage frame is drawn round this garage and each
// dock gets its own light pool and ornament. All of it becomes a few textures, once per theme and screen,
// while the level loads. Moving parts are small sprites with endless tweens only, so an idle level
// still drops to 30 fps (GameScene.pace); with reduced motion they stand still.
import Phaser from 'phaser';
import type { DecorGeo } from '../decor.ts';
import type { ThemeId } from '../themes.ts';
import { KZ_THEME_IDS, type KzThemeId } from './palettes.ts';
import vipUrl from './art/vip.json?url';
import istanbulUrl from './art/istanbul.json?url';
import parisUrl from './art/paris.json?url';
import amsterdamUrl from './art/amsterdam.json?url';
import cappadociaUrl from './art/cappadocia.json?url';

const ART_URL: Record<KzThemeId, string> = { vip: vipUrl, istanbul: istanbulUrl, paris: parisUrl, amsterdam: amsterdamUrl, cappadocia: cappadociaUrl };

type Anchor = 'upper' | 'wall' | 'band';
interface Anim {
  name: string; w: number; h: number; x: number; y: number; svg: string;
  tween: Record<string, unknown>; depth: number; kind: 'image' | 'tile';
  tw?: number; th?: number; origin?: [number, number]; anchor: Anchor;
}
interface Art {
  defs: string; clip: string;
  ground: string; upper: string; walls: string; band: string;
  pool: string; dock: string[]; frame: string; top: string; anims: Anim[];
  geo: { docks: [number, number][]; dtop: number; dbot: number; roadY: number; band: [number, number]; wallTop: number; inner: [number, number, number, number] };
}

/** Level 49's dock bay width and the strip each dock's texture covers (light pool included). */
const DOCK_W = 118, POOL_HALF = 90;
/** Band of the belt covers the `top` art lies in. */
const TOP_Y0 = 396, TOP_H = 60;
/** Room round the garage for its frame ornaments. */
const FRAME_PAD = 30;

const REDUCED_MOTION = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isKzTheme = (t: ThemeId): t is KzThemeId => KZ_THEME_IDS.includes(t as KzThemeId);

const jsonKey = (id: KzThemeId) => `kz-art-${id}`;
const art = (s: Phaser.Scene, id: KzThemeId) => s.cache.json.get(jsonKey(id)) as Art;

const svgUri = (w: number, h: number, vb: string, defs: string, body: string) =>
  `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}"><defs>${defs}</defs>${body}</svg>`)))}`;

const r1 = (v: number) => Math.round(v * 10) / 10;

/** How far this screen's pieces sit from where they were drawn. */
function offsets(a: Art, geo: DecorGeo) {
  const dy = Math.round(geo.dockTop - a.geo.dtop);
  const db = Math.round(geo.barTop - a.geo.band[1]);
  return { dy, db, off: { upper: dy, wall: dy, band: db } as Record<Anchor, number> };
}

const garageBox = (geo: DecorGeo) => {
  const { x, y, w, h } = geo.garage;
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
};

const dockKey = (id: KzThemeId, i: number) => `kz-dock-${id}-${i}`;

const keys = (id: KzThemeId, geo: DecorGeo, a: Art) => {
  const { dy, db } = offsets(a, geo);
  const g = garageBox(geo);
  return {
    bg: `kz-bg-${id}-${dy}-${db}-${Math.round(geo.L)}-${Math.round(geo.H)}`,
    frame: `kz-frame-${id}-${g.x}-${g.y}-${g.w}-${g.h}`,
    top: `kz-top-${id}`,
    dock: (i: number) => dockKey(id, i),
    anim: (n: string) => `kz-a-${id}-${n}`,
  };
}

/** The textures this theme needs on this screen, queued on the scene's loader. */
function queueTextures(s: Phaser.Scene, id: KzThemeId, geo: DecorGeo, lite = false) {
  const a = art(s, id);
  const k = keys(id, geo, a);
  // Only the theme in play keeps its textures (a full-screen one is 5 MB).
  const keep = new Set(lite ? [k.top, ...a.dock.map((_, i) => k.dock(i))] : [k.bg, k.frame, k.top, ...a.dock.map((_, i) => k.dock(i)), ...a.anims.map((n) => k.anim(n.name))]);
  for (const key of s.textures.getTextureKeys()) if (key.startsWith('kz-') && !keep.has(key)) s.textures.remove(key);
  const load = (key: string, uri: string) => {
    if (!s.textures.exists(key)) s.load.svg(key, uri);
  };
  const { dy, db } = offsets(a, geo);
  const W = 780, H = Math.round(geo.H);
  // A wider screen shows more at both sides (from L to R): there the picture goes on mirrored, so its
  // edges meet.
  const L = Math.min(0, Math.round(geo.L)), R = W - L;
  if (!lite && !s.textures.exists(k.bg)) {
    // Walls run from where they were drawn down to the top of the band.
    const wTop = a.geo.wallTop + dy, wBot = a.geo.band[0] + db;
    // Below the band (behind and under the booster bar, down to the screen's edge) the band goes on
    // as its own reflection, so the theme fills the whole screen and the seam does not show.
    const bBot = a.geo.band[1] + db;
    const body = a.ground
      + `<g transform="translate(0 ${dy})">${a.upper}</g>`
      + `<g clip-path="url(#kzWalls)"><g transform="translate(0 ${dy})">${a.walls}</g></g>`
      + `<g transform="translate(0 ${db})">${a.band}</g>`
      + (H > bBot ? `<g clip-path="url(#kzBelow)" mask="url(#kzFade)"><g transform="matrix(1 0 0 -1 0 ${2 * bBot})"><g transform="translate(0 ${db})">${a.band}</g></g></g>` : '');
    const clip = `<clipPath id="kzWalls"><rect x="${L}" y="${wTop}" width="${R - L}" height="${Math.max(0, wBot - wTop)}"></rect></clipPath>`
      + `<clipPath id="kzBelow"><rect x="${L}" y="${bBot}" width="${R - L}" height="${Math.max(0, H - bBot)}"></rect></clipPath>`
      + `<linearGradient id="kzFadeG" gradientUnits="userSpaceOnUse" x1="0" y1="${bBot}" x2="0" y2="${Math.max(bBot + 1, H)}"><stop offset="0" stop-color="#fff" stop-opacity="0.8"></stop><stop offset="1" stop-color="#fff" stop-opacity="0.3"></stop></linearGradient>`
      + `<mask id="kzFade" maskUnits="userSpaceOnUse" x="${L}" y="${bBot}" width="${R - L}" height="${Math.max(1, H - bBot)}"><rect x="${L}" y="${bBot}" width="${R - L}" height="${Math.max(1, H - bBot)}" fill="url(#kzFadeG)"></rect></mask>`;
    const sides = L < 0 ? `<g transform="matrix(-1 0 0 1 0 0)">${body}</g><g transform="matrix(-1 0 0 1 ${2 * W} 0)">${body}</g>` : '';
    load(k.bg, svgUri(R - L, H, `${L} 0 ${R - L} ${H}`, a.defs + clip, body + sides));
  }
  const [, iy0, , iy1] = a.geo.inner;
  a.geo.docks.forEach(([x0, x1], i) => {
    const cx = (x0 + x1) / 2;
    load(k.dock(i), svgUri(POOL_HALF * 2, iy1 - iy0, `${cx - POOL_HALF} ${iy0} ${POOL_HALF * 2} ${iy1 - iy0}`, a.defs,
      `<g transform="translate(${cx} 0)">${a.pool}</g>${a.dock[i]}`));
  });
  const g = garageBox(geo);
  const val: Record<string, number> = { x0: g.x, y0: g.y, x1: g.x + g.w, y1: g.y + g.h, w: g.w, h: g.h, yy: 2 * g.y + g.h };
  const frame = a.frame.replace(/\{(\w+)\|(-?[\d.]+)\}/g, (_, n: string, d: string) => String(r1(val[n] + Number(d))));
  if (!lite) load(k.frame, svgUri(g.w + FRAME_PAD * 2, g.h + FRAME_PAD * 2, `${g.x - FRAME_PAD} ${g.y - FRAME_PAD} ${g.w + FRAME_PAD * 2} ${g.h + FRAME_PAD * 2}`, a.defs, frame));
  load(k.top, svgUri(W, TOP_H, `0 ${TOP_Y0} ${W} ${TOP_H}`, a.defs, a.top));
  if (!lite) for (const n of a.anims) load(k.anim(n.name), `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(n.svg)))}`);
}

/**
 * Queues the theme's art; call from the scene's preload, with the layout already worked out. lite: only
 * the dock ornaments and belt caps (the theme's v3 picture has the rest, v3/engine.ts).
 */
export function kzPreload(s: Phaser.Scene, id: KzThemeId, geo: DecorGeo, lite = false) {
  if (s.cache.json.exists(jsonKey(id))) return queueTextures(s, id, geo, lite);
  s.load.once(`filecomplete-json-${jsonKey(id)}`, () => queueTextures(s, id, geo, lite));
  s.load.json(jsonKey(id), ART_URL[id]);
}

function tweenCfg(t: Record<string, unknown>, target: Phaser.GameObjects.GameObject, dy: number) {
  const c: Record<string, unknown> = { targets: target };
  for (const [k, v] of Object.entries(t)) {
    if (v && typeof v === 'object' && 'start' in v) {
      const { start, to } = v as { start: number; to: number };
      c[k] = k === 'y' ? { from: start + dy, to: to + dy } : { from: start, to };
    } else c[k] = v;
  }
  return c as Phaser.Types.Tweens.TweenBuilderConfig;
}

/** Ground, belt area, road, side walls, bottom band and their moving parts: right after the background. */
export function kzBelow(s: Phaser.Scene, id: KzThemeId, geo: DecorGeo) {
  const a = art(s, id);
  if (!a) return;
  const k = keys(id, geo, a);
  const { off } = offsets(a, geo);
  if (s.textures.exists(k.bg)) s.add.image(Math.min(0, Math.round(geo.L)), 0, k.bg).setOrigin(0).setDepth(0);
  for (const n of a.anims) {
    const key = k.anim(n.name);
    if (!s.textures.exists(key)) continue;
    const dy = off[n.anchor];
    let o: Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite;
    if (n.kind === 'tile') o = s.add.tileSprite(n.x, n.y + dy, n.tw ?? n.w, n.th ?? n.h, key).setOrigin(0);
    else {
      o = s.add.image(n.x, n.y + dy, key);
      if (n.origin) o.setOrigin(n.origin[0], n.origin[1]);
    }
    o.setDepth(n.depth);
    if (!REDUCED_MOTION) s.tweens.add(tweenCfg(n.tween, o, dy));
  }
}

/** Garage frame ornaments (under the carts) and belt cover caps. */
export function kzAbove(s: Phaser.Scene, id: KzThemeId, geo: DecorGeo) {
  const a = art(s, id);
  if (!a) return;
  const k = keys(id, geo, a);
  const { dy } = offsets(a, geo);
  if (s.textures.exists(k.frame)) {
    const g = garageBox(geo);
    const fr = s.add.image(g.x - FRAME_PAD, g.y - FRAME_PAD, k.frame).setOrigin(0).setDepth(0);
    // Under the first cart, like the garage itself.
    const list = s.children.list;
    const i = list.findIndex((o) => o.type === 'Container');
    if (i >= 0) s.children.moveTo(fr, i);
  }
  if (s.textures.exists(k.top)) s.add.image(0, TOP_Y0 + dy, k.top).setOrigin(0).setDepth(7.5);
}

/** One open dock's light pool and ornament (under the cart parked there). */
export function kzDock(s: Phaser.Scene, id: KzThemeId, x: number, top: number, w: number, i: number): Phaser.GameObjects.GameObject[] {
  const a = art(s, id);
  if (!a) return [];
  const key = dockKey(id, i % a.dock.length);
  if (!s.textures.exists(key)) return [];
  const sx = w / DOCK_W;
  const cx = x + w / 2;
  const [ix0, iy0, ix1] = a.geo.inner;
  const o = s.add.image(cx, top - (a.geo.dtop - iy0), key).setOrigin(0.5, 0).setScale(sx, 1).setDepth(0.2);
  // The light pool stays inside the belt, as drawn.
  const left = cx - POOL_HALF * sx;
  const c0 = Math.max(0, (ix0 - left) / sx), c1 = Math.min(POOL_HALF * 2, (ix1 - left) / sx);
  if (c0 > 0 || c1 < POOL_HALF * 2) o.setCrop(c0, 0, c1 - c0, o.height);
  return [o];
}
