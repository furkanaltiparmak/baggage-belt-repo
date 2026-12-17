// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/vip.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: vip. A private airport lounge at night: a floor-to-ceiling window behind the board onto a night city
// skyline and the lit runway, a gold arc floor lamp and a leather armchair on the left, a backlit bar shelf on the
// right, the old chandeliers kept, a marble floor reflecting the lamps.
// Board: black marble with gold veins; a thin gold inlay strip in a baklava (lozenge) pattern; small diamond studs on
// the four corners only. Junctions: tiny gold points.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, windows } = NT3_LIB;

  T.vip = {
    base: 0x0a0a10,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The lounge gets wider: a tall potted palm on the left by the window, and on the right a low sideboard with
      // a gold lamp and a vase. Everything is calm; no new motion.
      const top = Math.max(Z.gb + 40, G - 70);
      if (B.has(-1)) { const o0 = o.length;
        const x = B.at(-1, 120), b = top + 8;
        o += `<path d="M${x - 18} ${b} l4 -36 h28 l4 36 Z" fill="#1a1416"/><path d="M${x - 14} ${b - 36} h28" stroke="#c8a050" stroke-width="2"/>`;
        for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.38; o += `<path d="M${x} ${b - 36} q${f1(Math.cos(a) * 40)} ${f1(Math.sin(a) * 80 - 20)} ${f1(Math.cos(a) * 70)} ${f1(Math.sin(a) * 100 + 20)}" stroke="#2a4a34" stroke-width="5" fill="none" stroke-linecap="round"/>`; }
        o = o.slice(0, o0) + B.big(-1, o.slice(o0));
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 130), b = top + 8;
        o += `<rect x="${x - 60}" y="${b - 34}" width="120" height="34" fill="#1a1416"/><path d="M${x - 60} ${b - 34} h120" stroke="#c8a050" stroke-width="2"/><path d="M${x} ${b - 34} v34" stroke="#2a2224"/>`;
        o += `<path d="M${x - 40} ${b - 34} v-40 M${x - 54} ${b - 74} h28 l-6 -18 h-16 Z" stroke="#c8a050" stroke-width="2" fill="#f2d8a0"/>` + K.glow(x - 40, b - 82, 60, '#ffd890', 0.35);
        o += `<path d="M${x + 30} ${b - 34} q-10 -14 0 -30 h8 q10 16 0 30 Z" fill="#e8e0d8"/>`;
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(133);
      let o = K.bg([[0, '#0a0a12'], [1, '#16141e']]);
      // lounge wall: dark walnut panels with brass reveals
      for (let x = Z.L; x < Z.R; x += 60) o += `<rect x="${x}" y="${Z.T}" width="58" height="${Z.H}" fill="${K.lin([[0, '#2a1a12'], [1, '#1a100a']], 0, 0, 1, 0)}"/><rect x="${x + 58}" y="${Z.T}" width="2" height="${Z.H}" fill="#8a6a2a" opacity=".5"/>`;
      // the window behind the board: night city skyline, runway lights; mullions
      const wx0 = Z.L + clamp(Z.gutL * 0.5, 8, 60), wx1 = Z.R - clamp(Z.gutR * 0.5, 8, 60), wy0 = g.y - 40, wy1 = Math.min(Z.gb + 30, G - 80);
      o += `<rect x="${wx0}" y="${wy0}" width="${wx1 - wx0}" height="${wy1 - wy0}" fill="${K.lin([[0, '#0a1430'], [0.6, '#1a2a5a'], [1, '#3a2a5a']])}"/>`;
      const sky = wy0 + (wy1 - wy0) * 0.55;
      let x = wx0;
      o += '<g opacity=".55">'; // skyline behind the cells: lit windows kept sparse and dim so they don't read as a dot pattern between the bags
      while (x < wx1) { const w = 14 + r() * 30, h = 30 + r() * (sky - wy0) * 0.7; o += `<rect x="${f1(x)}" y="${f1(sky - h)}" width="${f1(w)}" height="${f1(h)}" fill="#0a0e1e"/>` + windows(r, x + 2, sky - h + 4, w - 4, h - 8, 3, 3, 5, 7, '#ffd88a', 0.18); x += w + 2; }
      o += '</g>';
      o += `<rect x="${wx0}" y="${sky}" width="${wx1 - wx0}" height="${wy1 - sky}" fill="#0a0c18"/>`;
      for (let i = 0; i < 2; i++) { const yy = sky + 20 + i * 30; for (let k = 0; k < 24; k++) o += `<circle cx="${f1(wx0 + ((wx1 - wx0) * k) / 24)}" cy="${yy + k * 0.6}" r="1.4" fill="${i ? '#3aa0ff' : '#ffd23f'}" opacity=".8"/>`; }
      o += `<circle cx="${f1(wx0 + (wx1 - wx0) * 0.3)}" cy="${f1(sky + 20)}" r="2" fill="#fff"><animate attributeName="cx" values="${f1(wx0 + (wx1 - wx0) * 0.1)};${f1(wx1)}" dur="12s" repeatCount="indefinite"/></circle>`;
      for (let k = 1; k < 4; k++) o += `<rect x="${f1(wx0 + ((wx1 - wx0) * k) / 4 - 2)}" y="${wy0}" width="4" height="${wy1 - wy0}" fill="#1a1410"/>`;
      o += `<rect x="${wx0 - 6}" y="${wy0 - 6}" width="${wx1 - wx0 + 12}" height="${wy1 - wy0 + 12}" fill="none" stroke="#8a6a2a" stroke-width="3"/>`;
      o += `<path d="M${wx0} ${wy0} L${wx0 + 80} ${wy0} L${wx0 + 20} ${wy1} L${wx0 - 60 < wx0 ? wx0 : wx0} ${wy1} Z" fill="#ffffff" opacity=".03"/>`;
      // marble floor with lamp reflections
      const top = Math.max(Z.gb + 40, G - 70);
      o += `<rect x="${Z.L}" y="${top}" width="${Z.W}" height="${BZ - top}" fill="${K.lin([[0, '#2a2632'], [1, '#14121a']])}"/>`;
      for (let i = 0; i < 8; i++) o += `<path d="M${f1(Z.L + r() * Z.W)} ${f1(top + r() * 40)} q30 10 70 ${f1(4 + r() * 10)}" stroke="#5a5466" stroke-width=".7" fill="none" opacity=".5"/>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: leather armchair and a gold arc floor lamp
      const cs = clamp((top - Z.gb) / 110, 0.8, 1.5), ax = Z.L + 30;
      o += `<g transform="translate(${ax} ${top + 6}) scale(${cs})"><rect x="0" y="-60" width="70" height="48" rx="10" fill="${K.lin([[0, '#7a3a22'], [1, '#4a1e12']])}"/><rect x="-6" y="-34" width="16" height="30" rx="6" fill="#5a2a18"/><rect x="60" y="-34" width="16" height="30" rx="6" fill="#5a2a18"/><rect x="6" y="-26" width="58" height="18" rx="5" fill="#6a321e"/><path d="M14 -52 v20 M35 -52 v20 M56 -52 v20" stroke="#3a160c" stroke-width="1"/><rect x="4" y="-6" width="4" height="8" fill="#c8a04a"/><rect x="62" y="-6" width="4" height="8" fill="#c8a04a"/></g>`;
      const lx = ax + 110 * cs, lh = clamp(top - Z.gb + 60, 120, 300);
      o += `<path d="M${lx} ${top + 6} V${top - lh * 0.6} Q${lx} ${top - lh} ${lx - 60 * cs} ${top - lh}" stroke="#d9b05a" stroke-width="3" fill="none"/><ellipse cx="${lx}" cy="${top + 6}" rx="16" ry="4" fill="#c8a04a"/>`;
      o += K.glow(lx - 60 * cs, top - lh + 14, 90, '#ffd88a', 0.5) + `<path d="M${lx - 74 * cs} ${top - lh + 10} Q${lx - 60 * cs} ${top - lh - 10} ${lx - 46 * cs} ${top - lh + 10} Z" fill="#d9b05a"/>`;
      o += `<ellipse cx="${lx - 60 * cs}" cy="${top + 40}" rx="40" ry="6" fill="#ffd88a" opacity=".12"/>`;
      // RIGHT: a backlit bar shelf with bottles and glasses, at the right edge
      const bw = clamp(Z.W * 0.24, 90, 180), bx = Z.R - bw - 6, bh = clamp(top - Z.gb - 10, 90, 220);
      o += `<rect x="${bx}" y="${top - bh}" width="${bw}" height="${bh}" fill="${K.lin([[0, '#3a2a14'], [1, '#1a1208']])}"/>`;
      for (let k = 0; k < 3; k++) { const sy = top - bh + 12 + k * (bh / 3); o += `<rect x="${bx + 6}" y="${f1(sy)}" width="${bw - 12}" height="${f1(bh / 3 - 16)}" fill="#ffc26a" opacity=".25"/><rect x="${bx + 4}" y="${f1(sy + bh / 3 - 16)}" width="${bw - 8}" height="3" fill="#c8a04a"/>`; for (let j = 0; j < Math.floor((bw - 20) / 14); j++) { const bxx = bx + 12 + j * 14, hh = 18 + ((j * 7 + k * 3) % 3) * 4, c = ['#2a6a3a', '#8a2a1a', '#c8a04a', '#e8e8f0', '#3a2a5a'][(j + k) % 5]; o += `<rect x="${bxx}" y="${f1(sy + bh / 3 - 16 - hh)}" width="8" height="${hh}" rx="2" fill="${c}" opacity=".9"/><rect x="${bxx + 2.5}" y="${f1(sy + bh / 3 - 16 - hh - 6)}" width="3" height="7" fill="${c}"/><rect x="${bxx + 1}" y="${f1(sy + bh / 3 - 16 - hh + 2)}" width="1.6" height="${hh - 4}" fill="#fff" opacity=".25"/>`; } }
      o += `<rect x="${bx - 10}" y="${top - 4}" width="${bw + 16}" height="10" fill="#14121a"/><rect x="${bx - 10}" y="${top - 4}" width="${bw + 16}" height="2" fill="#c8a04a"/>`;
      o += K.grain(0.04);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 11, 15), r = R(14);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="4" fill="${K.lin([[0, '#06060a', 0.42], [1, '#06060a', 0.52]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#fff4dc', 0.06], [1, '#fff4dc', 0.02]]), dark: '#020204', darkA: 0.6, darkW: 2.6, light: '#d9b05a', lightA: 0.55, lightW: 1, r: C.cs * 0.08 });
      for (const j of C.junc) o += `<rect x="${f1(j.x - 1.6)}" y="${f1(j.y - 1.6)}" width="3.2" height="3.2" fill="#d9b05a" opacity=".6" transform="rotate(45 ${f1(j.x)} ${f1(j.y)})"/>`;
      o += C.spin;
      // black marble with gold veins
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" rx="4" fill="none" stroke="${K.lin([[0, '#2a2830'], [0.5, '#121016'], [1, '#08070a']])}" stroke-width="${b}"/>`;
      let veins = '';
      for (let i = 0; i < 14; i++) { const side = i % 4, t = r(); const d = side < 2 ? `M${f1(x0 + t * (w - 80))} ${f1((side ? y0 + h - b : y0) + r() * b)} q${f1(20 + r() * 20)} ${f1((r() - 0.5) * b)} ${f1(50 + r() * 40)} ${f1((r() - 0.5) * b * 0.6)}` : `M${f1((side === 2 ? x0 : x0 + w - b) + r() * b)} ${f1(y0 + t * (h - 80))} q${f1((r() - 0.5) * b)} ${f1(20 + r() * 20)} ${f1((r() - 0.5) * b * 0.6)} ${f1(50 + r() * 40)}`; veins += `<path d="${d}" stroke="#c8a04a" stroke-width="${(0.5 + r() * 0.6).toFixed(2)}" fill="none" opacity=".55"/>`; }
      o += veins;
      // gold baklava inlay: a row of small lozenges along the middle of the band (all sides), framed by two hairlines
      const loz = (x, y, q) => `<path d="M${f1(x)} ${f1(y - q)} L${f1(x + q * 0.6)} ${f1(y)} L${f1(x)} ${f1(y + q)} L${f1(x - q * 0.6)} ${f1(y)} Z" fill="none" stroke="#d9b05a" stroke-width=".8"/>`;
      let lz = '';
      for (let x = x0 + 26; x < x0 + w - 22; x += 12) lz += loz(x, y0 + b / 2, 3.4) + loz(x, y0 + h - b / 2, 3.4);
      for (let y = y0 + 26; y < y0 + h - 22; y += 12) lz += `<path d="M${f1(x0 + b / 2 - 3.4)} ${f1(y)} L${f1(x0 + b / 2)} ${f1(y - 2)} L${f1(x0 + b / 2 + 3.4)} ${f1(y)} L${f1(x0 + b / 2)} ${f1(y + 2)} Z M${f1(x0 + w - b / 2 - 3.4)} ${f1(y)} L${f1(x0 + w - b / 2)} ${f1(y - 2)} L${f1(x0 + w - b / 2 + 3.4)} ${f1(y)} L${f1(x0 + w - b / 2)} ${f1(y + 2)} Z" fill="none" stroke="#d9b05a" stroke-width=".8"/>`;
      o += lz;
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="4" fill="none" stroke="#d9b05a" stroke-width="1.2"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#d9b05a" stroke-width="1"/>`;
      // diamond studs on the corners, with a slow glint on one
      const stud = (x, y, gl) => `<path d="M${x} ${y - 7} L${x + 6} ${y} L${x} ${y + 7} L${x - 6} ${y} Z" fill="${K.lin([[0, '#ffffff'], [0.5, '#cfe6ff'], [1, '#8aa8c8']])}" stroke="#d9b05a" stroke-width="1.2"/><path d="M${x - 6} ${y} H${x + 6} M${x} ${y - 7} L${x - 2} ${y} L${x} ${y + 7} M${x} ${y - 7} L${x + 2} ${y} L${x} ${y + 7}" stroke="#8aa8c8" stroke-width=".5"/>` + (gl ? `<path d="M${x} ${y - 12} v24 M${x - 12} ${y} h24" stroke="#fff" stroke-width="1"><animate attributeName="opacity" values="0;0;1;0;0" dur="6s" repeatCount="indefinite"/></path>` : '');
      o += stud(x0 + b / 2, y0 + b / 2, true) + stud(x0 + w - b / 2, y0 + b / 2, false) + stud(x0 + b / 2, y0 + h - b / 2, false) + stud(x0 + w - b / 2, y0 + h - b / 2, false);
      return o;
    },
  };
})();
