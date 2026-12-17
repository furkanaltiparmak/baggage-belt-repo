// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/space.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: space. Looking out of a station's observation window: Earth's limb curving across the bottom behind the
// board with a thin blue atmosphere and city lights on the night side, a ringed planet in the upper-left gutter, a
// satellite drifting, a rocket climbing far off, the window's struts framing the edges.
// Board: white composite hull panels; small blue status LEDs along the left edge; docking clamps on the two lower
// corners. Junctions: tiny panel screws.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, skyStars } = NT3_LIB;

  T.space = {
    base: 0x050814,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The station's window gets wider: on the left a long solar wing with its cells catching the sun, on the right a
      // small capsule drifting past slowly.
      const top = Math.max(Z.gb + 30, G - 40);
      if (B.has(-1)) { const o0 = o.length;
        const x0 = B.at(-1, 300), y = Math.max(Z.roadY + 90, g.y + g.h * 0.3), w = 240;
        o += `<path d="M${x0} ${y + 18} h${w + 40}" stroke="#a8b0c0" stroke-width="4"/>`;
        for (let i = 0; i < 6; i++) o += `<rect x="${x0 + i * w / 6}" y="${y}" width="${w / 6 - 4}" height="36" fill="${K.lin([[0, '#2a4a8a'], [1, '#14284a']])}" stroke="#6a8ac8" stroke-width="1"/><path d="M${x0 + i * w / 6} ${y + 2} l${w / 6 - 6} 0" stroke="#bcd8ff" stroke-width="1" opacity=".5"/>`;
        // (sky/water piece: stays at its own distance, not enlarged)
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 150), y = Math.max(Z.roadY + 140, g.y + g.h * 0.55);
        o += `<g><path d="M${x - 16} ${y - 18} L${x + 16} ${y - 18} L${x + 24} ${y + 18} L${x - 24} ${y + 18} Z" fill="#d8dce6"/><path d="M${x + 16} ${y - 18} L${x + 24} ${y + 18}" stroke="#ffffff" stroke-width="2"/><circle cx="${x}" cy="${y - 2}" r="5" fill="#3a5a8a"/><rect x="${x - 26}" y="${y + 18}" width="52" height="8" fill="#8a909e"/>${K.drift(-20, 10, 60)}</g>`;
        // (sky/water piece: stays at its own distance, not enlarged)
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(123);
      let o = K.bg([[0, '#02030a'], [0.6, '#060a1e'], [1, '#0a1230']]);
      o += skyStars(K, Z, 160, 19, BZ, '#ffffff', 14);
      // a faint milky band diagonally behind
      o += `<path d="M${Z.L - 40} ${g.y + g.h * 0.2} L${Z.R + 40} ${g.y - 100} L${Z.R + 40} ${g.y + 40} L${Z.L - 40} ${g.y + g.h * 0.45} Z" fill="#8a7aff" opacity=".06"/>`;
      // ringed planet, upper left gutter (outside the board)
      const C = Z.F || Z; // sun/moon sit where the focus scene puts them, also in the wide layer
      const px = C.L + clamp(C.gutL * 0.5, 34, 120), py = Math.max(Z.roadY + 110, g.y + 40), pr = clamp(C.gutL * 0.32, 22, 52);
      o += `<g transform="rotate(-18 ${px} ${py})"><ellipse cx="${px}" cy="${py}" rx="${f1(pr * 2)}" ry="${f1(pr * 0.5)}" fill="none" stroke="#e8c89a" stroke-width="${f1(pr * 0.12)}" opacity=".7"/><circle cx="${px}" cy="${py}" r="${pr}" fill="${K.radial([[0, '#f2c88a'], [0.7, '#c8804a'], [1, '#6a3a2a']], 0.35, 0.35, 0.75)}"/><path d="M${f1(px - pr * 0.95)} ${f1(py - pr * 0.2)} Q${px} ${f1(py - pr * 0.05)} ${f1(px + pr * 0.95)} ${f1(py - pr * 0.25)}" stroke="#a8603a" stroke-width="${f1(pr * 0.12)}" fill="none" opacity=".6"/><path d="M${f1(px - pr * 2)} ${py} A${f1(pr * 2)} ${f1(pr * 0.5)} 0 0 0 ${f1(px + pr * 2)} ${py}" fill="none" stroke="#f2dcb0" stroke-width="${f1(pr * 0.12)}"/></g>`;
      // Earth's limb: a huge arc across the lower part, behind the board
      const ey = Math.min(Z.gb - g.h * 0.2, G - 60), er = C.W * 1.6, ecx = C.cx + C.W * 0.2;
      o += K.glow(ecx, ey + er * 0.1, er * 0.5, '#3a9aff', 0.18);
      o += `<circle cx="${ecx}" cy="${f1(ey + er)}" r="${f1(er + 10)}" fill="#3aa0ff" opacity=".25"/><circle cx="${ecx}" cy="${f1(ey + er)}" r="${f1(er + 4)}" fill="#7ac8ff" opacity=".35"/>`;
      o += `<circle cx="${ecx}" cy="${f1(ey + er)}" r="${f1(er)}" fill="${K.lin([[0, '#1a5aa8'], [0.35, '#0e3a78'], [0.7, '#061a3a'], [1, '#020814']], 0, 0, 1, 0)}"/>`;
      // continents (day side, right) and city lights (night side, left)
      const cl = (x, y, w, h, c) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(w)}" ry="${f1(h)}" fill="${c}"/>`;
      o += `<g opacity=".8">${cl(ecx + C.W * 0.15, ey + 40, 80, 18, '#3a8a5a')}${cl(ecx + C.W * 0.3, ey + 70, 60, 26, '#4a9a5a')}${cl(ecx + C.W * 0.05, ey + 90, 40, 14, '#3a7a4a')}${cl(ecx + Z.W * 0.25, ey + 24, 50, 8, '#ffffff')}</g>`;
      o += `<g opacity=".7">${cl(ecx + C.W * 0.4, ey + 30, 100, 6, '#ffffff')}${cl(ecx + C.W * 0.1, ey + 56, 70, 5, '#ffffff')}</g>`;
      for (let i = 0; i < 70; i++) { const xx = Z.L + r() * Z.W * 0.55, yy = ey + 20 + r() * (BZ - ey); if (Math.hypot(xx - ecx, yy - ey - er) > er) continue; o += `<circle cx="${f1(xx)}" cy="${f1(yy)}" r="${f1(0.6 + r() * 0.8)}" fill="#ffd28a" opacity="${(0.4 + r() * 0.5).toFixed(2)}"/>`; }
      // satellite drifting across the upper area (between the dock and the board, outside both)
      const sx = C.L + C.W * 0.3, sy = Math.min(g.y - 30, Z.roadY + 90);
      o += `<g><g transform="translate(${sx} ${sy}) rotate(-12)"><rect x="-5" y="-6" width="10" height="12" fill="#d8dce6"/><rect x="-30" y="-4" width="22" height="8" fill="#2a4aa8" stroke="#8aa8ff" stroke-width=".6"/><rect x="8" y="-4" width="22" height="8" fill="#2a4aa8" stroke="#8aa8ff" stroke-width=".6"/><path d="M-30 0 h60 M-19 -4 v8 M19 -4 v8" stroke="#8aa8ff" stroke-width=".5"/><circle cx="0" cy="-9" r="3" fill="none" stroke="#d8dce6" stroke-width="1"/><circle cx="0" cy="8" r="1.4" fill="#ff4a4a">${K.twinkle(0.2, 1, 1.4, 0)}</circle></g>${K.drift(Z.W * 0.3, 0, 70, 0)}</g>`;
      // a rocket climbing far off, right gutter, with an exhaust trail
      const rx = Z.R - clamp(Z.gutR * 0.5, 20, 100), ry = g.y + g.h * 0.55;
      o += `<g><path d="M${rx} ${ry + 10} L${rx - 3} ${ry + 80}" stroke="#ffd28a" stroke-width="3" opacity=".25"/><path d="M${rx - 4} ${ry + 8} L${rx} ${ry - 12} L${rx + 4} ${ry + 8} Z" fill="#f2f4f8"/><path d="M${rx - 4} ${ry + 8} l-3 5 h3 Z M${rx + 4} ${ry + 8} l3 5 h-3 Z" fill="#e5533a"/><path d="M${rx - 2} ${ry + 10} L${rx} ${ry + 20} L${rx + 2} ${ry + 10} Z" fill="#ffb04a">${K.twinkle(0.6, 1, 0.3, 0)}</path>${K.drift(4, -60, 40, 0)}</g>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // window struts: left and right inner window frames with bolts, in the gutters (thin), and a sill at the bottom
      // On wide screens the window is the whole screen: struts sit on the real screen edges and the sill runs full width
      // (S = the full screen; on phones S = Z, unchanged).
      const top = Math.max(Z.gb + 30, G - 40), S = Z.S || Z, sgL = g.x - S.L, sgR = S.R - (g.x + g.w);
      for (const [x, d] of [[S.L, 1], [S.R, -1]]) { const ww = clamp((d > 0 ? sgL : sgR) * 0.3, 8, 36); o += `<path d="M${x} ${Z.dockTop + 260} L${x + d * ww} ${Z.dockTop + 300} V${top - 30} L${x} ${top}" fill="#1a2030" stroke="#3a4658" stroke-width="1"/>`; for (let y = Z.dockTop + 330; y < top - 40; y += 80) o += `<circle cx="${x + d * ww * 0.5}" cy="${y}" r="1.8" fill="#5a6a80"/>`; }
      o += `<rect x="${S.L}" y="${top}" width="${S.W}" height="${BZ - top}" fill="${K.lin([[0, '#2a3244'], [1, '#141a26']])}"/><rect x="${S.L}" y="${top}" width="${S.W}" height="3" fill="#5a6a80"/>`;
      for (let x = S.L + 30; x < S.R - 20; x += 60) o += `<rect x="${x}" y="${top + 10}" width="30" height="4" rx="2" fill="#3aa0ff" opacity=".5">${K.twinkle(0.3, 0.9, 3 + (x % 3), (x % 7) * 0.3)}</rect>`;
      // window glass reflection: one faint diagonal streak
      o += `<path d="M${C.L + C.W * 0.6} ${Z.dockTop + 260} L${C.L + C.W * 0.72} ${Z.dockTop + 260} L${C.L + C.W * 0.3} ${top} L${C.L + C.W * 0.18} ${top} Z" fill="#ffffff" opacity=".025"/>`;
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 10, 13);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="8" fill="${K.lin([[0, '#040814', 0.4], [1, '#040814', 0.5]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#e0f0ff', 0.07], [1, '#e0f0ff', 0.025]]), dark: '#01030a', darkA: 0.6, darkW: 2.6, light: '#8ac8ff', lightA: 0.55, lightW: 1, r: C.cs * 0.14 });
      for (const j of C.junc) o += `<circle cx="${f1(j.x)}" cy="${f1(j.y)}" r="1.8" fill="#8a96a8" opacity=".7"/><path d="M${f1(j.x - 1.2)} ${f1(j.y)} h2.4" stroke="#2a3244" stroke-width=".6"/>`;
      o += C.spin;
      // white composite hull: panels separated by seams, a soft top highlight
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" rx="8" fill="none" stroke="${K.lin([[0, '#ffffff'], [0.5, '#dfe4ec'], [1, '#a8b0bc']])}" stroke-width="${b}"/>`;
      let seams = '';
      for (let x = x0 + 70; x < x0 + w - 20; x += 90) seams += `M${x} ${y0} v${b} M${x} ${y0 + h - b} v${b} `;
      for (let y = y0 + 80; y < y0 + h - 20; y += 110) seams += `M${x0} ${y} h${b} M${x0 + w - b} ${y} h${b} `;
      o += `<path d="${seams}" stroke="#7a8494" stroke-width="1"/>`;
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="8" fill="none" stroke="#6a7484" stroke-width="1"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" rx="3" fill="none" stroke="#3a4454" stroke-width="1.2"/>`;
      // hazard tape: a thin yellow-black strip along the lower edge, centred
      const hx = x0 + w * 0.36, hw = w * 0.28;
      let hz = `<rect x="${hx}" y="${y0 + h - b + 3}" width="${hw}" height="${b - 6}" fill="#ffd23f"/>`;
      for (let x = hx; x < hx + hw - 4; x += 8) hz += `<path d="M${x} ${y0 + h - 3} l${b - 6} ${-(b - 6)} h4 l${-(b - 6)} ${b - 6} Z" fill="#1a1a1a"/>`;
      o += hz;
      // blue status LEDs along the left edge, one blinking in sequence
      for (let y = y0 + 40, k = 0; y < y0 + h - 40; y += 28, k++) o += `<circle cx="${x0 + b / 2}" cy="${y}" r="2.2" fill="#3aa0ff"><animate attributeName="opacity" values=".35;1;.35" dur="3s" begin="${(k * 0.25).toFixed(2)}s" repeatCount="indefinite"/></circle>`;
      // docking clamps on the two lower corners
      const clamp2 = (x, y, d) => `<g transform="translate(${x} ${y}) scale(${d} 1)"><path d="M-4 4 h30 v-10 h-8 v-12 h-22 Z" fill="#c8ced8" stroke="#5a6474" stroke-width="1"/><rect x="-2" y="-14" width="14" height="4" fill="#ffd23f"/><circle cx="18" cy="-2" r="2" fill="#5a6474"/><circle cx="6" cy="-2" r="2" fill="#5a6474"/></g>`;
      o += clamp2(x0, y0 + h, 1) + clamp2(x0 + w, y0 + h, -1);
      return o;
    },
  };
})();
