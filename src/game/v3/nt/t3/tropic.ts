// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/tropic.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: tropic. Late afternoon on a lagoon: one great leaning palm on the left, overwater bungalows on a
// sandbar to the right, a reef-coloured lagoon behind the board, an outrigger canoe pulled up on the sand.
// Board: bamboo poles lashed with twine at the corners (lashings differ: two turns at the top, cross-lash below).
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band } = NT3_LIB;

  function palm(K, x, base, h, lean, seed) {
    // curving ringed trunk, crown of fronds with individual leaflets, coconuts; sun from the right
    const r = R(seed);
    const tx = x + lean, ty = base - h;
    let o = '';
    const n = 26;
    for (let i = 0; i < n; i++) {
      const t = i / n, t2 = (i + 1) / n;
      const ax = x + lean * t * t, ay = base - h * t, bx = x + lean * t2 * t2, by = base - h * t2;
      const wd = 9 - t * 4;
      o += `<path d="M${f1(ax - wd)} ${f1(ay)} L${f1(bx - wd + 0.6)} ${f1(by)} L${f1(bx + wd - 0.6)} ${f1(by)} L${f1(ax + wd)} ${f1(ay)} Z" fill="${i % 2 ? '#8a6a48' : '#7a5c3e'}"/>`;
      o += `<path d="M${f1(ax + wd * 0.3)} ${f1(ay)} L${f1(bx + wd * 0.3)} ${f1(by)} L${f1(bx + wd - 0.6)} ${f1(by)} L${f1(ax + wd)} ${f1(ay)} Z" fill="#d9b48a" opacity=".55"/>`;
    }
    const frond = (a, len, droop, shade) => {
      // a frond: rachis curve + leaflets along it
      const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.5 + droop;
      const mx = tx + Math.cos(a) * len * 0.5, my = ty + Math.sin(a) * len * 0.25 - len * 0.18;
      let f = '';
      for (let k = 1; k <= 14; k++) {
        const t = k / 15, px = (1 - t) * (1 - t) * tx + 2 * (1 - t) * t * mx + t * t * ex, py = (1 - t) * (1 - t) * ty + 2 * (1 - t) * t * my + t * t * ey;
        const L = len * 0.26 * Math.sin(t * Math.PI) + 4;
        f += `<path d="M${f1(px)} ${f1(py)} q${f1(L * 0.3)} ${f1(L * 0.6)} ${f1(L * 0.15)} ${f1(L)}" stroke="${shade}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M${f1(px)} ${f1(py)} q${f1(-L * 0.3)} ${f1(L * 0.6)} ${f1(-L * 0.15)} ${f1(L)}" stroke="${shade}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      }
      return f + `<path d="M${f1(tx)} ${f1(ty)} Q${f1(mx)} ${f1(my)} ${f1(ex)} ${f1(ey)}" stroke="#3c5a2a" stroke-width="2.2" fill="none"/>`;
    };
    const fronds = [[-2.9, 1, '#1f5a35'], [-2.3, 0.9, '#2a7040'], [-1.75, 0.75, '#2f7d46'], [-1.2, 0.85, '#3a9150'], [-0.6, 1, '#4aa65a'], [0.05, 0.95, '#3a9150'], [-3.4, 0.8, '#1f5a35']];
    const fl = clamp(h * 0.34, 70, 160);
    let crown = '';
    fronds.forEach(([a, k, c], i) => (crown += frond(a, fl * k, fl * 0.35 * (i % 2 ? 1 : 0.6), c)));
    o += `<g>${crown}${K.sway(tx, ty, 1.6, 7)}</g>`;
    o += `<circle cx="${f1(tx - 4)}" cy="${f1(ty + 6)}" r="6" fill="#5a3f22"/><circle cx="${f1(tx + 5)}" cy="${f1(ty + 8)}" r="6" fill="#6b4a28"/><circle cx="${f1(tx + 1)}" cy="${f1(ty + 13)}" r="5.5" fill="#4a331c"/>`;
    return o;
  }
  function bungalow(K, x, base, s) {
    // thatched overwater bungalow on stilts with a deck and a lit doorway
    return `<g transform="translate(${x} ${base}) scale(${s})">`
      + Array.from({ length: 5 }, (_, i) => `<rect x="${-26 + i * 13}" y="-14" width="2.4" height="22" fill="#5a4030"/>`).join('')
      + `<rect x="-32" y="-16" width="64" height="4" fill="#8a6a48"/><rect x="-22" y="-38" width="44" height="22" fill="#c9a77a"/><rect x="-4" y="-32" width="9" height="16" fill="#ffd28a"/>`
      + `<path d="M-30 -36 L0 -60 L30 -36 Z" fill="#b08a52"/><path d="M-30 -36 L0 -60 L0 -36 Z" fill="#8a6a3c" opacity=".6"/>`
      + Array.from({ length: 9 }, (_, i) => `<path d="M${-26 + i * 6.5} -36 l2 5" stroke="#7a5c30" stroke-width="1"/>`).join('')
      + `<path d="M-32 -14 h64" stroke="#3a2a1c" stroke-width="1"/><rect x="-32" y="8" width="64" height="3" fill="#ffd28a" opacity=".25"/></g>`;
  }
  function hibiscus(x, y, s, c) {
    let o = '';
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - 1.2; o += `<ellipse cx="${f1(x + Math.cos(a) * s * 0.55)}" cy="${f1(y + Math.sin(a) * s * 0.55)}" rx="${f1(s * 0.6)}" ry="${f1(s * 0.42)}" transform="rotate(${f1((a * 180) / Math.PI)} ${f1(x + Math.cos(a) * s * 0.55)} ${f1(y + Math.sin(a) * s * 0.55)})" fill="${c}"/>`; }
    return o + `<circle cx="${x}" cy="${y}" r="${f1(s * 0.22)}" fill="#7a1028"/><path d="M${x} ${y} l${f1(s * 0.6)} ${f1(-s * 0.6)}" stroke="#ffe27a" stroke-width="1.4"/>`;
  }

  T.tropic = {
    base: 0x0d4a4a,
    hideContainers: true, // the old corner fronds were containers sitting on the board's corners
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The lagoon goes on: a young palm on the far left leaning toward the board, and on the right a jetty walking
      // out to two more bungalows. The beach runs the full width.
      const hz = g.y + g.h * 0.3, sb = hz + Math.min(g.h * 0.5, 240), top = Math.max(Z.gb + 40, G - 110);
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 90);
        o += `<path d="M${F.R - 30} ${sb + 4} H${x + 130}" stroke="#8a6a4a" stroke-width="3"/>`;
        for (let px = F.R - 26; px < x + 130; px += 18) o += `<path d="M${f1(px)} ${sb + 4} v8" stroke="#6a4a34" stroke-width="2"/>`;
        o += bungalow(K, x, sb + 2, 0.62) + bungalow(K, x + 80, sb + 2, 0.5);
        // (sky/water piece: stays at its own distance, not enlarged)
      }
      o += `<path d="M${Z.L - 20} ${Z.B + 10} L${Z.L - 20} ${top + 4} C${F.L} ${top - 14} ${F.R} ${top + 14} ${Z.R + 20} ${top + 4} L${Z.R + 20} ${Z.B + 10} Z" fill="${K.lin([[0, '#fbe9c0'], [1, '#e9cf98']])}"/>`;
      o += `<path d="M${Z.L - 20} ${top + 4} C${F.L} ${top - 14} ${F.R} ${top + 14} ${Z.R + 20} ${top + 4}" stroke="#ffffff" stroke-width="3" fill="none" opacity=".7"/>`;
      if (B.has(-1)) o += B.big(-1, palm(K, B.at(-1, 120), top + 40, 330, 46, 9));
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(71);
      const hz = g.y + g.h * 0.3; // the sea horizon, behind the board's upper third
      let o = K.bg([[0, '#2a7fb8'], [0.45, '#69b6d9'], [0.8, '#ffd6a0'], [1, '#ffc48a']]);
      // the sun, low and to the right, outside the board
      const C = Z.F || Z; // sun/moon sit where the focus scene puts them, also in the wide layer
      const sx = C.R - clamp(C.gutR * 0.5, 26, 110), sy = Math.max(Z.roadY + 70, hz - 60);
      o += K.glow(sx, sy, 420, '#fff0c4', 0.45) + `<circle cx="${sx}" cy="${sy}" r="30" fill="#fff6d8"/>`;
      // far clouds on the horizon
      for (let i = 0; i < 5; i++) { const cx = Z.L + r() * Z.W, cw = 60 + r() * 90; o += `<ellipse cx="${f1(cx)}" cy="${f1(hz - 14 - r() * 30)}" rx="${f1(cw)}" ry="${f1(cw * 0.16)}" fill="#ffffff" opacity=".55"/><ellipse cx="${f1(cx + cw * 0.2)}" cy="${f1(hz - 8 - r() * 20)}" rx="${f1(cw * 0.6)}" ry="${f1(cw * 0.12)}" fill="#ffe0b8" opacity=".6"/>`; }
      // the ocean, then the lagoon: deep blue → turquoise → pale shallows over sand (behind the board)
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="40" fill="${K.lin([[0, '#1f6fa3'], [1, '#2a8fb5']])}"/>`;
      o += `<path d="M${Z.L - 20} ${hz + 40} Q${Z.cx} ${hz + 26} ${Z.R + 20} ${hz + 44} L${Z.R + 20} ${BZ} L${Z.L - 20} ${BZ} Z" fill="${K.lin([[0, '#1aa6b5'], [0.35, '#3cc9c4'], [0.7, '#86e0cf'], [1, '#e9e0b8']])}"/>`;
      o += `<path d="M${Z.L - 20} ${hz + 40} Q${Z.cx} ${hz + 26} ${Z.R + 20} ${hz + 44}" stroke="#ffffff" stroke-width="2" fill="none" opacity=".6"/>`; // reef break
      // reef patches and caustic light in the water
      for (let i = 0; i < 9; i++) o += `<ellipse cx="${f1(Z.L + r() * Z.W)}" cy="${f1(hz + 80 + r() * (g.h * 0.5))}" rx="${f1(30 + r() * 60)}" ry="${f1(8 + r() * 16)}" fill="#147f8f" opacity=".3"/>`;
      o += K.tile(`<path d="M0 10 q10 -8 20 0 t20 0" stroke="#ffffff" stroke-width="1.2" fill="none"/><path d="M10 30 q10 -8 20 0" stroke="#ffffff" stroke-width="1" fill="none"/>`, 40, 0.07);
      // sun glitter path on the water toward the sun
      for (let i = 0; i < 30; i++) { const t = r(), y = hz + 44 + t * 260; o += `<rect x="${f1(sx - 30 - t * 120 + r() * (60 + t * 120))}" y="${f1(y)}" width="${f1(8 + r() * 20)}" height="1.6" fill="#fff6d8" opacity="${(0.25 + r() * 0.5).toFixed(2)}">${i % 4 === 0 ? K.twinkle(0.1, 0.9, 1.6 + r() * 2, r() * 2) : ''}</rect>`; }
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // RIGHT: sandbar with overwater bungalows, out on the lagoon (behind the board's lower right)
      const sb = hz + Math.min(g.h * 0.5, 240);
      o += `<ellipse cx="${Z.R - Z.W * 0.12}" cy="${sb + 6}" rx="${Z.W * 0.22}" ry="10" fill="#f3e2b0"/>`;
      for (let i = 0; i < 3; i++) o += bungalow(K, Z.R - Z.W * (0.05 + i * 0.11), sb + 2, 0.8 - i * 0.12);
      o += `<path d="M${Z.R - Z.W * 0.34} ${sb + 4} H${Z.R}" stroke="#8a6a48" stroke-width="2"/>`;
      // NEAR: the beach: sand with ripples, shade under the palm, a canoe, hibiscus, foam line
      const top = Math.max(Z.gb + 40, G - 110);
      o += `<path d="M${Z.L - 20} ${BZ} L${Z.L - 20} ${top} C${Z.L + Z.W * 0.3} ${top - 18} ${Z.L + Z.W * 0.6} ${top + 26} ${Z.R + 20} ${top + 8} L${Z.R + 20} ${BZ} Z" fill="${K.lin([[0, '#fbe9c0'], [1, '#e9cf98']])}"/>`;
      o += `<path d="M${Z.L - 20} ${top} C${Z.L + Z.W * 0.3} ${top - 18} ${Z.L + Z.W * 0.6} ${top + 26} ${Z.R + 20} ${top + 8}" stroke="#ffffff" stroke-width="3" fill="none" opacity=".85"><animate attributeName="opacity" values=".85;.35;.85" dur="5s" repeatCount="indefinite"/></path>`;
      for (let i = 0; i < 10; i++) o += `<path d="M${f1(Z.L + r() * Z.W)} ${f1(top + 20 + r() * (BZ - top - 30))} q12 -3 24 0" stroke="#d9bb82" stroke-width="1" fill="none" opacity=".7"/>`;
      // outrigger canoe on the sand, right of centre
      const cx = Z.L + Z.W * 0.58, cy = top + 30;
      o += `<ellipse cx="${cx + 10}" cy="${cy + 8}" rx="70" ry="6" fill="#c9a870" opacity=".6"/><path d="M${cx - 60} ${cy} Q${cx} ${cy + 14} ${cx + 66} ${cy - 2} L${cx + 60} ${cy - 8} Q${cx} ${cy + 2} ${cx - 56} ${cy - 6} Z" fill="#b5532f"/><path d="M${cx - 56} ${cy - 6} Q${cx} ${cy + 2} ${cx + 60} ${cy - 8}" stroke="#f2d39a" stroke-width="1.4" fill="none"/>`;
      o += `<path d="M${cx - 20} ${cy - 4} L${cx - 26} ${cy - 22} M${cx + 24} ${cy - 5} L${cx + 18} ${cy - 22} M${cx - 34} ${cy - 22} H${cx + 30}" stroke="#6b4a2a" stroke-width="2"/><path d="M${cx - 40} ${cy - 24} Q${cx} ${cy - 20} ${cx + 36} ${cy - 25}" stroke="#7a5c3e" stroke-width="4" fill="none" stroke-linecap="round"/>`;
      // hibiscus bush at the right edge, bottom
      const hx = Z.R - 40, hy = top + 8;
      for (let i = 0; i < 14; i++) { const a = r() * Math.PI, rr = 20 + r() * 34; o += `<ellipse cx="${f1(hx - Math.cos(a) * rr)}" cy="${f1(hy - Math.sin(a) * rr * 0.7)}" rx="14" ry="7" transform="rotate(${f1(r() * 180)} ${f1(hx - Math.cos(a) * rr)} ${f1(hy - Math.sin(a) * rr * 0.7)})" fill="${i % 2 ? '#2a7040' : '#3a9150'}"/>`; }
      o += hibiscus(hx - 30, hy - 24, 9, '#e5334f') + hibiscus(hx - 6, hy - 40, 8, '#ff5a6e') + hibiscus(hx + 12, hy - 14, 9, '#e5334f');
      // LEFT: the great palm, leaning in from the left edge; its crown sits in the left gutter / above the beach
      const ph = clamp(G - Z.gb + Z.room * 0.4 + 140, 220, 620);
      const px = Z.L + 14, lean = clamp(Z.gutL * 0.6, 26, 120);
      // keep the crown out from over the board: if it would reach under the board, lower it
      const crownY = top + 30 - ph, need = crownY < Z.gb + 20 && px + lean + 40 > Z.g.x;
      const phF = need ? Math.max(160, top + 30 - Z.gb - 60) : ph;
      o += `<ellipse cx="${px + lean * 0.8}" cy="${top + 34}" rx="90" ry="9" fill="#b89860" opacity=".45"/>`;
      o += palm(K, px, top + 36, phF, need ? lean * 0.6 : lean, 5);
      o += K.grain(0.04);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 13, 16), r = R(4);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${K.lin([[0, '#06404a', 0.34], [1, '#06404a', 0.44]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#e8fff8', 0.08], [1, '#e8fff8', 0.03]]), dark: '#022a30', darkA: 0.5, darkW: 2.6, light: '#c9fff0', lightA: 0.65, lightW: 1.1, r: C.cs * 0.16 });
      o += C.spin;
      // bamboo poles: cylinders with nodes; sun from the right
      const pole = (x, y, len, vert) => {
        const id = K.lin(vert ? [[0, '#8a7a3c'], [0.3, '#e7d58a'], [0.55, '#c9b264'], [1, '#6e6030']] : [[0, '#e7d58a'], [0.45, '#c9b264'], [1, '#6e6030']], 0, 0, vert ? 1 : 0, vert ? 0 : 1);
        let p = vert ? `<rect x="${x}" y="${y}" width="${b}" height="${len}" rx="${b / 2}" fill="${id}"/>` : `<rect x="${x}" y="${y}" width="${len}" height="${b}" rx="${b / 2}" fill="${id}"/>`;
        let k = 50 + r() * 30;
        while (k < len - 30) {
          p += vert ? `<rect x="${x}" y="${f1(y + k)}" width="${b}" height="3" rx="1.5" fill="#6e6030"/><path d="M${x + 2} ${f1(y + k - 1)} h${b - 4}" stroke="#fff4c0" stroke-width=".8" opacity=".7"/>`
            : `<rect x="${f1(x + k)}" y="${y}" width="3" height="${b}" rx="1.5" fill="#6e6030"/><path d="M${f1(x + k - 1)} ${y + 2} v${b - 4}" stroke="#fff4c0" stroke-width=".8" opacity=".7"/>`;
          k += 70 + r() * 40;
        }
        return p;
      };
      // horizontal poles overhang the corners a little, as real lashed bamboo does
      o += pole(x0, y0 + 4, h - 8, true);
      o += pole(x0 + w - b, y0 + 4, h - 8, true);
      o += pole(x0 - 8, y0, w + 16, false) + pole(x0 - 6, y0 + h - b, w + 12, false);
      // lashings: top corners two plain turns, lower corners a cross lash; twine colour varies
      const twine = '#d9c08a';
      for (const [cx, cy] of [[x0 + b / 2, y0 + b / 2], [x0 + w - b / 2, y0 + b / 2]]) for (let k = -1; k <= 1; k += 2) o += `<path d="M${cx - b * 0.7} ${cy + k * 3} h${b * 1.4}" stroke="${twine}" stroke-width="2.4" stroke-linecap="round"/><path d="M${cx - b * 0.7} ${cy + k * 3 - 0.8} h${b * 1.4}" stroke="#fff4d0" stroke-width=".7" opacity=".7"/>`;
      for (const [cx, cy] of [[x0 + b / 2, y0 + h - b / 2], [x0 + w - b / 2, y0 + h - b / 2]]) o += `<path d="M${cx - b * 0.6} ${cy - b * 0.6} L${cx + b * 0.6} ${cy + b * 0.6} M${cx + b * 0.6} ${cy - b * 0.6} L${cx - b * 0.6} ${cy + b * 0.6}" stroke="${twine}" stroke-width="2.6" stroke-linecap="round"/><path d="M${cx + b * 0.6} ${cy + b * 0.6} q6 6 2 12" stroke="${twine}" stroke-width="1.6" fill="none"/>`;
      o += `<rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#3c3416" stroke-width="1.2" opacity=".6"/>`;
      return o;
    },
  };
})();
