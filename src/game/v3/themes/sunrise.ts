// Gün Doğumu (sunrise), v2 board design (designer, 17 Dec 2026): the low sun at the right end of the road
// as the key light, god rays, warm haze, a skyline in three depths and the airport (control towers,
// terminal) in the bottom corners. Moving: clouds drifting (movers) and the towers' beacons (lights);
// the old flock of birds over the docks stays (decor.ts).
import { clamp, inBoard, limH, mirror, n1, rand, type Kit, type Zone } from '../kit.ts';
import type { V3Theme } from '../types.ts';

/** A cumulus: overlapping puffs, cool shaded tops, warm sunlit undersides. */
function cloud(K: Kit, x: number, y: number, w: number, seed: number) {
  const r = rand(seed), h = w * 0.36;
  const puffs: [number, number, number][] = [];
  const n = 6 + Math.round(r() * 3);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    puffs.push([x + w * (0.1 + u * 0.8), y + h * 0.55 - Math.sin(u * Math.PI) * h * (0.35 + r() * 0.25), w * (0.12 + Math.sin(u * Math.PI) * 0.1 + r() * 0.04)]);
  }
  const id = K.uid('cl');
  const body = puffs.map(([cx, cy, rr]) => `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(rr)}"/>`).join('') + `<rect x="${n1(x + w * 0.1)}" y="${n1(y + h * 0.45)}" width="${n1(w * 0.8)}" height="${n1(h * 0.32)}" rx="${n1(h * 0.16)}"/>`;
  const grad = K.lin([[0, '#9a5f93'], [0.55, '#d98a8f'], [1, '#ffc58a']]);
  K.def(`<clipPath id="${id}">${body}</clipPath>`);
  return `<g fill="${grad}">${body}</g>`
    + `<g clip-path="url(#${id})"><rect x="${n1(x)}" y="${n1(y + h * 0.62)}" width="${n1(w)}" height="${n1(h * 0.5)}" fill="#ffe0a8" opacity=".55"/>${puffs.map(([cx, cy, rr]) => `<circle cx="${n1(cx + rr * 0.35)}" cy="${n1(cy + rr * 0.35)}" r="${n1(rr * 0.75)}" fill="#ffd7a0" opacity=".28"/>`).join('')}</g>`;
}

/** A skyline block: towers of varying height, lit windows, a warm rim on the sun side. */
function skyline(K: Kit, Z: Zone, x0: number, x1: number, base: number, hmax: number, fill: string, win: string, rim: string, seed: number, windows = true) {
  const r = rand(seed); let o = '', x = x0, wins = '';
  const sheen = windows ? '' : K.lin([[0, '#ffe2b0', 0.35], [1, '#ffe2b0', 0]]);
  while (x < x1) {
    const w = 18 + r() * 34, h = limH(Z, x, x + w, base - 30, hmax * (0.3 + r() * 0.7));
    const kind = r();
    if (kind < 0.25) o += `<path d="M${n1(x)} ${n1(base + 2)} V${n1(base - h)} L${n1(x + w)} ${n1(base - h - w * 0.45)} V${n1(base + 2)} Z" fill="${fill}"/>`;
    else if (kind < 0.45) o += `<path d="M${n1(x)} ${n1(base + 2)} V${n1(base - h * 0.85)} H${n1(x + w * 0.15)} V${n1(base - h * 0.93)} H${n1(x + w * 0.3)} V${n1(base - h)} H${n1(x + w * 0.7)} V${n1(base - h * 0.93)} H${n1(x + w * 0.85)} V${n1(base - h * 0.85)} H${n1(x + w)} V${n1(base + 2)} Z" fill="${fill}"/>`;
    else if (kind < 0.6) o += `<path d="M${n1(x)} ${n1(base + 2)} V${n1(base - h)} Q${n1(x + w / 2)} ${n1(base - h - w * 0.6)} ${n1(x + w)} ${n1(base - h)} V${n1(base + 2)} Z" fill="${fill}"/>`;
    else { o += `<rect x="${n1(x)}" y="${n1(base - h)}" width="${n1(w)}" height="${n1(h + 2)}" fill="${fill}"/>`; if (r() > 0.5) o += `<rect x="${n1(x + w * 0.35)}" y="${n1(base - h - 12)}" width="${n1(w * 0.3)}" height="12" fill="${fill}"/>`; }
    if (!windows && kind > 0.6) o += `<rect x="${n1(x + w * 0.55)}" y="${n1(base - h)}" width="${n1(w * 0.45)}" height="${n1(h)}" fill="${sheen}"/>`;
    if (r() > 0.75) o += `<rect x="${n1(x + w / 2 - 0.6)}" y="${n1(base - h - 30)}" width="1.2" height="18" fill="${fill}"/><circle cx="${n1(x + w / 2)}" cy="${n1(base - h - 30)}" r="1.8" fill="#ff7a5a"/>`;
    o += `<rect x="${n1(x + w - 1.6)}" y="${n1(base - h)}" width="1.6" height="${n1(h)}" fill="${rim}" opacity=".55"/>`;
    if (windows) for (let yy = base - h + 6; yy < base - 6; yy += 9) for (let xx = x + 4; xx < x + w - 5; xx += 7) if (r() > 0.72) wins += `<rect x="${n1(xx)}" y="${n1(yy)}" width="3" height="4" opacity="${n1(0.5 + r() * 0.5)}"/>`;
    x += w + 2 + r() * 6;
  }
  return o + (wins ? `<g fill="${win}">${wins}</g>` : '');
}

