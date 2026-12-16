// Kar (snow), v2 board design (designer, 17 Dec 2026): moonlit night, layered mountains and snowy pines
// climbing the gutters, snowbanks with warm lamps, frost in the top corners. Moving: a few twinkling
// stars and glints (lights) and soft flakes falling in the margins (specks).
import { clamp, fitW, inBoard, limH, mirror, n1, rand, type Kit, type Zone } from '../kit.ts';
import type { V3Theme } from '../types.ts';

interface PineColours { dark: string; mid: string; trunk: string; snowShade: string; rim: string }

/** A snow-laden spruce: tiers with drooping tips, snow on each tier's upper half, lit side, rim light. */
export function snowPine(K: Kit, cx: number, base: number, h: number, w: number, P: PineColours, seed = 1, litRight = true) {
  const r = rand(seed);
  const n = Math.max(4, Math.round(h / 34));
  let o = `<rect x="${n1(cx - w * 0.05)}" y="${n1(base - h * 0.12)}" width="${n1(w * 0.1)}" height="${n1(h * 0.13)}" fill="${P.trunk}"/>`;
  const snowG = K.lin([[0, '#ffffff'], [0.6, '#eef5fd'], [1, P.snowShade]]);
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / n;
    const yT = base - h + (i * h * 0.82) / n;
    const yB = yT + h * (0.2 + 0.1 * t);
    const hw = (w / 2) * (0.22 + 0.78 * t);
    const droop = h * 0.035;
    const k = 3 + Math.round(t * 2);
    let d = `M${n1(cx)} ${n1(yT)} Q${n1(cx - hw * 0.45)} ${n1(yB - (yB - yT) * 0.45)} ${n1(cx - hw)} ${n1(yB + droop)}`;
    for (let j = 0; j <= k; j++) {
      const u = j / k, x = cx - hw + 2 * hw * u, dy = Math.sin(u * Math.PI * k) * droop * 0.5 + (j % 2 ? -droop * 0.6 : 0);
      d += ` L${n1(x)} ${n1(yB + dy)}`;
    }
    d += ` L${n1(cx + hw)} ${n1(yB + droop)} Q${n1(cx + hw * 0.45)} ${n1(yB - (yB - yT) * 0.45)} ${n1(cx)} ${n1(yT)} Z`;
    o += `<path d="${d}" fill="${P.dark}"/>`;
    const side = litRight ? 1 : -1;
    o += `<path d="M${n1(cx)} ${n1(yT)} Q${n1(cx + side * hw * 0.45)} ${n1(yB - (yB - yT) * 0.45)} ${n1(cx + side * hw)} ${n1(yB + droop)} L${n1(cx + side * hw * 0.2)} ${n1(yB + droop * 0.4)} Z" fill="${P.mid}"/>`;
    const sy = yT + (yB - yT) * (0.5 + r() * 0.12);
    const sw = hw * 0.78;
    let sd = `M${n1(cx)} ${n1(yT - 1)} Q${n1(cx - hw * 0.4)} ${n1(sy - (sy - yT) * 0.5)} ${n1(cx - sw - 3)} ${n1(sy + 2)}`;
    const m = 4;
    for (let j = 1; j <= m; j++) { const u = j / m, x = cx - sw + 2 * sw * u; sd += ` Q${n1(x - sw / m)} ${n1(sy + 5 + r() * 4)} ${n1(x)} ${n1(sy + (j % 2 ? -1 : 2))}`; }
    sd += ` L${n1(cx + sw + 3)} ${n1(sy + 2)} Q${n1(cx + hw * 0.4)} ${n1(sy - (sy - yT) * 0.5)} ${n1(cx)} ${n1(yT - 1)} Z`;
    o += `<path d="${sd}" fill="${snowG}"/>`;
    o += `<path d="M${n1(cx + side * 1.5)} ${n1(yT + 1)} Q${n1(cx + side * hw * 0.45)} ${n1(yB - (yB - yT) * 0.45)} ${n1(cx + side * hw)} ${n1(yB + droop)}" stroke="${P.rim}" stroke-width="1.2" fill="none" opacity=".75"/>`;
  }
  return o + `<path d="M${n1(cx)} ${n1(base - h - 3)} l2.2 6 l-4.4 0 Z" fill="#fff"/>`;
}

