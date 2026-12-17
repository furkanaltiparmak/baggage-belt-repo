// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/valentine.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: valentine. A rose garden at dusk: a white wrought-iron gazebo on the left hung with fairy lights,
// a rose trellis climbing the right gutter, a heart-shaped hedge and a fountain on the lawn behind the board,
// a few heart balloons rising.
// Board: cream porcelain with a scalloped lower edge and a thin rose-gold line; one satin bow at the upper left,
// one rose at the lower right. Junctions: small pearls.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band, skyStars } = NT3_LIB;
  const heart = (x, y, s, c) => `<path d="M${x} ${f1(y + s * 0.9)} C${f1(x - s * 1.3)} ${f1(y)} ${f1(x - s * 0.7)} ${f1(y - s * 0.9)} ${x} ${f1(y - s * 0.25)} C${f1(x + s * 0.7)} ${f1(y - s * 0.9)} ${f1(x + s * 1.3)} ${y} ${x} ${f1(y + s * 0.9)} Z" fill="${c}"/>`;
  function rose(x, y, s, c, dark) {
    // a rose head: layered petals spiralling in
    let o = `<circle cx="${x}" cy="${y}" r="${s}" fill="${dark}"/>`;
    for (let k = 0; k < 5; k++) { const a = k * 1.25, rr = s * (0.95 - k * 0.15); o += `<path d="M${f1(x + Math.cos(a) * rr)} ${f1(y + Math.sin(a) * rr)} A${f1(rr)} ${f1(rr)} 0 0 1 ${f1(x + Math.cos(a + 2.4) * rr)} ${f1(y + Math.sin(a + 2.4) * rr)}" stroke="${c}" stroke-width="${f1(s * 0.32)}" fill="none" stroke-linecap="round"/>`; }
    return o + `<circle cx="${f1(x - s * 0.2)}" cy="${f1(y - s * 0.25)}" r="${f1(s * 0.18)}" fill="#fff" opacity=".35"/>`;
  }
  function gazebo(K, x, base, w, h) {
    // white iron gazebo: domed roof with finial, slender columns, scrolled brackets, fairy lights on the eave
    const ey = base - h * 0.62;
    let o = `<ellipse cx="${x + w / 2}" cy="${base + 2}" rx="${w * 0.62}" ry="6" fill="#3a1a2a" opacity=".35"/>`;
    o += `<rect x="${x - 4}" y="${base - 8}" width="${w + 8}" height="8" fill="#e9dccf"/>`;
    for (let k = 0; k < 4; k++) { const cx = x + (w * k) / 3; o += `<rect x="${f1(cx - 2.4)}" y="${f1(ey)}" width="4.8" height="${f1(base - 8 - ey)}" fill="${K.lin([[0, '#ffffff'], [1, '#c9b8b0']], 0, 0, 1, 0)}"/><path d="M${f1(cx)} ${f1(ey + 4)} q${k < 2 ? 14 : -14} 2 ${k < 2 ? 18 : -18} 16" stroke="#f6eee6" stroke-width="1.6" fill="none"/>`; }
    o += `<path d="M${x - 14} ${ey} H${x + w + 14} L${x + w + 4} ${ey - 8} H${x - 4} Z" fill="#f6eee6"/>`;
    o += `<path d="M${x - 4} ${ey - 8} Q${x + w / 2} ${ey - h * 0.42} ${x + w + 4} ${ey - 8} Z" fill="${K.lin([[0, '#ffffff'], [1, '#d9c6bc']], 0, 0, 1, 0)}"/>`;
    for (let k = 1; k < 5; k++) o += `<path d="M${f1(x - 4 + ((w + 8) * k) / 5)} ${ey - 8} Q${f1(x + w / 2 + (k - 2.5) * w * 0.06)} ${f1(ey - h * 0.34)} ${x + w / 2} ${f1(ey - h * 0.36)}" stroke="#c9b0a8" stroke-width="1" fill="none"/>`;
    o += `<path d="M${x + w / 2} ${f1(ey - h * 0.36)} v-14" stroke="#f6eee6" stroke-width="2"/>` + heart(x + w / 2, ey - h * 0.36 - 18, 5, '#ff6f8f');
    // fairy lights draped in swags along the eave
    for (let k = 0; k < 4; k++) { const ax = x - 14 + ((w + 28) * k) / 4, bx2 = ax + (w + 28) / 4; o += `<path d="M${f1(ax)} ${ey} Q${f1((ax + bx2) / 2)} ${ey + 16} ${f1(bx2)} ${ey}" stroke="#4a2a34" stroke-width=".8" fill="none"/>`; for (let j = 1; j < 5; j++) { const t = j / 5; o += `<circle cx="${f1(ax + (bx2 - ax) * t)}" cy="${f1(ey + Math.sin(t * Math.PI) * 15)}" r="1.8" fill="#fff3c4">${K.twinkle(0.3, 1, 1.4 + ((k + j) % 3) * 0.5, (k * 5 + j) * 0.2)}</circle>`; } }
    return o;
  }

  T.valentine = {
    base: 0x3a1428,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The garden widens: on the left a clipped hedge arch with a bench, on the right a little fountain of three
      // tiers (water drawn still; no new motion).
      const top = Math.max(Z.gb + 40, G - 60);
      if (B.has(-1)) { const o0 = o.length;
        const x = B.at(-1, 140), b = top + 8, w = 110, h = 110;
        o += `<path d="M${x - w / 2} ${b} V${b - h * 0.6} A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${b - h * 0.6} V${b} H${x + w / 2 - 18} V${b - h * 0.6} A${w / 2 - 18} ${w / 2 - 18} 0 0 0 ${x - w / 2 + 18} ${b - h * 0.6} V${b} Z" fill="#3a7a4a"/>`;
        o += `<path d="M${x - 26} ${b - 16} h52 M${x - 26} ${b - 24} h52" stroke="#ffffff" stroke-width="3"/><path d="M${x - 22} ${b - 14} v14 M${x + 22} ${b - 14} v14" stroke="#e8d8d8" stroke-width="2"/>`;
        for (let i = 0; i < 5; i++) o += rose(x - w / 2 + 10 + i * 22, b - h * 0.6 - Math.sin(i / 4 * Math.PI) * 40, 5, '#e5334f', '#a8182e');
        o = o.slice(0, o0) + B.big(-1, o.slice(o0));
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 110), b = top + 8;
        o += `<ellipse cx="${x}" cy="${b - 4}" rx="44" ry="8" fill="#d8c8d0"/><path d="M${x - 4} ${b - 6} v-40 h8 v40" fill="#e8dce0"/><ellipse cx="${x}" cy="${b - 46}" rx="24" ry="5" fill="#d8c8d0"/><path d="M${x - 2} ${b - 48} v-22 h4 v22" fill="#e8dce0"/><ellipse cx="${x}" cy="${b - 70}" rx="12" ry="3" fill="#d8c8d0"/>`;
        o += `<path d="M${x - 12} ${b - 70} q-12 14 -18 22 M${x + 12} ${b - 70} q12 14 18 22 M${x - 24} ${b - 46} q-10 16 -16 38 M${x + 24} ${b - 46} q10 16 16 38" stroke="#cfe6ff" stroke-width="1.6" fill="none" opacity=".75"/>`;
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(43);
      const hz = g.y + g.h * 0.4;
      let o = K.bg([[0, '#2a1036'], [0.4, '#6a2a5a'], [0.75, '#d0607a'], [1, '#f6a49a']]);
      o += skyStars(K, Z, 30, 9, hz - 140, '#ffe6f0', 6);
      // FAR: garden hedges and a line of cypress trees, soft pink haze (behind the board)
      for (let x = Z.L; x < Z.R; x += 40 + r() * 30) { const h = 60 + r() * 60; o += `<path d="M${f1(x)} ${hz} Q${f1(x + 8)} ${f1(hz - h)} ${f1(x + 16)} ${hz} Z" fill="#3a1e3a" opacity=".85"/>`; }
      o += `<rect x="${Z.L}" y="${hz - 70}" width="${Z.W}" height="80" fill="${K.lin([[0, '#f6a49a', 0], [1, '#f6a49a', 0.3]])}"/>`;
      // the lawn, with a heart-shaped hedge parterre and a fountain in the middle (behind the board)
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#5a3a4a'], [0.4, '#3a2a36'], [1, '#2a1a26']])}"/>`;
      o += '<g opacity=".3">'; // behind the cells: kept quiet so the bags read first
      const fx = Z.cx, fy = hz + (Z.gb - hz) * 0.45, fs = Math.min(g.w * 0.3, (Z.gb - hz) * 0.4);
      o += `<path d="M${fx} ${f1(fy + fs * 0.75)} C${f1(fx - fs * 1.4)} ${f1(fy - fs * 0.1)} ${f1(fx - fs * 0.8)} ${f1(fy - fs * 0.9)} ${fx} ${f1(fy - fs * 0.35)} C${f1(fx + fs * 0.8)} ${f1(fy - fs * 0.9)} ${f1(fx + fs * 1.4)} ${f1(fy - fs * 0.1)} ${fx} ${f1(fy + fs * 0.75)} Z" fill="none" stroke="#2a4a34" stroke-width="${f1(fs * 0.12)}" stroke-linejoin="round"/>`;
      o += `<ellipse cx="${fx}" cy="${fy}" rx="${f1(fs * 0.3)}" ry="${f1(fs * 0.1)}" fill="#c9b8c8"/><ellipse cx="${fx}" cy="${f1(fy - 2)}" rx="${f1(fs * 0.24)}" ry="${f1(fs * 0.07)}" fill="#8fb6d9"/><rect x="${fx - 3}" y="${f1(fy - fs * 0.3)}" width="6" height="${f1(fs * 0.3)}" fill="#c9b8c8"/>`;
      o += `<path d="M${fx} ${f1(fy - fs * 0.32)} q-${f1(fs * 0.14)} -${f1(fs * 0.1)} -${f1(fs * 0.22)} ${f1(fs * 0.28)} M${fx} ${f1(fy - fs * 0.32)} q${f1(fs * 0.14)} -${f1(fs * 0.1)} ${f1(fs * 0.22)} ${f1(fs * 0.28)}" stroke="#cfe6ff" stroke-width="1.4" fill="none" opacity=".7"><animate attributeName="opacity" values=".7;.35;.7" dur="2.4s" repeatCount="indefinite"/></path>`;
      // path of pale stones toward the gazebo
      o += '</g>';
      for (let i = 0; i < 9; i++) { const t = i / 8; o += `<ellipse cx="${f1(fx - t * Z.W * 0.35)}" cy="${f1(fy + fs * 0.9 + t * (G - fy - fs))}" rx="${f1(8 + t * 14)}" ry="${f1(3 + t * 4)}" fill="#c9b0b8" opacity=".45"/>`; }
      // NEAR: rose beds along the bottom
      const top = Math.max(Z.gb + 40, G - 60);
      o += `<path d="M${Z.L - 20} ${BZ} L${Z.L - 20} ${top} Q${Z.cx} ${top - 16} ${Z.R + 20} ${top + 4} L${Z.R + 20} ${BZ} Z" fill="#1e3a28"/>`;
      for (let i = 0; i < 26; i++) { const xx = Z.L + r() * Z.W, yy = top + 4 + r() * 30; o += `<ellipse cx="${f1(xx)}" cy="${f1(yy)}" rx="9" ry="5" transform="rotate(${f1(r() * 180)} ${f1(xx)} ${f1(yy)})" fill="${i % 2 ? '#2a5a38' : '#1e4a2c'}"/>`; if (i % 2 === 0) o += rose(xx + 4, yy - 4, 4.5 + r() * 2, i % 4 ? '#ff5a7a' : '#ffc0cf', i % 4 ? '#b81e44' : '#e890a8'); }
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // LEFT: the gazebo
      const gzw = clamp(Z.W * 0.28, 110, 200), gzh = clamp(top - Z.gb - 20, 100, 260);
      o += gazebo(K, Z.L + 20, top + 6, gzw, gzh);
      // RIGHT: a rose trellis climbing the right gutter
      const tx = Z.R - clamp(Z.gutR * 0.5, 18, 80), tw = Math.max(20, Math.min(Z.gutR - 10, 70)), tH = clamp(top - Z.T - 640 + Z.room * 0.5, 240, 760);
      o += `<g opacity=".95"><rect x="${f1(tx - tw / 2)}" y="${f1(top - tH)}" width="${f1(tw)}" height="${f1(tH)}" fill="none" stroke="#f6eee6" stroke-width="2"/>`;
      for (let y = top - tH; y < top; y += 18) o += `<path d="M${f1(tx - tw / 2)} ${f1(y)} l${f1(tw)} 18 M${f1(tx + tw / 2)} ${f1(y)} l${f1(-tw)} 18" stroke="#f6eee6" stroke-width="1" opacity=".7"/>`;
      o += '</g>';
      for (let i = 0; i < 22; i++) { const yy = top - r() * tH, xx = tx + (r() - 0.5) * tw; o += `<ellipse cx="${f1(xx + 6)}" cy="${f1(yy + 4)}" rx="7" ry="4" transform="rotate(${f1(r() * 180)} ${f1(xx + 6)} ${f1(yy + 4)})" fill="#2a5a38"/>` + (i % 2 ? rose(xx, yy, 5 + r() * 2, '#ff5a7a', '#b81e44') : ''); }
      // a few heart balloons rising slowly from the garden, in the margins
      for (let i = 0; i < 5; i++) { const xx = i % 2 ? Z.R - 20 - r() * Math.max(20, Z.gutR - 30) : Z.L + 20 + r() * Math.max(20, Z.gutL - 30), yy = top - 60 - r() * 200; o += `<g><path d="M${f1(xx)} ${f1(yy + 10)} q4 20 -2 40" stroke="#f6eee6" stroke-width=".8" fill="none"/>${heart(xx, yy, 9, i % 2 ? '#ff4f7a' : '#ff8fb0')}<path d="M${f1(xx - 4)} ${f1(yy - 3)} q2 -3 5 -2" stroke="#fff" stroke-width="1.2" fill="none" opacity=".7"/>${K.fall(6, -Z.H * 0.5, 30 + r() * 20, r() * 30)}</g>`; }
      o += K.grain(0.05);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 11, 14);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="12" fill="${K.lin([[0, '#2a0e1e', 0.34], [1, '#2a0e1e', 0.44]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#ffe6ee', 0.08], [1, '#ffe6ee', 0.03]]), dark: '#1a0612', darkA: 0.5, darkW: 2.6, light: '#ffc6d6', lightA: 0.66, lightW: 1.1, r: C.cs * 0.18 });
      for (const j of C.junc) o += `<circle cx="${f1(j.x)}" cy="${f1(j.y)}" r="2.2" fill="${K.radial([[0, '#ffffff'], [1, '#e6cfd6']], 0.35, 0.35, 0.7)}" opacity=".75"/>`;
      o += C.spin;
      // cream porcelain band, glazed
      o += `<rect x="${x0 + b / 2}" y="${y0 + b / 2}" width="${w - b}" height="${h - b}" rx="14" fill="none" stroke="${K.lin([[0, '#f8e2e2'], [0.6, '#e8c4c8'], [1, '#c99aa4']])}" stroke-width="${b}"/>`;
      o += `<rect x="${x0 + b - 2}" y="${y0 + b - 2}" width="${w - b * 2 + 4}" height="${h - b * 2 + 4}" rx="8" fill="none" stroke="#d99a8a" stroke-width="1.2"/>`; // rose-gold line
      o += `<path d="M${x0 + 18} ${y0 + 3} H${x0 + w - 18}" stroke="#ffffff" stroke-width="1.4" opacity=".9"/>`;
      // scalloped lower edge hanging below the band
      let sc = '';
      for (let x = x0 + 16; x < x0 + w - 16; x += 16) sc += `<path d="M${f1(x)} ${y0 + h} a8 7 0 0 0 16 0" fill="#f2e4d8" stroke="#d9c2b4" stroke-width=".8"/><circle cx="${f1(x + 8)}" cy="${y0 + h + 3}" r="1.2" fill="#d99a8a"/>`;
      o += sc;
      // a satin bow at the upper left
      const bx = x0 + 26, by = y0 + 2;
      o += `<path d="M${bx} ${by} C${bx - 26} ${by - 22} ${bx - 34} ${by + 6} ${bx} ${by} Z" fill="#ff6f8f" stroke="#c8405e" stroke-width="1"/><path d="M${bx} ${by} C${bx + 26} ${by - 22} ${bx + 34} ${by + 6} ${bx} ${by} Z" fill="#ff6f8f" stroke="#c8405e" stroke-width="1"/><path d="M${bx - 2} ${by + 2} l-10 11 l5 0 l2 4 l5 -14 M${bx + 2} ${by + 2} l10 11 l-5 0 l-2 4 l-5 -14" fill="#e85a7a"/><circle cx="${bx}" cy="${by}" r="4" fill="#ff8fa8"/>`;
      // a single rose resting on the lower right corner
      o += `<ellipse cx="${x0 + w - 30}" cy="${y0 + h - 2}" rx="12" ry="5" transform="rotate(-20 ${x0 + w - 30} ${y0 + h - 2})" fill="#2a5a38"/>` + rose(x0 + w - 16, y0 + h - 6, 9, '#ff5a7a', '#b81e44');
      return o;
    },
  };
})();
