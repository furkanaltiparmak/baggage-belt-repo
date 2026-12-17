// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/ramadan.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: ramadan. After iftar in an old neighbourhood: wooden houses with bay windows (cumba) on the left, a
// small neighbourhood mosque with one minaret on the right, a string of fanus lanterns across the lane, the
// crescent above the minaret, distant domes behind the board.
// Board: hammered brass pierced with a star pattern that glows from within; an ogee-arch cartouche at the bottom
// centre and a crescent finial at the top centre (no corner ornaments). Junctions: small eight-point stars.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, skyStars, windows } = NT3_LIB;

  function fanus(K, x, y, s, i) {
    // a brass lantern: pierced body, coloured glass, pointed cap, ring
    const glass = ['#ffb84a', '#ff7a4a', '#7ad0ff', '#c58aff'][i % 4];
    const body = `<path d="M${x} ${y - 26 * s} v8" stroke="#3a2a1a" stroke-width="1"/>`
      + K.glow(x, y, 34 * s, glass, 0.4)
      + `<path d="M${x - 8 * s} ${y - 6 * s} L${x} ${y - 18 * s} L${x + 8 * s} ${y - 6 * s} Z" fill="#c9962e"/>`
      + `<path d="M${x - 9 * s} ${y - 6 * s} H${x + 9 * s} L${x + 7 * s} ${y + 10 * s} H${x - 7 * s} Z" fill="${glass}" opacity=".9"/>`
      + `<path d="M${x - 9 * s} ${y - 6 * s} H${x + 9 * s} L${x + 7 * s} ${y + 10 * s} H${x - 7 * s} Z M${x} ${y - 6 * s} V${y + 10 * s} M${x - 8 * s} ${y + 2 * s} H${x + 8 * s}" stroke="#8a6420" stroke-width="1" fill="none"/>`
      + `<path d="M${x - 7 * s} ${y + 10 * s} L${x} ${y + 16 * s} L${x + 7 * s} ${y + 10 * s} Z" fill="#c9962e"/><circle cx="${x}" cy="${y + 18 * s}" r="${1.6 * s}" fill="#c9962e"/>`;
    return `<g>${body}${K.sway(x, y - 26 * s, 2.5, 5 + (i % 3), i * 0.6)}</g>`;
  }
  function cumbaHouse(K, x, base, w, h, c, r) {
    // Ottoman wooden house: ground floor, projecting upper floor (cumba) on brackets, eaves, lit windows
    const up = base - h * 0.48;
    let o = `<rect x="${x}" y="${base - h * 0.48}" width="${w}" height="${h * 0.48}" fill="${c}"/>`;
    o += `<rect x="${x - 8}" y="${base - h}" width="${w + 16}" height="${h * 0.52}" fill="${c}"/><rect x="${x - 8}" y="${base - h}" width="${w + 16}" height="${h * 0.52}" fill="${K.lin([[0, '#000', 0.3], [1, '#000', 0]], 0, 0, 1, 0)}"/>`;
    for (let k = 0; k < 3; k++) o += `<path d="M${f1(x + (w * (k + 0.5)) / 3)} ${f1(up)} l-6 10 h12 Z" fill="#2a1a14"/>`;
    for (let y = base - h + 6; y < up; y += 6) o += `<path d="M${x - 8} ${f1(y)} H${x + w + 8}" stroke="#000" stroke-width=".5" opacity=".2"/>`;
    o += `<path d="M${x - 18} ${base - h} L${x + w / 2} ${base - h - 28} L${x + w + 18} ${base - h} Z" fill="#5a2a22"/><path d="M${x - 18} ${base - h} H${x + w + 18}" stroke="#2a140e" stroke-width="2"/>`;
    const n = Math.max(2, Math.round(w / 26));
    for (let k = 0; k < n; k++) { const wx = x - 2 + ((w + 4) * k) / n + 4, ww = (w + 4) / n - 8; o += `<rect x="${f1(wx)}" y="${f1(base - h + 10)}" width="${f1(ww)}" height="${f1(h * 0.28)}" fill="${r() > 0.3 ? '#ffd28a' : '#3a2a30'}"/><path d="M${f1(wx + ww / 2)} ${f1(base - h + 10)} v${f1(h * 0.28)}" stroke="#2a1a14" stroke-width="1.4"/>`; }
    o += `<rect x="${x + w * 0.62}" y="${base - h * 0.34}" width="${w * 0.2}" height="${h * 0.34}" fill="#2a1a14"/><rect x="${x + 6}" y="${base - h * 0.36}" width="${w * 0.3}" height="${h * 0.16}" fill="#ffc46e" opacity=".8"/>`;
    return o;
  }
  function mescit(K, Z, x, base, s) {
    // a small mosque: square prayer hall, one dome on a drum, a porch, one minaret with one balcony
    const P = { wall: K.lin([[0, '#e9dcc8'], [1, '#8a7a6e']], 0, 0, 1, 0), dome: K.lin([[0, '#9aa6c0'], [1, '#3a4660']], 0, 0, 1, 0.4) };
    let o = `<rect x="${x - s * 0.4}" y="${base - s * 0.38}" width="${s * 0.8}" height="${s * 0.38}" fill="${P.wall}"/>`;
    for (let k = 0; k < 3; k++) o += `<path d="M${f1(x - s * 0.28 + k * s * 0.22)} ${f1(base - s * 0.1)} v${f1(-s * 0.12)} a${f1(s * 0.04)} ${f1(s * 0.04)} 0 0 1 ${f1(s * 0.08)} 0 v${f1(s * 0.12)} Z" fill="#ffd28a"/>`;
    o += `<rect x="${x - s * 0.3}" y="${base - s * 0.46}" width="${s * 0.6}" height="${s * 0.08}" fill="#cdbfae"/><path d="M${x - s * 0.28} ${base - s * 0.46} A${s * 0.28} ${s * 0.26} 0 0 1 ${x + s * 0.28} ${base - s * 0.46} Z" fill="${P.dome}"/><path d="M${x} ${base - s * 0.72} v-${s * 0.08}" stroke="#e0b552" stroke-width="1.6"/>`;
    const mx = x + s * 0.52, mh = limH(Z, mx - 10, mx + 10, base, s * 1.25), mw = s * 0.06;
    if (mh > s * 0.5) {
      o += `<rect x="${f1(mx - mw / 2)}" y="${f1(base - mh)}" width="${f1(mw)}" height="${f1(mh)}" fill="${P.wall}"/><rect x="${f1(mx - mw)}" y="${f1(base - mh * 0.78)}" width="${f1(mw * 2)}" height="${f1(mw * 0.4)}" rx="2" fill="#cdbfae"/>`;
      o += `<path d="M${f1(mx - mw * 0.6)} ${f1(base - mh)} L${mx} ${f1(base - mh - mw * 4)} L${f1(mx + mw * 0.6)} ${f1(base - mh)} Z" fill="${P.dome}"/>`;
      // balcony lights
      for (let k = 0; k < 5; k++) o += `<circle cx="${f1(mx - mw + (k * mw * 2) / 4)}" cy="${f1(base - mh * 0.78 + mw * 0.5)}" r="1.4" fill="#ffe6a8">${K.twinkle(0.4, 1, 2, k * 0.3)}</circle>`;
    }
    return { svg: o, top: base - mh - s * 0.06 * 4 };
  }

  T.ramadan = {
    base: 0x0f1530,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The lane goes on: on the left one more cumba house with a lit bay, and on the right a stone fountain
      // (çeşme) under its little roof. The lane's edge runs the full width.
      const top = Math.max(Z.gb + 40, G - 30);
      if (B.has(-1)) { const hh = clamp(top - Z.gb + 160, 140, 300), w = 120; o += cumbaHouse(K, B.at(-1, 150), top, w, hh, '#6a5a3a', R(57)); }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 100), b = top, w = 70, h = 60;
        o += `<rect x="${x - w / 2}" y="${b - h}" width="${w}" height="${h}" fill="#d8ccb8"/><path d="M${x - w / 2 - 8} ${b - h} L${x} ${b - h - 26} L${x + w / 2 + 8} ${b - h} Z" fill="#8a3a2a"/>`;
        o += `<path d="M${x - 16} ${b - 6} V${b - h + 18} Q${x} ${b - h + 4} ${x + 16} ${b - h + 18} V${b - 6} Z" fill="#a89878"/><rect x="${x - 24}" y="${b - 8}" width="48" height="8" fill="#b8a888"/>`;
        o += `<path d="M${x} ${b - h + 24} v12" stroke="#cfe6ff" stroke-width="1.6" opacity=".8"/>`;
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      o += `<rect x="${Z.L}" y="${top}" width="${Z.W}" height="${Z.B + 10 - top}" fill="#1a1428"/><rect x="${Z.L}" y="${top}" width="${Z.W}" height="3" fill="#4a3e5e"/>`;
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(53);
      const hz = g.y + g.h * 0.5;
      let o = K.bg([[0, '#0a0f26'], [0.45, '#1a2050'], [0.8, '#3a3068'], [1, '#6a4a78']]);
      o += skyStars(K, Z, 70, 11, hz - 60, '#fff6d8', 7);
      // FAR: the old city's domes and minarets on the skyline behind the board, faint, a few lights
      let x = Z.L - 20;
      while (x < Z.R) { const w = 30 + r() * 50, h = 20 + r() * 40; o += `<rect x="${f1(x)}" y="${f1(hz - h)}" width="${f1(w)}" height="${f1(h)}" fill="#2a2a54"/>`; if (r() > 0.6) o += `<path d="M${f1(x + w * 0.1)} ${f1(hz - h)} A${f1(w * 0.4)} ${f1(w * 0.36)} 0 0 1 ${f1(x + w * 0.9)} ${f1(hz - h)} Z" fill="#2a2a54"/>`; if (r() > 0.75) o += `<rect x="${f1(x + w * 0.9)}" y="${f1(hz - h - 60)}" width="3" height="${f1(60 + h)}" fill="#2a2a54"/>`; x += w + 4; }
      for (let i = 0; i < 40; i++) o += `<rect x="${f1(Z.L + r() * Z.W)}" y="${f1(hz - 4 - r() * 30)}" width="1.6" height="2" fill="#ffd28a" opacity=".6"/>`;
      o += `<rect x="${Z.L}" y="${hz - 60}" width="${Z.W}" height="70" fill="${K.lin([[0, '#6a4a78', 0], [1, '#6a4a78', 0.4]])}"/>`;
      // the lane: cobbles in perspective, warm light spilling from doors
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#3a3050'], [1, '#1a1428']])}"/>`;
      for (let i = 1; i < 14; i++) { const t = Math.pow(i / 14, 1.5), y = hz + (BZ - hz) * t; for (let k = -12; k <= 12; k++) o += `<ellipse cx="${f1(Z.cx + k * (8 + t * 40))}" cy="${f1(y)}" rx="${f1(3 + t * 16)}" ry="${f1(1 + t * 5)}" fill="#4a3e5e" opacity=".5"/>`; }
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: wooden houses with cumba
      const top = Math.max(Z.gb + 40, G - 30);
      const hh = clamp(top - Z.gb - 10, 110, 300);
      const rr = R(4);
      o += cumbaHouse(K, Z.L + 4, top, clamp(Z.W * 0.2, 80, 150), hh, '#8a4a34', rr) + cumbaHouse(K, Z.L + clamp(Z.W * 0.2, 80, 150) + 28, top, clamp(Z.W * 0.16, 70, 120), hh * 0.85, '#5a6a7a', rr);
      // RIGHT: the mosque, its minaret up the right gutter; crescent above the minaret
      const ms = clamp(top - Z.gb, 160, 320), mx = Z.R - ms * 0.62;
      const m = mescit(K, Z, mx, top, ms);
      o += m.svg;
      const cx = Z.R - clamp(Z.gutR * 0.5, 26, 100), cy = Math.max(Z.roadY + 90, g.y + 60);
      o += K.glow(cx, cy, 120, '#fff1c4', 0.25) + `<g transform="translate(${cx} ${cy}) rotate(-25)"><circle r="22" fill="#fff1c4"/><circle cx="9" cy="-6" r="19" fill="#141a40"/></g>`;
      // a short string of fanus lanterns across the lane below the board (never behind the cells)
      const sy = Z.gb + 26, sx0 = Z.L + Z.W * 0.3, sx1 = Z.R - Z.W * 0.34;
      o += `<path d="M${f1(sx0)} ${f1(sy)} Q${f1((sx0 + sx1) / 2)} ${f1(sy + 26)} ${f1(sx1)} ${f1(sy - 4)}" stroke="#2a1a14" stroke-width="1" fill="none"/>`;
      for (let i = 1; i < 5; i++) { const t = i / 5, xx = sx0 + (sx1 - sx0) * t, yy = sy + Math.sin(t * Math.PI) * 13 - t * 4; o += fanus(K, xx, yy + 26, 0.9, i); }
      // NEAR: the lane's near edge, a cat on a step (small, by the house door)
      o += `<rect x="${Z.L}" y="${top}" width="${Z.W}" height="${BZ - top}" fill="#1a1428"/><rect x="${Z.L}" y="${top}" width="${Z.W}" height="3" fill="#4a3e5e"/>`;
      const catx = Z.L + clamp(Z.W * 0.2, 80, 150) * 0.7, caty = top;
      o += `<ellipse cx="${catx}" cy="${caty - 7}" rx="9" ry="6" fill="#141020"/><circle cx="${catx + 8}" cy="${caty - 13}" r="5" fill="#141020"/><path d="M${catx + 5} ${caty - 17} l1.5 -4 l2 3.5 M${catx + 9} ${caty - 17} l2 -4 l1.5 4" fill="#141020" stroke="#141020" stroke-width="1"/><path d="M${catx - 9} ${caty - 6} q-10 -2 -8 -12" stroke="#141020" stroke-width="2.4" fill="none"/><circle cx="${catx + 10}" cy="${caty - 14}" r=".9" fill="#ffd23f"/>`;
      o += K.grain(0.05);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 12, 16), r = R(8);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${K.lin([[0, '#0a0e22', 0.38], [1, '#0a0e22', 0.48]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#ffe6b0', 0.06], [1, '#ffe6b0', 0.025]]), dark: '#05081a', darkA: 0.55, darkW: 2.6, light: '#e0b552', lightA: 0.62, lightW: 1.1, r: C.cs * 0.08 });
      for (const j of C.junc) { const q = C.cs * 0.05; o += `<g transform="translate(${f1(j.x)} ${f1(j.y)})" opacity=".6"><rect x="${-q * 0.6}" y="${-q * 0.6}" width="${q * 1.2}" height="${q * 1.2}" fill="#e0b552"/><rect x="${-q * 0.6}" y="${-q * 0.6}" width="${q * 1.2}" height="${q * 1.2}" fill="#e0b552" transform="rotate(45)"/></g>`; }
      o += C.spin;
      // hammered brass: base gradient + hammer dimples
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" fill="none" stroke="${K.lin([[0, '#f2cf7a'], [0.5, '#c9962e'], [1, '#7a5418']])}" stroke-width="${b}"/>`;
      for (let i = 0; i < 140; i++) { const side = i % 4, t = r(); const [px, py] = side === 0 ? [x0 + t * w, y0 + 2 + r() * (b - 4)] : side === 1 ? [x0 + t * w, y0 + h - b + 2 + r() * (b - 4)] : side === 2 ? [x0 + 2 + r() * (b - 4), y0 + t * h] : [x0 + w - b + 2 + r() * (b - 4), y0 + t * h]; o += `<circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(1.4 + r() * 1.6)}" fill="${r() > 0.5 ? '#fff0b8' : '#6a4610'}" opacity=".25"/>`; }
      // pierced star pattern glowing from within, every 34 units along all four sides
      const star = (x, y) => `<path d="M${f1(x)} ${f1(y - 3.6)} L${f1(x + 1)} ${f1(y - 1)} L${f1(x + 3.6)} ${f1(y)} L${f1(x + 1)} ${f1(y + 1)} L${f1(x)} ${f1(y + 3.6)} L${f1(x - 1)} ${f1(y + 1)} L${f1(x - 3.6)} ${f1(y)} L${f1(x - 1)} ${f1(y - 1)} Z" fill="#fff2c0"/>`;
      let st = '';
      for (let x = x0 + 34; x < x0 + w - 30; x += 34) { if (Math.abs(x - (x0 + w / 2)) > 40) st += star(x, y0 + b / 2) + star(x, y0 + h - b / 2); }
      for (let y = y0 + 34; y < y0 + h - 30; y += 34) st += star(x0 + b / 2, y) + star(x0 + w - b / 2, y);
      o += `<g>${st}</g><g filter="url(#${K.blur(2.5)})" opacity=".7">${st}</g>`;
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#5a3e10" stroke-width="1.2"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#5a3e10" stroke-width="1.2"/>`;
      // the crescent finial at the top centre and an ogee cartouche at the bottom centre
      const cx = x0 + w / 2;
      o += `<path d="M${cx - 16} ${y0 + b} L${cx - 10} ${y0 - 4} Q${cx} ${y0 - 16} ${cx + 10} ${y0 - 4} L${cx + 16} ${y0 + b} Z" fill="${K.lin([[0, '#f2cf7a'], [1, '#a87a22']], 0, 0, 1, 0)}" stroke="#5a3e10" stroke-width="1"/>`;
      o += `<g transform="translate(${cx} ${y0 - 22})"><circle r="7" fill="#fff2c0"/><circle cx="3" cy="-2" r="6" fill="#c9962e"/></g><path d="M${cx} ${y0 - 14} v8" stroke="#c9962e" stroke-width="1.6"/>`;
      // the cartouche hangs below the lower edge (pointing down), so it never reaches the cells
      const yb = y0 + h - b;
      o += `<path d="M${cx - 24} ${yb} V${yb + b} Q${cx - 24} ${yb + b + 8} ${cx - 12} ${yb + b + 12} Q${cx} ${yb + b + 16} ${cx} ${yb + b + 24} Q${cx} ${yb + b + 16} ${cx + 12} ${yb + b + 12} Q${cx + 24} ${yb + b + 8} ${cx + 24} ${yb + b} V${yb} Z" fill="${K.lin([[0, '#f2cf7a'], [1, '#a87a22']], 0, 0, 1, 0)}" stroke="#5a3e10" stroke-width="1"/>`;
      o += star(cx, yb + b + 4) + `<g filter="url(#${K.blur(2.5)})">${star(cx, yb + b + 4)}</g>`;
      return o;
    },
  };
})();
