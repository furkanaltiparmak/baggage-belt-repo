// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/autumn.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: autumn. A forest path in late afternoon: shafts of low sunlight from the left through the trees, a red
// maple on the left, a golden oak on the right, the path winding back behind the board, leaf piles and an apple
// basket at the front, leaves falling.
// Board: warm oak; a carved leaf-and-vine moulding along the bottom edge; acorn caps on the two upper corners.
// Junctions: small wooden pegs.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band } = NT3_LIB;
  const maple = (x, y, s, rot, c) => `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${f1(s / 10)})" d="M0 10 L0 4 L-8 6 L-6 2 L-10 -2 L-5 -2 L-6 -8 L-2 -5 L0 -10 L2 -5 L6 -8 L5 -2 L10 -2 L6 2 L8 6 L0 4 Z" fill="${c}"/>`;
  function crown(K, cx, cy, rw, rh, cols, seed) {
    const r = R(seed); let o = '';
    for (let k = 0; k < 22; k++) { const a = r() * Math.PI * 2, d = r(); o += `<circle cx="${f1(cx + Math.cos(a) * rw * d * 0.8)}" cy="${f1(cy + Math.sin(a) * rh * d * 0.8)}" r="${f1(Math.min(rw, rh) * (0.22 + r() * 0.2))}" fill="${cols[k % cols.length]}"/>`; }
    for (let k = 0; k < 18; k++) { const a = r() * Math.PI * 2, d = r(); o += `<circle cx="${f1(cx - rw * 0.2 + Math.cos(a) * rw * d * 0.6)}" cy="${f1(cy - rh * 0.25 + Math.sin(a) * rh * d * 0.5)}" r="${f1(2 + r() * 4)}" fill="#fff0b0" opacity=".45"/>`; }
    return o;
  }

  T.autumn = {
    base: 0x4a2a14,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The park goes on: a row of young birches gone gold on the left, and a park lamp with a bench under a drift of
      // leaves on the right. The path keeps its curve.
      const top = Math.max(Z.gb + 40, G - 60);
      if (B.has(-1)) { const o0 = o.length;
        const x0 = B.at(-1, 200);
        for (let i = 0; i < 3; i++) { const x = x0 + i * 60, h = 170 - i * 24; o += `<path d="M${x} ${top + 10} v-${h}" stroke="#efe6da" stroke-width="5"/><path d="M${x} ${top - h * 0.3} h3 M${x - 2} ${top - h * 0.6} h3" stroke="#3a2a24" stroke-width="1.4"/>` + crown(K, x, top - h * 0.9, 34, h * 0.28, ['#f2c43a', '#ffd25a', '#e8a22a'], 20 + i); }
        o = o.slice(0, o0) + B.big(-1, o.slice(o0));
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 110), b = top + 12;
        o += `<path d="M${x - 46} ${b - 18} h70 M${x - 46} ${b - 26} h70" stroke="#6a3a24" stroke-width="4"/><path d="M${x - 40} ${b - 14} v14 M${x + 18} ${b - 14} v14" stroke="#2a2024" stroke-width="3"/>`;
        o += `<path d="M${x + 44} ${b} v-120 q0 -8 -10 -8" stroke="#2a2024" stroke-width="3" fill="none"/><path d="M${x + 26} ${b - 128} h16 l-3 10 h-10 Z" fill="#2a2024"/><circle cx="${x + 34}" cy="${b - 116}" r="4" fill="#ffe0a0"/>` + K.glow(x + 34, b - 116, 46, '#ffc870', 0.3);
        for (let i = 0; i < 9; i++) o += maple(x - 60 + i * 13, b - 2 - (i % 3) * 3, 4, i * 40, ['#e5333a', '#f2b43a', '#c8802a'][i % 3]);
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(93);
      const hz = g.y + g.h * 0.45;
      let o = K.bg([[0, '#f2b45a'], [0.45, '#e88a3a'], [0.8, '#a84a24'], [1, '#5a2a14']]);
      // low sun, far left, outside the board
      const C = Z.F || Z; // sun/moon sit where the focus scene puts them, also in the wide layer
      const sx = C.L + 10, sy = g.y + g.h * 0.25;
      o += K.glow(sx, sy, 400, '#fff0c0', 0.55);
      // FAR: a misty stand of trunks and golden canopy behind the board
      for (let i = 0; i < 18; i++) { const xx = Z.L + (i / 18) * Z.W + r() * 20, w = 6 + r() * 8; o += `<rect x="${f1(xx)}" y="${f1(hz - 260 - r() * 80)}" width="${f1(w)}" height="${f1(300 + r() * 80)}" fill="#7a3e22" opacity="${(0.35 + r() * 0.25).toFixed(2)}"/>`; }
      for (let i = 0; i < 10; i++) o += crown(K, Z.L + (i / 9) * Z.W, hz - 260 - r() * 80, 70, 50, ['#d9802e', '#c8602a', '#e8a03a'], 10 + i).replace(/fill="#fff0b0" opacity=".45"/g, 'fill="#fff0b0" opacity=".2"');
      o += `<rect x="${Z.L}" y="${hz - 200}" width="${Z.W}" height="220" fill="${K.lin([[0, '#f2b45a', 0], [1, '#f2b45a', 0.35]])}"/>`;
      // forest floor and the path winding back behind the board
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#8a4a22'], [1, '#4a2410']])}"/>`;
      o += '<g opacity=".5">'; // behind the cells: kept quiet so the bags read first
      o += `<path d="M${Z.cx + 10} ${hz} C${Z.cx - 40} ${hz + 80} ${Z.cx + Z.W * 0.25} ${hz + 180} ${Z.cx - Z.W * 0.05} ${BZ} L${Z.cx + Z.W * 0.32} ${BZ} C${Z.cx + Z.W * 0.4} ${hz + 200} ${Z.cx} ${hz + 90} ${Z.cx + 22} ${hz} Z" fill="${K.lin([[0, '#c89a5a'], [1, '#a8784a']])}"/>`;
      o += '</g>';
      for (let i = 0; i < 70; i++) o += maple(Z.L + r() * Z.W, hz + 10 + r() * (BZ - hz), 3 + r() * 3, r() * 360, ['#e5533a', '#f2a03a', '#c8402e', '#ffd23f'][i % 4]);
      // light shafts from the upper left, slanting right, over the whole scene (soft, additive)
      for (let i = 0; i < 4; i++) { const x = Z.L + Z.W * (0.05 + i * 0.22); o += `<path d="M${f1(x)} ${Z.roadY} L${f1(x + 60)} ${Z.roadY} L${f1(x + Z.W * 0.5 + 90)} ${BZ} L${f1(x + Z.W * 0.5)} ${BZ} Z" fill="#fff6d0" opacity="${(0.06 + (i % 2) * 0.03).toFixed(2)}"><animate attributeName="opacity" values="${(0.06 + (i % 2) * 0.03).toFixed(2)};${(0.11 + (i % 2) * 0.03).toFixed(2)};${(0.06 + (i % 2) * 0.03).toFixed(2)}" dur="${7 + i}s" repeatCount="indefinite"/></path>`; }
      // NEAR: leaf piles, the apple basket, mushrooms
      const top = Math.max(Z.gb + 40, G - 60);
      o += `<path d="M${Z.L - 20} ${BZ} L${Z.L - 20} ${top + 6} Q${Z.cx} ${top - 6} ${Z.R + 20} ${top + 8} L${Z.R + 20} ${BZ} Z" fill="#5a2a14"/>`;
      for (let i = 0; i < 60; i++) { const xx = Z.L + r() * Z.W, yy = top + r() * 30; o += maple(xx, yy, 5 + r() * 4, r() * 360, ['#e5533a', '#f2a03a', '#c8402e', '#ffd23f', '#a8502a'][i % 5]); }
      const bkx = Z.L + Z.W * 0.52, bky = top + 26;
      o += `<path d="M${bkx - 26} ${bky - 16} h52 l-6 24 h-40 Z" fill="#a8783a"/><path d="M${bkx - 26} ${bky - 16} h52 M${bkx - 24} ${bky - 8} h48 M${bkx - 22} ${bky} h44" stroke="#6a4a22" stroke-width="1.4"/><path d="M${bkx - 22} ${bky - 16} Q${bkx} ${bky - 44} ${bkx + 22} ${bky - 16}" stroke="#6a4a22" stroke-width="2.4" fill="none"/>`;
      for (let k = 0; k < 5; k++) o += `<circle cx="${bkx - 18 + k * 9}" cy="${bky - 18 - (k % 2) * 4}" r="6" fill="${k % 2 ? '#c8202e' : '#e8402e'}"/><circle cx="${bkx - 20 + k * 9}" cy="${bky - 20 - (k % 2) * 4}" r="1.6" fill="#fff" opacity=".6"/>`;
      o += `<circle cx="${bkx + 36}" cy="${bky + 4}" r="6" fill="#c8202e"/>`;
      for (const [mx, ms] of [[Z.L + Z.W * 0.36, 1], [Z.L + Z.W * 0.4, 0.7]]) o += `<rect x="${f1(mx - 2 * ms)}" y="${f1(top + 10 - 10 * ms)}" width="${f1(4 * ms)}" height="${f1(10 * ms)}" fill="#f2e6d0"/><path d="M${f1(mx - 9 * ms)} ${f1(top + 10 - 9 * ms)} Q${mx} ${f1(top + 10 - 22 * ms)} ${f1(mx + 9 * ms)} ${f1(top + 10 - 9 * ms)} Z" fill="#c8402e"/><circle cx="${f1(mx - 3 * ms)}" cy="${f1(top + 10 - 14 * ms)}" r="${f1(1.6 * ms)}" fill="#fff"/>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: red maple. RIGHT: golden oak. Trunks at the edges, crowns kept to the gutters/below the board
      const th = clamp(top - Z.gb + (Z.gutL > 100 ? 300 : 80), 160, 520);
      const lx = Z.L + clamp(Z.gutL * 0.35, 14, 60), rx = Z.R - clamp(Z.gutR * 0.35, 14, 60);
      o += `<path d="M${lx - 10} ${top + 10} Q${lx - 4} ${top - th * 0.5} ${lx - 2} ${top - th * 0.8} L${lx + 8} ${top - th * 0.8} Q${lx + 8} ${top - th * 0.5} ${lx + 14} ${top + 10} Z" fill="#4a2a1a"/>`;
      o += crown(K, lx + 10, top - th * 0.78, Math.max(50, Math.min(Z.gutL + 20, 140)), th * 0.22, ['#c8202e', '#e5333a', '#a8181e', '#f2603a'], 3);
      o += `<path d="M${rx - 12} ${top + 10} Q${rx - 8} ${top - th * 0.45} ${rx - 6} ${top - th * 0.75} L${rx + 6} ${top - th * 0.75} Q${rx + 6} ${top - th * 0.45} ${rx + 12} ${top + 10} Z" fill="#5a3a22"/>`;
      o += crown(K, rx - 6, top - th * 0.72, Math.max(50, Math.min(Z.gutR + 20, 140)), th * 0.24, ['#f2b43a', '#e89a2a', '#ffd25a', '#c8802a'], 7);
      // falling leaves (one layer)
      for (let i = 0; i < 16; i++) { const xx = Z.L + r() * Z.W, yy = Z.T + r() * Z.H * 0.5; o += `<g>${maple(xx, yy, 5, r() * 360, ['#e5533a', '#f2a03a', '#ffd23f'][i % 3])}${K.fall(50 + r() * 50, Z.H * 0.5, 14 + r() * 10, r() * 16)}</g>`; }
      o += K.grain(0.05);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 11, 14), r = R(12);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="4" fill="${K.lin([[0, '#2a1408', 0.36], [1, '#2a1408', 0.46]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#fff0d8', 0.07], [1, '#fff0d8', 0.03]]), dark: '#1a0c04', darkA: 0.55, darkW: 2.6, light: '#ffd8a0', lightA: 0.6, lightW: 1.1, r: C.cs * 0.1 });
      for (const j of C.junc) o += `<circle cx="${f1(j.x)}" cy="${f1(j.y)}" r="2.2" fill="#8a5a2a" opacity=".8"/><circle cx="${f1(j.x - 0.6)}" cy="${f1(j.y - 0.6)}" r="1" fill="#e8b878" opacity=".7"/>`;
      o += C.spin;
      // oak with grain and growth rings
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" rx="4" fill="none" stroke="${K.lin([[0, '#c8904a'], [0.5, '#a8703a'], [1, '#7a4a22']])}" stroke-width="${b}"/>`;
      for (let i = 0; i < 40; i++) { const side = i % 4, t = r(); const d = side < 2 ? `M${f1(x0 + t * (w - 100))} ${f1((side ? y0 + h - b : y0) + 2 + r() * (b - 4))} q30 ${f1((r() - 0.5) * 4)} ${f1(60 + r() * 60)} 0` : `M${f1((side === 2 ? x0 : x0 + w - b) + 2 + r() * (b - 4))} ${f1(y0 + t * (h - 100))} q${f1((r() - 0.5) * 4)} 30 0 ${f1(60 + r() * 60)}`; o += `<path d="${d}" stroke="#5a3418" stroke-width=".7" fill="none" opacity=".5"/>`; }
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="4" fill="none" stroke="#4a2a12" stroke-width="1.2"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#4a2a12" stroke-width="1.2"/><path d="M${x0 + 8} ${y0 + 2.5} H${x0 + w - 8}" stroke="#f2c890" stroke-width="1" opacity=".55"/>`;
      // carved leaf vine along the bottom edge (relief: dark under, light top)
      const vy = y0 + h - b / 2;
      let vp = `M${x0 + 20} ${vy}`;
      for (let x = x0 + 20; x < x0 + w - 20; x += 24) vp += ` q6 -4 12 0 q6 4 12 0`;
      o += `<path d="${vp}" stroke="#4a2a12" stroke-width="2.2" fill="none" transform="translate(.8 .8)"/><path d="${vp}" stroke="#e8b878" stroke-width="1.2" fill="none"/>`;
      for (let x = x0 + 32, k = 0; x < x0 + w - 24; x += 24, k++) { const dir = k % 2 ? -1 : 1; o += maple(x + 0.8, vy + dir * 4 + 0.8, 4.4, dir * 30, '#4a2a12') + maple(x, vy + dir * 4, 4.4, dir * 30, '#d9a060'); }
      // acorn caps on the two upper corners
      const acorn = (x, y) => `<ellipse cx="${x}" cy="${y + 4}" rx="7" ry="9" fill="#c8904a"/><ellipse cx="${x - 2}" cy="${y + 2}" rx="2" ry="4" fill="#f2c890" opacity=".6"/><path d="M${x - 10} ${y - 1} Q${x} ${y - 10} ${x + 10} ${y - 1} Q${x} ${y + 3} ${x - 10} ${y - 1} Z" fill="#6a4422"/><path d="M${x - 8} ${y - 2} l16 0 M${x - 6} ${y - 5} l12 0" stroke="#3a2412" stroke-width=".8"/><path d="M${x} ${y - 8} l2 -5" stroke="#3a2412" stroke-width="2"/>`;
      o += acorn(x0 + 4, y0 + 2) + acorn(x0 + w - 4, y0 + 2);
      return o;
    },
  };
})();
