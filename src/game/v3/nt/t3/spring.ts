// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/spring.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: spring. A bright April morning over tulip fields: striped rows of tulips running to the horizon behind the
// board, a windmill far off, an apple tree in blossom on the right, a bird house on a post with a bench on the left,
// bunting strung across the top, butterflies.
// Board: green garden trellis; ivy creeps along the left and bottom edges only; dew drops at the junctions.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band } = NT3_LIB;
  const leaf = (x, y, s, a, c) => `<path d="M0 0 Q${f1(s * 0.5)} ${f1(-s * 0.45)} ${f1(s)} 0 Q${f1(s * 0.5)} ${f1(s * 0.45)} 0 0 Z" fill="${c}" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})"/>`;

  function appleTree(K, x, base, h, seed) {
    const r = R(seed);
    let o = `<path d="M${x - 8} ${base} Q${x - 4} ${base - h * 0.3} ${x - 10} ${base - h * 0.5} L${x + 8} ${base - h * 0.5} Q${x + 4} ${base - h * 0.3} ${x + 10} ${base} Z" fill="#6a4a32"/>`;
    for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.6; o += `<path d="M${x} ${f1(base - h * 0.48)} l${f1(Math.cos(a) * h * 0.25)} ${f1(Math.sin(a) * h * 0.25)}" stroke="#6a4a32" stroke-width="5" stroke-linecap="round"/>`; }
    for (let k = 0; k < 16; k++) { const a = r() * Math.PI * 2, d = r() * h * 0.28; o += `<circle cx="${f1(x + Math.cos(a) * d)}" cy="${f1(base - h * 0.7 + Math.sin(a) * d * 0.7)}" r="${f1(h * (0.1 + r() * 0.06))}" fill="${k % 3 ? '#7cc46a' : '#5aa450'}"/>`; }
    for (let k = 0; k < 40; k++) { const a = r() * Math.PI * 2, d = r() * h * 0.33; o += `<circle cx="${f1(x + Math.cos(a) * d)}" cy="${f1(base - h * 0.72 + Math.sin(a) * d * 0.7)}" r="${f1(2 + r() * 2.2)}" fill="${k % 4 ? '#ffffff' : '#ffc6d6'}"/>`; }
    return o;
  }
  function birdHouse(x, base, h) {
    return `<rect x="${x - 3}" y="${base - h}" width="6" height="${h}" fill="#8a6a4a"/><rect x="${x - 16}" y="${base - h - 28}" width="32" height="28" fill="#f2c14e"/><path d="M${x - 21} ${base - h - 26} L${x} ${base - h - 46} L${x + 21} ${base - h - 26} Z" fill="#c8402e"/><circle cx="${x}" cy="${base - h - 16}" r="5" fill="#3a2a1e"/><rect x="${x - 1}" y="${base - h - 9}" width="2" height="6" fill="#6a4a32"/>`;
  }

  T.spring = {
    base: 0x3a6a4a,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The meadow widens: a white picket gate with a climbing rose on the left, and a pair of beehives by a young
      // tree on the right. The tulip stripes stay in the far layer.
      const top = Math.max(Z.gb + 40, G - 60);
      if (B.has(-1)) { const o0 = o.length;
        const x0 = B.at(-1, 200);
        for (let px = x0; px < F.L + 20; px += 16) o += `<path d="M${px} ${top + 6} v-34 l4 -6 l4 6 v34 Z" fill="#ffffff" stroke="#c8d0c0" stroke-width="1"/>`;
        o += `<path d="M${x0 - 4} ${top - 10} H${F.L + 24} M${x0 - 4} ${top - 22} H${F.L + 24}" stroke="#ffffff" stroke-width="3"/>`;
        for (let i = 0; i < 6; i++) o += `<circle cx="${x0 + 8 + i * 9}" cy="${top - 30 + (i % 2) * 8}" r="4" fill="#ff6a8a"/>`;
        o = o.slice(0, o0) + B.big(-1, o.slice(o0));
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 110), b = top + 8;
        for (let i = 0; i < 2; i++) { const hx = x + i * 40; o += `<rect x="${hx - 14}" y="${b - 30}" width="28" height="30" fill="#f2d070"/><path d="M${hx - 14} ${b - 20} h28 M${hx - 14} ${b - 10} h28" stroke="#c8a040"/><path d="M${hx - 18} ${b - 30} L${hx} ${b - 40} L${hx + 18} ${b - 30} Z" fill="#ffffff"/>`; }
        o += `<path d="M${x + 90} ${b} v-90" stroke="#6a4a34" stroke-width="5"/><circle cx="${x + 90}" cy="${b - 104}" r="30" fill="#7ac860"/><circle cx="${x + 78}" cy="${b - 114}" r="18" fill="#9ad870"/>`;
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(73);
      const hz = g.y + g.h * 0.3;
      let o = K.bg([[0, '#6ab4ee'], [0.6, '#bfe2fa'], [1, '#e8f6ff']]);
      o += K.glow(Z.L + Z.W * 0.2, Z.roadY + 80, 380, '#fffbe0', 0.55);
      // a few soft clouds, high, outside the board
      for (let i = 0; i < 3; i++) { const cx = Z.L + Z.W * (0.15 + i * 0.35), cy = Z.roadY + 70 + (i % 2) * 30; if (cy > g.y - 30) continue; o += `<g opacity=".9"><ellipse cx="${cx}" cy="${cy}" rx="46" ry="14" fill="#fff"/><ellipse cx="${cx - 18}" cy="${cy - 8}" rx="22" ry="14" fill="#fff"/><ellipse cx="${cx + 14}" cy="${cy - 10}" rx="26" ry="16" fill="#fff"/>${K.drift(20, 0, 60, i * 10)}</g>`; }
      // FAR: blue hills, a windmill on the horizon (behind the board)
      o += `<path d="M${Z.L - 20} ${hz} Q${Z.L + Z.W * 0.3} ${hz - 50} ${Z.L + Z.W * 0.6} ${hz - 24} T${Z.R + 20} ${hz - 30} V${hz + 4} H${Z.L - 20} Z" fill="#9ccbe0"/>`;
      const C = Z.F || Z; // windmill and the stripes' vanishing point follow the focus scene (no seam, no second windmill)
      const wx = C.L + C.W * 0.74;
      o += `<path d="M${wx - 8} ${hz - 4} L${wx - 5} ${hz - 46} H${wx + 5} L${wx + 8} ${hz - 4} Z" fill="#e8e2d6"/><path d="M${wx - 7} ${hz - 46} L${wx} ${hz - 56} L${wx + 7} ${hz - 46} Z" fill="#8a5a3a"/>`;
      o += `<g transform="translate(${wx} ${hz - 50})"><g>${[0, 90, 180, 270].map((a) => `<rect x="-2" y="-34" width="4" height="32" fill="#f6f2ea" transform="rotate(${a})"/>`).join('')}<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="24s" repeatCount="indefinite"/></g><circle r="3" fill="#8a5a3a"/></g>`;
      // tulip fields: coloured stripes converging to the horizon (behind the board)
      const cols = ['#e5334f', '#ffd23f', '#ff7aa8', '#f6f2ea', '#b06ae0', '#ff8a3a'];
      const vx = C.cx + C.W * 0.1, n = 14, i0 = Z.farOnly ? -10 : 0, i1 = Z.farOnly ? n + 10 : n;
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="#5aa450"/>`;
      for (let i = i0; i < i1; i++) {
        const x1 = C.L - C.W * 0.6 + (C.W * 2.2 * i) / n, x2 = C.L - C.W * 0.6 + (C.W * 2.2 * (i + 0.55)) / n;
        o += `<path d="M${f1(vx + (x1 - vx) * 0.02)} ${hz} L${f1(vx + (x2 - vx) * 0.02)} ${hz} L${f1(x2)} ${BZ} L${f1(x1)} ${BZ} Z" fill="${cols[((i % cols.length) + cols.length) % cols.length]}" opacity=".5"/>`;
      }
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${(BZ - hz) * 0.45}" fill="${K.lin([[0, '#d6eef8', 0.6], [1, '#d6eef8', 0]])}"/>`;
      // NEAR: grass verge with individual tulips along the bottom
      const top = Math.max(Z.gb + 40, G - 60);
      o += `<path d="M${Z.L - 20} ${BZ} L${Z.L - 20} ${top} Q${Z.cx} ${top - 10} ${Z.R + 20} ${top + 4} L${Z.R + 20} ${BZ} Z" fill="${K.lin([[0, '#7cc46a'], [1, '#4a9440']])}"/>`;
      for (let i = 0; i < 34; i++) { const xx = Z.L + 8 + r() * (Z.W - 16), yy = top + 10 + r() * 24, c = cols[i % cols.length]; o += `<path d="M${f1(xx)} ${f1(yy)} v-16" stroke="#3a7a34" stroke-width="1.6"/>` + leaf(xx, yy - 4, 9, -60, '#4a9440') + `<path d="M${f1(xx - 4)} ${f1(yy - 16)} q0 -9 4 -10 q4 1 4 10 q-4 3 -8 0 Z" fill="${c}"/><path d="M${f1(xx)} ${f1(yy - 26)} v10" stroke="#000" stroke-width=".5" opacity=".2"/>`; }
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: bird house on a post and a white bench
      const bh = clamp(top - Z.gb - 70, 50, 180);
      o += birdHouse(Z.L + 30, top + 6, bh);
      o += `<g transform="translate(${Z.L + 58} ${top + 4})"><rect x="0" y="-20" width="70" height="4" fill="#f6f2ea"/><rect x="0" y="-34" width="70" height="3" fill="#f6f2ea"/><rect x="0" y="-27" width="70" height="3" fill="#f6f2ea"/><rect x="4" y="-16" width="3" height="16" fill="#e0dcd2"/><rect x="63" y="-16" width="3" height="16" fill="#e0dcd2"/></g>`;
      // RIGHT: apple tree in blossom, its crown in the right gutter and over the verge
      const ah = clamp(top - Z.gb + (Z.gutR > 100 ? 220 : 60), 160, 420);
      o += appleTree(K, Z.R - clamp(Z.gutR * 0.45, 26, 90), top + 8, ah, 5);
      // bunting strung along the top, between the dock and the board, outside both
      const by = Math.min(g.y - 26, Z.roadY + 60);
      o += `<path d="M${Z.L} ${by} Q${Z.cx} ${by + 22} ${Z.R} ${by}" stroke="#6a4a32" stroke-width="1" fill="none"/>`;
      for (let i = 1; i < 20; i++) { const t = i / 20, xx = Z.L + Z.W * t, yy = by + Math.sin(t * Math.PI) * 11; o += `<path d="M${f1(xx - 7)} ${f1(yy)} h14 l-7 12 Z" fill="${cols[i % cols.length]}"/>`; }
      // butterflies fluttering in the margins
      for (let i = 0; i < 4; i++) { const xx = i % 2 ? Z.R - 20 - r() * 40 : Z.L + 20 + r() * 40, yy = top - 40 - r() * 260, c = ['#ffd23f', '#ff7aa8', '#7ad0ff', '#ffffff'][i]; o += `<g transform="translate(${f1(xx)} ${f1(yy)})"><g><ellipse cx="-4" cy="0" rx="5" ry="4" fill="${c}"/><ellipse cx="4" cy="0" rx="5" ry="4" fill="${c}"/><rect x="-.6" y="-4" width="1.2" height="8" fill="#3a2a1e"/><animateTransform attributeName="transform" type="scale" values="1 1;.3 1;1 1" dur=".35s" repeatCount="indefinite"/></g>${K.drift(30, -20, 8 + i * 2, i)}</g>`; }
      o += K.grain(0.035);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 10, 12), r = R(9);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="6" fill="${K.lin([[0, '#163a22', 0.34], [1, '#163a22', 0.44]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#f0fff0', 0.08], [1, '#f0fff0', 0.03]]), dark: '#0c2414', darkA: 0.5, darkW: 2.5, light: '#d8ffd0', lightA: 0.62, lightW: 1, r: C.cs * 0.12 });
      for (const j of C.junc) o += `<ellipse cx="${f1(j.x)}" cy="${f1(j.y)}" rx="2" ry="2.6" fill="${K.radial([[0, '#ffffff'], [1, '#9fe0ff']], 0.35, 0.3, 0.7)}" opacity=".7"/>`;
      o += C.spin;
      // green painted trellis: two rails with diagonal lattice between them
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" rx="4" fill="none" stroke="#2f6a3a" stroke-width="${b}"/>`;
      let lat = '';
      for (let x = x0; x < x0 + w; x += 10) lat += `M${x} ${y0} l${b} ${b} M${x + b} ${y0} l${-b} ${b} M${x} ${y0 + h - b} l${b} ${b} M${x + b} ${y0 + h - b} l${-b} ${b} `;
      for (let y = y0 + b; y < y0 + h - b; y += 10) lat += `M${x0} ${y} l${b} ${b} M${x0} ${y + b} l${b} ${-b} M${x0 + w - b} ${y} l${b} ${b} M${x0 + w - b} ${y + b} l${b} ${-b} `;
      o += `<path d="${lat}" stroke="#5aa45a" stroke-width="1.4" opacity=".9"/>`;
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="4" fill="none" stroke="#9fd89a" stroke-width="1.4"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#1e4a28" stroke-width="1.4"/>`;
      // ivy: from the lower-left corner up the left edge (55% of the way) and along the bottom (45%)
      const vine = (pts) => `<path d="M${pts.map((p) => p.map(f1).join(' ')).join(' L')}" stroke="#3a6a2a" stroke-width="1.6" fill="none"/>`;
      const lv = [], bv = [];
      for (let t = 0; t <= 1; t += 0.05) { lv.push([x0 + b / 2 + Math.sin(t * 18) * 3, y0 + h - t * h * 0.55]); bv.push([x0 + t * w * 0.45, y0 + h - b / 2 + Math.sin(t * 16) * 3]); }
      o += vine(lv) + vine(bv);
      [...lv, ...bv].forEach(([x, y], i) => { if (i % 2) o += leaf(x, y, 9 + r() * 3, r() * 360, i % 3 ? '#4a9440' : '#6ab45a'); });
      return o;
    },
  };
})();
