// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/cappadocia.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: cappadocia. Dawn over the valley: a cluster of fairy chimneys with lit cave windows on the left, a single
// tall chimney with a basalt cap on the right, balloons rising behind the board and in the gutters, the sun coming up
// from the right, a terraced vineyard at the front.
// Board: carved tuff (soft volcanic stone), warm and porous; a row of pigeon-house niches along the bottom edge.
// Junctions: tiny carved dots.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band } = NT3_LIB;
  function chimney(K, x, base, w, h, capC, lit, r) {
    w = Math.max(w, h * 0.3); // fairy chimneys are stout cones, never poles
    let o = `<path d="M${f1(x - w / 2)} ${base} C${f1(x - w * 0.45)} ${f1(base - h * 0.5)} ${f1(x - w * 0.28)} ${f1(base - h * 0.9)} ${f1(x - w * 0.12)} ${f1(base - h)} L${f1(x + w * 0.12)} ${f1(base - h)} C${f1(x + w * 0.28)} ${f1(base - h * 0.9)} ${f1(x + w * 0.45)} ${f1(base - h * 0.5)} ${f1(x + w / 2)} ${base} Z" fill="${K.lin([[0, '#c8946a'], [0.55, '#f2c89a'], [1, '#e8b080']], 0, 0, 1, 0)}"/>`;
    o += `<path d="M${f1(x + w * 0.12)} ${f1(base - h)} C${f1(x + w * 0.28)} ${f1(base - h * 0.9)} ${f1(x + w * 0.45)} ${f1(base - h * 0.5)} ${f1(x + w / 2)} ${base}" stroke="#ffe6c0" stroke-width="2" fill="none" opacity=".7"/>`;
    o += `<ellipse cx="${x}" cy="${f1(base - h - 2)}" rx="${f1(w * 0.24)}" ry="${f1(w * 0.1)}" fill="${capC}"/>`;
    for (let k = 0; k < 3; k++) o += `<path d="M${f1(x - w * 0.4)} ${f1(base - h * (0.2 + k * 0.2))} q${f1(w * 0.4)} 4 ${f1(w * 0.8)} 0" stroke="#a8744a" stroke-width=".8" fill="none" opacity=".5"/>`;
    for (let k = 0; k < lit; k++) { const wx = x - w * 0.22 + r() * w * 0.36, wy = base - h * (0.25 + r() * 0.5); o += `<path d="M${f1(wx - 3)} ${f1(wy + 5)} v-5 a3 3 0 0 1 6 0 v5 Z" fill="${r() > 0.35 ? '#ffc26a' : '#5a3a2a'}"/>`; }
    return o;
  }
  function balloon(K, x, y, s, c1, c2, i) {
    let o = `<g><g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s)})"><path d="M0 -26 C16 -26 22 -12 18 0 C14 10 6 16 4 20 H-4 C-6 16 -14 10 -18 0 C-22 -12 -16 -26 0 -26 Z" fill="${c1}"/>`;
    o += `<path d="M0 -26 C6 -26 8 -12 7 0 C6 10 3 16 2 20 H-2 C-3 16 -6 10 -7 0 C-8 -12 -6 -26 0 -26 Z" fill="${c2}"/><path d="M-14 -16 Q-12 -22 -6 -24" stroke="#fff" stroke-width="1.6" fill="none" opacity=".5"/>`;
    o += `<path d="M-4 20 L-3 26 M4 20 L3 26" stroke="#4a3020" stroke-width=".8"/><rect x="-3.5" y="26" width="7" height="5" fill="#8a5a30"/>${i === 0 ? '<path d="M-2 20 l2 -6 l2 6" fill="#ffb04a" opacity=".9"/>' : ''}</g>`;
    return o + `${K.drift(6, -40, 40 + i * 8, i * 4)}</g>`;
  }

  T.cappadocia = {
    base: 0x6a3a2a,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The valley widens: a row of smaller fairy chimneys on the left in the haze, and on the right a dovecote
      // cliff with dark niches. More balloons are not added; three is the story.
      const top = Math.max(Z.gb + 40, G - 60), rr = R(91);
      if (B.has(-1)) { const x = B.at(-1, 160); o += `<g opacity=".8">${chimney(K, x, top + 6, 48, 150, '#7a5a48', 3, rr)}${chimney(K, x + 56, top + 8, 40, 110, '#6a4a3a', 2, rr)}${chimney(K, x - 50, top + 8, 44, 120, '#7a5a48', 3, rr)}</g>`; }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 150), h = 170, w = 160;
        o += `<path d="M${x - w / 2} ${top + 6} V${top - h * 0.7} Q${x - w * 0.3} ${top - h} ${x} ${top - h * 0.95} Q${x + w * 0.35} ${top - h * 0.9} ${x + w / 2} ${top - h * 0.6} V${top + 6} Z" fill="${K.lin([[0, '#e8b88a'], [1, '#b8805a']], 0, 0, 1, 0)}"/>`;
        for (let i = 0; i < 9; i++) { const nx = x - w * 0.35 + (i % 3) * w * 0.3 + (i % 2) * 6, ny = top - h * 0.7 + Math.floor(i / 3) * 40; o += `<path d="M${nx} ${ny + 14} v-8 q6 -8 12 0 v8 Z" fill="#4a2a24"/>`; }
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(143);
      const hz = g.y + g.h * 0.55;
      let o = K.bg([[0, '#3a4a8a'], [0.35, '#a878a8'], [0.65, '#f2a07a'], [1, '#ffd2a0']]);
      // sun rising from the right, outside the board
      const C = Z.F || Z; // sun/moon sit where the focus scene puts them, also in the wide layer
      const sx = C.R - clamp(C.gutR * 0.4, 10, 80), sy = hz - 20;
      o += K.glow(sx, sy, 420, '#fff0c0', 0.45) + `<circle cx="${sx}" cy="${sy}" r="24" fill="#fff4d8" opacity=".9"/>`;
      // FAR: mesa ridges and a valley of small chimneys (behind the board)
      o += `<path d="M${Z.L - 20} ${hz - 30} L${Z.L + Z.W * 0.2} ${hz - 60} H${Z.L + Z.W * 0.45} L${Z.L + Z.W * 0.55} ${hz - 40} H${Z.L + Z.W * 0.8} L${Z.R + 20} ${hz - 70} V${hz + 20} H${Z.L - 20} Z" fill="#c88a7a" opacity=".7"/>`;
      for (let i = 0; i < 22; i++) { const xx = Z.L + r() * Z.W, h = 20 + r() * 40, w = 10 + r() * 10; o += `<path d="M${f1(xx - w / 2)} ${f1(hz + 10)} Q${f1(xx)} ${f1(hz + 10 - h * 1.5)} ${f1(xx + w / 2)} ${f1(hz + 10)} Z" fill="#d89a7a" opacity=".85"/>`; }
      o += `<rect x="${Z.L}" y="${hz + 6}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#d8a07a'], [1, '#a86a4a']])}"/>`;
      // balloons: behind the board (pale, small) and in the gutters (bright, larger)
      const bc = [['#e5533a', '#ffd23f'], ['#2a8ae0', '#ffffff'], ['#5fd08a', '#ffd23f'], ['#c86aff', '#ffb0d0'], ['#ff8a3a', '#2a4a8a'], ['#ffd23f', '#e5533a']];
      for (let i = 0; i < 6; i++) { const xx = Z.L + Z.W * (0.12 + i * 0.15), yy = g.y + 40 + ((i * 97) % Math.max(60, hz - g.y - 60)); o += `<g opacity=".55">${balloon(K, xx, yy, 0.6, bc[i][0], bc[i][1], i + 3)}</g>`; }
      const gl = Z.L + clamp(Z.gutL * 0.5, 22, 110), gr = Z.R - clamp(Z.gutR * 0.5, 22, 110);
      o += balloon(K, gl, g.y + g.h * 0.22, clamp(Z.gutL / 60, 0.9, 1.8), '#e5533a', '#ffd23f', 0) + balloon(K, gr, g.y + g.h * 0.12, clamp(Z.gutR / 70, 0.7, 1.4), '#2a8ae0', '#ffffff', 1);
      // NEAR: vineyard terraces
      const top = Math.max(Z.gb + 40, G - 60);
      o += `<path d="M${Z.L - 20} ${BZ} L${Z.L - 20} ${top} Q${Z.cx} ${top - 8} ${Z.R + 20} ${top + 4} L${Z.R + 20} ${BZ} Z" fill="#8a5a3a"/>`;
      for (let k = 0; k < 3; k++) { const y = top + 8 + k * 12; for (let x = Z.L + (k % 2) * 8; x < Z.R; x += 16) o += `<circle cx="${x}" cy="${y}" r="4" fill="${k % 2 ? '#5a7a3a' : '#6a8a3a'}"/>`; }
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: the cluster of chimneys, the tallest rising into the left gutter (outside the board)
      const ch = clamp(top - Z.gb + (Z.gutL > 100 ? 220 : 60), 130, 440), rr = R(5);
      o += chimney(K, Z.L + 76, top + 6, 60, ch * 0.62, '#6a4a3a', 4, rr) + chimney(K, Z.L + 128, top + 8, 50, ch * 0.45, '#5a3a2a', 3, rr) + chimney(K, Z.L + clamp(Z.gutL * 0.4, 26, 60), top + 4, 64, ch, '#4a3428', 5, rr);
      // RIGHT: the single tall chimney with its basalt cap
      const rh = clamp(top - Z.gb + (Z.gutR > 100 ? 260 : 80), 140, 480);
      o += chimney(K, Z.R - clamp(Z.gutR * 0.4, 24, 60), top + 6, 54, rh, '#2a2028', 3, rr);
      o += K.grain(0.05);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 11, 15), r = R(16);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="10" fill="${K.lin([[0, '#3a1e14', 0.34], [1, '#3a1e14', 0.44]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#fff0dc', 0.08], [1, '#fff0dc', 0.03]]), dark: '#2a140a', darkA: 0.5, darkW: 2.6, light: '#ffd8b0', lightA: 0.62, lightW: 1.1, r: C.cs * 0.16 });
      for (const j of C.junc) o += `<circle cx="${f1(j.x)}" cy="${f1(j.y)}" r="1.8" fill="#2a140a" opacity=".5"/><circle cx="${f1(j.x + 0.5)}" cy="${f1(j.y + 0.5)}" r="1.8" fill="#ffd8b0" opacity=".25"/>`;
      o += C.spin;
      // carved tuff: soft rounded edges, porous
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" rx="12" fill="none" stroke="${K.lin([[0, '#f2c89a'], [0.5, '#d8a070'], [1, '#a8704a']])}" stroke-width="${b}"/>`;
      let pores = '';
      for (let i = 0; i < 180; i++) { const side = i % 4, t = r(); const [px, py] = side === 0 ? [x0 + t * w, y0 + 2 + r() * (b - 4)] : side === 1 ? [x0 + t * w, y0 + h - b + 2 + r() * (b - 4)] : side === 2 ? [x0 + 2 + r() * (b - 4), y0 + t * h] : [x0 + w - b + 2 + r() * (b - 4), y0 + t * h]; pores += `<circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(0.5 + r() * 1.2)}" fill="#8a5a3a" opacity=".45"/>`; }
      o += pores;
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="12" fill="none" stroke="#8a5a3a" stroke-width="1"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" rx="6" fill="none" stroke="#6a3a22" stroke-width="1.2"/><path d="M${x0 + 14} ${y0 + 2.5} H${x0 + w - 14}" stroke="#ffe6c0" stroke-width="1.2" opacity=".6"/>`;
      // pigeon-house niches along the bottom edge: small arched holes with a painted white rim, one with a pigeon
      const ny = y0 + h - b / 2;
      let ni = '', k = 0;
      for (let x = x0 + 36; x < x0 + w - 30; x += 30, k++) ni += `<path d="M${x - 4} ${ny + 4} v-4 a4 4 0 0 1 8 0 v4 Z" fill="#3a1e10"/><path d="M${x - 5} ${ny + 4} v-4 a5 5 0 0 1 10 0 v4" stroke="#fff6e8" stroke-width="1" fill="none" opacity=".75"/>`;
      o += ni;
      const pxg = x0 + 36 + 30 * 2;
      o += `<g><ellipse cx="${pxg + 2}" cy="${ny - 2}" rx="5" ry="3.4" fill="#d8dce6"/><circle cx="${pxg + 6}" cy="${ny - 5}" r="2.2" fill="#c8ccd6"/><path d="M${pxg + 8} ${ny - 5} l2 .6 l-2 .6" fill="#e8a040"/><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -1;0 0" dur="3s" repeatCount="indefinite"/></g>`;
      return o;
    },
  };
})();
