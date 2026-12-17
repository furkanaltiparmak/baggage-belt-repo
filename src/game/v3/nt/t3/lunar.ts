// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/lunar.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: lunar (Lunar New Year). Lantern festival by a night river: a carved festival gate on the left with
// red lanterns hung from its beam, a flowering plum branch reaching in from the right, a full moon, the river
// behind the board carrying floating lanterns, a stone arch bridge far off.
// Board: red lacquered wood; gold cloud-scroll motifs on the lower-left and upper-right corners only;
// a gold key-fret band on the top and bottom edges. Junctions: tiny gold coins.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, skyStars } = NT3_LIB;

  function lantern(K, x, y, s, sway, i) {
    // a round silk lantern: ribs, gold caps, tassel; glows; sways on its cord
    const body = `<line x1="${x}" y1="${y - 30 * s}" x2="${x}" y2="${y - 14 * s}" stroke="#2a1410" stroke-width="1"/>`
      + K.glow(x, y, 40 * s, '#ff6a3a', 0.45)
      + `<ellipse cx="${x}" cy="${y}" rx="${16 * s}" ry="${13 * s}" fill="${K.radial([[0, '#ffb070'], [0.6, '#e5332a'], [1, '#9a1a14']], 0.45, 0.4, 0.6)}"/>`
      + [-0.6, -0.2, 0.2, 0.6].map((k) => `<path d="M${f1(x + k * 16 * s)} ${f1(y - 12 * s)} Q${f1(x + k * 22 * s)} ${y} ${f1(x + k * 16 * s)} ${f1(y + 12 * s)}" stroke="#b8241c" stroke-width="1" fill="none"/>`).join('')
      + `<rect x="${f1(x - 7 * s)}" y="${f1(y - 15 * s)}" width="${f1(14 * s)}" height="${f1(4 * s)}" rx="1" fill="#f2c14e"/><rect x="${f1(x - 7 * s)}" y="${f1(y + 11 * s)}" width="${f1(14 * s)}" height="${f1(4 * s)}" rx="1" fill="#f2c14e"/>`
      + `<path d="M${x} ${f1(y + 15 * s)} v${f1(14 * s)}" stroke="#e5332a" stroke-width="${f1(3 * s)}"/><path d="M${f1(x - 2 * s)} ${f1(y + 18 * s)} v${f1(12 * s)} M${f1(x + 2 * s)} ${f1(y + 18 * s)} v${f1(12 * s)}" stroke="#f2c14e" stroke-width=".8"/>`;
    return `<g>${body}${K.sway(x, y - 30 * s, sway, 5 + (i % 3), i * 0.7)}</g>`;
  }
  function gate(K, x, base, w, h) {
    // a festival gate: two red columns on stone bases, a double beam with upturned eaves, a plaque
    let o = '';
    for (const cx of [x, x + w]) o += `<rect x="${cx - 8}" y="${base - h}" width="16" height="${h}" fill="${K.lin([[0, '#e5332a'], [1, '#7a120e']], 0, 0, 1, 0)}"/><rect x="${cx - 12}" y="${base - 14}" width="24" height="14" fill="#6e6a72"/>`;
    const by = base - h;
    o += `<rect x="${x - 14}" y="${by + 18}" width="${w + 28}" height="10" fill="#9a1a14"/><rect x="${x - 14}" y="${by + 18}" width="${w + 28}" height="2" fill="#f2c14e"/>`;
    o += `<path d="M${x - 40} ${by + 2} Q${x - 30} ${by + 10} ${x - 14} ${by + 8} H${x + w + 14} Q${x + w + 30} ${by + 10} ${x + w + 40} ${by + 2} L${x + w + 30} ${by - 10} H${x - 30} Z" fill="#1d2a3a"/><path d="M${x - 30} ${by - 10} H${x + w + 30}" stroke="#2f8a6a" stroke-width="3"/>`;
    o += `<rect x="${x + w / 2 - 26}" y="${by + 30}" width="52" height="22" fill="#1d2a3a" stroke="#f2c14e" stroke-width="1.6"/><circle cx="${x + w / 2}" cy="${by + 41}" r="6" fill="none" stroke="#f2c14e" stroke-width="1.4"/><rect x="${x + w / 2 - 2.4}" y="${by + 38.6}" width="4.8" height="4.8" fill="none" stroke="#f2c14e" stroke-width="1"/>`;
    return o;
  }
  function plumBranch(K, x, y, len, dir, seed) {
    // a dark, angular plum branch with pink-white blossoms and buds
    const r = R(seed); let o = '', px = x, py = y, a = dir > 0 ? -0.35 : Math.PI + 0.35;
    const pts = [[px, py]];
    for (let i = 0; i < 7; i++) { a += (r() - 0.5) * 0.7; const L = len / 7; px += Math.cos(a) * L; py += Math.sin(a) * L; pts.push([px, py]); }
    o += `<path d="M${pts.map((p) => p.map(f1).join(' ')).join(' L')}" stroke="#2a1a1e" stroke-width="5" fill="none" stroke-linejoin="round"/>`;
    for (let i = 2; i < pts.length; i += 2) { const [bx, by] = pts[i], b2 = a + (r() > 0.5 ? 0.9 : -0.9); o += `<path d="M${f1(bx)} ${f1(by)} l${f1(Math.cos(b2) * 30)} ${f1(Math.sin(b2) * 30)}" stroke="#2a1a1e" stroke-width="2.4"/>`; }
    for (let i = 0; i < 18; i++) {
      const p = pts[1 + Math.floor(r() * (pts.length - 1))], bx = p[0] + (r() - 0.5) * 30, by = p[1] + (r() - 0.5) * 22, s = 4 + r() * 3;
      for (let k = 0; k < 5; k++) { const aa = (k / 5) * Math.PI * 2; o += `<circle cx="${f1(bx + Math.cos(aa) * s * 0.7)}" cy="${f1(by + Math.sin(aa) * s * 0.7)}" r="${f1(s * 0.55)}" fill="${i % 3 ? '#ffd0dc' : '#ff8fb0'}"/>`; }
      o += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(s * 0.3)}" fill="#f2c14e"/>`;
    }
    return o;
  }

  T.lunar = {
    base: 0x2a0a10,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The festival goes on: on the left a row of tea-house roofs with paper lanterns under the eaves, on the right
      // the river continues with one more lantern boat drifting downstream.
      const top = Math.max(Z.gb + 40, G - 70), hz = g.y + g.h * 0.42;
      if (B.has(-1)) { const o0 = o.length;
        const x0 = B.at(-1, 220);
        for (let i = 0; i < 2; i++) { const x = x0 + i * 110, w = 100, h = 70 - i * 10; o += `<rect x="${x}" y="${top - h}" width="${w}" height="${h}" fill="#3a1a1e"/><path d="M${x - 16} ${top - h} Q${x + w / 2} ${top - h - 16} ${x + w + 16} ${top - h} q-4 -4 -10 -14 H${x - 6} q-6 10 -10 14 Z" fill="#1a0e14"/><rect x="${x + 14}" y="${top - h + 18}" width="${w - 28}" height="${h * 0.4}" fill="#ffc870" opacity=".35"/>`; o += lantern(K, x + 14, top - h + 8, 0.6, 3, 10 + i) + lantern(K, x + w - 14, top - h + 8, 0.6, 3, 12 + i); }
        o = o.slice(0, o0) + B.big(-1, o.slice(o0));
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 120), y = hz + (top - hz) * 0.55;
        o += `<g><path d="M${x - 26} ${y} h52 l-8 8 h-36 Z" fill="#2a1418"/><path d="M${x - 10} ${y} v-16 h20 v16" fill="none" stroke="#2a1418" stroke-width="2"/><rect x="${x - 7}" y="${y - 14}" width="14" height="12" rx="4" fill="#ff6a3a"/>${K.glow(x, y - 8, 30, '#ff8a4a', 0.4)}<path d="M${x - 20} ${y + 14} h40" stroke="#ff8a4a" stroke-width="2" opacity=".3"/>${K.drift(30, 0, 40)}</g>`;
        // (sky/water piece: stays at its own distance, not enlarged)
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(33);
      const hz = g.y + g.h * 0.42;
      let o = K.bg([[0, '#120814'], [0.5, '#2a0f24'], [1, '#4a1a2a']]);
      o += skyStars(K, Z, 40, 5, hz - 80, '#ffe6c8', 8);
      // full moon, left, outside the board
      const C = Z.F || Z; // sun/moon sit where the focus scene puts them, also in the wide layer
      const mx = C.L + clamp(C.gutL * 0.5, 30, 120), my = g.y + g.h * 0.2;
      o += K.glow(mx, my, 220, '#ffe6b0', 0.3) + `<circle cx="${mx}" cy="${my}" r="28" fill="${K.radial([[0, '#fff6dc'], [1, '#f2d9a0']], 0.4, 0.4, 0.6)}"/><circle cx="${mx + 8}" cy="${my - 6}" r="5" fill="#e8cc90" opacity=".6"/>`;
      // FAR: misty hills with a pagoda silhouette and the stone arch bridge (behind the board)
      o += `<path d="M${Z.L - 20} ${hz} Q${Z.L + Z.W * 0.2} ${hz - 90} ${Z.L + Z.W * 0.45} ${hz - 40} T${Z.R + 20} ${hz - 60} V${hz + 4} H${Z.L - 20} Z" fill="#3a1a34" opacity=".9"/>`;
      const pgx = Z.L + Z.W * 0.68;
      for (let k = 0; k < 5; k++) { const ww = 46 - k * 7, yy = hz - 52 - k * 22; o += `<rect x="${f1(pgx - ww * 0.35)}" y="${f1(yy)}" width="${f1(ww * 0.7)}" height="16" fill="#2a1228"/><path d="M${f1(pgx - ww / 2 - 6)} ${f1(yy + 2)} Q${pgx} ${f1(yy - 10)} ${f1(pgx + ww / 2 + 6)} ${f1(yy + 2)} Z" fill="#1d0c1c"/><rect x="${pgx - 2}" y="${f1(yy + 5)}" width="4" height="5" fill="#ffb070"/>`; }
      o += `<path d="M${Z.L - 20} ${hz} H${Z.R + 20}" stroke="#ffb070" stroke-width="1" opacity=".3"/>`;
      // the river: dark water with moonlight and lantern reflections
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#3a1430'], [0.5, '#22091c'], [1, '#14050f']])}"/>`;
      o += '<g opacity=".4">'; // behind the cells: kept quiet so the bags read first
      const bx = Z.L + Z.W * 0.32, bw = Z.W * 0.36;
      o += `<path d="M${bx} ${hz + 30} Q${bx + bw / 2} ${hz - 20} ${bx + bw} ${hz + 30} L${bx + bw} ${hz + 38} Q${bx + bw / 2} ${hz - 6} ${bx} ${hz + 38} Z" fill="#4a3448"/><path d="M${bx} ${hz + 38} Q${bx + bw / 2} ${hz + 80} ${bx + bw} ${hz + 38}" stroke="#4a3448" stroke-width="1" fill="none" opacity=".4"/>`;
      for (let i = 0; i < 30; i++) { const xx = Z.L + r() * Z.W, yy = hz + 40 + r() * (BZ - hz - 60); o += `<rect x="${f1(xx)}" y="${f1(yy)}" width="${f1(6 + r() * 18)}" height="1.4" fill="${r() > 0.4 ? '#ff8a4a' : '#ffe6b0'}" opacity="${(0.15 + r() * 0.35).toFixed(2)}"/>`; }
      // floating lanterns on the river, drifting (behind the board, a few)
      for (let i = 0; i < 6; i++) { const xx = Z.L + Z.W * (0.1 + i * 0.15), yy = hz + 60 + ((i * 37) % 160); o += `<g><path d="M${f1(xx - 6)} ${f1(yy)} h12 l-2 6 h-8 Z" fill="#ffb070"/>${K.glow(xx, yy, 18, '#ff8a4a', 0.5)}<rect x="${f1(xx - 4)}" y="${f1(yy + 7)}" width="8" height="10" fill="#ff8a4a" opacity=".25"/>${K.drift(18, 0, 18 + i * 3, i * 2)}</g>`; }
      o += '</g>';
      // NEAR: the stone embankment along the bottom
      const top = Math.max(Z.gb + 40, G - 70);
      o += `<rect x="${Z.L}" y="${top}" width="${Z.W}" height="${BZ - top}" fill="#3a2a34"/>`;
      for (let x = Z.L; x < Z.R; x += 34) o += `<rect x="${f1(x)}" y="${top}" width="32" height="14" fill="#4a3a44"/><rect x="${f1(x + 17)}" y="${top + 16}" width="32" height="14" fill="#4a3a44"/>`;
      o += `<rect x="${Z.L}" y="${top - 4}" width="${Z.W}" height="5" fill="#6e5a66"/>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: the festival gate with lanterns hung from its beam, rising from the embankment
      const gh = clamp(top - Z.gb - 20, 90, 240), gw = clamp(Z.W * 0.34, 140, 260), gx = Z.L + 18;
      o += gate(K, gx, top, gw, gh);
      for (let i = 0; i < 4; i++) o += lantern(K, gx + gw * (0.15 + i * 0.24), top - gh + 70 + (i % 2) * 14, 1, 3, i);
      // a column of lanterns hanging down the left gutter from above the board (outside it)
      const lx = Z.L + clamp(Z.gutL * 0.5, 18, 80);
      for (let i = 0; i < 3; i++) { const ly = g.y + 60 + i * 150; if (ly < top - gh - 30) o += lantern(K, lx, ly, 0.8, 4, i + 4); }
      // RIGHT: the plum branch reaching in from the right edge over the embankment
      o += plumBranch(K, Z.R + 10, top - 20, clamp(Z.W * 0.4, 160, 320), -1, 9);
      // a few drifting plum petals
      for (let i = 0; i < 10; i++) { const xx = Z.R - r() * Z.W * 0.5, yy = top - 80 - r() * 300; if (yy < Z.gb + 6 && xx > g.x - 6 && xx < g.x + g.w + 6) continue; o += `<ellipse cx="${f1(xx)}" cy="${f1(yy)}" rx="3" ry="2" fill="#ffd0dc" opacity=".8">${K.fall(-30, 120, 9 + r() * 6, r() * 8)}</ellipse>`; }
      o += K.grain(0.05);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 11, 15);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${K.lin([[0, '#1e0610', 0.36], [1, '#1e0610', 0.46]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#ffe6c8', 0.07], [1, '#ffe6c8', 0.03]]), dark: '#14040a', darkA: 0.55, darkW: 2.6, light: '#f2b86a', lightA: 0.62, lightW: 1.1, r: C.cs * 0.1 });
      for (const j of C.junc) { const q = C.cs * 0.045; o += `<circle cx="${f1(j.x)}" cy="${f1(j.y)}" r="${f1(q)}" fill="#f2c14e" opacity=".55"/><rect x="${f1(j.x - q * 0.35)}" y="${f1(j.y - q * 0.35)}" width="${f1(q * 0.7)}" height="${f1(q * 0.7)}" fill="#1e0610"/>`; }
      o += C.spin;
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" fill="none" stroke="${K.lin([[0, '#8a2a24'], [0.5, '#5a1214'], [1, '#34080a']])}" stroke-width="${b}"/>`;
      o += `<path d="M${x0 + 4} ${y0 + 2.5} H${x0 + w - 4}" stroke="#ffb0a0" stroke-width="1" opacity=".5"/>`;
      // gold key-fret band on top and bottom
      const fret = (y) => { let p = `M${x0 + 30} ${y}`; for (let x = x0 + 30; x < x0 + w - 40; x += 12) p += ` h6 v-5 h-3 v2.5 h-0 M${x + 12} ${y}`; return `<path d="${p}" stroke="#f2c14e" stroke-width="1.2" fill="none"/>`; };
      o += fret(y0 + b / 2 + 2.5) + fret(y0 + h - b / 2 + 2.5);
      o += `<rect x="${x0 + 2}" y="${y0 + 2}" width="${w - 4}" height="${h - 4}" fill="none" stroke="#f2c14e" stroke-width=".9" opacity=".8"/>`;
      // gold cloud scrolls (xiangyun) on the lower-left and upper-right corners only
      const cloudScroll = (cx, cy, sx, sy) => `<g transform="translate(${cx} ${cy}) scale(${sx} ${sy})"><path d="M0 0 C0 -16 22 -16 22 -4 C22 4 12 6 10 0 C9 -4 14 -6 15 -3 M22 -4 C30 -18 50 -10 44 2 C40 10 30 6 32 0 C33 -4 38 -4 38 -1 M0 0 H48" stroke="#f2c14e" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M0 0 C0 -16 22 -16 22 -4 C30 -18 50 -10 44 2 L0 2 Z" fill="#a8181a" opacity=".6"/></g>`;
      o += cloudScroll(x0 + 2, y0 + h - 2, 1, 1) + cloudScroll(x0 + w - 2, y0 + 2, -1, -1);
      return o;
    },
  };
})();
