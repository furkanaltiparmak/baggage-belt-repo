// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/retro.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: retro. A 1930s streamline terminal at golden hour: the deco tower with its beacon on the left,
// a twin-prop airliner on the right, searchlights crossing a sepia sky, the airfield behind the board.
// Board: lacquered walnut with a double brass pinstripe; stepped (ziggurat) brass corners on the top only,
// small brass diamonds at the junctions.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, windows } = NT3_LIB;

  function decoTower(K, x, base, h, w) {
    // streamline tower: stepped setbacks, vertical fins, a lit band of windows, a beacon on top
    const P = { lit: '#fff1d6', mid: '#e9cfa6', dark: '#8a5e42' };
    let o = '';
    const tiers = [[1, 0.62], [0.78, 0.22], [0.56, 0.1], [0.34, 0.06]];
    let y = base;
    tiers.forEach(([k, hk]) => {
      const ww = w * k, hh = h * hk;
      o += `<rect x="${f1(x - ww / 2)}" y="${f1(y - hh)}" width="${f1(ww)}" height="${f1(hh)}" fill="${K.lin([[0, P.dark], [0.55, P.mid], [1, P.lit]], 0, 0, 1, 0)}"/>`;
      for (let i = 1; i < 4; i++) o += `<rect x="${f1(x - ww / 2 + (ww * i) / 4 - 1)}" y="${f1(y - hh)}" width="2" height="${f1(hh)}" fill="${P.dark}" opacity=".45"/>`;
      o += `<rect x="${f1(x - ww / 2 - 2)}" y="${f1(y - hh - 3)}" width="${f1(ww + 4)}" height="3" fill="${P.lit}"/>`;
      y -= hh;
    });
    // lit band of windows on the main body
    o += `<rect x="${f1(x - w * 0.42)}" y="${f1(base - h * 0.5)}" width="${f1(w * 0.84)}" height="${f1(h * 0.05)}" fill="#ffe6a8" opacity=".85"/>`;
    o += `<rect x="${f1(x - w * 0.42)}" y="${f1(base - h * 0.36)}" width="${f1(w * 0.84)}" height="${f1(h * 0.04)}" fill="#ffe6a8" opacity=".6"/>`;
    // beacon
    o += `<rect x="${x - 1}" y="${f1(y - 26)}" width="2" height="26" fill="${P.dark}"/><circle cx="${x}" cy="${f1(y - 28)}" r="4" fill="#fff3c4"/>` + K.glow(x, y - 28, 30, '#ffe6a8', 0.6);
    return { svg: o, beaconY: y - 28 };
  }
  function propliner(K, x, y, s) {
    // a twin-prop airliner of the era, side-on, polished metal catching the low sun from the right
    return `<g transform="translate(${x} ${y}) scale(${s})">`
      + `<path d="M-70 0 Q-60 -14 -20 -16 L60 -16 Q78 -14 84 -4 Q80 4 60 6 L-64 6 Q-72 4 -70 0 Z" fill="${K.lin([[0, '#f6e7c8'], [0.5, '#cdb48c'], [1, '#7a6046']])}"/>`
      + `<path d="M60 -16 Q78 -14 84 -4 L60 -4 Z" fill="#fff3d0"/><path d="M68 -12 L78 -9 L70 -6 Z" fill="#3a2a22"/>`
      + Array.from({ length: 10 }, (_, i) => `<rect x="${-50 + i * 10}" y="-11" width="5" height="5" rx="2" fill="#3a2a22"/>`).join('')
      + `<path d="M-60 -6 L-80 -32 L-68 -32 L-50 -8 Z" fill="#b8936a"/><path d="M-56 2 L-84 6 L-80 1 Z" fill="#b8936a"/>`
      + `<path d="M-6 2 L-30 24 L-14 24 L22 4 Z" fill="#9c7b58"/><rect x="2" y="2" width="22" height="8" rx="4" fill="#cdb48c"/><circle cx="26" cy="6" r="1.6" fill="#3a2a22"/>`
      + `<ellipse cx="27" cy="6" rx="1.6" ry="13" fill="#fff3d0" opacity=".35"><animate attributeName="ry" values="13;4;13" dur=".35s" repeatCount="indefinite"/></ellipse>`
      + `<rect x="-40" y="6" width="2" height="10" fill="#3a2a22"/><circle cx="-39" cy="18" r="4" fill="#2a1e18"/><rect x="8" y="10" width="2" height="8" fill="#3a2a22"/><circle cx="9" cy="20" r="4.4" fill="#2a1e18"/>`
      + `<path d="M-70 -2 H84" stroke="#a6442e" stroke-width="2"/></g>`;
  }

  T.retro = {
    base: 0x2b1a14,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The 1950s field stretches: a row of streamline hangars on the left with their sun-lit curved roofs, and on the
      // right a beacon tower turning slowly. The sunburst stays on the focus scene.
      const hz = g.y + g.h * 0.58;
      if (B.has(-1)) { const o0 = o.length;
        const x0 = B.at(-1, 300);
        for (let i = 0; i < 3; i++) { const x = x0 + i * 92, w = 84, h = 40; o += `<path d="M${x} ${hz + 2} V${hz - h * 0.4} Q${x + w / 2} ${hz - h * 1.2} ${x + w} ${hz - h * 0.4} V${hz + 2} Z" fill="#6a4a3a"/><path d="M${x + w / 2} ${hz - h * 0.8} Q${x + w * 0.85} ${hz - h * 0.75} ${x + w} ${hz - h * 0.4}" stroke="#ffd08a" stroke-width="2" fill="none" opacity=".7"/><rect x="${x + 14}" y="${hz - h * 0.35}" width="${w - 28}" height="${h * 0.37}" fill="#3a2a24"/>`; }
        // (horizon piece: stays at its own distance, not enlarged)
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 120), b = hz + 2, h = 150;
        o += `<path d="M${x - 9} ${b} L${x - 4} ${b - h} H${x + 4} L${x + 9} ${b} Z" fill="#e8d4b0"/><path d="M${x + 1} ${b - h} L${x + 9} ${b}" stroke="#fff2d8" stroke-width="1.4" opacity=".8"/>`;
        for (let i = 1; i < 6; i++) o += `<path d="M${x - 9 + i * 0.9} ${b - h * i / 6} h${18 - i * 1.8}" stroke="#a8825a" stroke-width="1.2"/>`;
        o += `<rect x="${x - 8}" y="${b - h - 14}" width="16" height="14" rx="3" fill="#6a4a3a"/>`;
        o += `<circle cx="${x}" cy="${b - h - 8}" r="4" fill="#ffe8a8"><animate attributeName="opacity" values="1;.25;1" dur="3s" repeatCount="indefinite"/></circle>` + K.glow(x, b - h - 8, 34, '#ffd08a', 0.4);
        // (horizon piece: stays at its own distance, not enlarged)
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(83);
      const hz = g.y + g.h * 0.58;
      let o = K.bg([[0, '#2b1a2a'], [0.35, '#5a2f2e'], [0.65, '#b0613a'], [0.85, '#e8a35a'], [1, '#f6cf8a']]);
      // screen-print feel: a fine halftone over the sky
      o += K.tile(`<circle cx="3" cy="3" r="1.1" fill="#fff2d0"/>`, 6, 0.06);
      // two searchlights crossing slowly from the left tower and from beyond the right edge (behind the board)
      const beam = (x, y, deg, dur, begin) => `<g><path d="M${x} ${y} L${x - 26} ${y - 1400} L${x + 26} ${y - 1400} Z" fill="${K.lin([[0, '#fff3c4', 0.28], [1, '#fff3c4', 0]], 0, 1, 0, 0)}"/>${K.sway(x, y, deg, dur, begin)}</g>`;
      // low sun disk at the horizon right of centre, banded like a travel poster
      const C = Z.F || Z; // sun/moon sit where the focus scene puts them, also in the wide layer
      const sx = C.L + C.W * 0.62, sy = hz - 10;
      // the old theme's sunburst, kept: alternating rays from the sun, a poster's sky (above the horizon only)
      let rays = '';
      for (let i = 0; i < 22; i++) { const a0 = Math.PI + (i / 22) * Math.PI, a1 = Math.PI + ((i + 0.5) / 22) * Math.PI; rays += `<path d="M${sx} ${sy} L${f1(sx + Math.cos(a0) * 2000)} ${f1(sy + Math.sin(a0) * 2000)} L${f1(sx + Math.cos(a1) * 2000)} ${f1(sy + Math.sin(a1) * 2000)} Z" fill="#ffe4a8"/>`; }
      o += `<g opacity=".1">${rays}</g>`;
      o += K.glow(sx, sy, 380, '#ffd08a', 0.45);
      o += `<clipPath id="rsun"><circle cx="${sx}" cy="${sy}" r="70"/></clipPath><g clip-path="url(#rsun)"><rect x="${sx - 70}" y="${sy - 70}" width="140" height="140" fill="#ffe4a8"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${sx - 70}" y="${sy + 8 + i * 11}" width="140" height="${3 + i}" fill="#e8a35a"/>`).join('')}</g>`;
      // FAR: distant hangars with arched roofs and the airfield fence on the horizon
      for (let i = 0; i < 4; i++) { const hx = Z.L + Z.W * (0.08 + i * 0.22), hw = 90 + r() * 40; o += `<path d="M${f1(hx)} ${hz} V${hz - 18} Q${f1(hx + hw / 2)} ${hz - 46} ${f1(hx + hw)} ${hz - 18} V${hz} Z" fill="#7a4434" opacity=".8"/><path d="M${f1(hx)} ${hz - 18} Q${f1(hx + hw / 2)} ${hz - 46} ${f1(hx + hw)} ${hz - 18}" stroke="#ffcf8a" stroke-width="1.2" fill="none" opacity=".6"/>`; }
      // the airfield: grass in long bands to the horizon, a runway stripe, warm low light
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#8a6a3a'], [0.4, '#5e4a2a'], [1, '#3a2c1c']])}"/>`;
      for (let i = 1; i < 10; i++) { const t = Math.pow(i / 10, 1.7); o += `<rect x="${Z.L}" y="${f1(hz + (BZ - hz) * t)}" width="${Z.W}" height="${f1(1 + t * 8)}" fill="#ffcf8a" opacity="${(0.05 + t * 0.06).toFixed(2)}"/>`; }
      o += `<path d="M${Z.L - 20} ${hz + 30} L${Z.R + 20} ${hz + 18} L${Z.R + 20} ${hz + 40} L${Z.L - 20} ${hz + 60} Z" fill="#4a3a2c"/><path d="M${Z.L} ${hz + 44} L${Z.R} ${hz + 29}" stroke="#f6e7c8" stroke-width="2" stroke-dasharray="26 18" opacity=".7"/>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // RIGHT: the propliner parked, facing the sun
      const ps = clamp(Z.W / 650, 1.1, 1.6), pyy = Math.max(Z.gb + 40, G - 40);
      o += `<ellipse cx="${Z.R - 110 * ps}" cy="${pyy + 22 * ps}" rx="${90 * ps}" ry="${5 * ps}" fill="#20140e" opacity=".5"/>` + propliner(K, Z.R - 110 * ps, pyy, ps);
      // LEFT: the terminal: low streamline wing with ribbon windows, the tower rising up the left gutter
      const tb = Math.max(Z.gb + 70, G - 10), tw = Z.W * 0.5, th = clamp(tb - Z.gb - 20, 50, 90);
      o += `<path d="M${Z.L - 10} ${tb} V${tb - th} H${Z.L + tw - th / 2} A${th / 2} ${th / 2} 0 0 1 ${Z.L + tw - th / 2} ${tb} Z" fill="${K.lin([[0, '#6e4430'], [1, '#d9a26a']], 0, 0, 1, 0)}"/>`;
      for (let k = 0; k < 2; k++) o += `<rect x="${Z.L}" y="${f1(tb - th * (0.7 - k * 0.32))}" width="${f1(tw - th * 0.6)}" height="${f1(th * 0.14)}" fill="#ffe6a8" opacity="${0.8 - k * 0.2}"/>`;
      o += `<rect x="${Z.L - 10}" y="${tb - th - 4}" width="${tw}" height="4" fill="#f2c58a"/>`;
      const tx = Z.L + clamp(Z.gutL * 0.5, 26, 90), th2 = clamp(tb - Z.T - 760 + Z.room * 0.6, 260, 700);
      const tw2 = fitW(Z, tx, tb, th2, 44, true);
      const tw3 = decoTower(K, tx, tb - th * 0.4, th2, Math.max(24, tw2));
      o += beam(tx, tw3.beaconY, 10, 14, 0) + beam(Z.R + 30, hz + 20, 8, 17, 6);
      o += tw3.svg;
      // a windsock on a pole between them, in the breeze
      const wx = Z.L + Z.W * 0.6, wy = Math.max(Z.gb + 30, tb - 50);
      o += `<rect x="${wx}" y="${wy}" width="2" height="${tb - wy}" fill="#3a2a22"/><g><path d="M${wx + 2} ${wy} L${wx + 30} ${wy + 3} L${wx + 30} ${wy + 9} L${wx + 2} ${wy + 12} Z" fill="#e5533c"/><path d="M${wx + 10} ${wy + 1} v10 M${wx + 20} ${wy + 2} v8" stroke="#fff3d0" stroke-width="3"/>${K.sway(wx + 2, wy + 6, 5, 3)}</g>`;
      o += K.grain(0.07);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 11, 14), r = R(12);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${K.lin([[0, '#2a1610', 0.36], [1, '#2a1610', 0.46]])}"/>`;
      o += gridCells(C, { cellFill: '#fff3d6', dark: '#160a06', darkA: 0.55, darkW: 2.4, light: '#f2c58a', lightA: 0.62, lightW: 1, r: C.cs * 0.06 }).replace(/fill="#fff3d6"/g, 'fill="#fff3d6" fill-opacity=".05"');
      for (const j of C.junc) { const q = C.cs * 0.04; o += `<path d="M${f1(j.x)} ${f1(j.y - q)} L${f1(j.x + q)} ${f1(j.y)} L${f1(j.x)} ${f1(j.y + q)} L${f1(j.x - q)} ${f1(j.y)} Z" fill="#e7b96a" opacity=".75"/>`; }
      o += C.spin;
      // lacquered walnut with a glossy highlight and grain
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" fill="none" stroke="${K.lin([[0, '#7a4a2c'], [0.5, '#4a2a18'], [1, '#2e1a0e']])}" stroke-width="${b}"/>`;
      for (let i = 0; i < 50; i++) { const side = i % 4, t = r(); const d = side === 0 ? `M${f1(x0 + t * w)} ${f1(y0 + 2 + r() * (b - 4))} h${f1(30 + r() * 80)}` : side === 1 ? `M${f1(x0 + t * w)} ${f1(y0 + h - b + 2 + r() * (b - 4))} h${f1(30 + r() * 80)}` : side === 2 ? `M${f1(x0 + 2 + r() * (b - 4))} ${f1(y0 + t * h)} v${f1(30 + r() * 80)}` : `M${f1(x0 + w - b + 2 + r() * (b - 4))} ${f1(y0 + t * h)} v${f1(30 + r() * 80)}`; o += `<path d="${d}" stroke="#1e0e06" stroke-width=".7" opacity=".5"/>`; }
      o += `<path d="M${x0 + 6} ${y0 + 3} H${x0 + w - 6}" stroke="#ffe6c0" stroke-width="1.2" opacity=".45"/>`; // lacquer gloss
      // double brass pinstripe inside the walnut
      o += `<rect x="${x0 + 3}" y="${y0 + 3}" width="${w - 6}" height="${h - 6}" fill="none" stroke="#e7b96a" stroke-width="1.2"/><rect x="${x0 + b - 3}" y="${y0 + b - 3}" width="${w - b * 2 + 6}" height="${h - b * 2 + 6}" fill="none" stroke="#e7b96a" stroke-width=".8" opacity=".8"/>`;
      // stepped brass corners on the top two corners only; the lower corners keep a single brass rivet
      const zig = (cx, cy, sx) => {
        let p = '';
        for (let k = 0; k < 4; k++) { const s2 = 26 - k * 6; p += `<path d="M${cx} ${cy + s2} V${cy} H${cx + sx * s2}" stroke="${k % 2 ? '#b8823c' : '#f2cf8a'}" stroke-width="${2.4 - k * 0.3}" fill="none" transform="translate(${sx * k * 3} ${k * 3})"/>`; }
        return p + `<rect x="${sx > 0 ? cx - 3 : cx - 5}" y="${cy - 3}" width="8" height="8" fill="#f2cf8a" transform="rotate(45 ${cx + sx} ${cy + 1})"/>`;
      };
      o += zig(x0 - 2, y0 - 2, 1) + zig(x0 + w + 2, y0 - 2, -1);
      for (const [cx, cy] of [[x0 + b / 2, y0 + h - b / 2], [x0 + w - b / 2, y0 + h - b / 2]]) o += `<circle cx="${cx}" cy="${cy}" r="3.4" fill="#e7b96a"/><circle cx="${cx - 0.8}" cy="${cy - 0.8}" r="1.2" fill="#fff3d0"/>`;
      return o;
    },
  };
})();
