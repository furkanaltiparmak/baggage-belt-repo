// İstanbul, v2 board design (designer, 17 Dec 2026): crescent moon as the key light, the bridge with its
// lit cables, two imperial mosques (four and six minarets) in the bottom corners, the Bosphorus with
// reflections. The 1.2.0 belt-area art stays (kzUpper). Moving: twinkling stars, bridge lights and water
// glints (lights); the ferry and the gulls drift (movers).
import { clamp, inBoard, limH, mirror, n1, rand, type Kit, type Zone } from '../kit.ts';
import type { V3Theme } from '../types.ts';
import { glint } from './snow.ts';

interface MosqueColours { body: string; dome: string; domeLit: string; domeDark: string; lit: string; win: string; gold: string }

/** An imperial mosque: cascade of domes, semi-domes, minarets with balconies, lit windows; moonlit from the right. */
function mosque(K: Kit, Z: Zone, cx: number, base: number, s: number, minarets: [number, number, number][], P: MosqueColours, seed: number) {
  const r = rand(seed); let o = '';
  const domeG = K.lin([[0, P.domeLit], [0.5, P.dome], [1, P.domeDark]], 1, 0, 0, 0.6);
  const dome = (x: number, y: number, rr: number) => {
    const n = Math.max(3, Math.round(rr / 10));
    let d = `<path d="M${n1(x - rr)} ${n1(y)} A${n1(rr)} ${n1(rr * 0.92)} 0 0 1 ${n1(x + rr)} ${n1(y)} Z" fill="${domeG}"/>`;
    d += `<path d="M${n1(x + rr * 0.15)} ${n1(y - rr * 0.9)} A${n1(rr)} ${n1(rr * 0.92)} 0 0 1 ${n1(x + rr * 0.92)} ${n1(y - rr * 0.32)}" stroke="${P.lit}" stroke-width="${n1(Math.max(1, rr * 0.03))}" fill="none" opacity=".7"/>`;
    let ribs = '';
    for (let k = 1; k < 6; k++) ribs += `M${n1(x)} ${n1(y - rr * 0.92)} Q${n1(x + (k - 3) * rr * 0.35)} ${n1(y - rr * 0.6)} ${n1(x + (k - 3) * rr * 0.42)} ${n1(y)}`;
    d += `<path d="${ribs}" stroke="#000" stroke-opacity=".12" stroke-width="1" fill="none"/>`;
    d += `<rect x="${n1(x - rr * 1.04)}" y="${n1(y - 1)}" width="${n1(rr * 2.08)}" height="${n1(rr * 0.2)}" fill="${P.body}"/>`;
    let w = '';
    for (let i = 0; i < n; i++) { const wx = x - rr * 0.8 + ((i + 0.5) * rr * 1.6) / n; w += `M${n1(wx - rr * 0.035)} ${n1(y + rr * 0.16)} v${n1(-rr * 0.07)} a${n1(rr * 0.035)} ${n1(rr * 0.035)} 0 0 1 ${n1(rr * 0.07)} 0 v${n1(rr * 0.07)} Z`; }
    d += `<path d="${w}" fill="${P.win}" opacity=".5"/>`;
    return d + `<rect x="${n1(x - 0.7)}" y="${n1(y - rr * 1.2)}" width="1.4" height="${n1(rr * 0.28)}" fill="${P.gold}"/><circle cx="${n1(x)}" cy="${n1(y - rr * 1.22)}" r="1.6" fill="${P.gold}"/>`;
  };
  const minaret = (x: number, h: number, w: number) => {
    let m = `<rect x="${n1(x - w / 2)}" y="${n1(base - h)}" width="${n1(w)}" height="${n1(h)}" fill="${P.body}"/><rect x="${n1(x + w * 0.15)}" y="${n1(base - h)}" width="${n1(w * 0.25)}" height="${n1(h)}" fill="${P.lit}" opacity=".35"/>`;
    for (const k of [0.55, 0.72, 0.86].slice(0, h > 160 ? 3 : 2)) m += `<rect x="${n1(x - w * 0.95)}" y="${n1(base - h * k)}" width="${n1(w * 1.9)}" height="${n1(w * 0.32)}" rx="${n1(w * 0.12)}" fill="${P.body}"/><rect x="${n1(x - w * 0.95)}" y="${n1(base - h * k + w * 0.32)}" width="${n1(w * 1.9)}" height="1" fill="${P.win}" opacity=".6"/>`;
    m += `<path d="M${n1(x - w * 0.56)} ${n1(base - h)} L${n1(x)} ${n1(base - h - w * 3.4)} L${n1(x + w * 0.56)} ${n1(base - h)} Z" fill="${P.domeDark}"/><path d="M${n1(x)} ${n1(base - h - w * 3.4)} L${n1(x + w * 0.56)} ${n1(base - h)} L${n1(x + w * 0.1)} ${n1(base - h)} Z" fill="${P.domeLit}" opacity=".6"/>`;
    return m + `<rect x="${n1(x - 0.6)}" y="${n1(base - h - w * 4.2)}" width="1.2" height="${n1(w * 0.9)}" fill="${P.gold}"/>`;
  };
  // Minarets behind, then the body and domes.
  minarets.forEach(([dx, hk, w]) => { const x = cx + dx * s, ww = (w * s) / 60; const h = limH(Z, x - ww * 2, x + ww * 2, base - ww * 4.2, s * hk); if (h > s * 0.3) o += minaret(x, h, ww); });
  o += `<rect x="${n1(cx - s * 0.62)}" y="${n1(base - s * 0.26)}" width="${n1(s * 1.24)}" height="${n1(s * 0.27)}" fill="${P.body}"/>`;
  let piers = '';
  for (let i = 0; i < 9; i++) piers += `<rect x="${n1(cx - s * 0.6 + i * s * 0.15 + s * 0.065)}" y="${n1(base - s * 0.26)}" width="${n1(s * 0.02)}" height="${n1(s * 0.26)}"/>`;
  o += `<g fill="#000" opacity=".18">${piers}</g>`;
  let wins = '';
  for (const [yy, hh] of [[base - s * 0.05, s * 0.065], [base - s * 0.16, s * 0.045]]) for (let i = 0; i < 16; i++) { const wx = cx - s * 0.56 + i * s * 0.07; wins += `<path d="M${n1(wx)} ${n1(yy)} v${n1(-hh)} a${n1(s * 0.014)} ${n1(s * 0.014)} 0 0 1 ${n1(s * 0.028)} 0 v${n1(hh)} Z" opacity="${n1(0.18 + r() * 0.3)}"/>`; }
  o += `<g fill="${P.win}">${wins}</g>`;
  o += dome(cx - s * 0.42, base - s * 0.26, s * 0.13) + dome(cx + s * 0.42, base - s * 0.26, s * 0.13);
  o += dome(cx - s * 0.24, base - s * 0.3, s * 0.2) + dome(cx + s * 0.24, base - s * 0.3, s * 0.2);
  o += `<rect x="${n1(cx - s * 0.3)}" y="${n1(base - s * 0.42)}" width="${n1(s * 0.6)}" height="${n1(s * 0.13)}" fill="${P.body}"/>`;
  return o + dome(cx, base - s * 0.42, s * 0.3);
}

