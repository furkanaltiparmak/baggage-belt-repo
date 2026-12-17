// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/paris.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: paris. Blue hour on the Seine: Haussmann façades with mansard roofs and lit windows on the left, a café
// awning and a street lamp at the front, the river behind the board with a bateau passing, the tower in the right
// gutter sparkling on the hour.
// Board: black wrought-iron balcony railing; scrolled brackets on the two lower corners; a thin gilded rail on top.
// Junctions: small fleur points.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, skyStars, windows } = NT3_LIB;
  function tower(K, x, base, h) {
    // a lattice tower: four tapering legs, two platforms, arches, a light at the top; sparkle points
    const w = h * 0.34;
    const leg = (s) => `<path d="M${f1(x + s * w / 2)} ${base} C${f1(x + s * w * 0.32)} ${f1(base - h * 0.2)} ${f1(x + s * w * 0.12)} ${f1(base - h * 0.55)} ${f1(x + s * w * 0.04)} ${f1(base - h * 0.92)}" stroke="#3a2a28" stroke-width="${f1(h * 0.022)}" fill="none"/>`;
    let o = leg(-1) + leg(1);
    o += `<path d="M${f1(x - w * 0.32)} ${f1(base - h * 0.08)} Q${x} ${f1(base - h * 0.3)} ${f1(x + w * 0.32)} ${f1(base - h * 0.08)}" stroke="#3a2a28" stroke-width="${f1(h * 0.014)}" fill="none"/>`;
    for (const [t, ww] of [[0.28, 0.5], [0.55, 0.26], [0.85, 0.1]]) o += `<rect x="${f1(x - w * ww / 2)}" y="${f1(base - h * t)}" width="${f1(w * ww)}" height="${f1(h * 0.018)}" fill="#3a2a28"/>`;
    let lat = '';
    for (let t = 0.05; t < 0.9; t += 0.04) { const hw = w * (0.5 - t * 0.5) * (1 - t * 0.3); lat += `M${f1(x - hw)} ${f1(base - h * t)} L${f1(x + hw * 0.8)} ${f1(base - h * (t + 0.04))} M${f1(x + hw)} ${f1(base - h * t)} L${f1(x - hw * 0.8)} ${f1(base - h * (t + 0.04))} `; }
    o += `<path d="${lat}" stroke="#4a3632" stroke-width=".7" opacity=".8"/><path d="M${x} ${f1(base - h * 0.92)} V${f1(base - h)}" stroke="#3a2a28" stroke-width="2"/>`;
    o += K.glow(x, base - h * 0.55, h * 0.4, '#ffc26a', 0.25);
    for (let t = 0.1; t < 0.9; t += 0.08) o += `<circle cx="${f1(x - w * (0.5 - t * 0.5) * 0.6)}" cy="${f1(base - h * t)}" r="1.2" fill="#ffd88a" opacity=".8"/><circle cx="${f1(x + w * (0.5 - t * 0.5) * 0.6)}" cy="${f1(base - h * t)}" r="1.2" fill="#ffd88a" opacity=".8"/>`;
    // the sparkle: white points flash for a few seconds every 20 s
    const rr = R(7); let sp = '';
    for (let i = 0; i < 30; i++) { const t = rr() * 0.9, hw = w * (0.5 - t * 0.5) * 0.8; sp += `<circle cx="${f1(x + (rr() - 0.5) * 2 * hw)}" cy="${f1(base - h * t)}" r="1.6" fill="#ffffff"><animate attributeName="opacity" values="0;1;0" dur="${(0.3 + rr() * 0.4).toFixed(2)}s" repeatCount="indefinite" begin="${(rr()).toFixed(2)}s"/></circle>`; }
    o += `<g opacity="0">${sp}<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.75;.78;.97;1" dur="20s" repeatCount="indefinite"/></g>`;
    o += `<circle cx="${x}" cy="${f1(base - h)}" r="2.4" fill="#fff6d8"/>` ;
    return o;
  }
  function facade(K, x, base, w, h, r) {
    // cream stone, iron balconies on floors 2 and 5, mansard roof with dormers, chimneys
    let o = `<rect x="${x}" y="${f1(base - h)}" width="${w}" height="${h}" fill="${K.lin([[0, '#d8c8a8'], [1, '#a8987a']], 0, 0, 1, 0)}"/>`;
    const floors = 5, fh = (h * 0.8) / floors, cols = Math.max(2, Math.round(w / 24));
    for (let f = 0; f < floors; f++) { const fy = base - h * 0.2 - (f + 1) * fh; for (let c = 0; c < cols; c++) { const wx = x + 5 + (c * (w - 10)) / cols, ww = (w - 10) / cols - 6; o += `<rect x="${f1(wx)}" y="${f1(fy + fh * 0.18)}" width="${f1(ww)}" height="${f1(fh * 0.62)}" fill="${r() > 0.35 ? '#ffd28a' : '#3a3a5a'}"/>`; } if (f === 1 || f === 4) o += `<rect x="${x + 2}" y="${f1(fy + fh * 0.8)}" width="${w - 4}" height="2" fill="#1a1a22"/><path d="M${x + 2} ${f1(fy + fh * 0.8)} ${Array.from({ length: Math.floor((w - 4) / 4) }, (_, i) => `M${x + 2 + i * 4} ${f1(fy + fh * 0.8)} v${f1(fh * 0.2)}`).join(' ')}" stroke="#1a1a22" stroke-width=".6"/>`; }
    o += `<rect x="${x}" y="${f1(base - h * 0.2)}" width="${w}" height="${f1(h * 0.2)}" fill="#8a7a62"/>`;
    o += `<path d="M${x - 2} ${f1(base - h)} L${x + 8} ${f1(base - h - 26)} H${x + w - 8} L${x + w + 2} ${f1(base - h)} Z" fill="#4a5468"/>`;
    for (let c = 0; c < cols - 1; c++) o += `<rect x="${f1(x + 12 + (c * (w - 24)) / (cols - 1))}" y="${f1(base - h - 20)}" width="9" height="12" fill="${r() > 0.5 ? '#ffd28a' : '#2a3040'}"/>`;
    o += `<rect x="${x + w * 0.2}" y="${f1(base - h - 36)}" width="8" height="14" fill="#8a6a5a"/><rect x="${x + w * 0.7}" y="${f1(base - h - 34)}" width="8" height="12" fill="#8a6a5a"/>`;
    return o;
  }

  T.paris = {
    base: 0x1a2240,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The quay goes on: the Haussmann row continues to the left, and on the right a green bouquiniste stall with
      // its lid open under a plane tree.
      const top = Math.max(Z.gb + 40, G - 60);
      if (B.has(-1)) o += `<g opacity=".85">${facade(K, Z.L - 10, top, F.L + 40 - Z.L, clamp(top - Z.gb + 220, 160, 420) * 0.7, R(23))}</g>`;
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 130), b = top;
        o += `<rect x="${x - 40}" y="${b - 30}" width="80" height="30" fill="#2a5a3a"/><path d="M${x - 40} ${b - 30} L${x - 34} ${b - 62} H${x + 34} L${x + 40} ${b - 30}" fill="#3a6a4a"/>`;
        for (let i = 0; i < 9; i++) o += `<rect x="${x - 34 + i * 7.6}" y="${b - 38}" width="5" height="8" fill="${['#c8a070', '#e8d8b8', '#8a4a3a'][i % 3]}"/>`;
        o += `<path d="M${x + 70} ${b} c-4 -40 -2 -90 4 -140" stroke="#5a4a3a" stroke-width="7" fill="none"/>` + `<ellipse cx="${x + 70}" cy="${b - 160}" rx="60" ry="44" fill="#3a5a3a" opacity=".85"/><ellipse cx="${x + 54}" cy="${b - 176}" rx="34" ry="26" fill="#4a6a4a" opacity=".8"/>`;
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(153);
      const hz = g.y + g.h * 0.45;
      let o = K.bg([[0, '#0e1838'], [0.5, '#2a3a6a'], [0.85, '#7a6a8a'], [1, '#c88a7a']]);
      o += skyStars(K, Z, 30, 23, hz - 160, '#fff', 4);
      // FAR: the city roofline across the river behind the board, a dome
      let x = Z.L;
      while (x < Z.R) { const w = 30 + r() * 40, h = 20 + r() * 26; o += `<rect x="${f1(x)}" y="${f1(hz - h)}" width="${f1(w)}" height="${f1(h)}" fill="#2a2a4a"/>` + windows(r, x + 3, hz - h + 4, w - 6, h - 6, 3, 4, 4, 5, '#ffd28a', 0.4); x += w + 1; }
      const dx = Z.L + Z.W * 0.3;
      o += `<path d="M${dx - 22} ${hz - 30} A22 26 0 0 1 ${dx + 22} ${hz - 30} Z" fill="#3a3a5a"/><rect x="${dx - 24}" y="${hz - 30}" width="48" height="12" fill="#2a2a4a"/><path d="M${dx} ${hz - 56} v-8" stroke="#c8a04a" stroke-width="2"/>`;
      // the Seine behind the board, reflections, a bateau passing
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#2a3460'], [1, '#0e1430']])}"/>`;
      for (let i = 0; i < 36; i++) o += `<rect x="${f1(Z.L + r() * Z.W)}" y="${f1(hz + 6 + r() * (Z.gb - hz))}" width="${f1(4 + r() * 16)}" height="1.4" fill="#ffd28a" opacity="${(0.2 + r() * 0.35).toFixed(2)}"/>`;
      const by = hz + 36;
      o += `<g><path d="M${Z.L + 30} ${by} h120 l-8 10 h-108 Z" fill="#e8e4dc"/><rect x="${Z.L + 46}" y="${by - 12}" width="90" height="12" fill="#bcc8dc" opacity=".8"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${Z.L + 50 + i * 10}" y="${by - 10}" width="6" height="6" fill="#ffd28a"/>`).join('')}${K.drift(Z.W * 0.5, 0, 70, 0)}</g>`;
      // a stone bridge far off
      o += `<path d="M${Z.L} ${hz + 14} H${Z.R} V${hz + 24} H${Z.L} Z" fill="#5a5a6a" opacity=".6"/>` + Array.from({ length: 5 }, (_, i) => `<path d="M${f1(Z.L + Z.W * (0.1 + i * 0.2) - 20)} ${hz + 24} a20 12 0 0 1 40 0" fill="#1e2648" opacity=".6"/>`).join('');
      // NEAR: the quay: cobbles and a parapet
      const top = Math.max(Z.gb + 40, G - 60);
      o += `<rect x="${Z.L}" y="${top}" width="${Z.W}" height="${BZ - top}" fill="#3a3448"/><rect x="${Z.L}" y="${top - 6}" width="${Z.W}" height="8" fill="#8a8090"/>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: Haussmann façades rising beside the board, a café awning with tables and a street lamp
      const fh = clamp(top - Z.gb + (Z.gutL > 100 ? 340 : 60), 150, 520), fw = clamp(Z.W * 0.24, 100, 170);
      o += facade(K, Z.L - 10, top, fw, fh, R(3));
      o += `<path d="M${Z.L - 10} ${top - fh * 0.2} h${fw + 26} l-8 22 h${-fw - 18} Z" fill="#b8202e"/>` + Array.from({ length: Math.floor((fw + 18) / 14) }, (_, i) => `<path d="M${Z.L - 10 + i * 14} ${f1(top - fh * 0.2 + 22)} q7 6 14 0" fill="#b8202e"/>`).join('') + `<path d="M${Z.L - 10} ${top - fh * 0.2 + 4} h${fw + 22}" stroke="#ffffff" stroke-width="1.4" opacity=".6"/>`;
      o += K.glow(Z.L + fw * 0.5, top - 20, 60, '#ffc26a', 0.3);
      for (const tx of [Z.L + fw * 0.35, Z.L + fw * 0.75]) o += `<ellipse cx="${f1(tx)}" cy="${top - 18}" rx="10" ry="2.4" fill="#2a2a2a"/><path d="M${f1(tx)} ${top - 18} v16 M${f1(tx - 5)} ${top - 2} h10" stroke="#2a2a2a" stroke-width="1.4"/><path d="M${f1(tx - 14)} ${top - 2} v-14 q2 -4 6 -4 v18" stroke="#2a2a2a" stroke-width="1.2" fill="none"/>`;
      const lx = Z.L + fw + 30, lh = clamp(top - Z.gb - 10, 80, 160);
      o += `<path d="M${lx} ${top} V${top - lh}" stroke="#1a1a22" stroke-width="3"/><path d="M${lx - 6} ${top} h12" stroke="#1a1a22" stroke-width="4"/><path d="M${lx} ${top - lh} q-12 -4 -14 6" stroke="#1a1a22" stroke-width="2" fill="none"/>` + K.glow(lx - 14, top - lh + 12, 50, '#ffd88a', 0.5) + `<path d="M${lx - 20} ${top - lh + 6} h12 l-2 12 h-8 Z" fill="#ffd88a" stroke="#1a1a22" stroke-width="1.2"/>`;
      // RIGHT: the tower in the right gutter (outside the board); behind the glass when the gutter is narrow
      const narrow = Z.gutR < 100, th = narrow ? clamp(top - Z.gb + 120, 200, 360) : clamp(g.h * 0.8, 300, 700);
      const tx = narrow ? Z.R - clamp(Z.W * 0.18, 70, 120) : Z.R - Z.gutR * 0.5;
      o += narrow ? `<g opacity=".85">${tower(K, tx, top - 4, th)}</g>` : tower(K, tx, top - 4, th);
      o += K.grain(0.04);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 10, 13);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${K.lin([[0, '#0a0e20', 0.38], [1, '#0a0e20', 0.48]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#fff4e0', 0.07], [1, '#fff4e0', 0.025]]), dark: '#04060e', darkA: 0.58, darkW: 2.6, light: '#ffd88a', lightA: 0.5, lightW: 1, r: C.cs * 0.1 });
      for (const j of C.junc) { const q = 2.6; o += `<path d="M${f1(j.x)} ${f1(j.y - q)} q${q * 0.6} ${q * 0.6} 0 ${q * 1.4} q${-q * 0.6} ${-q * 0.6} 0 ${-q * 1.4} M${f1(j.x - q)} ${f1(j.y)} h${q * 2}" stroke="#d9b05a" stroke-width=".7" fill="none" opacity=".6"/>`; }
      o += C.spin;
      // the railing: dark iron band with balusters (vertical bars) and a band of circles, a gilded top rail
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" fill="none" stroke="#1a1a24" stroke-width="${b}"/>`;
      let bal = '';
      for (let x = x0 + 8; x < x0 + w - 6; x += 8) bal += `M${x} ${y0 + 3} v${b - 6} M${x} ${y0 + h - b + 3} v${b - 6} `;
      for (let y = y0 + b + 4; y < y0 + h - b - 2; y += 8) bal += `M${x0 + 3} ${y} h${b - 6} M${x0 + w - b + 3} ${y} h${b - 6} `;
      o += `<path d="${bal}" stroke="#3a3a4a" stroke-width="1.2"/>`;
      let ring = '';
      for (let x = x0 + 12; x < x0 + w - 8; x += 16) ring += `<circle cx="${x}" cy="${y0 + h - b / 2}" r="${(b / 2 - 2).toFixed(1)}" fill="none" stroke="#4a4a5a" stroke-width="1"/>`;
      o += ring;
      o += `<rect x="${x0 - 2}" y="${y0 - 2}" width="${w + 4}" height="4" rx="2" fill="${K.lin([[0, '#ffe6a0'], [1, '#a8802a']])}"/><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#2a2a38" stroke-width="1"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#4a4a5a" stroke-width="1"/>`;
      // scrolled brackets under the two lower corners (C-scrolls), hanging below the band
      const scroll = (x, y, d) => `<g transform="translate(${x} ${y}) scale(${d} 1)"><path d="M0 0 C0 18 22 22 26 10 C28 2 20 -2 16 4 C13 8 18 12 20 9" stroke="#2a2a38" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4 0 C6 10 14 12 18 8" stroke="#2a2a38" stroke-width="2" fill="none"/><path d="M0 0 C0 18 22 22 26 10" stroke="#d9b05a" stroke-width=".8" fill="none" opacity=".7"/></g>`;
      o += scroll(x0 + 8, y0 + h, 1) + scroll(x0 + w - 8, y0 + h, -1);
      return o;
    },
  };
})();
