// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/xmas.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: xmas. New Year's Eve in a small town square: the big decorated tree on the right climbing the gutter
// with its star, a row of shopfronts on the left with lit windows and wreaths, a skating pond behind the board,
// presents at the tree's foot, the game's own snowfall.
// Board: evergreen lacquer like a gift box, tied with a gold ribbon that crosses the frame at the middle of the top and
// the left side; one bow, at the top, where the ribbons meet. Junctions: tiny gold stars.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, skyStars, windows } = NT3_LIB;

  function bigTree(K, cx, base, h, w, seed) {
    // layered fir with garland swags, bulbs, glow; a gold star on top
    const r = R(seed);
    let o = `<rect x="${cx - w * 0.05}" y="${base - h * 0.08}" width="${w * 0.1}" height="${h * 0.09}" fill="#4a2e1e"/>`;
    const n = 6;
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n, yT = base - h + (i * h * 0.84) / n, yB = yT + h * 0.24, hw = (w / 2) * (0.25 + 0.75 * t);
      o += `<path d="M${cx} ${f1(yT)} Q${f1(cx - hw * 0.5)} ${f1(yB - (yB - yT) * 0.4)} ${f1(cx - hw)} ${f1(yB)} Q${cx} ${f1(yB + hw * 0.12)} ${f1(cx + hw)} ${f1(yB)} Q${f1(cx + hw * 0.5)} ${f1(yB - (yB - yT) * 0.4)} ${cx} ${f1(yT)} Z" fill="${K.lin([[0, '#1f6b3a'], [0.6, '#145230'], [1, '#0d3b22']], 0, 0, 1, 0)}"/>`;
      o += `<path d="M${f1(cx - hw * 0.85)} ${f1(yB - 4)} Q${cx} ${f1(yB + hw * 0.18)} ${f1(cx + hw * 0.85)} ${f1(yB - 8)}" stroke="#f2c14e" stroke-width="2" fill="none" opacity=".9"/>`;
      for (let k = 0; k < 3 + i; k++) { const u = (k + 0.5) / (3 + i), bx = cx - hw * 0.8 + hw * 1.6 * u, by = yB - 6 - r() * (yB - yT) * 0.5; o += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(3 + r() * 2.4)}" fill="${['#e5334f', '#f2c14e', '#3fa7ff', '#ffffff'][k % 4]}"/><circle cx="${f1(bx - 1)}" cy="${f1(by - 1)}" r="1" fill="#fff" opacity=".8"/>`; }
    }
    // twinkling fairy lights over the tree
    for (let i = 0; i < 26; i++) { const t = r(), yy = base - h * 0.9 + t * h * 0.8, hw = (w / 2) * (0.2 + 0.8 * t) * 0.85, xx = cx - hw + r() * hw * 2; o += `<circle cx="${f1(xx)}" cy="${f1(yy)}" r="1.8" fill="#fff3c4">${K.twinkle(0.2, 1, 1.4 + r() * 1.6, r() * 2)}</circle>`; }
    const sy = base - h - 4;
    o += K.glow(cx, sy, 60, '#ffe27a', 0.6);
    o += `<path d="M${cx} ${sy - 14} L${cx + 4} ${sy - 4} L${cx + 14} ${sy - 4} L${cx + 6} ${sy + 3} L${cx + 9} ${sy + 13} L${cx} ${sy + 7} L${cx - 9} ${sy + 13} L${cx - 6} ${sy + 3} L${cx - 14} ${sy - 4} L${cx - 4} ${sy - 4} Z" fill="#ffd23f" stroke="#fff3c4" stroke-width="1"/>`;
    return o;
  }
  function gift(x, base, w, h, c, rib) {
    return `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x}" y="${base - h}" width="${w * 0.35}" height="${h}" fill="#000" opacity=".15"/><rect x="${x + w / 2 - 2}" y="${base - h}" width="4" height="${h}" fill="${rib}"/><rect x="${x - 2}" y="${base - h - 4}" width="${w + 4}" height="5" fill="${c}"/><path d="M${x + w / 2} ${base - h - 4} q-9 -9 -12 -2 q5 4 12 2 q9 -9 12 -2 q-5 4 -12 2" fill="${rib}"/>`;
  }
  function shops(K, x0, x1, base, h, seed) {
    const r = R(seed); let o = '', x = x0;
    const cols = ['#6e2a2a', '#2a4a6e', '#5a3a6e', '#2a5a48', '#7a5a2a'];
    while (x < x1) {
      const w = 70 + r() * 40, hh = h * (0.75 + r() * 0.25), c = cols[Math.floor(r() * cols.length)];
      o += `<rect x="${f1(x)}" y="${f1(base - hh)}" width="${f1(w)}" height="${f1(hh)}" fill="${c}"/><rect x="${f1(x)}" y="${f1(base - hh)}" width="${f1(w)}" height="${f1(hh)}" fill="${K.lin([[0, '#000', 0.35], [1, '#000', 0]], 0, 0, 1, 0)}"/>`;
      // snow on the cornice and roof
      o += `<path d="M${f1(x - 3)} ${f1(base - hh)} h${f1(w + 6)} q-${f1(w / 2)} 8 -${f1(w + 6)} 0 Z" fill="#f4f9ff"/><path d="M${f1(x - 3)} ${f1(base - hh)} L${f1(x + w / 2)} ${f1(base - hh - 26)} L${f1(x + w + 3)} ${f1(base - hh)} Z" fill="#3a2a30"/><path d="M${f1(x - 3)} ${f1(base - hh)} L${f1(x + w / 2)} ${f1(base - hh - 26)} L${f1(x + w + 3)} ${f1(base - hh)} q-${f1(w / 2)} -10 -${f1(w + 6)} 0" fill="#f4f9ff" opacity=".9"/>`;
      // shop window with warm light and an awning, a wreath on the door
      const sw = w * 0.56, sh = hh * 0.32;
      o += K.glow(x + w * 0.35, base - sh * 0.6, sw, '#ffc46e', 0.4) + `<rect x="${f1(x + 6)}" y="${f1(base - sh - 6)}" width="${f1(sw)}" height="${f1(sh)}" fill="${K.lin([[0, '#ffe6a8'], [1, '#ffb45a']])}"/>`;
      for (let k = 0; k < 4; k++) o += `<path d="M${f1(x + 6 + (k * sw) / 4)} ${f1(base - sh - 14)} h${f1(sw / 4)} v8 q-${f1(sw / 8)} 5 -${f1(sw / 4)} 0 Z" fill="${k % 2 ? '#e5334f' : '#ffffff'}"/>`;
      o += `<rect x="${f1(x + w - 22)}" y="${f1(base - 30)}" width="16" height="30" fill="#2a1a14"/><circle cx="${f1(x + w - 14)}" cy="${f1(base - 20)}" r="6" fill="none" stroke="#1f6b3a" stroke-width="3"/><circle cx="${f1(x + w - 14)}" cy="${f1(base - 14)}" r="1.6" fill="#e5334f"/>`;
      o += windows(r, x + 8, base - hh + 14, w - 16, hh - sh - 30, 9, 12, 9, 10, '#ffd894', 0.6);
      x += w + 2;
    }
    return o;
  }

  T.xmas = {
    base: 0x0f2418,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The square widens: more shopfronts on the left, and on the right a market stall with a striped awning and a
      // warm lamp. The snow bank runs the full width.
      const top = Math.max(Z.gb + 30, G - 60);
      if (B.has(-1)) o += B.big(-1, shops(K, Z.L - 10, F.L + 40, top + 10, clamp(top - Z.gb - 10, 70, 200) * 0.9, 13));
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 110), b = top + 8, w = 110;
        o += `<rect x="${x - w / 2}" y="${b - 46}" width="${w}" height="46" fill="#6a3a2a"/><rect x="${x - w / 2 + 6}" y="${b - 40}" width="${w - 12}" height="20" fill="#ffd48a" opacity=".55"/>`;
        for (let i = 0; i < 6; i++) o += `<path d="M${x - w / 2 - 6 + i * (w + 12) / 6} ${b - 64} h${(w + 12) / 6} v14 q-${(w + 12) / 12} 8 -${(w + 12) / 6} 0 Z" fill="${i % 2 ? '#ffffff' : '#c8202e'}"/>`;
        o += `<path d="M${x - w / 2 - 6} ${b - 66} h${w + 12}" stroke="#f4f8ff" stroke-width="4" stroke-linecap="round"/>` + K.glow(x, b - 30, 70, '#ffd48a', 0.35);
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      o += `<path d="M${Z.L - 20} ${Z.B + 10} L${Z.L - 20} ${top + 4} Q${Z.cx} ${top - 14} ${Z.R + 20} ${top + 8} L${Z.R + 20} ${Z.B + 10} Z" fill="${K.lin([[0, '#ffffff'], [1, '#cfe0f2']])}"/>`;
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(23);
      const hz = g.y + g.h * 0.5;
      let o = K.bg([[0, '#08142a'], [0.5, '#143058'], [1, '#2a4a78']]);
      o += skyStars(K, Z, 70, 21, hz - 100, '#fff', 6);
      // FAR: church steeple and rooftops on a hill behind the board, windows lit
      o += `<path d="M${Z.L - 20} ${hz} Q${Z.L + Z.W * 0.3} ${hz - 60} ${Z.L + Z.W * 0.6} ${hz - 30} T${Z.R + 20} ${hz - 20} V${hz + 10} H${Z.L - 20} Z" fill="#c9d8ea"/>`;
      let x = Z.L;
      while (x < Z.R) { const w = 26 + r() * 30, h = 20 + r() * 30, yb = hz - 20 - Math.sin(((x - Z.L) / Z.W) * Math.PI) * 30; o += `<rect x="${f1(x)}" y="${f1(yb - h)}" width="${f1(w)}" height="${f1(h + 10)}" fill="#3a4a66"/><path d="M${f1(x - 2)} ${f1(yb - h)} L${f1(x + w / 2)} ${f1(yb - h - 12)} L${f1(x + w + 2)} ${f1(yb - h)} Z" fill="#eef4fb"/><rect x="${f1(x + w / 2 - 2)}" y="${f1(yb - h * 0.6)}" width="4" height="5" fill="#ffd894"/>`; x += w + 4 + r() * 20; }
      const chx = Z.L + Z.W * 0.4;
      o += `<rect x="${chx - 10}" y="${hz - 130}" width="20" height="90" fill="#3a4a66"/><path d="M${chx - 12} ${hz - 130} L${chx} ${hz - 180} L${chx + 12} ${hz - 130} Z" fill="#2a3850"/><rect x="${chx - 4}" y="${hz - 118}" width="8" height="12" rx="4" fill="#ffd894"/><path d="M${chx} ${hz - 192} v-10 M${chx - 4} ${hz - 197} h8" stroke="#f2c14e" stroke-width="1.6"/>`;
      // the square: snow, a skating pond in the middle (behind the board), lamp posts
      o += `<rect x="${Z.L}" y="${hz + 8}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#dfe9f5'], [1, '#c6d6ea']])}"/>`;
      o += `<ellipse cx="${Z.cx}" cy="${hz + (Z.gb - hz) * 0.5}" rx="${Z.W * 0.36}" ry="${(Z.gb - hz) * 0.28}" fill="${K.lin([[0, '#9bb8d8'], [1, '#c9dcf0']])}"/>`;
      for (let i = 0; i < 6; i++) o += `<path d="M${f1(Z.cx - Z.W * 0.25 + r() * Z.W * 0.5)} ${f1(hz + (Z.gb - hz) * (0.35 + r() * 0.3))} q30 -6 60 4" stroke="#ffffff" stroke-width="1" fill="none" opacity=".6"/>`;
      // a string of lights hung across the square, behind the board, in the far half
      o += '<g opacity=".35">'; // behind the cells: kept quiet so the bags read first
      o += `<path d="M${Z.L} ${hz + 20} Q${Z.cx} ${hz + 70} ${Z.R} ${hz + 20}" stroke="#2a2a30" stroke-width="1" fill="none"/>`;
      for (let i = 1; i < 24; i++) { const t = i / 24, xx = Z.L + Z.W * t, yy = hz + 20 + Math.sin(t * Math.PI) * 50 * 0.98; o += `<circle cx="${f1(xx)}" cy="${f1(yy + 3)}" r="2.6" fill="${['#e5334f', '#f2c14e', '#3fa7ff', '#5fd08a'][i % 4]}">${i % 3 === 0 ? K.twinkle(0.3, 1, 1.6, i * 0.2) : ''}</circle>`; }
      o += '</g>';
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: shopfronts along the left and bottom
      const top = Math.max(Z.gb + 30, G - 60);
      o += shops(K, Z.L - 10, Z.L + Z.W * 0.5, top + 10, clamp(top - Z.gb - 10, 70, 200), 5);
      // NEAR: snow bank along the bottom
      o += `<path d="M${Z.L - 20} ${BZ} L${Z.L - 20} ${top + 4} Q${Z.cx} ${top - 14} ${Z.R + 20} ${top + 8} L${Z.R + 20} ${BZ} Z" fill="${K.lin([[0, '#ffffff'], [1, '#cfe0f2']])}"/>`;
      // RIGHT: the big tree climbing the right gutter, presents at its foot
      const th = clamp(G - Z.T - 900 + Z.room * 0.8, 260, 680), tx = Z.gutR < 100 ? Z.R - 14 : Z.R - clamp(Z.gutR * 0.5, 24, 110); // with a narrow gutter the tree stands half off-screen
      const tw = fitW(Z, tx, top + 10, th, th * 0.5, false);
      o += bigTree(K, tx, top + 10, th, Math.max(Z.gutR < 100 ? 110 : 60, tw), 7);
      o += gift(tx - 66, top + 16, 26, 22, '#e5334f', '#f2c14e') + gift(tx - 36, top + 18, 20, 30, '#2a6fd0', '#ffffff') + gift(tx + 24, top + 16, 28, 18, '#f2c14e', '#e5334f') + gift(tx - 12, top + 22, 34, 14, '#5fd08a', '#e5334f');
      o += K.grain(0.04);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 11, 14);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${K.lin([[0, '#1a0a10', 0.36], [1, '#1a0a10', 0.46]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#fff0f0', 0.07], [1, '#fff0f0', 0.03]]), dark: '#12060a', darkA: 0.55, darkW: 2.6, light: '#ffd9a6', lightA: 0.6, lightW: 1.1, r: C.cs * 0.12 });
      for (const j of C.junc) { const q = C.cs * 0.045; o += `<path d="M${f1(j.x)} ${f1(j.y - q)} L${f1(j.x + q * 0.3)} ${f1(j.y - q * 0.3)} L${f1(j.x + q)} ${f1(j.y)} L${f1(j.x + q * 0.3)} ${f1(j.y + q * 0.3)} L${f1(j.x)} ${f1(j.y + q)} L${f1(j.x - q * 0.3)} ${f1(j.y + q * 0.3)} L${f1(j.x - q)} ${f1(j.y)} L${f1(j.x - q * 0.3)} ${f1(j.y - q * 0.3)} Z" fill="#f2c14e" opacity=".6"/>`; }
      o += C.spin;
      // red lacquer box edge, glossy
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" rx="4" fill="none" stroke="${K.lin([[0, '#3f9a5e'], [0.5, '#1f6b3a'], [1, '#0f3e22']])}" stroke-width="${b}"/>`;
      o += `<path d="M${x0 + 8} ${y0 + 3} H${x0 + w - 8}" stroke="#c8f0d0" stroke-width="1.2" opacity=".55"/><path d="M${x0 + 3} ${y0 + 8} V${y0 + h - 8}" stroke="#c8f0d0" stroke-width="1" opacity=".3"/>`;
      // a gold ribbon around the box: across the top at 38% and down the left side at 30% (not centred: tied by hand)
      const rx = x0 + w * 0.38, ry = y0 + h * 0.3, rw = 9;
      const rib = K.lin([[0, '#fff0b0'], [0.5, '#f2c14e'], [1, '#b8862a']], 0, 0, 1, 0);
      o += `<rect x="${rx - rw / 2}" y="${y0 - 1}" width="${rw}" height="${b + 2}" fill="${rib}"/><rect x="${rx - rw / 2}" y="${y0 + h - b - 1}" width="${rw}" height="${b + 2}" fill="${rib}"/>`;
      o += `<rect x="${x0 - 1}" y="${ry - rw / 2}" width="${b + 2}" height="${rw}" fill="${K.lin([[0, '#fff0b0'], [0.5, '#f2c14e'], [1, '#b8862a']])}"/><rect x="${x0 + w - b - 1}" y="${ry - rw / 2}" width="${b + 2}" height="${rw}" fill="${K.lin([[0, '#fff0b0'], [0.5, '#f2c14e'], [1, '#b8862a']])}"/>`;
      // the bow, on the top edge where the ribbon crosses: two loops, two tails, a knot
      const bx = rx, by = y0 - 2; // tails stay inside the frame band, clear of the cells
      o += `<path d="M${bx} ${by} C${bx - 30} ${by - 26} ${bx - 40} ${by + 4} ${bx} ${by} Z" fill="${rib}" stroke="#a87420" stroke-width="1"/><path d="M${bx} ${by} C${bx + 30} ${by - 26} ${bx + 40} ${by + 4} ${bx} ${by} Z" fill="${rib}" stroke="#a87420" stroke-width="1"/>`;
      o += `<path d="M${bx - 3} ${by + 2} L${bx - 12} ${by + 12} L${bx - 7} ${by + 11} L${bx - 5} ${by + 14} L${bx + 1} ${by + 3} Z" fill="#d9a43a"/><path d="M${bx + 3} ${by + 2} L${bx + 13} ${by + 11} L${bx + 8} ${by + 11} L${bx + 6} ${by + 14} L${bx - 1} ${by + 3} Z" fill="#c8942e"/><circle cx="${bx}" cy="${by}" r="5" fill="#f2c14e" stroke="#a87420" stroke-width="1"/>`;
      return o;
    },
  };
})();