export const sunrise: V3Theme = {
  base: 0x3a2233,
  board: {
    alpha: 0.6, fill: '#3e2236', fillTop: '#4c2a40', cell: '#4f2c44', cellTop: '#5e3550', cellAlpha: 0.3,
    line: '#b0687c', lineAlpha: 0.55, frame: '#ffb35c', frameGrad: [[0, '#ffe0a0'], [0.5, '#ffb35c'], [1, '#d9774a']], inner: '#ffe7c4', innerAlpha: 0.22,
    junction: (x, y, cs) => `<circle cx="${x}" cy="${y}" r="${n1(cs * 0.03)}" fill="#ffcf8a" opacity=".7"/>`,
    corner: (x, y, sx, sy, cs) => {
      const cx = x + sx * 4, cy = y + sy * 4, rr = cs * 0.16;
      let d = '';
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; d += `M${n1(cx + Math.cos(a) * rr * 0.55)} ${n1(cy + Math.sin(a) * rr * 0.55)}L${n1(cx + Math.cos(a) * rr)} ${n1(cy + Math.sin(a) * rr)}`; }
      return `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(rr * 1.15)}" fill="#3e2236"/><path d="${d}" stroke="#ffcf8a" stroke-width="1.6" stroke-linecap="round"/><circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(rr * 0.42)}" fill="#ffd27a"/>`;
    },
  },
  draw(K, Z) {
    const G = Z.ground, BZ = Z.B + 10, r = rand(8);
    // Key light: the low sun at the right end of the road (where it always was).
    const sx = Z.stageR - 18, sy = Z.roadY + 6;
    let o = K.bg([[0, '#22173a'], [0.3, '#3f2448'], [0.62, '#7a3a55'], [0.85, '#c25d55'], [1, '#f0955c']]);
    // God rays from the sun, fading with distance.
    const mid = K.uid('rm');
    let rays = '';
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * 0.55 + i * 0.105, w = 0.025 + (i % 3) * 0.012;
      rays += `<path d="M${n1(sx)} ${n1(sy)} L${n1(sx + Math.cos(a - w) * 2600)} ${n1(sy + Math.sin(a - w) * 2600)} L${n1(sx + Math.cos(a + w) * 2600)} ${n1(sy + Math.sin(a + w) * 2600)} Z" fill="#ffd9a0" opacity="${n1(0.09 + (i % 2) * 0.05)}"/>`;
    }
    K.def(`<mask id="${mid}"><rect x="${n1(Z.L)}" y="${n1(Z.T)}" width="${n1(Z.W)}" height="${n1(Z.H)}" fill="${K.radial([[0, '#fff'], [0.6, '#888'], [1, '#000']], n1((sx - Z.L) / Z.W), n1((sy - Z.T) / Z.H), 1.1)}"/></mask>`);
    o += `<g mask="url(#${mid})">${rays}</g>`;
    o += K.glow(sx, sy, 520, '#ffb070', 0.42) + K.glow(sx, sy, 170, '#ffe0a8', 0.7) + `<circle cx="${n1(sx)}" cy="${n1(sy)}" r="44" fill="${K.radial([[0, '#fffbe8'], [0.6, '#ffe7a6'], [1, '#ffc770']])}"/>`;
    // Warm horizon haze at the bottom (the city's morning glow).
    o += `<rect x="${n1(Z.L)}" y="${n1(G - 300)}" width="${n1(Z.W)}" height="${n1(BZ - G + 300)}" fill="${K.lin([[0, '#ffb070', 0], [0.7, '#ffb070', 0.35], [1, '#ffd08a', 0.55]])}"/>`;
    o += K.grain(0.07);
    // Middle texture: very faint diagonal light lines.
    o += K.tile(`<path d="M0 40 L40 0" stroke="#ffd9a0" stroke-width="1"/>`, 40, 0.035);
    // FAR clouds in the top corners and gutters, drifting slowly (each its own sprite).
    const cl = (x: number, y: number, w: number, seed: number, dx: number, dur: number, op = 1) =>
      K.mover(`<g opacity="${op}">${cloud(K, x, y, w, seed)}</g>`, [x - w * 0.1, y - w * 0.32, w * 1.2, w * 0.66], dx, 0, dur, seed % 7);
    o += cl(Z.L - 60, Z.T + 150, 240, 21, 26, 30) + cl(Z.R - 190, Z.T + 120, 230, 22, -22, 34);
    o += cl(Z.L - 40, Z.gb - Z.g.h * 0.45, 150, 23, 18, 26, 0.85) + cl(Z.R - 110, Z.gb - Z.g.h * 0.25, 150, 24, -16, 28, 0.85);
    // A plane climbing out in the top left, its contrail lit by the sun.
    o += `<path d="M${n1(Z.L + 20)} ${n1(Z.T + 250)} Q${n1(Z.L + 90)} ${n1(Z.T + 230)} ${n1(Z.L + 150)} ${n1(Z.T + 196)}" stroke="${K.lin([[0, '#ffe7c4', 0], [1, '#ffe7c4', 0.8]], 0, 0, 1, 0)}" stroke-width="2.2" fill="none"/><g transform="translate(${n1(Z.L + 156)} ${n1(Z.T + 193)}) rotate(-24)"><path d="M-10 0 L10 0 L13 -1.5 L10 -2.5 L-8 -2 Z M-2 -1 L4 -9 L6 -9 L3 -1 Z M-2 -1 L3 6 L5 6 L3 -1 Z M-9 -2 L-7 -6 L-5 -6 L-6 -2 Z" fill="#3a1d33"/></g>`;
    // SKYLINE in two depths, in the bottom corners only (the centre stays open for the sun's glow).
    const hS = clamp(Z.room * 0.8 + 80, 110, 300);
    o += mirror(Z, () => skyline(K, Z, Z.L - 10, Z.L + 330, G - 4, hS * 0.9, '#b7697a', '#ffe2b0', '#ffd09a', 41, false));
    o += mirror(Z, () => `<g opacity=".9">${skyline(K, Z, Z.L - 10, Z.L + 260, G + 4, hS * 0.75, '#6e3450', '#ffd28a', '#ffb070', 42)}</g>`);
    // NEAR: the airport: control tower climbing the gutter, terminal roof, a parked plane's tail.
    const tx = Z.L + clamp(Z.gutL * 0.45, 18, 60), th = clamp(Z.room + 120, 160, 330);
    o += mirror(Z, () => {
      let s = `<path d="M${n1(tx - 6)} ${n1(G + 10)} L${n1(tx - 4)} ${n1(G - th * 0.78)} L${n1(tx + 4)} ${n1(G - th * 0.78)} L${n1(tx + 6)} ${n1(G + 10)} Z" fill="#2e1628"/>`;
      s += `<path d="M${n1(tx - 20)} ${n1(G - th * 0.78)} L${n1(tx + 20)} ${n1(G - th * 0.78)} L${n1(tx + 16)} ${n1(G - th * 0.9)} L${n1(tx - 16)} ${n1(G - th * 0.9)} Z" fill="#2e1628"/><rect x="${n1(tx - 17)}" y="${n1(G - th * 0.895)}" width="34" height="${n1(th * 0.05)}" fill="#ffd28a" opacity=".9"/><rect x="${n1(tx - 14)}" y="${n1(G - th * 0.95)}" width="28" height="${n1(th * 0.05)}" fill="#2e1628"/><rect x="${n1(tx - 0.8)}" y="${n1(G - th * 1.04)}" width="1.6" height="${n1(th * 0.09)}" fill="#2e1628"/>`;
      s += `<rect x="${n1(tx + 4)}" y="${n1(G - th * 0.78)}" width="1.4" height="${n1(th * 0.78)}" fill="#ffb070" opacity=".5"/>`;
      s += `<path d="M${n1(Z.L - 10)} ${n1(G + 12)} L${n1(Z.L - 10)} ${n1(G - 46)} L${n1(Z.L + 150)} ${n1(G - 60)} L${n1(Z.L + 260)} ${n1(G - 40)} L${n1(Z.L + 260)} ${n1(G + 12)} Z" fill="#3a1d33"/><path d="M${n1(Z.L - 10)} ${n1(G - 46)} L${n1(Z.L + 150)} ${n1(G - 60)} L${n1(Z.L + 260)} ${n1(G - 40)}" stroke="#ffb070" stroke-width="1.6" fill="none" opacity=".7"/>`;
      for (let i = 0; i < 12; i++) s += `<rect x="${n1(Z.L + 6 + i * 20)}" y="${n1(G - 34)}" width="12" height="16" fill="#ffd28a" opacity="${n1(0.35 + (i % 3) * 0.2)}"/>`;
      if (G - 96 > Z.gb + 6) s += `<path d="M${n1(Z.L + 200)} ${n1(G - 40)} L${n1(Z.L + 228)} ${n1(G - 96)} L${n1(Z.L + 244)} ${n1(G - 96)} L${n1(Z.L + 236)} ${n1(G - 40)} Z" fill="#2e1628"/><path d="M${n1(Z.L + 228)} ${n1(G - 96)} L${n1(Z.L + 244)} ${n1(G - 96)} L${n1(Z.L + 242)} ${n1(G - 86)} L${n1(Z.L + 225)} ${n1(G - 86)} Z" fill="#ffb35c"/>`;
      s += `<rect x="${n1(Z.L - 10)}" y="${n1(G + 10)}" width="${n1(Z.W)}" height="${n1(BZ - G)}" fill="#2a1424"/>`;
      return s;
    });
    // The towers' red beacons blink.
    o += K.light(tx, G - th * 1.04, 3.2, '#ff5a4a', 1, 0.5) + K.light(Z.L + Z.R - tx, G - th * 1.04, 3.2, '#ff5a4a', 1, 0.5);
    // Dust motes in the light (still).
    for (let i = 0; i < 26; i++) {
      const x = Z.stageR - r() * 360, y = Z.roadY + 40 + r() * (Z.H * 0.6);
      if (inBoard(Z, x, y, 0)) continue;
      o += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(0.8 + r() * 1.6)}" fill="#ffe7b0" opacity="${n1(0.3 + r() * 0.5)}"/>`;
    }
    return o;
  },
};
