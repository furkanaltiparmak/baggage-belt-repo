// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/sakura.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: sakura. Hanami by a river in the morning: one great cherry tree on the left, its blossom clouds in the
// left gutter and over the bank, a red arched bridge over the river behind the board, a stone lantern on the
// right bank, petals drifting.
// Board: pale hinoki wood, thin and precise; kumiko lattice squares in two opposite corners (lower left, upper
// right); the cells are rice-paper pale. No junction ornament.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band } = NT3_LIB;

  function cherry(K, x, base, h, spread, seed) {
    // gnarled trunk and limbs, then layered blossom clouds (shadow pink → light pink → highlights)
    const r = R(seed);
    let o = `<path d="M${x - 12} ${base} C${x - 6} ${base - h * 0.3} ${x + 10} ${base - h * 0.45} ${x + 4} ${base - h * 0.62} L${x + 14} ${base - h * 0.6} C${x + 22} ${base - h * 0.42} ${x + 10} ${base - h * 0.25} ${x + 14} ${base} Z" fill="${K.lin([[0, '#3a2a2e'], [1, '#5a4044']], 0, 0, 1, 0)}"/>`;
    const limbs = [];
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.42, L = h * (0.28 + r() * 0.18), sx = x + 8, sy = base - h * (0.45 + r() * 0.12); const ex = sx + Math.cos(a) * L * spread, ey = sy + Math.sin(a) * L; limbs.push([ex, ey]); o += `<path d="M${f1(sx)} ${f1(sy)} Q${f1((sx + ex) / 2 + (r() - 0.5) * 30)} ${f1((sy + ey) / 2)} ${f1(ex)} ${f1(ey)}" stroke="#3a2a2e" stroke-width="${f1(6 - i * 0.5)}" fill="none" stroke-linecap="round"/>`; }
    const cloud = (cx, cy, rr) => {
      let c = '';
      for (let k = 0; k < 7; k++) { const a = r() * Math.PI * 2, d = rr * r() * 0.6; c += `<circle cx="${f1(cx + Math.cos(a) * d)}" cy="${f1(cy + Math.sin(a) * d * 0.7 + rr * 0.15)}" r="${f1(rr * (0.45 + r() * 0.25))}" fill="#e89ab4"/>`; }
      for (let k = 0; k < 7; k++) { const a = r() * Math.PI * 2, d = rr * r() * 0.55; c += `<circle cx="${f1(cx + Math.cos(a) * d)}" cy="${f1(cy + Math.sin(a) * d * 0.7)}" r="${f1(rr * (0.38 + r() * 0.22))}" fill="#ffc4d6"/>`; }
      for (let k = 0; k < 14; k++) { const a = r() * Math.PI * 2, d = rr * r() * 0.7; c += `<circle cx="${f1(cx + Math.cos(a) * d - rr * 0.1)}" cy="${f1(cy + Math.sin(a) * d * 0.6 - rr * 0.15)}" r="${f1(1.6 + r() * 2.4)}" fill="#fff0f5"/>`; }
      return c;
    };
    limbs.forEach(([ex, ey], i) => (o += cloud(ex, ey, h * (0.12 + (i % 3) * 0.03))));
    o += cloud(x + 10, base - h * 0.72, h * 0.18);
    return o;
  }
  function toro(K, x, base, s) {
    // stone lantern: base, shaft, light box with glowing window, curved roof, jewel
    return `<g transform="translate(${x} ${base}) scale(${s})">`
      + `<rect x="-14" y="-8" width="28" height="8" fill="#8a8a8e"/><rect x="-5" y="-40" width="10" height="32" fill="#9a9a9e"/><rect x="-12" y="-46" width="24" height="6" fill="#8a8a8e"/>`
      + `<rect x="-10" y="-64" width="20" height="18" fill="#9a9a9e"/><rect x="-5" y="-60" width="10" height="10" fill="#ffd28a"/>` + K.glow(0, -55, 22, '#ffd28a', 0.5)
      + `<path d="M-20 -64 Q0 -74 20 -64 L14 -70 Q0 -78 -14 -70 Z" fill="#7a7a7e"/><circle cx="0" cy="-80" r="4" fill="#8a8a8e"/>`
      + `<path d="M-14 -8 h28" stroke="#5a5a5e" stroke-width="1"/><path d="M5 -40 v32" stroke="#6a6a6e" stroke-width="1"/></g>`;
  }

  T.sakura = {
    base: 0x3a2a3a,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The bank goes on: a second, smaller cherry on the left, and on the right a little torii half in the pond
      // (kept low, it never meets the red bridge).
      const top = Math.max(Z.gb + 40, G - 70);
      if (B.has(-1)) o += B.big(-1, cherry(K, B.at(-1, 130), top + 10, clamp(top - Z.gb + 220, 180, 380) * 0.7, 0.9, 14));
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 120), b = top - 4, w = 90, h = 80;
        o += `<path d="M${x - w / 2 + 12} ${b} v-${h} M${x + w / 2 - 12} ${b} v-${h}" stroke="#d8402e" stroke-width="7"/><path d="M${x - w / 2 - 6} ${b - h} q${w / 2 + 6} -10 ${w + 12} 0" stroke="#2a1a1a" stroke-width="8" fill="none"/><path d="M${x - w / 2 + 2} ${b - h + 16} h${w - 4}" stroke="#d8402e" stroke-width="5"/>`;
        o += `<path d="M${x - w / 2 + 12} ${b + 4} v${h * 0.4} M${x + w / 2 - 12} ${b + 4} v${h * 0.4}" stroke="#d8402e" stroke-width="7" opacity=".25"/>`;
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(63);
      const hz = g.y + g.h * 0.38;
      let o = K.bg([[0, '#9ec4e8'], [0.5, '#d6e4f2'], [0.85, '#fbe4ea'], [1, '#ffe8e0']]);
      // soft morning sun haze from the upper right
      o += K.glow(Z.R, Z.roadY + 60, 520, '#fff6e0', 0.5);
      // FAR: misty hills in layers, and a temple roof among trees (behind the board)
      o += `<path d="M${Z.L - 20} ${hz} Q${Z.L + Z.W * 0.25} ${hz - 130} ${Z.L + Z.W * 0.5} ${hz - 70} T${Z.R + 20} ${hz - 100} V${hz + 4} H${Z.L - 20} Z" fill="#b9c6dc" opacity=".8"/>`;
      o += `<path d="M${Z.L - 20} ${hz} Q${Z.L + Z.W * 0.35} ${hz - 60} ${Z.L + Z.W * 0.7} ${hz - 30} T${Z.R + 20} ${hz - 40} V${hz + 4} H${Z.L - 20} Z" fill="#a4b8cf"/>`;
      const C = Z.F || Z; // the pagoda and the red bridge follow the focus scene
      const tx = C.L + C.W * 0.72;
      o += `<rect x="${tx - 26}" y="${hz - 46}" width="52" height="20" fill="#7a6a7a"/><path d="M${tx - 40} ${hz - 44} Q${tx} ${hz - 64} ${tx + 40} ${hz - 44} L${tx + 30} ${hz - 54} Q${tx} ${hz - 70} ${tx - 30} ${hz - 54} Z" fill="#4a4a5e"/>`;
      for (let i = 0; i < 14; i++) o += `<circle cx="${f1(Z.L + r() * Z.W)}" cy="${f1(hz - 6 - r() * 20)}" r="${f1(10 + r() * 14)}" fill="${r() > 0.5 ? '#f3c4d4' : '#8aa48a'}" opacity=".7"/>`;
      // the river, pale and still, reflecting the sky and blossom (behind the board)
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#c9dcec'], [0.5, '#9fbcd6'], [1, '#7a9cbc']])}"/>`;
      for (let i = 0; i < 24; i++) o += `<rect x="${f1(Z.L + r() * Z.W)}" y="${f1(hz + 10 + r() * (Z.gb - hz))}" width="${f1(20 + r() * 50)}" height="1.4" fill="#ffffff" opacity="${(0.2 + r() * 0.3).toFixed(2)}">${i % 5 === 0 ? K.twinkle(0.1, 0.6, 3 + r() * 2, r() * 3) : ''}</rect>`;
      // the red arched bridge over the river, behind the board, slightly right of centre
      o += '<g opacity=".3">'; // behind the cells: kept quiet so the bags read first
      const bx = C.L + C.W * 0.42, bw = C.W * 0.46, by = hz + (Z.gb - hz) * 0.42;
      o += `<path d="M${bx} ${f1(by + 20)} Q${f1(bx + bw / 2)} ${f1(by - 50)} ${f1(bx + bw)} ${f1(by + 20)}" stroke="#c8402e" stroke-width="8" fill="none"/><path d="M${bx} ${f1(by + 4)} Q${f1(bx + bw / 2)} ${f1(by - 66)} ${f1(bx + bw)} ${f1(by + 4)}" stroke="#d9503a" stroke-width="3" fill="none"/>`;
      for (let k = 1; k < 10; k++) { const t = k / 10, px = bx + bw * t, py1 = (1 - t) * (1 - t) * (by + 4) + 2 * (1 - t) * t * (by - 66) + t * t * (by + 4), py2 = (1 - t) * (1 - t) * (by + 20) + 2 * (1 - t) * t * (by - 50) + t * t * (by + 20); o += `<path d="M${f1(px)} ${f1(py1)} V${f1(py2)}" stroke="#c8402e" stroke-width="2"/>`; }
      o += `<path d="M${bx} ${f1(by + 26)} Q${f1(bx + bw / 2)} ${f1(by + 90)} ${f1(bx + bw)} ${f1(by + 26)}" stroke="#c8402e" stroke-width="3" fill="none" opacity=".25"/>`; // reflection
      o += '</g>';
      // NEAR: grassy bank along the bottom, petals on the grass
      const top = Math.max(Z.gb + 40, G - 70);
      o += `<path d="M${Z.L - 20} ${BZ} L${Z.L - 20} ${top} Q${Z.cx} ${top + 12} ${Z.R + 20} ${top - 6} L${Z.R + 20} ${BZ} Z" fill="${K.lin([[0, '#9cc48a'], [1, '#6a9a5e']])}"/>`;
      for (let i = 0; i < 30; i++) o += `<ellipse cx="${f1(Z.L + r() * Z.W)}" cy="${f1(top + 6 + r() * (BZ - top - 10))}" rx="2.4" ry="1.4" fill="#ffd0dc" opacity=".85"/>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // RIGHT: the stone lantern and a picnic mat with a tea set
      const ls = clamp((top - Z.gb) / 110, 0.8, 1.5);
      o += toro(K, Z.R - 40 * ls, top + 6, ls);
      const mx = Z.L + Z.W * 0.56, my = top + 18;
      o += `<path d="M${mx - 50} ${my} L${mx + 40} ${my - 6} L${mx + 56} ${my + 14} L${mx - 36} ${my + 20} Z" fill="#c84a4a"/><path d="M${mx - 50} ${my} L${mx + 40} ${my - 6} L${mx + 56} ${my + 14} L${mx - 36} ${my + 20} Z" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="4 4" opacity=".6"/>`;
      o += `<ellipse cx="${mx}" cy="${my + 4}" rx="9" ry="4" fill="#5a7a6a"/><rect x="${mx - 7}" y="${my - 6}" width="14" height="10" rx="4" fill="#6a8a7a"/><circle cx="${mx + 16}" cy="${my + 6}" r="4" fill="#f2efe6"/><circle cx="${mx - 18}" cy="${my + 8}" r="4" fill="#f2efe6"/>`;
      // LEFT: the great cherry tree; its crown kept to the left gutter and the bank
      const chH = clamp(top - Z.gb + 120 + (Z.gutL > 120 ? 160 : 0), 200, 560);
      const spread = Z.gutL > 120 ? 1 : 0.5;
      o += cherry(K, Z.L + clamp(Z.gutL * 0.4, 20, 70), top + 10, chH, spread, 4);
      // petals drifting across the screen (one light layer)
      for (let i = 0; i < 18; i++) { const xx = Z.L + r() * Z.W, yy = Z.T + r() * Z.H * 0.6; o += `<ellipse cx="${f1(xx)}" cy="${f1(yy)}" rx="3.2" ry="2" fill="#ffc4d6" opacity=".85">${K.fall(60 + r() * 60, Z.H * 0.45, 16 + r() * 10, r() * 20)}</ellipse>`; }
      o += K.grain(0.04);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 9, 11), r = R(6);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${K.lin([[0, '#2a2030', 0.32], [1, '#2a2030', 0.42]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#fff8f0', 0.1], [1, '#fff8f0', 0.04]]), dark: '#1a1220', darkA: 0.45, darkW: 2.4, light: '#fff0e0', lightA: 0.7, lightW: 1, r: C.cs * 0.04 });
      o += C.spin;
      // hinoki: pale, fine straight grain, precise mitred corners
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" fill="none" stroke="${K.lin([[0, '#f2dcb8'], [1, '#c9a87a']])}" stroke-width="${b}"/>`;
      for (let i = 0; i < 40; i++) { const side = i % 4, t = r(); const d = side < 2 ? `M${f1(x0 + t * (w - 120))} ${f1((side ? y0 + h - b : y0) + 2 + r() * (b - 4))} h${f1(60 + r() * 80)}` : `M${f1((side === 2 ? x0 : x0 + w - b) + 2 + r() * (b - 4))} ${f1(y0 + t * (h - 120))} v${f1(60 + r() * 80)}`; o += `<path d="${d}" stroke="#a88a60" stroke-width=".5" opacity=".6"/>`; }
      for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x0 + w, y0, -1, 1], [x0, y0 + h, 1, -1], [x0 + w, y0 + h, -1, -1]]) o += `<path d="M${cx} ${cy} L${cx + sx * b} ${cy + sy * b}" stroke="#a88a60" stroke-width=".8"/>`;
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#8a6a44" stroke-width=".8"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#8a6a44" stroke-width=".8"/>`;
      // kumiko lattice squares (asanoha star) on two opposite corners, sitting on the frame
      const kumiko = (cx, cy) => {
        const q = 26; let p = `<rect x="${cx - q / 2}" y="${cy - q / 2}" width="${q}" height="${q}" fill="#e9d2ac" stroke="#8a6a44" stroke-width="1"/>`;
        const c = [cx, cy];
        for (const [ax, ay] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [1, 0], [0, 1], [-1, 0]]) p += `<path d="M${c[0]} ${c[1]} L${cx + (ax * q) / 2} ${cy + (ay * q) / 2}" stroke="#8a6a44" stroke-width=".8"/>`;
        for (const [ax, ay] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p += `<path d="M${cx + (ax * q) / 2} ${cy} L${cx} ${cy + (ay * q) / 2} M${cx + (ax * q) / 4} ${cy + (ay * q) / 4} L${cx + (ax * q) / 2} ${cy + (ay * q) / 2}" stroke="#8a6a44" stroke-width=".7"/>`;
        return p + `<circle cx="${cx}" cy="${cy}" r="2" fill="#c84a6a"/>`;
      };
      o += kumiko(x0 + 6, y0 + h - 6) + kumiko(x0 + w - 6, y0 + 6);
      return o;
    },
  };
})();
