// The moving parts of a v3 theme, at most three kinds per theme (docs/design/temalar-v3.md):
// blinking lights (three groups, one slow alpha tween each), drifting pieces (one slow yoyo tween each)
// and specks (one emitter, at most 20 alive). With "reduce motion", or when the phone draws at 30 fps
// (iOS Low Power Mode and battery savers cap the display), nothing moves: the lights stay lit and the
// pieces stay where they were drawn.
import Phaser from 'phaser';
import type { Light } from './kit.ts';
import type { Specks } from './types.ts';

const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface MoverTex { key: string; box: [number, number, number, number]; dx: number; dy: number; dur: number; delay: number }

const hex = (c: string) => parseInt(c.slice(1), 16);

/** A soft round glow (32 × 32), made once. */
function glowTexture(s: Phaser.Scene) {
  if (s.textures.exists('v3-glow')) return;
  const t = s.textures.createCanvas('v3-glow', 32, 32);
  if (!t) return;
  const c = t.getContext();
  const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 32);
  t.refresh();
}

/**
 * Whether the screen is being drawn at about 30 fps or less: requestAnimationFrame's own rate over 24
 * frames (the game's 30 fps idle pace does not change it).
 */
function slowDisplay(): Promise<boolean> {
  return new Promise((res) => {
    const t: number[] = [];
    const step = (now: number) => {
      t.push(now);
      if (t.length < 25) requestAnimationFrame(step);
      else {
        const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b);
        res(d[Math.floor(d.length / 2)] > 24);
      }
    };
    requestAnimationFrame(step);
  });
}

export function runMotion(s: Phaser.Scene, lights: Light[], movers: MoverTex[], specks: Specks | null, board: { x: number; y: number; w: number; h: number }) {
  const tweens: Phaser.Tweens.Tween[] = [];
  let em: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  const groups: Phaser.GameObjects.Container[] = [];
  if (lights.length) {
    glowTexture(s);
    for (let k = 0; k < 3; k++) groups.push(s.add.container(0, 0).setDepth(0));
    lights.forEach((l, i) => {
      const halo = s.add.image(l.x, l.y, 'v3-glow').setTint(hex(l.c)).setScale((l.r * 5) / 32).setAlpha(l.a * 0.6);
      const core = s.add.image(l.x, l.y, 'v3-glow').setTint(0xffffff).setScale((l.r * 1.6) / 32).setAlpha(l.a);
      groups[i % 3].add([halo, core]);
    });
  }
  const pieces = movers.filter((m) => s.textures.exists(m.key)).map((m) => ({ m, o: s.add.image(m.box[0], m.box[1], m.key).setOrigin(0).setDepth(0) }));
  if (REDUCED) return;
  groups.forEach((g, k) => tweens.push(s.tweens.add({ targets: g, alpha: { from: 1, to: 0.12 }, duration: [1700, 2300, 3100][k], yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: k * 450 })));
  for (const { m, o } of pieces) {
    tweens.push(s.tweens.add({ targets: o, x: m.box[0] + m.dx, y: m.box[1] + m.dy, duration: (m.dur * 1000) / 2, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: m.delay * 300 }));
  }
  if (specks && s.textures.exists(specks.tex)) {
    const life = specks.life * 1000;
    em = s.add.particles(0, 0, specks.tex, {
      emitZone: specks.zones.map(([x, y, w, h]) => ({ type: 'random', source: new Phaser.Geom.Rectangle(x, y, w, h), quantity: 1 }) as Phaser.Types.GameObjects.Particles.EmitZoneData),
      deathZone: { type: 'onEnter', source: new Phaser.Geom.Rectangle(board.x, board.y, board.w, board.h) },
      lifespan: life, speedX: { min: specks.vx[0], max: specks.vx[1] }, speedY: { min: specks.vy[0], max: specks.vy[1] },
      scale: { min: specks.scale[0], max: specks.scale[1] }, alpha: { min: specks.alpha[0], max: specks.alpha[1] },
      rotate: specks.spin ? { min: 0, max: 360 } : 0, tint: specks.tint ?? 0xffffff,
      frequency: life / specks.count, maxAliveParticles: Math.min(20, specks.count), advance: life,
    }).setDepth(0);
  }
  // A phone drawing at 30 fps or less (Low Power Mode): stop it all, once the level has settled.
  s.time.delayedCall(1500, () => {
    void slowDisplay().then((slow) => {
      if (!slow || !s.sys.isActive()) return;
      for (const t of tweens) t.stop();
      groups.forEach((g) => g.setAlpha(1));
      em?.destroy();
    });
  });
}
