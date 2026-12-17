// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/amsterdam.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: amsterdam. Evening on a canal: narrow gabled houses leaning together on the left with lit windows, the
// canal running back behind the board, a hump bridge strung with lights and a parked bicycle on the right, a
// houseboat moored with tulip pots on deck, elm leaves overhead.
// Board: dark green painted wood with white trim, like a canal-house door; a hoisting-beam hook at the top centre.
// Junctions: small white rivets.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, skyStars } = NT3_LIB;
  function gabledRow(K, x0, base, x1, hMax, r) {
    const cols = ['#5a2a22', '#3a2a24', '#6a3a2a', '#2a3a3a', '#7a4a2a', '#3a3040'];
    let o = '', x = x0, k = 0;
    while (x < x1) {
      const w = 34 + r() * 18, h = hMax * (0.75 + r() * 0.25), c = cols[k % cols.length], lean = (r() - 0.5) * 3, gable = k % 3;
      o += `<g transform="rotate(${f1(lean)} ${f1(x + w / 2)} ${base})"><rect x="${f1(x)}" y="${f1(base - h)}" width="${f1(w)}" height="${f1(h)}" fill="${c}"/>`;
      // gable top: step, bell or neck
      const gt = base - h;
      if (gable === 0) o += `<path d="M${f1(x)} ${f1(gt)} v-6 h${f1(w * 0.15)} v-6 h${f1(w * 0.15)} v-6 h${f1(w * 0.4)} v6 h${f1(w * 0.15)} v6 h${f1(w * 0.15)} v6 Z" fill="${c}"/>`;
      else if (gable === 1) o += `<path d="M${f1(x)} ${f1(gt)} Q${f1(x + w * 0.1)} ${f1(gt - 14)} ${f1(x + w * 0.3)} ${f1(gt - 16)} Q${f1(x + w / 2)} ${f1(gt - 30)} ${f1(x + w * 0.7)} ${f1(gt - 16)} Q${f1(x + w * 0.9)} ${f1(gt - 14)} ${f1(x + w)} ${f1(gt)} Z" fill="${c}"/>`;
      else o += `<path d="M${f1(x)} ${f1(gt)} L${f1(x + w * 0.25)} ${f1(gt - 8)} V${f1(gt - 22)} H${f1(x + w * 0.75)} V${f1(gt - 8)} L${f1(x + w)} ${f1(gt)} Z" fill="${c}"/><path d="M${f1(x + w * 0.25)} ${f1(gt - 22)} Q${f1(x + w / 2)} ${f1(gt - 30)} ${f1(x + w * 0.75)} ${f1(gt - 22)}" fill="${c}"/>`;
      o += `<path d="M${f1(x + w / 2)} ${f1(gt - 18)} v8 h5" stroke="#e8e4dc" stroke-width="1.6" fill="none"/>`;
      const fl = Math.floor(h / 32);
      for (let f = 0; f < fl; f++) for (let c2 = 0; c2 < 2; c2++) { const wx = x + 5 + c2 * (w / 2), wy = gt + 10 + f * 30; o += `<rect x="${f1(wx)}" y="${f1(wy)}" width="${f1(w / 2 - 10)}" height="18" fill="${r() > 0.35 ? '#ffcf7a' : '#2a2a3a'}" stroke="#f2eee6" stroke-width="1.4"/>`; }
      o += `</g>`;
      x += w; k++;
    }
    return o;
  }

  T.amsterdam = {
    base: 0x1a2a3a,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The canal goes on: the gabled row continues on the left, lower and further back, and on the right a tall
      // windmill on the far bank turns very slowly beyond the bridge.
      const top = Math.max(Z.gb + 40, G - 60);
      if (B.has(-1)) o += `<g opacity=".8">${gabledRow(K, Z.L - 6, top, F.L + 50, clamp(top - Z.gb + 200, 120, 300), R(31))}</g>`;
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 130), b = g.y + g.h * 0.42 + 4, h = 120;
        o += `<g opacity=".7"><path d="M${x - 18} ${b} L${x - 11} ${b - h} H${x + 11} L${x + 18} ${b} Z" fill="#3a3448"/><path d="M${x - 13} ${b - h} L${x} ${b - h - 18} L${x + 13} ${b - h} Z" fill="#2a2434"/>`;
        o += `<g><path d="M${x} ${b - h + 2} l0 -60 l8 0 l0 56 M${x} ${b - h + 2} l60 0 l0 8 l-56 0 M${x} ${b - h + 2} l0 60 l-8 0 l0 -56 M${x} ${b - h + 2} l-60 0 l0 -8 l56 0" stroke="#5a5268" stroke-width="2" fill="#e8e0d0" fill-opacity=".25"/><animateTransform attributeName="transform" type="rotate" from="0 ${x} ${b - h + 2}" to="360 ${x} ${b - h + 2}" dur="40s" repeatCount="indefinite"/></g></g>`;
        // (sky/water piece: stays at its own distance, not enlarged)
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(163);
      const hz = g.y + g.h * 0.42;
      let o = K.bg([[0, '#1a2a5a'], [0.5, '#4a5a8a'], [0.85, '#c88a6a'], [1, '#f2b07a']]);
      o += skyStars(K, Z, 20, 29, hz - 200, '#fff', 4);
      // FAR: the canal's far end: a row of small gables and a church spire behind the board
      o += `<g opacity=".45">${gabledRow(K, Z.L - 10, hz, Z.R + 10, 40, R(9))}</g>`; // far bank kept quiet behind the bags
      const spx = Z.L + Z.W * 0.62;
      o += `<rect x="${spx - 8}" y="${hz - 130}" width="16" height="90" fill="#2a2a3a"/><path d="M${spx - 10} ${hz - 130} L${spx} ${hz - 176} L${spx + 10} ${hz - 130} Z" fill="#2a3a3a"/><circle cx="${spx}" cy="${hz - 110}" r="5" fill="#ffe6a8"/>`;
      // the canal behind the board, with long reflections of windows
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#2a3a5a'], [1, '#0e1a2a']])}"/>`;
      for (let i = 0; i < 40; i++) { const xx = Z.L + r() * Z.W, yy = hz + 6 + r() * (Z.gb - hz); o += `<rect x="${f1(xx)}" y="${f1(yy)}" width="3" height="${f1(8 + r() * 16)}" fill="#ffcf7a" opacity="${(0.15 + r() * 0.3).toFixed(2)}"/>`; }
      // hump bridge across the canal, behind the board, strung with lights (the far half)
      o += '<g opacity=".4">'; // behind the cells: kept quiet so the bags read first
      const bx = Z.L + Z.W * 0.25, bw = Z.W * 0.5, by = hz + (Z.gb - hz) * 0.3;
      o += `<path d="M${f1(bx)} ${f1(by + 20)} Q${f1(bx + bw / 2)} ${f1(by - 30)} ${f1(bx + bw)} ${f1(by + 20)} V${f1(by + 34)} H${f1(bx + bw * 0.7)} A${f1(bw * 0.2)} ${f1(bw * 0.12)} 0 0 0 ${f1(bx + bw * 0.3)} ${f1(by + 34)} H${f1(bx)} Z" fill="#5a3a30"/>`;
      for (let i = 0; i <= 16; i++) { const t = i / 16, xx = bx + bw * t, yy = (1 - t) * (1 - t) * (by + 18) + 2 * (1 - t) * t * (by - 32) + t * t * (by + 18); o += `<circle cx="${f1(xx)}" cy="${f1(yy)}" r="2" fill="#ffe6a8">${i % 4 === 0 ? K.twinkle(0.5, 1, 2, i * 0.1) : ''}</circle>`; }
      o += `<path d="M${f1(bx + bw * 0.3)} ${f1(by + 36)} A${f1(bw * 0.2)} ${f1(bw * 0.12)} 0 0 0 ${f1(bx + bw * 0.7)} ${f1(by + 36)}" stroke="#ffe6a8" stroke-width="1" fill="none" opacity=".3"/>`;
      o += '</g>';
      // NEAR: the quay with bollards; the houseboat moored along it
      const top = Math.max(Z.gb + 40, G - 60);
      const hbW = clamp(Z.W * 0.4, 150, 300), hbx = Z.cx - hbW * 0.3, hby = top - 6;
      o += `<rect x="${hbx}" y="${hby - 10}" width="${hbW}" height="12" fill="#2a4a3a"/><rect x="${hbx + 14}" y="${hby - 38}" width="${hbW * 0.6}" height="28" fill="#e8e0d0"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${f1(hbx + 22 + i * hbW * 0.09)}" y="${hby - 32}" width="${f1(hbW * 0.05)}" height="12" fill="#ffcf7a"/>`).join('')}<path d="M${hbx + 10} ${hby - 38} h${f1(hbW * 0.6 + 8)}" stroke="#2a4a3a" stroke-width="4"/>`;
      for (let i = 0; i < 4; i++) { const px = hbx + hbW * 0.72 + i * 14; o += `<path d="M${px - 4} ${hby - 10} l1 -8 h6 l1 8 Z" fill="#b8603a"/><path d="M${px} ${hby - 18} v-8" stroke="#3a7a34" stroke-width="1.2"/><path d="M${px - 3} ${hby - 26} q0 -7 3 -8 q3 1 3 8 q-3 2 -6 0" fill="${['#e5334f', '#ffd23f', '#ff7aa8', '#ff8a3a'][i]}"/>`; }
      o += `<rect x="${Z.L}" y="${top}" width="${Z.W}" height="${BZ - top}" fill="#3a3a44"/><rect x="${Z.L}" y="${top}" width="${Z.W}" height="4" fill="#6a6a74"/>`;
      for (let x = Z.L + 40; x < Z.R; x += 90) o += `<rect x="${x}" y="${top - 12}" width="6" height="14" rx="2" fill="#7a1a1a"/>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: gabled houses along the near bank, rising beside the board
      const gh = clamp(top - Z.gb + (Z.gutL > 100 ? 300 : 40), 120, 480);
      o += gabledRow(K, Z.L - 6, top, Z.L + clamp(Z.W * 0.34, 110, 220), gh, R(11));
      // RIGHT: the bicycle against the bridge railing + an elm hanging leaves from the top right
      const cx = Z.R - clamp(Z.W * 0.16, 60, 110), cy = top - 2, wr = 13;
      o += `<g stroke="#1a1a22" stroke-width="1.8" fill="none"><circle cx="${cx - 22}" cy="${cy - wr}" r="${wr}"/><circle cx="${cx + 22}" cy="${cy - wr}" r="${wr}"/><path d="M${cx - 22} ${cy - wr} L${cx - 4} ${cy - wr} L${cx + 6} ${cy - wr - 18} L${cx - 12} ${cy - wr - 18} Z M${cx - 4} ${cy - wr} L${cx - 14} ${cy - wr - 22} M${cx + 22} ${cy - wr} L${cx + 8} ${cy - wr - 24} h6"/></g><path d="M${cx - 18} ${cy - wr - 22} h8" stroke="#3a2a1a" stroke-width="3"/><rect x="${cx + 10}" y="${cy - wr - 30}" width="14" height="10" fill="none" stroke="#8a6a3a" stroke-width="1.4"/><path d="M${cx + 12} ${cy - wr - 30} l2 -8 l3 8 M${cx + 18} ${cy - wr - 30} l2 -8 l3 8" stroke="#3a7a34" stroke-width="1"/><circle cx="${cx + 15}" cy="${cy - wr - 38}" r="2.4" fill="#ffd23f"/><circle cx="${cx + 21}" cy="${cy - wr - 38}" r="2.4" fill="#e5334f"/>`;
      // an elm bough reaching in from the top right edge: drooping branches first, leaves clustered along them
      // (kept to the right gutter and above the board, never over it)
      const ex = Z.R + 6, ey = Z.roadY + 30, reach = clamp(Z.gutR + 40, 50, 190), drop = clamp(g.h * 0.35, 80, 280);
      const twigs = [];
      for (let k = 0; k < 4; k++) {
        const len = reach * (0.55 + k * 0.15), dy = drop * (0.35 + k * 0.2), sx = ex, sy = ey + k * 14;
        const mx = sx - len * 0.6, my = sy - 10 + k * 4, tx = sx - len, ty = sy + dy;
        twigs.push([sx, sy, mx, my, tx, ty]);
        o += `<path d="M${f1(sx)} ${f1(sy)} Q${f1(mx)} ${f1(my)} ${f1(tx)} ${f1(ty)}" stroke="#2a2018" stroke-width="${(6 - k * 1.1).toFixed(1)}" fill="none" stroke-linecap="round"/>`;
      }
      const inBoard = (x, y) => x > g.x - 6 && x < g.x + g.w + 6 && y > g.y - 6 && y < Z.gb + 6;
      twigs.forEach(([sx, sy, mx, my, tx, ty], k) => {
        for (let i = 0; i < 22; i++) {
          const t = 0.2 + (i / 22) * 0.8, x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * tx, y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * ty;
          const lx = x + (r() - 0.5) * 12, ly = y + 4 + r() * 8;
          if (inBoard(lx, ly)) continue;
          o += `<path d="M${f1(x)} ${f1(y)} L${f1(lx)} ${f1(ly - 3)}" stroke="#2a2018" stroke-width=".6"/><ellipse cx="${f1(lx)}" cy="${f1(ly)}" rx="3.8" ry="6.6" transform="rotate(${f1((r() - 0.5) * 50)} ${f1(lx)} ${f1(ly)})" fill="${(i + k) % 3 ? '#2a4a2a' : '#3e6030'}"/>`;
        }
      });
      o += K.grain(0.04);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 11, 14);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${K.lin([[0, '#081812', 0.36], [1, '#081812', 0.46]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#f0fff6', 0.07], [1, '#f0fff6', 0.03]]), dark: '#03100a', darkA: 0.55, darkW: 2.6, light: '#d8f0e0', lightA: 0.6, lightW: 1, r: C.cs * 0.1 });
      for (const j of C.junc) o += `<circle cx="${f1(j.x)}" cy="${f1(j.y)}" r="1.8" fill="#f2eee6" opacity=".6"/>`;
      o += C.spin;
      // dark green gloss paint with a raised white trim inside and out (door panel)
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" fill="none" stroke="${K.lin([[0, '#2a5a44'], [0.5, '#1a3a2c'], [1, '#0e261c']])}" stroke-width="${b}"/>`;
      o += `<rect x="${x0 + 1.5}" y="${y0 + 1.5}" width="${w - 3}" height="${h - 3}" fill="none" stroke="#f2eee6" stroke-width="2.4"/><rect x="${x0 + b - 1.5}" y="${y0 + b - 1.5}" width="${w - b * 2 + 3}" height="${h - b * 2 + 3}" fill="none" stroke="#f2eee6" stroke-width="1.6"/>`;
      o += `<path d="M${x0 + 6} ${y0 + 5} H${x0 + w - 6}" stroke="#7ac8a0" stroke-width="1" opacity=".45"/>`;
      // the hoisting beam at the top centre: a short beam out of a white bracket with an iron hook and a rope loop
      const hx = x0 + w / 2;
      o += `<rect x="${hx - 14}" y="${y0 - 6}" width="28" height="${b + 6}" fill="#f2eee6"/><rect x="${hx - 4}" y="${y0 - 26}" width="8" height="22" fill="#3a2a1e"/><path d="M${hx} ${y0 - 26} v-6" stroke="#3a2a1e" stroke-width="3"/><path d="M${hx - 6} ${y0 - 30} h12" stroke="#3a2a1e" stroke-width="3"/>`;
      o += `<g><path d="M${hx + 5} ${y0 - 31} v10 a4 4 0 1 1 -6 2" stroke="#1a1a1a" stroke-width="1.8" fill="none"/>${K.sway(hx + 5, y0 - 31, 6, 4, 0)}</g>`;
      return o;
    },
  };
})();
