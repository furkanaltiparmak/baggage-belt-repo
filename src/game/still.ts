// The theme's decor layer (decor.ts, decor2.ts, kz/themes.ts) stands still with "reduce motion", or once
// the level has settled when the phone draws at 30 fps or less (iOS Low Power Mode and battery savers cap
// the display): its particles freeze where they are and its tweens pause.
import Phaser from 'phaser';

const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Whether requestAnimationFrame runs at about 30 fps or less (the game's own 30 fps idle pace does not change it). */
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

/**
 * Calls `still` when motion should stop: at once with "reduce motion", or once the level has settled
 * if the phone draws at 30 fps or less.
 */
const probes = new WeakMap<Phaser.Scene, Promise<boolean>>();
function whenStill(s: Phaser.Scene, still: () => void) {
  if (REDUCED) return still();
  // One probe per level (decor added later, such as dock ornaments, reuses its answer).
  let probe = probes.get(s);
  if (!probe) {
    probe = new Promise<boolean>((res) => s.time.delayedCall(1500, () => void slowDisplay().then(res)));
    probes.set(s, probe);
    s.events.once('shutdown', () => probes.delete(s));
  }
  const scene = s.sys;
  void probe.then((slow) => {
    if (slow && scene.isActive()) still();
  });
}

/** Stops these decor objects (and what their containers hold) when motion should stop. */
export function stillDecor(s: Phaser.Scene, objs: Phaser.GameObjects.GameObject[]) {
  if (!objs.length) return;
  whenStill(s, () => {
    const all: Phaser.GameObjects.GameObject[] = [];
    const walk = (o: Phaser.GameObjects.GameObject) => {
      if (!o.active) return;
      all.push(o);
      if (o instanceof Phaser.GameObjects.Container) o.list.forEach(walk);
    };
    objs.forEach(walk);
    for (const o of all) {
      if (o instanceof Phaser.GameObjects.Particles.ParticleEmitter) o.pause();
      for (const t of s.tweens.getTweensOf(o)) t.pause();
    }
  });
}
