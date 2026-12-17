// Plays the theme's moving pieces (cut out of its SVG by smil.ts) as sprites, on the same timing as the
// designer's SMIL: one update loop for all of them. With "reduce motion", or when the phone draws at 30 fps
// or less (iOS Low Power Mode and battery savers cap the display), they stand still where they start.
import Phaser from 'phaser';
import { sample, type Anim } from './smil.ts';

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

interface Live { o: Phaser.GameObjects.Image; x: number; y: number; anims: Anim[] }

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

/** Adds one layer's pieces as sprites (in the display list where called). */
export function addPieces(s: Phaser.Scene, key: string, pieces: PieceTex[]): Live[] {
  return pieces.map((p) => {
    const [bx, by, bw, bh] = p.box;
    const rot = p.anims.find((a) => a.kind === 'rotate');
    // A turning piece turns round the point its SMIL names.
    const cx = rot ? (rot.values[0][1] ?? bx) : bx, cy = rot ? (rot.values[0][2] ?? by) : by;
    const o = s.add.image(cx, cy, key, p.frame).setOrigin((cx - bx) / bw, (cy - by) / bh).setDepth(0);
    return { o, x: cx, y: cy, anims: p.anims };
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
  // A phone drawing at 30 fps or less (Low Power Mode): stop, once the level has settled.
  s.time.delayedCall(1500, () => {
    void slowDisplay().then((slow) => {
      if (slow) s.events.off('update', tick);
    });
  });
}
