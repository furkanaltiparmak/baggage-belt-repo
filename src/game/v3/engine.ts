// Board-shaped themes (v3, docs/design/temalar-v3.md): one wallpaper picture over the whole screen
// (safe areas, notch and the booster bar included), with the theme's ornaments placed in the room left
// round this level's board and the translucent board itself drawn in. It is an SVG string made for this
// screen and this board, turned into one texture by the scene's loader while the level loads (a retry of
// the same level reuses it). The old theme's pieces that are not on the ground or the board (belt caps,
// dock ornaments, road verges, the booster bar's CSS ornaments) stay; anything that would cover the board
// or lie under it is removed (prune).
import Phaser from 'phaser';
import type { Palette, ThemeId } from '../themes.ts';
import type { Light, Zone } from './kit.ts';
import { runMotion, type MoverTex } from './motion.ts';
import type { Specks } from './types.ts';
import { THEMES, v3Svg } from './svg.ts';

export type { Zone } from './kit.ts';
export { isV3, v3Svg, V3_THEMES } from './svg.ts';

interface Built { key: string; bbox: [number, number, number, number]; L: number; W: number; H: number; base: number; roadAlpha: number; lights: Light[]; movers: MoverTex[]; specks: Specks | null; board: Zone['g'] }
const built = new WeakMap<Phaser.Scene, Built>();

const uri = (svg: string) => `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** Queues the picture on the scene's loader; call from preload once the layout is known. */
export function v3Preload(s: Phaser.Scene, theme: ThemeId, Z: Zone, pal: Palette) {
  const spec = THEMES[theme]!;
  const jsonKey = `kz-art-${theme}`;
  const go = () => {
    const { svg, board, L, W, H, lights, movers } = v3Svg(theme, Z, pal, spec.kzUpper ? s.cache.json.get(jsonKey) : undefined);
    const key = `v3-${theme}-${hash(svg + board.svg)}`;
    const mt = movers.map((m, i) => ({ key: `${key}-m${i}`, box: m.box, dx: m.dx, dy: m.dy, dur: m.dur, delay: m.delay, svg: m.svg }));
    // Only this level's pictures stay in memory (a full-screen one is several MB).
    const keep = new Set([key, `${key}-b`, ...mt.map((m) => m.key)]);
    for (const k of s.textures.getTextureKeys()) if (k.startsWith('v3-') && k !== 'v3-glow' && !keep.has(k)) s.textures.remove(k);
    if (!s.textures.exists(key)) s.load.svg(key, uri(svg));
    if (!s.textures.exists(`${key}-b`)) s.load.svg(`${key}-b`, uri(board.svg));
    for (const m of mt) if (!s.textures.exists(m.key)) s.load.svg(m.key, uri(m.svg));
    built.set(s, { key, bbox: board.box, L, W, H, base: spec.base, roadAlpha: spec.roadAlpha ?? 0.92, lights, movers: mt, specks: spec.specks?.(Z) ?? null, board: Z.g });
  };
  if (spec.kzUpper && !s.cache.json.exists(jsonKey)) s.load.once(`filecomplete-json-${jsonKey}`, go);
  else go();
}

/** The picture and its moving parts, at the bottom of the scene; returns the road's opacity. */
export function v3Background(s: Phaser.Scene): number {
  const b = built.get(s);
  if (!b) return 1;
  s.add.rectangle(b.L - 400, -400, b.W + 800, b.H + 800, b.base).setOrigin(0).setDepth(0);
  if (s.textures.exists(b.key)) s.add.image(b.L, 0, b.key).setOrigin(0).setDepth(0);
  runMotion(s, b.lights, b.movers, b.specks, b.board);
  if (s.textures.exists(`${b.key}-b`)) s.add.image(b.bbox[0], b.bbox[1], `${b.key}-b`).setOrigin(0).setDepth(0);
  return b.roadAlpha;
}

/**
 * Removes what the old theme code just added (display list from index `from` on) that the new picture
 * replaces: its ground and full-screen art, the 1.2.0 picture, frame and moving parts, its falling
 * particles (the new theme brings its own, fewer), and anything over the board or below it.
 */
export function v3Prune(s: Phaser.Scene, from: number, g: Zone['g']) {
  const box = { x0: g.x - 6, y0: g.y - 6, x1: g.x + g.w + 6, y1: g.y + g.h + 6 };
  for (const o of s.children.list.slice(from)) {
    let drop = false;
    const key = (o as Phaser.GameObjects.Image).texture?.key ?? '';
    if (o instanceof Phaser.GameObjects.Particles.ParticleEmitter || /^kz-(bg|frame|a-)/.test(key)) drop = true;
    else {
      const gb = (o as Phaser.GameObjects.Image).getBounds?.();
      if (gb && isFinite(gb.x) && gb.width > 0) {
        const hits = gb.right > box.x0 && gb.left < box.x1 && gb.bottom > box.y0 && gb.top < box.y1;
        const below = gb.top >= box.y1 - 12;
        const huge = gb.height > 360 && gb.width > 600;
        drop = hits || below || huge;
      }
    }
    if (drop) {
      s.tweens.killTweensOf(o);
      o.destroy();
    }
  }
}
