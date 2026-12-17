// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/apron.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: apron (default). Night on the apron: sodium floodlights from the right, a jet at its gate on the
// left, painted lead-in lines curving across the concrete behind the board, a baggage tug towing carts.
// Board: brushed aluminium panels with rivets; hazard stripes on the lower edge only; bolted steel corner plates.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, skyStars } = NT3_LIB;

  function jet(K, x, y, s, flip) {
    // a narrow-body nose-in at the gate, three-quarter view from the side: fuselage, cockpit, engine, tail
    const t = flip ? `translate(${x} ${y}) scale(${-s} ${s})` : `translate(${x} ${y}) scale(${s})`;
    return `<g transform="${t}">`
      + `<path d="M0 0 Q6 -22 40 -26 L230 -26 Q246 -26 250 -12 L250 6 L20 6 Q2 6 0 0 Z" fill="${K.lin([[0, '#eef2f7'], [0.55, '#c9d2de'], [1, '#7e8a9c']])}"/>`
      + `<path d="M14 -16 Q22 -22 34 -22 L34 -12 L12 -12 Z" fill="#1b2433"/><path d="M16 -15 L30 -20" stroke="#8fb6ff" stroke-width="1" opacity=".6"/>`
      + `<rect x="40" y="-6" width="210" height="3" fill="#2f5fb3"/>`
      + Array.from({ length: 22 }, (_, i) => `<rect x="${48 + i * 9}" y="-19" width="4" height="5" rx="1.5" fill="#ffe3a6" opacity="${0.6 + (i % 3) * 0.15}"/>`).join('')
      + `<path d="M120 6 L170 6 L196 26 L160 26 Z" fill="#9aa6b8"/><rect x="128" y="8" width="40" height="15" rx="7.5" fill="${K.lin([[0, '#d8dee8'], [1, '#6f7b8e']])}"/><ellipse cx="128" cy="15.5" rx="3" ry="7.5" fill="#1b2433"/>`
      + `<path d="M226 -26 L250 -78 L266 -78 L258 -26 Z" fill="#2f5fb3"/><path d="M250 -78 L266 -78 L264 -70 L248 -70 Z" fill="#ffd23f"/>`
      + `<rect x="30" y="6" width="3" height="16" fill="#3a4354"/><circle cx="31.5" cy="24" r="4" fill="#1b2433"/><rect x="150" y="6" width="3" height="18" fill="#3a4354"/><circle cx="151.5" cy="26" r="4.5" fill="#1b2433"/>`
      + `<circle cx="248" cy="-4" r="2.2" fill="#ff4d4d">${K.twinkle(0.2, 1, 1.4)}</circle></g>`;
  }
  function tug(K, x, base, s) {
    // baggage tug towing three loaded carts (the game's own subject)
    let o = `<g transform="translate(${x} ${base}) scale(${s})">`;
    o += `<rect x="0" y="-22" width="44" height="16" rx="3" fill="#ffc72c"/><rect x="6" y="-36" width="22" height="14" rx="2" fill="#2a3242"/><rect x="8" y="-34" width="18" height="9" fill="#8fb6ff" opacity=".5"/><circle cx="10" cy="-4" r="6" fill="#1b2029"/><circle cx="34" cy="-4" r="6" fill="#1b2029"/><circle cx="44" cy="-18" r="2" fill="#fff3c4"/>`;
    o += K.glow(44, -18, 26, '#fff3c4', 0.45);
    const bags = ['#e5533c', '#3fa7ff', '#5fd08a', '#b46cff', '#ffb02e', '#ff6fae'];
    for (let c = 0; c < 3; c++) {
      const cx = -16 - c * 54;
      o += `<path d="M${cx + 14} -10 H${cx + 2}" stroke="#4a5263" stroke-width="2"/><rect x="${cx - 36}" y="-14" width="36" height="6" fill="#4a5263"/><circle cx="${cx - 30}" cy="-4" r="4" fill="#1b2029"/><circle cx="${cx - 6}" cy="-4" r="4" fill="#1b2029"/>`;
      for (let k = 0; k < 3; k++) o += `<rect x="${cx - 34 + k * 11}" y="${-28 - (k % 2) * 3}" width="10" height="${14 + (k % 2) * 3}" rx="2" fill="${bags[(c * 3 + k) % 6]}"/><rect x="${cx - 31 + k * 11}" y="${-31 - (k % 2) * 3}" width="4" height="3" rx="1" fill="none" stroke="#1b2029" stroke-width="1"/>`;
    }
    return o + '</g>';
  }
  function mast(K, x, base, h) {
    // floodlight mast: lattice pole, head of lamps, cone of sodium light
    let o = `<path d="M${x - 5} ${base} L${x - 2} ${base - h} L${x + 2} ${base - h} L${x + 5} ${base} Z" fill="#202634"/>`;
    for (let y = base - 12; y > base - h; y -= 14) o += `<path d="M${x - 4} ${y} L${x + 4} ${y - 12} M${x + 4} ${y} L${x - 4} ${y - 12}" stroke="#2e3546" stroke-width=".8"/>`;
    o += `<rect x="${x - 22}" y="${base - h - 12}" width="44" height="12" rx="2" fill="#202634"/>`;
    for (let i = 0; i < 4; i++) o += `<rect x="${x - 19 + i * 10}" y="${base - h - 10}" width="8" height="8" rx="1.5" fill="#ffd27a"/>`;
    o += K.glow(x, base - h - 6, 90, '#ffc46b', 0.55);
    return o;
  }

  T.apron = {
    base: 0x161b26,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // More apron: a second jet parked at the far stand on the left (smaller, in haze), and on the right another
      // floodlight mast; its light pool lies on the concrete.
      const hz = g.y + g.h * 0.36;
      if (B.has(-1)) o += `<g opacity=".75">${jet(K, B.at(-1, 260), Math.max(hz + 80, Z.roadY + 160), 0.55, false)}</g>`; // horizon piece, not enlarged
      if (B.has(1)) { const mx = B.at(1, 110), mh = clamp((G - Z.roadY) * 0.7, 260, 620); o += mast(K, mx, G - 20, mh); }
      o += `<rect x="${Z.L}" y="${Math.max(Z.gb + 40, G - 14) + 12}" width="${Z.W}" height="2" fill="#4a8ae0" opacity=".35"/>`;
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(61);
      const hz = g.y + g.h * 0.36; // far edge of the apron, behind the board
      let o = K.bg([[0, '#0b0f18'], [0.4, '#141b2a'], [0.7, '#1d2638'], [1, '#2a3346']]);
      o += skyStars(K, Z, 50, 3, hz - 60, '#dfe8ff', 9);
      // FAR: the terminal and control tower on the horizon, a row of gate lights, haze
      o += `<rect x="${Z.L}" y="${hz - 40}" width="${Z.W}" height="40" fill="#1a2131"/>` + `<rect x="${Z.L}" y="${hz - 40}" width="${Z.W}" height="2" fill="#ffc46b" opacity=".4"/>`;
      for (let x = Z.L + 6; x < Z.R; x += 14) o += `<rect x="${f1(x)}" y="${hz - 30}" width="8" height="10" fill="#ffd894" opacity="${(0.25 + r() * 0.5).toFixed(2)}"/>`;
      const ctx = Z.L + Z.W * 0.72;
      o += `<rect x="${ctx - 4}" y="${hz - 150}" width="8" height="110" fill="#1a2131"/><path d="M${ctx - 16} ${hz - 150} L${ctx + 16} ${hz - 150} L${ctx + 12} ${hz - 166} L${ctx - 12} ${hz - 166} Z" fill="#1a2131"/><rect x="${ctx - 12}" y="${hz - 164}" width="24" height="10" fill="#7fd0ff" opacity=".5"/>`;
      o += `<circle cx="${ctx}" cy="${hz - 172}" r="3" fill="#5fff9a"><animate attributeName="fill" values="#5fff9a;#ffffff;#5fff9a" dur="2s" repeatCount="indefinite"/></circle>`;
      o += `<rect x="${Z.L}" y="${hz - 80}" width="${Z.W}" height="90" fill="${K.lin([[0, '#ffb35c', 0], [1, '#ffb35c', 0.12]])}"/>`;
      // the apron concrete, slabs in perspective, wet sheen near the lights
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#3a4153'], [0.5, '#2b3141'], [1, '#202533']])}"/>`;
      for (let i = 1; i < 12; i++) { const t = Math.pow(i / 12, 1.6), y = hz + (BZ - hz) * t; o += `<path d="M${Z.L} ${f1(y)} H${Z.R}" stroke="#151924" stroke-width="${f1(0.6 + t * 1.4)}" opacity=".55"/>`; }
      for (let i = -8; i <= 8; i++) o += `<path d="M${f1(Z.cx + i * 40)} ${hz} L${f1(Z.cx + i * 160)} ${BZ}" stroke="#151924" stroke-width="1" opacity=".45"/>`;
      // floodlight pools on the concrete (light from the right)
      o += `<ellipse cx="${Z.R - Z.W * 0.15}" cy="${hz + (BZ - hz) * 0.25}" rx="${Z.W * 0.45}" ry="${(BZ - hz) * 0.22}" fill="${K.radial([[0, '#ffc46b', 0.28], [1, '#ffc46b', 0]])}"/>`;
      // painted lead-in lines: yellow curves sweeping from the gates to the taxiway (behind the board)
      for (const [k, w] of [[0, 3], [1, 2]]) o += `<path d="M${Z.L + Z.W * (0.18 + k * 0.34)} ${BZ} C${Z.L + Z.W * (0.2 + k * 0.34)} ${hz + (BZ - hz) * 0.45} ${Z.L + Z.W * (0.55 + k * 0.1)} ${hz + 40} ${Z.R + 20} ${hz + 26 + k * 20}" stroke="#ffc72c" stroke-width="${w}" fill="none" opacity=".75"/>`;
      o += `<path d="M${Z.L} ${hz + 70} H${Z.R}" stroke="#ffc72c" stroke-width="1.6" stroke-dasharray="18 12" opacity=".5"/>`;
      // stand numbers painted on the concrete
      o += `<text x="${Z.L + Z.W * 0.3}" y="${hz + (BZ - hz) * 0.36}" font-family="sans-serif" font-weight="800" font-size="34" fill="#ffc72c" opacity=".35" transform="skewX(-20)">B12</text>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: the jet bridge reaching a parked jet, nose to the left, in the left/bottom area
      const jb = Math.max(Z.gb + 70, G - 66);
      const js = clamp(Z.W / 780, 0.85, 1.25);
      if (jb - 80 * js > Z.gb) {
        o += `<ellipse cx="${Z.L + 150 * js}" cy="${jb + 28 * js}" rx="${150 * js}" ry="${8 * js}" fill="#0c0f16" opacity=".5"/>`;
        o += jet(K, Z.L + 8, jb, js, false);
      }
      // jet bridge from the left edge to the cockpit door
      o += `<path d="M${Z.L - 10} ${jb - 54 * js} L${Z.L + 22 * js} ${jb - 40 * js} L${Z.L + 22 * js} ${jb - 14 * js} L${Z.L - 10} ${jb - 22 * js} Z" fill="#3a4354"/><path d="M${Z.L - 10} ${jb - 54 * js} L${Z.L + 22 * js} ${jb - 40 * js}" stroke="#ffc46b" stroke-width="1.2" opacity=".7"/>`;
      // RIGHT: floodlight mast in the right gutter, its light falling left
      const mx = Z.R - clamp(Z.gutR * 0.45, 20, 80), mh = clamp(G - Z.T - 900 + Z.room * 0.6, 300, 760);
      o += `<g opacity=".95">${mast(K, mx, G - 20, mh)}</g>`;
      o += `<path d="M${mx} ${G - 20 - mh} L${mx - Z.W * 0.7} ${BZ} L${mx - Z.W * 0.1} ${BZ} Z" fill="${K.lin([[0, '#ffc46b', 0.12], [1, '#ffc46b', 0]])}"/>`;
      // NEAR: the tug and carts crossing the bottom (moves slowly to the right)
      const ts = clamp(Z.W / 780, 0.9, 1.2), ty = Math.max(Z.gb + 40, G - 14);
      o += `<g>${tug(K, Z.L + Z.W * 0.62, ty, ts)}${K.drift(Z.W * 0.12, 0, 30)}</g>`;
      // edge lights of the taxiway (blue), one row near the bottom
      for (let x = Z.L + 10; x < Z.R; x += 46) o += `<circle cx="${f1(x)}" cy="${G + 4}" r="2.2" fill="#5aa8ff"/>` + K.glow(x, G + 4, 10, '#5aa8ff', 0.4);
      o += K.grain(0.05);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 12, 15), r = R(9);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${K.lin([[0, '#0e131d', 0.42], [1, '#0e131d', 0.5]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#d6e2f5', 0.07], [1, '#d6e2f5', 0.03]]), dark: '#05080d', darkA: 0.55, darkW: 2.6, light: '#c8d3e3', lightA: 0.6, lightW: 1.1, r: C.cs * 0.1 });
      // junctions: small painted ground-marking crosses
      for (const j of C.junc) { const q = C.cs * 0.05; o += `<path d="M${f1(j.x - q)} ${f1(j.y)} H${f1(j.x + q)} M${f1(j.x)} ${f1(j.y - q)} V${f1(j.y + q)}" stroke="#ffc72c" stroke-width="1.3" opacity=".55"/>`; }
      o += C.spin;
      // brushed aluminium band in panels
      const metal = (vert) => K.lin([[0, '#c7ced9'], [0.35, '#eef2f7'], [0.6, '#aab3c1'], [1, '#7c8698']], 0, 0, vert ? 1 : 0, vert ? 0 : 1);
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${b}" fill="${metal(false)}"/><rect x="${x0}" y="${y0 + h - b}" width="${w}" height="${b}" fill="${metal(false)}"/>`;
      o += `<rect x="${x0}" y="${y0 + b}" width="${b}" height="${h - b * 2}" fill="${metal(true)}"/><rect x="${x0 + w - b}" y="${y0 + b}" width="${b}" height="${h - b * 2}" fill="${metal(true)}"/>`;
      // brushed streaks
      for (let i = 0; i < 70; i++) { const side = i % 4, t = r(); if (side < 2) { const yy = side ? y0 + h - b + 2 + r() * (b - 4) : y0 + 2 + r() * (b - 4); o += `<path d="M${f1(x0 + t * w)} ${f1(yy)} h${f1(20 + r() * 60)}" stroke="#ffffff" stroke-width=".5" opacity=".35"/>`; } else { const xx = side === 2 ? x0 + 2 + r() * (b - 4) : x0 + w - b + 2 + r() * (b - 4); o += `<path d="M${f1(xx)} ${f1(y0 + t * h)} v${f1(20 + r() * 60)}" stroke="#ffffff" stroke-width=".5" opacity=".35"/>`; } }
      // panel seams and rivets
      for (let x = x0 + 120; x < x0 + w - 60; x += 120) for (const yy of [y0, y0 + h - b]) o += `<path d="M${f1(x)} ${yy} v${b}" stroke="#5a6374" stroke-width="1"/>`;
      for (let y = y0 + 120; y < y0 + h - 60; y += 120) for (const xx of [x0, x0 + w - b]) o += `<path d="M${xx} ${f1(y)} h${b}" stroke="#5a6374" stroke-width="1"/>`;
      const rivet = (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.6" fill="#8a94a6"/><circle cx="${f1(x - 0.4)}" cy="${f1(y - 0.4)}" r=".7" fill="#ffffff" opacity=".9"/>`;
      for (let x = x0 + 30; x < x0 + w - 20; x += 30) o += rivet(x, y0 + b / 2);
      for (let y = y0 + 30; y < y0 + h - 20; y += 30) o += rivet(x0 + b / 2, y) + rivet(x0 + w - b / 2, y);
      // the lower edge carries hazard stripes (the front of the stand)
      const hid = 'hz' + Math.round(x0);
      o += `<defs><pattern id="${hid}" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="#ffc72c"/><rect width="8" height="16" fill="#1b2029"/></pattern></defs><rect x="${x0 + b}" y="${y0 + h - b + 3}" width="${w - b * 2}" height="${b - 6}" fill="url(#${hid})"/>`;
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#3b4352" stroke-width="1.2"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#2a303c" stroke-width="1.4"/>`;
      o += `<path d="M${x0 + w} ${y0} V${y0 + h}" stroke="#fff3d6" stroke-width="1" opacity=".55"/>`; // floodlight from the right
      // bolted steel plates at the four corners, each turned a little differently (hand-set)
      [[x0, y0, -4], [x0 + w - b - 6, y0, 3], [x0, y0 + h - b - 6, 2], [x0 + w - b - 6, y0 + h - b - 6, -2]].forEach(([px, py, rot]) => {
        o += `<g transform="rotate(${rot} ${px + (b + 6) / 2} ${py + (b + 6) / 2})"><rect x="${px}" y="${py}" width="${b + 6}" height="${b + 6}" rx="2" fill="${K.lin([[0, '#5d6677'], [1, '#2e3442']])}"/>`
          + [[4, 4], [b + 2, 4], [4, b + 2], [b + 2, b + 2]].map(([a, c]) => `<circle cx="${px + a}" cy="${py + c}" r="2" fill="#9aa4b6"/><path d="M${px + a - 1.2} ${py + c} h2.4" stroke="#2e3442" stroke-width=".8"/>`).join('') + '</g>';
      });
      return o;
    },
  };
})();