export const istanbul: V3Theme = {
  kzUpper: true,
  base: 0x0b1830,
  board: {
    alpha: 0.6, fill: '#0c2238', fillTop: '#123050', cell: '#103247', cellTop: '#164260', cellAlpha: 0.32,
    line: '#3fa7b8', lineAlpha: 0.55, frame: '#3fc0d0', frameGrad: [[0, '#8fe6f0'], [0.5, '#3fc0d0'], [1, '#1f7f90']], inner: '#f2c14e', innerAlpha: 0.45,
    junction: (x, y, cs) => { const q = cs * 0.06; return `<path d="M${x} ${n1(y - q)} L${n1(x + q * 0.3)} ${n1(y - q * 0.3)} L${n1(x + q)} ${y} L${n1(x + q * 0.3)} ${n1(y + q * 0.3)} L${x} ${n1(y + q)} L${n1(x - q * 0.3)} ${n1(y + q * 0.3)} L${n1(x - q)} ${y} L${n1(x - q * 0.3)} ${n1(y - q * 0.3)} Z" fill="#f2c14e" opacity=".6"/>`; },
    corner: (x, y, sx, sy, cs) => {
      const cx = x + sx * 4, cy = y + sy * 4, rr = cs * 0.2;
      let s = `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(rr * 1.05)}" fill="#0c2238" stroke="#f2c14e" stroke-width="1.2"/>`;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2, px = n1(cx + Math.cos(a) * rr * 0.52), py = n1(cy + Math.sin(a) * rr * 0.52);
        s += `<ellipse cx="${px}" cy="${py}" rx="${n1(rr * 0.36)}" ry="${n1(rr * 0.16)}" transform="rotate(${n1((a * 180) / Math.PI)} ${px} ${py})" fill="${k % 2 ? '#3fc0d0' : '#e5735c'}"/>`;
      }
      return s + `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(rr * 0.2)}" fill="#f2c14e"/>`;
    },
  },
  draw(K, Z) {
    const G = Z.ground, BZ = Z.B + 10, r = rand(12);
    const P = { body: '#0d1a30', dome: '#22385a', domeLit: '#4f6f96', domeDark: '#0f1d34', lit: '#6f8fb8', win: '#ffcf7a', gold: '#f2c14e' };
    let o = K.bg([[0, '#08122a'], [0.4, '#13234a'], [0.75, '#2a2f5e'], [0.92, '#5a3f66'], [1, '#8a5a62']]);
    o += '<!--UPPER-->';
    // Moon (key light) and stars.
    const mx = Z.R - 84, my = Z.T + 120;
    o += K.glow(mx, my, 260, '#cfe0ff', 0.25) + `<g transform="translate(${n1(mx)} ${n1(my)})"><circle r="27" fill="#f7ebc4"/><circle cx="12" cy="-8" r="24" fill="#0f1c3a"/></g>` + glint(mx - 40, my - 8, 5, '#f7ebc4', 0.9);
    let stars = '';
    for (let i = 0; i < 80; i++) {
      const x = Z.L + r() * Z.W, y = Z.T + r() * Z.H * 0.75;
      if (inBoard(Z, x, y)) continue;
      const rr = 0.5 + r() * 1.2, op = 0.3 + r() * 0.5;
      if (i % 6 === 0) o += K.light(x, y, rr * 1.6, '#fff6d8', 0.95, op * 0.6);
      else stars += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(rr)}" opacity="${n1(op)}"/>`;
    }
    o += `<g fill="#fff6d8">${stars}</g>`;
    // Quiet middle: Iznik eight-point star lattice, very faint.
    o += K.tile(`<g fill="none" stroke="#8fd8ec" stroke-width="1.2"><path d="M40 8 L48 32 L72 40 L48 48 L40 72 L32 48 L8 40 L32 32 Z"/><circle cx="40" cy="40" r="6"/></g><g fill="#f2c14e"><circle cx="0" cy="0" r="2.4"/><circle cx="80" cy="0" r="2.4"/><circle cx="0" cy="80" r="2.4"/><circle cx="80" cy="80" r="2.4"/></g>`, 80, 0.06) + K.grain(0.06);
    // FAR: the bridge, hazy, its cables strung with lights, across the bottom behind everything.
    const by = G - clamp(Z.room * 0.3 + 40, 50, 120), tH = clamp(Z.room * 0.5 + 100, 130, 260);
    const t1 = Z.L + Z.W * 0.08, t2 = Z.R - Z.W * 0.08;
    let br = `<g opacity=".7"><rect x="${n1(Z.L)}" y="${n1(by)}" width="${n1(Z.W)}" height="5" fill="#33456e"/>`;
    for (const tx of [t1, t2]) br += `<rect x="${n1(tx - 5)}" y="${n1(by - tH)}" width="10" height="${n1(tH + 30)}" fill="#2a3a60"/><rect x="${n1(tx - 8)}" y="${n1(by - tH * 0.62)}" width="16" height="4" fill="#2a3a60"/>`;
    br += `<path d="M${n1(Z.L - 40)} ${n1(by - 10)} Q${n1((Z.L + t1) / 2)} ${n1(by - 6)} ${n1(t1)} ${n1(by - tH)} Q${n1((t1 + t2) / 2)} ${n1(by + tH * 0.05)} ${n1(t2)} ${n1(by - tH)} Q${n1((t2 + Z.R) / 2)} ${n1(by - 6)} ${n1(Z.R + 40)} ${n1(by - 10)}" stroke="#4a5f8e" stroke-width="2" fill="none"/>`;
    let hang = '';
    const bulbs: string[] = ['', '', ''];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, x = t1 + (t2 - t1) * t, yy = (1 - t) * (1 - t) * (by - tH) + 2 * (1 - t) * t * (by + tH * 0.05) + t * t * (by - tH);
      hang += `M${n1(x)} ${n1(yy)}V${n1(by)}`;
      const c = ['#ffcf7a', '#8fe6f0', '#ff9fd0'][i % 3];
      // Every fourth bulb twinkles (a light at 70% like the rest of the bridge).
      if (i % 4 === 0) br += K.light(x, yy, 2.4, c, 0.75, 0.5);
      else bulbs[i % 3] += `<circle cx="${n1(x)}" cy="${n1(yy)}" r="1.7"/>`;
    }
    br += `<path d="${hang}" stroke="#4a5f8e" stroke-width=".8" opacity=".5"/>` + bulbs.map((b, i) => `<g fill="${['#ffcf7a', '#8fe6f0', '#ff9fd0'][i]}">${b}</g>`).join('');
    o += br + `</g>`;
    o += `<rect x="${n1(Z.L)}" y="${n1(by - tH)}" width="${n1(Z.W)}" height="${n1(tH + 40)}" fill="${K.lin([[0, '#5a3f66', 0], [1, '#6a4a6e', 0.35]])}"/>`;
    // MID: two mosques, balanced not mirrored: left with four minarets, right with six.
    const ms = Math.min(clamp(Z.room * 0.9 + 150, 190, 380), Math.max(120, (G - 6 - Z.gb - 8) / 0.72));
    o += mosque(K, Z, Z.L + ms * 0.42, G - 6, ms, [[-0.62, 1.05, 9], [0.62, 1.05, 9], [-0.36, 0.78, 7], [0.36, 0.78, 7]], P, 1);
    o += mosque(K, Z, Z.R - ms * 0.42, G - 6, ms * 0.92, [[-0.7, 1.08, 9], [0.7, 1.08, 9], [-0.52, 0.95, 8], [0.52, 0.95, 8], [-0.34, 0.8, 7], [0.34, 0.8, 7]], P, 2);
    // NEAR: the water with reflections.
    o += `<rect x="${n1(Z.L)}" y="${n1(G - 8)}" width="${n1(Z.W)}" height="${n1(BZ - G + 8)}" fill="${K.lin([[0, '#1b2f55'], [1, '#081428']])}"/>`;
    let ripples = '';
    for (let i = 0; i < 40; i++) {
      const x = Z.L + r() * Z.W, yy = G + r() * Math.max(10, BZ - G - 10), w = 6 + r() * 22, c = r() > 0.3 ? '#ffcf7a' : '#8fe6f0', op = 0.15 + r() * 0.45;
      if (i % 5 === 0) o += K.light(x + w / 2, yy + 0.8, 3, c, 0.6, 0);
      ripples += `<rect x="${n1(x)}" y="${n1(yy)}" width="${n1(w)}" height="1.6" rx=".8" fill="${c}" opacity="${n1(op)}"/>`;
    }
    o += ripples;
    // A ferry crossing slowly, and gulls.
    const fy = G + 4, fx = Z.cx - 40;
    o += K.mover(`<g transform="translate(${n1(fx)} ${n1(fy - 14)})"><path d="M0 14 L80 14 L74 22 L6 22 Z" fill="#0d1a30"/><rect x="10" y="6" width="58" height="8" fill="#e8eef6"/><rect x="18" y="0" width="38" height="6" fill="#e8eef6"/><rect x="44" y="-8" width="6" height="8" fill="#e5533c"/><g fill="#ffcf7a">${Array.from({ length: 8 }, (_, i) => `<rect x="${13 + i * 7}" y="8" width="4" height="3"/>`).join('')}</g><rect x="0" y="22" width="80" height="2" fill="#ffcf7a" opacity=".3"/></g>`,
      [fx - 2, fy - 24, 84, 36], Z.W * 0.18, 0, 40);
    for (const [dx, dy, k] of [[40, 230, 1], [86, 270, 0.8], [60, 320, 0.6]]) {
      for (const side of [1, -1]) {
        const x = side > 0 ? Z.L + dx : Z.R - dx, y = Z.T + dy;
        o += K.mover(`<path d="M${n1(x - 11 * k)} ${n1(y)} q${n1(5.5 * k)} ${n1(-6 * k)} ${n1(11 * k)} 0 q${n1(5.5 * k)} ${n1(-6 * k)} ${n1(11 * k)} 0" stroke="#e8eef6" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
          [x - 13 * k, y - 8 * k, 26 * k, 12 * k], 10 * k * side, -6 * k, 7 + dx / 20, dx / 30);
      }
    }
    return o;
  },
};