/** Branching frost in a screen corner. */
function frost(x: number, y: number, sx: number, sy: number, size: number, c: string, op: number) {
  const r = rand(17);
  let o = '';
  const br = (x0: number, y0: number, a: number, len: number, d: number) => {
    const x1 = x0 + Math.cos(a) * len * sx, y1 = y0 + Math.sin(a) * len * sy;
    o += `M${n1(x0)} ${n1(y0)}L${n1(x1)} ${n1(y1)}`;
    if (d > 0) for (let k = 0; k < 3; k++) br(x0 + (x1 - x0) * (0.35 + k * 0.25), y0 + (y1 - y0) * (0.35 + k * 0.25), a + (k % 2 ? 0.7 : -0.7), len * 0.45, d - 1);
  };
  for (let i = 0; i < 6; i++) br(x, y, 0.1 + i * 0.26, size * (0.6 + r() * 0.4), 2);
  return `<path d="${o}" stroke="${c}" stroke-width="1" stroke-linecap="round" opacity="${op}"/>`;
}

export const flakeSym = (x: number, y: number, s: number, c: string, op = 1, sw = 1.1) =>
  `<g transform="translate(${n1(x)} ${n1(y)})" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" opacity="${op}">${[0, 60, 120].map((a) => `<g transform="rotate(${a})"><path d="M0 ${n1(-s)} V${n1(s)} M0 ${n1(-s * 0.6)} l${n1(-s * 0.28)} ${n1(-s * 0.28)} M0 ${n1(-s * 0.6)} l${n1(s * 0.28)} ${n1(-s * 0.28)} M0 ${n1(s * 0.6)} l${n1(-s * 0.28)} ${n1(s * 0.28)} M0 ${n1(s * 0.6)} l${n1(s * 0.28)} ${n1(s * 0.28)}"/></g>`).join('')}</g>`;

export const glint = (x: number, y: number, s: number, c = '#fff', op = 0.9) =>
  `<path d="M${n1(x)} ${n1(y - s)} Q${n1(x + s * 0.12)} ${n1(y - s * 0.12)} ${n1(x + s)} ${n1(y)} Q${n1(x + s * 0.12)} ${n1(y + s * 0.12)} ${n1(x)} ${n1(y + s)} Q${n1(x - s * 0.12)} ${n1(y + s * 0.12)} ${n1(x - s)} ${n1(y)} Q${n1(x - s * 0.12)} ${n1(y - s * 0.12)} ${n1(x)} ${n1(y - s)} Z" fill="${c}" opacity="${op}"/>`;

