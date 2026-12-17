// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/aurora.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: aurora. A northern lake at night: green-violet aurora curtains over the mountains behind the board,
// mirrored in the still lake, a glowing red tent and a campfire on the right shore, a stand of snowy pines on the left.
// Board: polished dark granite that catches the aurora; silver star rivets only along the top edge. Junctions: tiny
// frost points.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, skyStars, snowPine } = NT3_LIB;
  function curtain(K, x0, x1, y, h, c1, c2, seed, dur) {
    const r = R(seed); let p = `M${x0} ${y}`, q = '';
    const n = 8;
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y + (r() - 0.5) * h * 0.5]);
    p += pts.map(([x, yy], i) => (i ? ` Q${f1(x - (x1 - x0) / n / 2)} ${f1(yy + (r() - 0.5) * 40)} ${f1(x)} ${f1(yy)}` : '')).join('');
    q = p + ` L${x1} ${f1(y - h)} L${x0} ${f1(y - h)} Z`;
    const id = 'au' + seed;
    return `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c1}" stop-opacity=".75"/><stop offset=".3" stop-color="${c1}" stop-opacity=".35"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></linearGradient><path d="${q}" fill="url(#${id})"><animate attributeName="opacity" values=".7;1;.6;.9;.7" dur="${dur}s" repeatCount="indefinite"/></path>`;
  }

  T.aurora = {
    base: 0x06121e,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The lake widens: the pine shore goes on at the left; on the right a small cabin of logs with one lit window
      // and a canoe pulled up on the snow.
      const top = Math.max(Z.gb + 40, G - 60), P = { dark: '#0e2a24', mid: '#16362e', trunk: '#2a2230', snowShade: '#a8c8d8', rim: '#9affd8' };
      if (B.has(-1)) { const x = B.at(-1, 110); o += snowPine(K, x, top + 8, 230, 88, P, 81, true) + snowPine(K, x + 52, top + 12, 150, 60, P, 82, true) + snowPine(K, x - 46, top + 14, 110, 44, P, 83, true); }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 120), b = top + 10, w = 84, h = 40;
        o += `<rect x="${x - w / 2}" y="${b - h}" width="${w}" height="${h}" fill="#2a2230"/>`;
        for (let i = 1; i < 5; i++) o += `<path d="M${x - w / 2} ${b - h + i * h / 5} h${w}" stroke="#3a3040" stroke-width="2"/>`;
        o += `<path d="M${x - w / 2 - 8} ${b - h + 2} L${x} ${b - h - 30} L${x + w / 2 + 8} ${b - h + 2} Z" fill="#e8f2f8"/><rect x="${x + 8}" y="${b - h + 12}" width="14" height="12" fill="#ffc870"/>` + K.glow(x + 15, b - h + 18, 40, '#ffc870', 0.35);
        o += `<path d="M${x - 90} ${b + 4} q36 10 72 0 q-36 -4 -72 0 Z" fill="#c8503a"/>`;
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(113);
      const hz = g.y + g.h * 0.48;
      let o = K.bg([[0, '#020814'], [0.5, '#06182a'], [1, '#0e2a3a']]);
      o += skyStars(K, Z, 120, 17, hz, '#e6f4ff', 10);
      // aurora: three curtains above the mountains, behind the board's upper half
      const ay = hz - 60;
      const S = Z.S || Z; // the curtains are drawn over the real screen width in both layers: identical, no seam
      let au = curtain(K, S.L - 40, S.R + 40, ay, 360, '#3affb0', '#7a5aff', 3, 11) + curtain(K, S.L - 20, S.R + 60, ay - 50, 300, '#7affd0', '#c86aff', 5, 14) + curtain(K, Z.S || Z.farOnly ? S.L - 40 : S.L + S.W * 0.2, S.R + 40, ay - 110, 220, '#c86aff', '#ff6ab0', 7, 9);
      o += `<defs></defs>${au}`;
      // FAR: snow mountains
      o += `<path d="M${Z.L - 20} ${hz} L${Z.L + Z.W * 0.12} ${hz - 90} L${Z.L + Z.W * 0.26} ${hz - 40} L${Z.L + Z.W * 0.44} ${hz - 140} L${Z.L + Z.W * 0.62} ${hz - 50} L${Z.L + Z.W * 0.8} ${hz - 110} L${Z.R + 20} ${hz - 30} V${hz} Z" fill="#1a2e44"/>`;
      o += `<path d="M${Z.L + Z.W * 0.44} ${hz - 140} L${Z.L + Z.W * 0.4} ${hz - 110} L${Z.L + Z.W * 0.46} ${hz - 116} L${Z.L + Z.W * 0.49} ${hz - 104} L${Z.L + Z.W * 0.52} ${hz - 114} Z M${Z.L + Z.W * 0.8} ${hz - 110} L${Z.L + Z.W * 0.77} ${hz - 90} L${Z.L + Z.W * 0.82} ${hz - 94} L${Z.L + Z.W * 0.85} ${hz - 86} Z" fill="#c8e0f0" opacity=".8"/>`;
      // the lake mirrors aurora and mountains (flipped, dimmer)
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#0a2030'], [1, '#04101a']])}"/>`;
      o += `<g transform="translate(0 ${2 * hz}) scale(1 -1)" opacity=".38">${au.replace(/id="au/g, 'id="aur').replace(/url\(#au/g, 'url(#aur')}</g>`;
      for (let i = 0; i < 26; i++) o += `<rect x="${f1(Z.L + r() * Z.W)}" y="${f1(hz + 6 + r() * (Z.gb - hz))}" width="${f1(20 + r() * 60)}" height="1" fill="#9affd8" opacity="${(0.12 + r() * 0.2).toFixed(2)}"/>`;
      // NEAR: snowy shore
      const top = Math.max(Z.gb + 40, G - 60);
      o += `<path d="M${Z.L - 20} ${BZ} L${Z.L - 20} ${top} Q${Z.cx} ${top - 12} ${Z.R + 20} ${top + 6} L${Z.R + 20} ${BZ} Z" fill="${K.lin([[0, '#d8e8f4'], [1, '#a8c0d8']])}"/>`;
      o += `<path d="M${Z.L - 20} ${top} Q${Z.cx} ${top - 12} ${Z.R + 20} ${top + 6}" stroke="#7affd0" stroke-width="1.4" fill="none" opacity=".35"/>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: snowy pines
      const ph = clamp(top - Z.gb + (Z.gutL > 100 ? 200 : 40), 110, 380);
      const P = { dark: '#0e2a24', mid: '#16362e', trunk: '#2a2230', snowShade: '#a8c8d8', rim: '#9affd8' };
      o += snowPine(K, Z.L + 20, top + 8, ph, ph * 0.38, P, 61, true) + snowPine(K, Z.L + 62, top + 10, ph * 0.72, ph * 0.3, P, 62, true) + snowPine(K, Z.L + 96, top + 12, ph * 0.5, ph * 0.22, P, 63, true);
      // RIGHT: glowing tent and campfire
      const tx = Z.R - clamp(Z.W * 0.22, 80, 160), ts = clamp((top - Z.gb) / 120, 0.8, 1.4);
      o += K.glow(tx, top - 20 * ts, 120 * ts, '#ff7a3a', 0.4);
      o += `<g transform="translate(${tx} ${top + 6}) scale(${ts})"><path d="M-40 0 L0 -50 L40 0 Z" fill="${K.lin([[0, '#ff6a3a'], [1, '#c8302a']], 0, 0, 1, 0)}"/><path d="M-6 0 L0 -50 L8 0 Z" fill="#ffc06a"/><path d="M0 -50 L-46 2 M0 -50 L46 2" stroke="#7a1a14" stroke-width="1.4"/><path d="M0 -50 v-6" stroke="#4a3a2a" stroke-width="2"/></g>`;
      const fx = tx + 66 * ts, fy = top + 14;
      o += K.glow(fx, fy - 10, 60, '#ffb04a', 0.6) + `<path d="M${fx - 12} ${fy} l24 -6 M${fx - 12} ${fy - 6} l24 6" stroke="#4a2a1a" stroke-width="4"/>`;
      o += `<path d="M${fx - 8} ${fy - 4} Q${fx - 10} ${fy - 18} ${fx} ${fy - 28} Q${fx + 10} ${fy - 18} ${fx + 8} ${fy - 4} Z" fill="#ff8a2a"><animate attributeName="d" values="M${fx - 8} ${fy - 4} Q${fx - 10} ${fy - 18} ${fx} ${fy - 28} Q${fx + 10} ${fy - 18} ${fx + 8} ${fy - 4} Z;M${fx - 8} ${fy - 4} Q${fx - 6} ${fy - 20} ${fx + 2} ${fy - 24} Q${fx + 8} ${fy - 16} ${fx + 8} ${fy - 4} Z;M${fx - 8} ${fy - 4} Q${fx - 10} ${fy - 18} ${fx} ${fy - 28} Q${fx + 10} ${fy - 18} ${fx + 8} ${fy - 4} Z" dur="1.1s" repeatCount="indefinite"/></path><path d="M${fx - 4} ${fy - 4} Q${fx - 4} ${fy - 12} ${fx} ${fy - 16} Q${fx + 4} ${fy - 12} ${fx + 4} ${fy - 4} Z" fill="#ffe06a"/>`;
      o += K.grain(0.04);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 11, 14);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="6" fill="${K.lin([[0, '#020a12', 0.38], [1, '#020a12', 0.48]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#d8fff0', 0.07], [1, '#d8fff0', 0.025]]), dark: '#01060a', darkA: 0.6, darkW: 2.6, light: '#9affd8', lightA: 0.5, lightW: 1, r: C.cs * 0.1 });
      for (const j of C.junc) o += `<path d="M${f1(j.x - 2.6)} ${f1(j.y)} h5.2 M${f1(j.x)} ${f1(j.y - 2.6)} v5.2" stroke="#d8f0ff" stroke-width=".8" opacity=".6"/>`;
      o += C.spin;
      // polished granite: dark, speckled, with the aurora caught as a soft sheen on the top band
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" rx="6" fill="none" stroke="${K.lin([[0, '#2a3440'], [0.5, '#141c26'], [1, '#0a1018']])}" stroke-width="${b}"/>`;
      const r = R(4); let sp = '';
      for (let i = 0; i < 160; i++) { const side = i % 4, t = r(); const [px, py] = side === 0 ? [x0 + t * w, y0 + 1 + r() * (b - 2)] : side === 1 ? [x0 + t * w, y0 + h - b + 1 + r() * (b - 2)] : side === 2 ? [x0 + 1 + r() * (b - 2), y0 + t * h] : [x0 + w - b + 1 + r() * (b - 2), y0 + t * h]; sp += `<circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(0.5 + r())}" fill="${r() > 0.6 ? '#8a9aa8' : '#05080c'}" opacity=".7"/>`; }
      o += sp;
      o += `<rect x="${x0 + 2}" y="${y0 + 1}" width="${w - 4}" height="${b * 0.55}" rx="4" fill="${K.lin([[0, '#3affb0', 0], [0.3, '#3affb0', 0.22], [0.6, '#c86aff', 0.18], [1, '#c86aff', 0]], 0, 0, 1, 0)}"><animate attributeName="opacity" values=".7;1;.6;.9;.7" dur="11s" repeatCount="indefinite"/></rect>`;
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="6" fill="none" stroke="#5a6a7a" stroke-width=".9"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#000" stroke-width="1.2"/>`;
      // silver star rivets only on the top edge
      for (let x = x0 + 30; x < x0 + w - 20; x += 44) o += `<path d="M${x} ${y0 + b / 2 - 4} L${x + 1.2} ${y0 + b / 2 - 1.2} L${x + 4} ${y0 + b / 2} L${x + 1.2} ${y0 + b / 2 + 1.2} L${x} ${y0 + b / 2 + 4} L${x - 1.2} ${y0 + b / 2 + 1.2} L${x - 4} ${y0 + b / 2} L${x - 1.2} ${y0 + b / 2 - 1.2} Z" fill="${K.lin([[0, '#ffffff'], [1, '#8a9aaa']])}"/>`;
      return o;
    },
  };
})();
