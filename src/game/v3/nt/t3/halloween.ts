// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/halloween.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: halloween. A moonlit hill: a crooked mansion with one lit window on the left hilltop, a gnarled dead tree
// with a rope swing on the right, a graveyard fence and pumpkins at the front, bats, low fog drifting behind the board,
// a huge moon in the right gutter.
// Board: black wrought iron; a row of spear-head finials along the top edge; one spider web in the upper-left corner
// only. Junctions: tiny rivets.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, skyStars } = NT3_LIB;
  function pumpkin(K, x, y, s, lit) {
    let o = '';
    if (lit) o += K.glow(x, y, 30 * s, '#ff8a2a', 0.45);
    for (const [dx, rx] of [[-0.55, 0.55], [0.55, 0.55], [0, 0.6]]) o += `<ellipse cx="${f1(x + dx * 10 * s)}" cy="${y}" rx="${f1(rx * 12 * s)}" ry="${f1(10 * s)}" fill="${dx ? '#d9601a' : '#f27a22'}"/>`;
    o += `<path d="M${x} ${f1(y - 9 * s)} q2 -6 5 -7" stroke="#3a5a22" stroke-width="${f1(2.4 * s)}" fill="none"/>`;
    if (lit) o += `<path d="M${f1(x - 6 * s)} ${f1(y - 3 * s)} l3 -4 l3 4 Z M${f1(x + 1 * s)} ${f1(y - 3 * s)} l3 -4 l3 4 Z M${f1(x - 7 * s)} ${f1(y + 3 * s)} q7 5 14 0 l-2 -1 l-2 2 l-3 -2 l-3 2 l-2 -2 Z" fill="#ffd25a"/>`;
    return o;
  }
  function bat(x, y, s) { return `<path d="M${x} ${y} q-${4 * s} -${5 * s} -${10 * s} -${2 * s} q${2 * s} ${2 * s} 0 ${4 * s} q${4 * s} -${2 * s} ${6 * s} 0 q-${2 * s} -${3 * s} ${4 * s} -${2 * s} Z M${x} ${y} q${4 * s} -${5 * s} ${10 * s} -${2 * s} q-${2 * s} ${2 * s} 0 ${4 * s} q-${4 * s} -${2 * s} -${6 * s} 0 q${2 * s} -${3 * s} -${4 * s} -${2 * s} Z" fill="#0e0a14"/>`; }

  T.halloween = {
    base: 0x1a1028,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The hill goes on: a crooked scarecrow in a pumpkin patch on the left, and on the right a ruined chapel arch
      // with one glowing window. The graveyard ground runs the full width.
      const top = Math.max(Z.gb + 40, G - 60);
      o += `<rect x="${Z.L}" y="${top}" width="${Z.W}" height="${Z.B + 10 - top}" fill="#120c1a"/>`;
      if (B.has(-1)) { const o0 = o.length;
        const x = B.at(-1, 120);
        o += `<path d="M${x} ${top} v-92 M${x - 34} ${top - 70} L${x + 34} ${top - 64}" stroke="#2a1c24" stroke-width="5" stroke-linecap="round"/><path d="M${x - 16} ${top - 66} L${x + 16} ${top - 64} L${x + 12} ${top - 30} L${x - 12} ${top - 30} Z" fill="#3a2a3a"/><circle cx="${x}" cy="${top - 82}" r="11" fill="#c8a060"/><path d="M${x - 18} ${top - 88} L${x + 18} ${top - 90} L${x + 2} ${top - 112} Z" fill="#1a1020"/>`;
        o += pumpkin(K, x - 50, top - 4, 1.1, true) + pumpkin(K, x + 46, top - 6, 0.9, false) + pumpkin(K, x + 90, top - 4, 1.2, true);
        o = o.slice(0, o0) + B.big(-1, o.slice(o0));
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 130), h = 150;
        o += `<path d="M${x - 50} ${top} V${top - h * 0.6} Q${x} ${top - h * 1.1} ${x + 50} ${top - h * 0.6} V${top} H${x + 30} V${top - h * 0.5} Q${x} ${top - h * 0.82} ${x - 30} ${top - h * 0.5} V${top} Z" fill="#2e2440" stroke="#8a7ab0" stroke-width="1.5" stroke-opacity=".5"/>`;
        o += `<path d="M${x + 50} ${top - h * 0.6} l14 18 l-6 10 l8 22" stroke="#2e2440" stroke-width="7" fill="none"/>`;
        o += `<path d="M${x - 8} ${top - h * 0.62} q8 -14 16 0 v16 h-16 Z" fill="#ffb84a" opacity=".85"/>` + K.glow(x, top - h * 0.55, 40, '#ffb84a', 0.3);
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(103);
      const hz = g.y + g.h * 0.5;
      let o = K.bg([[0, '#0e0a1e'], [0.5, '#2a1a44'], [0.85, '#4a2a5a'], [1, '#6a3a5a']]);
      o += skyStars(K, Z, 40, 13, hz - 100, '#e6d8ff', 6);
      // the moon in the right gutter, big, with a bat crossing it
      // narrow gutter: the moon sits low over the hill below the board, behind the dead tree
      const narrow = Z.gutR < 100, topM = Math.max(Z.gb + 40, G - 60);
      const C = Z.F || Z; // sun/moon sit where the focus scene puts them, also in the wide layer
      const mx = narrow ? C.R - clamp(C.W * 0.2, 90, 150) : C.R - clamp(C.gutR * 0.5, 30, 120), my = narrow ? Z.gb + clamp((topM - Z.gb) * 0.45, 50, 120) : Math.max(Z.roadY + 110, g.y + 50), mr = narrow ? clamp((topM - Z.gb) * 0.22, 30, 56) : clamp(C.gutR * 0.4, 26, 70);
      const moon = K.glow(mx, my, mr * 6, '#ffe6b0', 0.3) + `<circle cx="${mx}" cy="${my}" r="${mr}" fill="${K.radial([[0, '#fff6d8'], [1, '#e8cc90']], 0.4, 0.4, 0.6)}"/><circle cx="${f1(mx - mr * 0.3)}" cy="${f1(my + mr * 0.2)}" r="${f1(mr * 0.18)}" fill="#d8bc80" opacity=".6"/><circle cx="${f1(mx + mr * 0.3)}" cy="${f1(my - mr * 0.3)}" r="${f1(mr * 0.12)}" fill="#d8bc80" opacity=".6"/>`;
      // FAR: rolling hills behind the board, a dead forest silhouette
      o += `<path d="M${Z.L - 20} ${hz} Q${Z.L + Z.W * 0.3} ${hz - 70} ${Z.L + Z.W * 0.6} ${hz - 20} T${Z.R + 20} ${hz - 40} V${BZ} H${Z.L - 20} Z" fill="#2a1a3a"/>`;
      for (let i = 0; i < 16; i++) { const xx = Z.L + r() * Z.W, h = 30 + r() * 40, yb = hz - 10 - r() * 20; o += `<path d="M${f1(xx)} ${f1(yb)} v-${f1(h)} M${f1(xx)} ${f1(yb - h * 0.6)} l-8 -10 M${f1(xx)} ${f1(yb - h * 0.8)} l7 -9" stroke="#1e1230" stroke-width="2" fill="none"/>`; }
      // the hill near the viewer, darker, under the board
      o += `<path d="M${Z.L - 20} ${hz + 60} Q${Z.L + Z.W * 0.4} ${hz + 10} ${Z.R + 20} ${hz + 80} V${BZ} H${Z.L - 20} Z" fill="#1a1028"/>`;
      // low fog drifting behind the board (two bands)
      for (let i = 0; i < 2; i++) o += `<g opacity="${0.28 - i * 0.08}"><ellipse cx="${Z.cx}" cy="${hz + 40 + i * 140}" rx="${Z.W * 0.7}" ry="22" fill="${K.radial([[0, '#c8b8e0', 1], [0.6, '#c8b8e0', 0.6], [1, '#c8b8e0', 0]])}"/><ellipse cx="${Z.cx + Z.W * 0.4}" cy="${hz + 52 + i * 140}" rx="${Z.W * 0.4}" ry="16" fill="${K.radial([[0, '#c8b8e0', 1], [0.6, '#c8b8e0', 0.6], [1, '#c8b8e0', 0]])}"/>${K.drift(60 - i * 120, 0, 30 + i * 10, i * 5)}</g>`;
      o += moon; // drawn after the hills and fog so a low moon rises over them
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: the mansion on the hilltop, rising from the ground line under the board
      const top = Math.max(Z.gb + 40, G - 60);
      const mh = clamp(top - Z.gb - 10, 120, 300), mw = clamp(Z.W * 0.3, 120, 220), hx = Z.L + 10;
      const base = top + 4;
      o += `<path d="M${hx} ${base} V${f1(base - mh * 0.6)} L${f1(hx + mw * 0.25)} ${f1(base - mh * 0.85)} L${f1(hx + mw * 0.5)} ${f1(base - mh * 0.6)} V${base} Z" fill="#261c38"/>`;
      o += `<rect x="${f1(hx + mw * 0.45)}" y="${f1(base - mh * 0.5)}" width="${f1(mw * 0.5)}" height="${f1(mh * 0.5)}" fill="#2a2040"/><path d="M${f1(hx + mw * 0.42)} ${f1(base - mh * 0.5)} L${f1(hx + mw * 0.7)} ${f1(base - mh * 0.68)} L${f1(hx + mw * 0.98)} ${f1(base - mh * 0.5)} Z" fill="#1c1428"/>`;
      o += `<rect x="${f1(hx + mw * 0.08)}" y="${f1(base - mh)}" width="${f1(mw * 0.14)}" height="${f1(mh * 0.4)}" fill="#261c38"/><path d="M${f1(hx + mw * 0.05)} ${f1(base - mh)} L${f1(hx + mw * 0.15)} ${f1(base - mh * 1.18)} L${f1(hx + mw * 0.25)} ${f1(base - mh)} Z" fill="#1c1428"/>`;
      o += `<path d="M${f1(hx + mw * 0.25)} ${f1(base - mh * 0.85)} L${f1(hx + mw * 0.5)} ${f1(base - mh * 0.6)} V${base}" stroke="#8a7ab0" stroke-width="1.2" fill="none" opacity=".6"/><path d="M${f1(hx + mw * 0.7)} ${f1(base - mh * 0.68)} L${f1(hx + mw * 0.98)} ${f1(base - mh * 0.5)} V${base}" stroke="#8a7ab0" stroke-width="1.2" fill="none" opacity=".6"/>`;
      o += K.glow(hx + mw * 0.25, base - mh * 0.55, 50, '#ffb04a', 0.45) + `<rect x="${f1(hx + mw * 0.2)}" y="${f1(base - mh * 0.62)}" width="${f1(mw * 0.1)}" height="${f1(mh * 0.12)}" fill="#ffc25a"><animate attributeName="opacity" values="1;.55;1;.9;1" dur="3.2s" repeatCount="indefinite"/></rect>`;
      for (let k = 0; k < 3; k++) o += `<rect x="${f1(hx + mw * (0.55 + k * 0.13))}" y="${f1(base - mh * 0.38)}" width="${f1(mw * 0.07)}" height="${f1(mh * 0.12)}" fill="#2a2238"/>`;
      // NEAR: graveyard fence and gravestones, pumpkins
      o += `<rect x="${Z.L}" y="${top}" width="${Z.W}" height="${BZ - top}" fill="#120c1a"/>`;
      for (let x = Z.L + Z.W * 0.38; x < Z.R - 40; x += 12) o += `<path d="M${f1(x)} ${top + 6} v-28 l2 -5 l2 5 v28" fill="#0a0810" stroke="#0a0810" stroke-width="1"/>`;
      o += `<path d="M${f1(Z.L + Z.W * 0.38)} ${top - 14} H${Z.R - 40} M${f1(Z.L + Z.W * 0.38)} ${top - 2} H${Z.R - 40}" stroke="#0a0810" stroke-width="2"/>`;
      for (const [gx, gs] of [[Z.L + Z.W * 0.5, 1], [Z.L + Z.W * 0.62, 0.8]]) o += `<path d="M${f1(gx - 10 * gs)} ${top + 10} V${f1(top - 12 * gs)} A${f1(10 * gs)} ${f1(10 * gs)} 0 0 1 ${f1(gx + 10 * gs)} ${f1(top - 12 * gs)} V${top + 10} Z" fill="#4a4258"/><path d="M${gx} ${f1(top - 14 * gs)} v10 M${f1(gx - 4)} ${f1(top - 10 * gs)} h8" stroke="#2a2238" stroke-width="1.4"/>`;
      o += pumpkin(K, Z.L + Z.W * 0.33, top - 8, 1.5, true) + pumpkin(K, Z.L + Z.W * 0.42, top - 4, 1, false) + pumpkin(K, Z.L + Z.W * 0.74, top - 6, 1.3, true);
      // RIGHT: the gnarled tree with a swing
      const th = clamp(top - Z.gb + (Z.gutR > 100 ? 240 : 80), 150, 460), tx = Z.R - clamp(Z.gutR * 0.4, 14, 60);
      o += `<path d="M${tx - 12} ${top + 10} C${tx - 4} ${top - th * 0.3} ${tx - 18} ${top - th * 0.55} ${tx - 6} ${top - th * 0.8} L${tx + 2} ${top - th * 0.8} C${tx - 4} ${top - th * 0.55} ${tx + 10} ${top - th * 0.3} ${tx + 12} ${top + 10} Z" fill="#0e0a14"/>`;
      const bx0 = tx - 6, by0 = top - th * 0.62;
      o += `<path d="M${bx0} ${by0} C${bx0 - 40} ${by0 - 20} ${bx0 - 70} ${by0 + 4} ${bx0 - 100} ${by0 - 14} M${bx0 - 50} ${by0 - 6} l-10 -24 M${bx0 - 80} ${by0 - 6} l-6 16 M${tx - 4} ${top - th * 0.8} l-20 -40 M${tx - 4} ${top - th * 0.8} l18 -30 l10 4" stroke="#0e0a14" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      o += `<g><path d="M${bx0 - 60} ${by0 - 4} V${by0 + 70} M${bx0 - 82} ${by0 - 2} V${by0 + 70}" stroke="#2a2238" stroke-width="1.2"/><rect x="${bx0 - 86}" y="${by0 + 68}" width="30" height="5" fill="#3a2a2a"/>${K.sway(bx0 - 71, by0 - 3, 5, 4.4, 0)}</g>`;
      // bats: a few flitting near the moon and the mansion
      for (let i = 0; i < 5; i++) { const xx = i < 3 ? mx - 40 + i * 30 : hx + mw * 0.3 + (i - 3) * 40, yy = i < 3 ? my + 30 + (i % 2) * 20 : base - mh - 30 - (i % 2) * 20; o += `<g>${bat(xx, yy, 1.2)}${K.drift(20, -10, 3 + i * 0.7, i * 0.4)}</g>`; }
      o += K.grain(0.06);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 10, 12);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${K.lin([[0, '#0a0614', 0.4], [1, '#0a0614', 0.5]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#e8dcff', 0.07], [1, '#e8dcff', 0.03]]), dark: '#050308', darkA: 0.6, darkW: 2.6, light: '#c8a8ff', lightA: 0.5, lightW: 1, r: C.cs * 0.08 });
      for (const j of C.junc) o += `<circle cx="${f1(j.x)}" cy="${f1(j.y)}" r="1.8" fill="#4a4258"/><circle cx="${f1(j.x - 0.5)}" cy="${f1(j.y - 0.5)}" r=".7" fill="#a898c0"/>`;
      o += C.spin;
      // wrought iron: dark bars, twisted top rail
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" fill="none" stroke="${K.lin([[0, '#3a3248'], [0.5, '#1e1a28'], [1, '#0e0c14']])}" stroke-width="${b}"/>`;
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#5a5070" stroke-width="1"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#5a5070" stroke-width="1"/>`;
      let tw = '';
      for (let x = x0 + 6; x < x0 + w - 6; x += 8) tw += `M${x} ${y0 + 2} l5 ${b - 4} `;
      o += `<path d="${tw}" stroke="#4a4258" stroke-width="1.2"/>`;
      // spear finials along the top edge, pointing up, outside the board
      let sp = '';
      for (let x = x0 + 22; x < x0 + w - 16; x += 22) sp += `<path d="M${x} ${y0} v-8 M${x - 4} ${y0 - 8} L${x} ${y0 - 17} L${x + 4} ${y0 - 8} Z" stroke="#4a4262" stroke-width="2" fill="#5a5078"/><path d="M${x - 1} ${y0 - 14} l-2 5" stroke="#7a70a0" stroke-width=".8"/>`;
      o += sp;
      // a spider web in the upper-left corner only, with its spider
      const cx = x0 + b, cy = y0 + b, R1 = Math.min(64, C.cs * 1.1);
      let web = '';
      for (let k = 0; k <= 5; k++) { const a = (k / 5) * (Math.PI / 2); web += `M${cx} ${cy} L${f1(cx + Math.cos(a) * R1)} ${f1(cy + Math.sin(a) * R1)} `; }
      for (let rr = R1 * 0.25; rr <= R1; rr += R1 * 0.22) { web += `M${f1(cx + rr)} ${cy}`; for (let k = 1; k <= 5; k++) { const a = (k / 5) * (Math.PI / 2); web += ` Q${f1(cx + Math.cos(a - 0.16) * rr * 0.86)} ${f1(cy + Math.sin(a - 0.16) * rr * 0.86)} ${f1(cx + Math.cos(a) * rr)} ${f1(cy + Math.sin(a) * rr)}`; } }
      o += `<path d="${web}" stroke="#e8dcff" stroke-width=".8" fill="none" opacity=".5"/>`;
      o += `<g><path d="M${f1(cx + R1 * 0.5)} ${f1(cy + R1 * 0.5)} v-${f1(R1 * 0.3)}" stroke="#e8dcff" stroke-width=".5" opacity=".6"/><circle cx="${f1(cx + R1 * 0.5)}" cy="${f1(cy + R1 * 0.52)}" r="3" fill="#0a0810"/><path d="M${f1(cx + R1 * 0.5 - 6)} ${f1(cy + R1 * 0.5)} h12 M${f1(cx + R1 * 0.5 - 5)} ${f1(cy + R1 * 0.5 + 3)} h10" stroke="#0a0810" stroke-width="1"/><animateTransform attributeName="transform" type="translate" values="0 0;0 6;0 0" dur="5s" repeatCount="indefinite"/></g>`;
      return o;
    },
  };
})();
