// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/neon.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: neon. A rainy night outside the terminal: wet street mirroring the signs behind the board, a tower
// of vertical signs on the left, the DEPARTURES board built into the terminal facade on the right (it is a sign on
// a building now, so it always has room), rain streaks.
// Board: black glass in a neon-tube frame: cyan tube along top and left, pink along bottom and right; the tubes
// bend round two opposite corners and end in electrodes at the other two, held by small clips.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, windows } = NT3_LIB;
  const tube = (K, d, c, w = 3) => `<path d="${d}" stroke="${c}" stroke-width="${w * 4}" fill="none" opacity=".18" stroke-linecap="round" filter="url(#${K.blur(4)})"/><path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#ffffff" stroke-width="${w * 0.35}" fill="none" stroke-linecap="round" opacity=".8"/>`;

  T.neon = {
    base: 0x0c0718,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The night city gets wider: a parking garage with lit ramps on the left, and on the right a second neon
      // tower with one long vertical sign. The wet kerb runs the full width.
      if (B.has(-1)) { const o0 = o.length;
        const x0 = B.at(-1, 230), w = 170, b = G - 16, h = 210;
        o += `<rect x="${x0}" y="${b - h}" width="${w}" height="${h}" fill="#140c24"/>`;
        for (let i = 1; i < 6; i++) { const y = b - h + i * h / 6; o += `<path d="M${x0} ${f1(y)} h${w}" stroke="#2a1a44" stroke-width="3"/><path d="M${x0 + 8} ${f1(y - 6)} h${w - 16}" stroke="#ffd08a" stroke-width="1" opacity=".25"/>`; }
        o += `<path d="M${x0} ${b - h} h${w}" stroke="#3ff0ff" stroke-width="1.6" opacity=".6"/>`;
        o = o.slice(0, o0) + B.big(-1, o.slice(o0));
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 110), b = G - 16, h = clamp((G - Z.roadY) * 0.75, 300, 700);
        o += `<rect x="${x - 40}" y="${b - h}" width="80" height="${h}" fill="#120a20"/>`;
        o += `<rect x="${x + 22}" y="${b - h * 0.85}" width="14" height="${h * 0.45}" rx="3" fill="none" stroke="#ff4fc4" stroke-width="2.4" opacity=".85"/>` + `<rect x="${x + 22}" y="${b - h * 0.85}" width="14" height="${h * 0.45}" rx="3" fill="#ff4fc4" opacity=".12"/>`;
        for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) if ((i * 7 + j * 3) % 5 < 2) o += `<rect x="${x - 32 + j * 14}" y="${b - h + 20 + i * h / 16}" width="6" height="4" fill="#ffd08a" opacity=".5"/>`;
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      o += `<rect x="${Z.L}" y="${G - 16}" width="${Z.W}" height="${Z.B + 10 - G + 16}" fill="#0b0616"/><path d="M${Z.L} ${G - 16} H${Z.R}" stroke="#3ff0ff" stroke-width="1.4" opacity=".5"/>`;
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(91);
      const sy = g.y + g.h * 0.55; // the street's far end, behind the board
      let o = K.bg([[0, '#07040f'], [0.5, '#140a2a'], [1, '#1d0f36']]);
      // FAR: city blocks behind the board, many tiny windows, haze of light pollution
      let x = Z.L - 10;
      while (x < Z.R) { const w = 30 + r() * 60, h = 120 + r() * 300; o += `<rect x="${f1(x)}" y="${f1(sy - h)}" width="${f1(w)}" height="${f1(h)}" fill="${r() > 0.5 ? '#160c2c' : '#1c1036'}"/>` + windows(r, x + 4, sy - h + 8, w - 8, h - 16, 3, 4, 4, 6, r() > 0.5 ? '#7fe7ff' : '#ff7ad9', 0.18); x += w + 2; }
      o += `<rect x="${Z.L}" y="${sy - 220}" width="${Z.W}" height="230" fill="${K.lin([[0, '#ff3fb4', 0], [1, '#ff3fb4', 0.18]])}"/>`;
      // the wet street running away behind the board, mirroring the signs
      o += `<rect x="${Z.L}" y="${sy}" width="${Z.W}" height="${BZ - sy}" fill="${K.lin([[0, '#1a0e30'], [1, '#08040f']])}"/>`;
      for (let i = 0; i < 60; i++) { const xx = Z.L + r() * Z.W, yy = sy + 4 + Math.pow(r(), 0.8) * (BZ - sy - 10); o += `<rect x="${f1(xx)}" y="${f1(yy)}" width="${f1(1.5 + r() * 3)}" height="${f1(12 + r() * 40)}" fill="${r() > 0.5 ? '#3ff0ff' : '#ff4fc4'}" opacity="${(0.12 + r() * 0.25).toFixed(2)}"/>`; }
      // perspective lane lines toward the vanishing point
      for (let i = -3; i <= 3; i++) o += `<path d="M${f1(Z.cx + i * 10)} ${sy} L${f1(Z.cx + i * 220)} ${BZ}" stroke="#ff4fc4" stroke-width="1" opacity="${i === 0 ? 0.35 : 0.15}" ${i === 0 ? 'stroke-dasharray="20 16"' : ''}/>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: a tower of vertical signs in the left gutter, one of them flickering
      const lb = G, lw = Math.max(36, Math.min(Z.gutL - 6, 130));
      o += `<rect x="${Z.L - 10}" y="${Z.T}" width="${lw + 10}" height="${lb - Z.T}" fill="#120a24"/>` + windows(r, Z.L, Z.T + 120, lw - 6, lb - Z.T - 200, 4, 5, 5, 8, '#ffcf7a', 0.2);
      const signs = [['GATE 7', '#3ff0ff'], ['HOTEL', '#ff4fc4'], ['TAXI', '#ffd23f']];
      signs.forEach(([t, c], i) => {
        const sx = Z.L + Math.min(lw * 0.5, 40), syy = Z.roadY + 120 + i * 300; if (syy > G - 120) return;
        const hh = t.length * 22 + 16;
        o += `<g${i === 1 ? '' : ''}><rect x="${sx - 13}" y="${syy}" width="26" height="${hh}" rx="4" fill="#0b0616" stroke="${c}" stroke-width="2"/>`
          + [...t].map((ch, k) => `<text x="${sx}" y="${syy + 24 + k * 22}" font-family="sans-serif" font-weight="800" font-size="18" fill="${c}" text-anchor="middle">${ch === ' ' ? '' : ch}</text>`).join('')
          + `<rect x="${sx - 13}" y="${syy}" width="26" height="${hh}" rx="4" fill="${c}" opacity=".08"/>${i === 1 ? `<animate attributeName="opacity" values="1;1;.3;1;.4;1;1" keyTimes="0;.6;.62;.64;.66;.68;1" dur="5s" repeatCount="indefinite"/>` : ''}</g>`;
      });
      // RIGHT: the terminal facade with the DEPARTURES board built in, lights flipping
      const rw = Math.max(40, Math.min(Z.gutR + 40, 220)), rx = Z.R - rw;
      const db = Math.max(Z.gb + 30, G - 150);
      o += `<rect x="${rx}" y="${Z.T}" width="${rw + 10}" height="${G - Z.T}" fill="#150c2a"/><rect x="${rx}" y="${Z.T}" width="3" height="${G - Z.T}" fill="#3ff0ff" opacity=".5"/>`;
      o += windows(r, rx + 8, Z.T + 140, rw - 14, db - Z.T - 200, 6, 8, 6, 10, '#9fe9ff', 0.25);
      // the departures board sits below the board, centred on screen when there is room, else on the facade
      const dW = Math.min(Z.W * 0.7, 420), roomBelow = (G - 60) - (Z.gb + 20);
      if (roomBelow > 110) {
        const dx = Z.cx - dW / 2, dy = Z.gb + 26 + (roomBelow - 110) * 0.3;
        o += `<rect x="${dx}" y="${dy}" width="${dW}" height="96" rx="8" fill="#08040f" stroke="#ff4fc4" stroke-width="2"/>` + tube(K, `M${dx + 16} ${dy + 6} H${dx + dW - 16}`, '#ff4fc4', 2);
        o += `<text x="${Z.cx}" y="${dy + 34}" font-family="sans-serif" font-weight="900" font-size="22" letter-spacing="3" fill="#ff7ad9" text-anchor="middle">DEPARTURES</text>`;
        const rows = [['NYC', '22:40', 'GATE 7'], ['DXB', '23:05', 'BOARDING'], ['IST', '23:30', 'ON TIME']];
        rows.forEach(([a, b2, c], i) => (o += `<text x="${dx + 20}" y="${dy + 56 + i * 14}" font-family="monospace" font-size="11" fill="#ffd23f">${a}</text><text x="${dx + dW * 0.38}" y="${dy + 56 + i * 14}" font-family="monospace" font-size="11" fill="#9fe9ff">${b2}</text><text x="${dx + dW - 20}" y="${dy + 56 + i * 14}" font-family="monospace" font-size="11" fill="${i === 1 ? '#5fff9a' : '#9fe9ff'}" text-anchor="end">${c}${i === 1 ? `<animate attributeName="opacity" values="1;.2;1" dur="1.2s" repeatCount="indefinite"/>` : ''}</text>`));
      } else {
        // folded into the facade: a vertical DEPARTURES sign on the right building
        const sx = rx + Math.min(rw * 0.5, 30), syy = Math.max(Z.roadY + 100, g.y + 20);
        o += `<rect x="${sx - 13}" y="${syy}" width="26" height="${10 * 20 + 16}" rx="4" fill="#0b0616" stroke="#ff4fc4" stroke-width="2"/>` + [...'DEPARTURES'].map((ch, k) => `<text x="${sx}" y="${syy + 22 + k * 20}" font-family="sans-serif" font-weight="800" font-size="15" fill="#ff7ad9" text-anchor="middle">${ch}</text>`).join('');
      }
      // NEAR: the kerb and a puddle reflecting both neon colours
      o += `<rect x="${Z.L}" y="${G - 16}" width="${Z.W}" height="${BZ - G + 16}" fill="#0b0616"/><path d="M${Z.L} ${G - 16} H${Z.R}" stroke="#3ff0ff" stroke-width="1.4" opacity=".5"/>`;
      o += `<ellipse cx="${Z.L + Z.W * 0.35}" cy="${G - 4}" rx="${Z.W * 0.18}" ry="6" fill="${K.lin([[0, '#3ff0ff', 0.35], [1, '#ff4fc4', 0.35]], 0, 0, 1, 0)}"/>`;
      // rain: a few long streaks across the whole screen (one light layer)
      for (let i = 0; i < 18; i++) { const xx = Z.L + r() * Z.W, yy = Z.T + r() * Z.H; o += `<path d="M${f1(xx)} ${f1(yy)} l-6 34" stroke="#bfe9ff" stroke-width="1" opacity=".35">${K.fall(-60, Z.H, 2.2 + r() * 1.4, r() * 3)}</path>`; }
      o += K.grain(0.05);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h } = band(Z, 8, 0);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="6" fill="${K.lin([[0, '#05020b', 0.44], [1, '#05020b', 0.52]])}"/>`;
      // black glass: a diagonal reflection streak
      o += `<path d="M${g.x} ${g.y + g.h * 0.2} L${g.x + g.w * 0.35} ${g.y} L${g.x + g.w * 0.45} ${g.y} L${g.x} ${g.y + g.h * 0.3} Z" fill="#ffffff" opacity=".035"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#3ff0ff', 0.05], [1, '#ff4fc4', 0.04]]), dark: '#000000', darkA: 0.6, darkW: 2.6, light: '#7a5cff', lightA: 0.75, lightW: 1, r: C.cs * 0.12 });
      for (const j of C.junc) o += `<circle cx="${f1(j.x)}" cy="${f1(j.y)}" r="1.4" fill="#3ff0ff" opacity=".7"/>`;
      o += C.spin;
      // tubes: cyan from bottom-left up and along the top to top-right; pink from top-right down and back along
      // the bottom to bottom-left. They bend at top-left and bottom-right, electrodes at the other two corners.
      const rr = 14;
      const cyan = `M${x0 + 10} ${y0 + h - 18} V${y0 + rr} Q${x0} ${y0} ${x0 + rr} ${y0} H${x0 + w - 18}`;
      const pink = `M${x0 + w} ${y0 + 18} V${y0 + h - rr} Q${x0 + w} ${y0 + h} ${x0 + w - rr} ${y0 + h} H${x0 + 22}`;
      o += tube(K, cyan.replace(`M${x0 + 10}`, `M${x0}`), '#3ff0ff', 3) + tube(K, pink, '#ff4fc4', 3);
      // electrodes (dark caps) where tubes end, at top-right and bottom-left
      for (const [ex, ey, vert] of [[x0 + w - 18, y0, 0], [x0 + w, y0 + 18, 1], [x0, y0 + h - 18, 1], [x0 + 22, y0 + h, 0]]) o += vert ? `<rect x="${ex - 3}" y="${ey - (ey < y0 + h / 2 ? 8 : 0)}" width="6" height="8" rx="1.5" fill="#2a2140"/>` : `<rect x="${ex - (ex > x0 + w / 2 ? 0 : 8)}" y="${ey - 3}" width="8" height="6" rx="1.5" fill="#2a2140"/>`;
      // small clips holding the tubes, irregularly spaced
      const r = R(3);
      for (let t = 60; t < w - 60; t += 90 + r() * 60) o += `<rect x="${f1(x0 + t)}" y="${y0 - 4}" width="4" height="8" rx="1" fill="#4a3f66"/><rect x="${f1(x0 + w - t)}" y="${y0 + h - 4}" width="4" height="8" rx="1" fill="#4a3f66"/>`;
      for (let t = 60; t < h - 60; t += 90 + r() * 60) o += `<rect x="${x0 - 4}" y="${f1(y0 + t)}" width="8" height="4" rx="1" fill="#4a3f66"/><rect x="${x0 + w - 4}" y="${f1(y0 + h - t)}" width="8" height="4" rx="1" fill="#4a3f66"/>`;
      return o;
    },
  };
})();
