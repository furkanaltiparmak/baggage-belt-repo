// Plays the theme's moving pieces (cut out of its SVG by smil.ts) as sprites, on the same timing as the
// designer's SMIL: one update loop for all of them. With "reduce motion", or when the phone draws at 30 fps
// or less (iOS Low Power Mode and battery savers cap the display), they stand still where they start.
import Phaser from 'phaser';
import { sample, type Anim, type Systems } from './smil.ts';

const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface PieceTex { layer: 0 | 1; anims: Anim[]; box: [number, number, number, number]; frame: string }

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

interface Live { o: Phaser.GameObjects.Image | Phaser.GameObjects.Blitter; x: number; y: number; anims: Anim[] }

function apply(l: Live, t: number) {
  let x = l.x, y = l.y;
  for (const a of l.anims) {
    const v = sample(a, t);
    if (a.kind === 'opacity') l.o.setAlpha(v[0]);
    else if (a.kind === 'translate') { x += v[0]; y += v[1] ?? 0; }
    else if (a.kind === 'rotate') l.o.setAngle(v[0]);
    else if (a.kind === 'scale') l.o.setScale(v[0], v[1] ?? v[0]);
  }
  l.o.setPosition(x, y);
}

/**
 * Adds one layer's moving pieces (in the display list where called), in the order they were drawn: a piece
 * of its own is one image; a twinkle group is one Blitter (all its lights in one draw, one alpha).
 */
export function addLayer(s: Phaser.Scene, key: string, pieces: PieceTex[], sys: Systems, layer: 0 | 1): Live[] {
  const items = [
    ...sys.singles.filter((i) => pieces[i].layer === layer).map((i) => ({ at: i, single: i, group: -1 })),
    ...sys.groups.map((g, k) => ({ at: g.members[0], single: -1, group: k })).filter((x) => sys.groups[x.group].layer === layer),
  ].sort((a, b) => a.at - b.at);
  return items.map(({ single, group }): Live => {
    if (single >= 0) {
      const p = pieces[single];
      const [bx, by, bw, bh] = p.box;
      const rot = p.anims.find((a) => a.kind === 'rotate');
      // A turning piece turns round the point its SMIL names.
      const cx = rot ? (rot.values[0][1] ?? bx) : bx, cy = rot ? (rot.values[0][2] ?? by) : by;
      const o = s.add.image(cx, cy, key, p.frame).setOrigin((cx - bx) / bw, (cy - by) / bh).setDepth(0);
      return { o, x: cx, y: cy, anims: p.anims };
    }
    const g = sys.groups[group];
    const o = s.add.blitter(0, 0, key).setDepth(0);
    g.members.forEach((i, k) => o.create(pieces[i].box[0], pieces[i].box[1], pieces[i].frame).setAlpha(g.peak[k]));
    return { o, x: 0, y: 0, anims: [g.anim] };
  });
}

/**
 * Calls `still` when motion should stop: at once with "reduce motion", or once the level has settled
 * if the phone draws at 30 fps or less (Low Power Mode, battery savers).
 */
const probes = new WeakMap<Phaser.Scene, Promise<boolean>>();
export function whenStill(s: Phaser.Scene, still: () => void) {
  if (REDUCED) return still();
  // One probe per level (pieces added later, such as dock ornaments, reuse its answer).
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

/** Moves the pieces every frame from now on (or sets them once, still). */
export function playPieces(s: Phaser.Scene, live: Live[]) {
  if (!live.length) return;
  const t0 = s.time.now;
  for (const l of live) apply(l, 0);
  if (REDUCED) return;
  const tick = () => {
    const t = (s.time.now - t0) / 1000;
    for (const l of live) apply(l, t);
  };
  s.events.on('update', tick);
  s.events.once('shutdown', () => s.events.off('update', tick));
  whenStill(s, () => s.events.off('update', tick));
}

/**
 * The old theme layer kept under a v3 picture (snowfall, belt and dock ornaments, twinkles) stops with
 * the v3 pieces: its particles freeze where they are and its tweens pause.
 */
export function stillOld(s: Phaser.Scene, objs: Phaser.GameObjects.GameObject[]) {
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
