// Lights that blink in the old theme layer (decor.ts, decor2.ts): a string of them is 3 objects and 3
// tweens, not one each. Neighbours go to different groups (index % 3) and the groups run a third of a
// cycle apart, so a string lights in a wave rather than in blocks.
import Phaser from 'phaser';

export interface Light { x: number; y: number; tint?: number }

/**
 * A copy of `key` drawn at `scale`, made once per scale: a Blitter draws its lights at their texture's size
 * (Phaser's Blitter renderer leaves the object's own scale out).
 */
function scaled(s: Phaser.Scene, key: string, scale: number): string {
  const k = `${key}@${Math.round(scale * 1000)}`;
  if (s.textures.exists(k)) return k;
  const src = s.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const w = Math.max(1, Math.round(src.width * scale)), h = Math.max(1, Math.round(src.height * scale));
  const c = s.textures.createCanvas(k, w, h)!;
  c.context.drawImage(src, 0, 0, w, h);
  c.refresh();
  return k;
}

/**
 * One Blitter per group (all its lights in one draw), its alpha tweened from `from` to `to` and back.
 * Lights on the board are taken out later light by light (v3Prune), like lone images.
 */
export function blinkLights(s: Phaser.Scene, key: string, pts: Light[], o: { scale: number; depth: number; from: number; to: number; dur: number; ease?: string }) {
  const tex = scaled(s, key, o.scale);
  const fr = s.textures.getFrame(tex);
  const out: Phaser.GameObjects.Blitter[] = [];
  for (let g = 0; g < 3; g++) {
    const mine = pts.filter((_, i) => i % 3 === g);
    if (!mine.length) continue;
    const b = s.add.blitter(0, 0, tex).setDepth(o.depth).setAlpha(o.from);
    for (const p of mine) {
      const bob = b.create(p.x - fr.width / 2, p.y - fr.height / 2);
      if (p.tint !== undefined) bob.setTint(p.tint);
    }
    s.tweens.add({ targets: b, alpha: o.to, duration: o.dur, yoyo: true, repeat: -1, delay: (g * 2 * o.dur) / 3, ease: o.ease ?? 'Linear' });
    out.push(b);
  }
  return out;
}