export const snow: V3Theme = {
  base: 0x1b2d47,
  board: {
    alpha: 0.6, fill: '#1d3049', fillTop: '#26405f', cell: '#2b4565', cellTop: '#36557a', cellAlpha: 0.3,
    line: '#8db3d8', lineAlpha: 0.5, lineW: 1.4, frame: '#cfe4fa', frameGrad: [[0, '#ffffff'], [0.5, '#cfe4fa'], [1, '#8fb4d9']], inner: '#e8f4ff', innerAlpha: 0.22,
    junction: (x, y, cs) => flakeSym(x, y, cs * 0.06, '#e8f4ff', 0.42, 1),
    corner: (x, y, sx, sy, cs) => `<circle cx="${n1(x + sx * 4)}" cy="${n1(y + sy * 4)}" r="${n1(cs * 0.2)}" fill="#1d3049"/>` + flakeSym(x + sx * 4, y + sy * 4, cs * 0.17, '#ffffff', 0.95, 1.7) + `<circle cx="${n1(x + sx * 4)}" cy="${n1(y + sy * 4)}" r="${n1(cs * 0.04)}" fill="#fff"/>`,
    // A soft snow cap resting on the frame's top line; drips stay inside the frame's padding.
    top: (g, cs) => {
      const r = rand(5); const y = g.y - 2; let d = `M${n1(g.x + 16)} ${n1(y + 2)}`;
      const n = Math.max(6, Math.round(g.w / 46)), st = (g.w - 32) / n;
      for (let i = 0; i <= n; i++) { const x = g.x + 16 + st * i; d += ` Q${n1(x - st / 2)} ${n1(y - 6 - r() * 7)} ${n1(x)} ${n1(y - 2 - r() * 3)}`; }
      d += ` L${n1(g.x + g.w - 16)} ${n1(y + 3)}`;
      for (let i = n; i >= 0; i--) { const x = g.x + 16 + st * i; const drip = i % 3 === 1 ? Math.min(7, cs * 0.12) : 2; d += ` Q${n1(x + 6)} ${n1(y + 3)} ${n1(x)} ${n1(y + 2 + drip)}`; }
      return `<path d="${d} Z" fill="#f4f9ff" stroke="#bcd3ea" stroke-width=".8" stroke-opacity=".8"/>`;
    },
  },
  draw(K, Z) {
    const G = Z.ground, BZ = Z.B + 10, r = rand(3);
    const P = { dark: '#14283d', mid: '#1f3a56', trunk: '#2a2330', snowShade: '#b9d0e8', rim: '#cfe6ff' };
    const Pf = { dark: '#3b5878', mid: '#4a6a8c', trunk: '#3b4a60', snowShade: '#c9dcef', rim: '#e1efff' };
    let o = K.bg([[0, '#0e1a2d'], [0.45, '#1a2c46'], [0.8, '#2b4564'], [1, '#456484']]);
    // Moon: the key light, top right; soft cold light down the right side.
    const mx = Z.R - 70, my = Z.T + 96;
    o += K.glow(mx, my, 330, '#d7e7ff', 0.28) + K.glow(mx, my, 90, '#ffffff', 0.35);
    o += `<circle cx="${n1(mx)}" cy="${n1(my)}" r="25" fill="${K.radial([[0, '#ffffff'], [0.7, '#eef4fc'], [1, '#cfdcec']], 0.4, 0.4, 0.6)}"/><circle cx="${n1(mx - 8)}" cy="${n1(my - 6)}" r="5" fill="#d6e1ee" opacity=".7"/><circle cx="${n1(mx + 8)}" cy="${n1(my + 8)}" r="3.4" fill="#d6e1ee" opacity=".6"/>`;
    // Quiet middle: faint crystals and grain.
    o += K.artTile('dc-flake', 0.55, 0.035) + K.grain(0.07);
    // Stars, only in the margins; some twinkle.
    for (let i = 0; i < 70; i++) {
      const x = Z.L + r() * Z.W, y = Z.T + r() * (Z.H * 0.8);
      if (inBoard(Z, x, y)) continue;
      const rr = 0.5 + r() * 1.3, op = 0.35 + r() * 0.5;
      o += i % 5 === 0 ? K.light(x, y, rr * 1.6, '#ffffff', 0.9, op * 0.6) : `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(rr)}" fill="#fff" opacity="${n1(op)}"/>`;
    }
    // FAR: mountains with lit (right) faces, hazy.
    const hM = clamp(Z.room * 0.75 + 110, 140, 330);
    const peaks: [number, number][] = [];
    for (let i = 0; i <= 9; i++) { const x = Z.L + (Z.W * i) / 9; const hh = i % 2 ? hM * (0.55 + r() * 0.45) : hM * (0.2 + r() * 0.2); peaks.push([x, G - 40 - limH(Z, x - 30, x + 30, G - 40, hh)]); }
    let md = `M${n1(Z.L)} ${n1(BZ)} L${n1(Z.L)} ${n1(peaks[0][1])}`; peaks.forEach(([x, yy]) => (md += ` L${n1(x)} ${n1(yy)}`)); md += ` L${n1(Z.R)} ${n1(BZ)} Z`;
    o += `<path d="${md}" fill="${K.lin([[0, '#6f8db0'], [1, '#4b6789']])}" opacity=".8"/>`;
    for (let i = 1; i < peaks.length; i += 2) {
      const [px, py] = peaks[i], [qx, qy] = peaks[i + 1] || [Z.R, G];
      o += `<path d="M${n1(px)} ${n1(py)} L${n1(qx)} ${n1(qy)} L${n1(px + (qx - px) * 0.35)} ${n1(G)} Z" fill="#a9c2dd" opacity=".55"/><path d="M${n1(px)} ${n1(py)} L${n1(px + (qx - px) * 0.3)} ${n1(py + (qy - py) * 0.3)} L${n1(px + (qx - px) * 0.12)} ${n1(py + (qy - py) * 0.42)} L${n1(px - 8)} ${n1(py + 22)} Z" fill="#eef5fd" opacity=".85"/>`;
    }
    o += `<rect x="${n1(Z.L)}" y="${n1(G - hM * 0.7)}" width="${n1(Z.W)}" height="${n1(hM * 0.7 + 20)}" fill="${K.lin([[0, '#9cb6d3', 0], [1, '#a9c1dc', 0.45]])}"/>`;
    // MID: far pines (small, hazy) then the main pine clusters climbing the gutters.
    const hT = clamp(Z.room + 170, 220, 470);
    o += mirror(Z, () => {
      let s = '';
      for (const [dx, k] of [[150, 0.34], [205, 0.28], [255, 0.22], [110, 0.4]]) {
        const h0 = hT * k, h = limH(Z, Z.L + dx - h0 * 0.23, Z.L + dx + h0 * 0.23, G - 6, h0);
        if (h < 20) continue;
        s += snowPine(K, Z.L + dx, G - 6, h, h * 0.46, Pf, 30 + dx, true);
      }
      const cx1 = Z.L + clamp(Z.gutL * 0.42, 18, 70);
      s += snowPine(K, cx1, G + 8, hT, fitW(Z, cx1, G + 8, hT, hT * 0.44), P, 11, true);
      { const x = cx1 + 64, h = Math.max(30, limH(Z, x - hT * 0.15, x + hT * 0.15, G + 14, hT * 0.66)); s += snowPine(K, x, G + 14, h, h * 0.46, P, 12, true); }
      s += snowPine(K, cx1 - 26, G + 18, hT * 0.52, hT * 0.52 * 0.44, P, 13, true);
      return s;
    });
    // NEAR: snowbanks with blue shadow and glints; a warm lamp on each bank (warm against cold).
    const bankG = K.lin([[0, '#ffffff'], [0.55, '#e3eef9'], [1, '#a9c3de']]);
    const pool = K.radial([[0, '#ffd9a0', 0.75], [1, '#ffb070', 0]]);
    const glints: [number, number, number][] = [];
    for (let i = 0; i < 9; i++) glints.push([20 + r() * 260, -30 + r() * 30, 2 + r() * 3.5]);
    const lx = Z.L + 196, ly = G - 34, lh = Math.max(40, Math.min(clamp(Z.room * 0.55 + 60, 70, 150), ly - 30 - Z.gb));
    const lampGlow = K.glow(lx, ly - lh, 46, '#ffcf8a', 0.55);
    o += mirror(Z, () => {
      let s = `<path d="M${n1(Z.L - 10)} ${n1(BZ)} L${n1(Z.L - 10)} ${n1(G - 26)} C${n1(Z.L + 70)} ${n1(G - 58)} ${n1(Z.L + 170)} ${n1(G - 52)} ${n1(Z.L + 250)} ${n1(G - 18)} C${n1(Z.L + 290)} ${n1(G - 4)} ${n1(Z.L + 310)} ${n1(G + 4)} ${n1(Z.L + 330)} ${n1(G + 10)} L${n1(Z.L + 330)} ${n1(BZ)} Z" fill="${bankG}"/>`;
      s += `<path d="M${n1(Z.L - 10)} ${n1(G - 26)} C${n1(Z.L + 70)} ${n1(G - 58)} ${n1(Z.L + 170)} ${n1(G - 52)} ${n1(Z.L + 250)} ${n1(G - 18)}" stroke="#ffffff" stroke-width="2.5" fill="none" opacity=".9"/>`;
      s += `<ellipse cx="${n1(Z.L + 200)}" cy="${n1(G + 8)}" rx="120" ry="16" fill="#8eabcb" opacity=".35"/>`;
      // Lamp post with warm glass and a pool of light on the snow.
      s += `<ellipse cx="${n1(lx)}" cy="${n1(ly + 4)}" rx="56" ry="11" fill="${pool}"/>` + lampGlow;
      s += `<rect x="${n1(lx - 2)}" y="${n1(ly - lh)}" width="4" height="${n1(lh)}" fill="#1c2a3c"/><rect x="${n1(lx - 6)}" y="${n1(ly - 6)}" width="12" height="7" rx="2" fill="#1c2a3c"/>`;
      s += `<path d="M${n1(lx - 9)} ${n1(ly - lh + 2)} L${n1(lx + 9)} ${n1(ly - lh + 2)} L${n1(lx + 6)} ${n1(ly - lh - 14)} L${n1(lx - 6)} ${n1(ly - lh - 14)} Z" fill="#ffe2a8"/><path d="M${n1(lx - 11)} ${n1(ly - lh - 14)} h22 l-4 -6 h-14 Z" fill="#1c2a3c"/><path d="M${n1(lx - 12)} ${n1(ly - lh - 21)} q12 -8 24 0" fill="#f4f9ff"/>`;
      for (const [gx, gy, gs] of glints) s += glint(Z.L + gx, G + gy, gs, '#fff', 0.85);
      return s;
    });
    // Glints that twinkle, on both banks.
    glints.forEach(([gx, gy, gs], i) => {
      if (i % 3) return;
      K.light(Z.L + gx, G + gy, gs * 1.4, '#ffffff', 0.9, 0);
      K.light(Z.R - gx, G + gy, gs * 1.4, '#ffffff', 0.9, 0);
    });
    // Top corners: frost.
    o += frost(Z.L, Z.T, 1, 1, 110, '#e8f4ff', 0.35) + frost(Z.R, Z.T, -1, 1, 110, '#e8f4ff', 0.35);
    return o;
  },
  specks(Z) {
    // Soft flakes drifting down in the margins (the gutters and above the road); never many.
    const gl = Math.max(24, Z.gutL - 10), gr = Math.max(24, Z.gutR - 10);
    return {
      tex: 'fx-dot', count: 16, life: 14,
      zones: [[Z.L + 6, Z.T, gl, Z.H * 0.5], [Z.R - 6 - gr, Z.T, gr, Z.H * 0.5]],
      vx: [-6, 6], vy: [24, 44], scale: [0.28, 0.6], alpha: [0.45, 0.8],
    };
  },
};
