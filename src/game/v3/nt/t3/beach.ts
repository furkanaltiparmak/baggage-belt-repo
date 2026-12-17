// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/beach.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: beach. Midday at a seaside town: turquoise sea behind the board with a sailboat crossing, a wooden pier
// running out from the right, a lifeguard tower on the right sand, striped umbrellas, towel and ball on the left,
// gulls overhead.
// Board: beach-hut planks painted white and sky blue; a starfish on the lower-left corner and a scallop shell on the
// upper-right. Junctions: small grains of sand.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, fitW, f1, gridCells, band } = NT3_LIB;
  const starfish = (x, y, s, rot, c) => { let p = ''; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 - Math.PI / 2, a1 = a - 0.5, a2 = a + 0.5; p += `${k ? 'L' : 'M'}${f1(x + Math.cos(a1) * s * 0.38)} ${f1(y + Math.sin(a1) * s * 0.38)} Q${f1(x + Math.cos(a) * s * 1.1)} ${f1(y + Math.sin(a) * s * 1.1)} ${f1(x + Math.cos(a2) * s * 0.38)} ${f1(y + Math.sin(a2) * s * 0.38)} `; } return `<g transform="rotate(${rot} ${x} ${y})"><path d="${p}Z" fill="${c}" stroke="#b8502e" stroke-width="1"/>${[0, 1, 2, 3, 4].map((k) => { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; return `<circle cx="${f1(x + Math.cos(a) * s * 0.5)}" cy="${f1(y + Math.sin(a) * s * 0.5)}" r="1.4" fill="#ffe0c0"/>`; }).join('')}</g>`; };
  const shell = (x, y, s, rot) => { let p = `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 ${s * 0.5} L${-s * 0.9} ${-s * 0.2} A${s} ${s} 0 0 1 ${s * 0.9} ${-s * 0.2} Z" fill="#ffe4d0" stroke="#d99a7a" stroke-width="1"/>`; for (let k = -3; k <= 3; k++) p += `<path d="M0 ${s * 0.5} L${f1(Math.sin(k * 0.36) * s * 0.95)} ${f1(-Math.cos(k * 0.36) * s * 0.85 + s * 0.1)}" stroke="#d99a7a" stroke-width="1"/>`; return p + `<rect x="${-s * 0.25}" y="${s * 0.4}" width="${s * 0.5}" height="${s * 0.18}" rx="2" fill="#f2c8b0"/></g>`; };
  function umbrella(x, base, h, c1, c2, tilt) {
    let o = `<path d="M${x} ${base} L${f1(x + tilt * 0.3)} ${base - h}" stroke="#f6f2ea" stroke-width="3"/>`;
    const cx = x + tilt * 0.3, cy = base - h, rw = h * 0.6;
    for (let k = 0; k < 6; k++) { const a1 = Math.PI + (k / 6) * Math.PI, a2 = Math.PI + ((k + 1) / 6) * Math.PI; o += `<path d="M${f1(cx)} ${f1(cy - 8)} L${f1(cx + Math.cos(a1) * rw)} ${f1(cy + Math.sin(a1) * rw * 0.3 + 6)} Q${f1(cx + Math.cos((a1 + a2) / 2) * rw * 1.04)} ${f1(cy + Math.sin((a1 + a2) / 2) * rw * 0.32)} ${f1(cx + Math.cos(a2) * rw)} ${f1(cy + Math.sin(a2) * rw * 0.3 + 6)} Z" fill="${k % 2 ? c1 : c2}" transform="rotate(${tilt * 0.15} ${cx} ${cy})"/>`; }
    return o;
  }

  T.beach = {
    base: 0x1a7ab0,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The bay widens: a beach hut row on the left with striped doors, and far out on the right a small motorboat
      // pulling a white wake. The sand runs the full width (drawn in the far layer).
      const top = Math.max(Z.gb + 30, G - 70), hz = g.y + g.h * 0.28;
      if (B.has(-1)) { const o0 = o.length;
        const x0 = B.at(-1, 220), C3 = ['#e5533a', '#2a8ae0', '#f2c14e'];
        for (let i = 0; i < 3; i++) { const x = x0 + i * 52; o += `<rect x="${x}" y="${top - 6}" width="42" height="44" fill="#fff6e8"/><path d="M${x - 4} ${top - 6} L${x + 21} ${top - 26} L${x + 46} ${top - 6} Z" fill="${C3[i]}"/>`; for (let k = 0; k < 4; k++) o += `<rect x="${x + 12 + k * 5}" y="${top + 8}" width="3" height="28" fill="${C3[i]}" opacity=".8"/>`; }
        o = o.slice(0, o0) + B.big(-1, o.slice(o0));
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 140), y = hz + 50;
        o += `<g><path d="M${x - 22} ${y} h40 l-6 7 h-30 Z" fill="#ffffff"/><rect x="${x - 6}" y="${y - 7}" width="12" height="7" fill="#2a6ab0"/><path d="M${x + 22} ${y + 4} q60 2 120 10" stroke="#ffffff" stroke-width="2" fill="none" opacity=".6"/>${K.drift(-24, 0, 30)}</g>`;
        // (sky/water piece: stays at its own distance, not enlarged)
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(83);
      const hz = g.y + g.h * 0.28;
      let o = K.bg([[0, '#2a9ae8'], [0.7, '#8fd4fa'], [1, '#d6f2ff']]);
      // the sun, upper left, outside the board
      const C = Z.F || Z; // sun/moon sit where the focus scene puts them, also in the wide layer
      const sx = C.L + clamp(C.gutL * 0.5, 40, 120), sy = Z.roadY + 110;
      o += K.glow(sx, sy, 260, '#fffbe0', 0.6) + `<circle cx="${sx}" cy="${sy}" r="26" fill="#fffbe8"/>`;
      // gulls
      for (let i = 0; i < 4; i++) { const gx = Z.L + Z.W * (0.3 + i * 0.16), gy = Z.roadY + 80 + (i % 2) * 24; if (gy > g.y - 20) continue; o += `<g><path d="M${gx - 8} ${gy} q4 -5 8 0 q4 -5 8 0" stroke="#2a3a4a" stroke-width="1.6" fill="none"/>${K.drift(40, -6, 14 + i * 3, i * 2)}</g>`; }
      // FAR: headland with white houses on the left horizon (behind the board)
      o += `<path d="M${Z.L - 20} ${hz} L${Z.L - 20} ${hz - 40} Q${Z.L + Z.W * 0.15} ${hz - 70} ${Z.L + Z.W * 0.32} ${hz - 10} L${Z.L + Z.W * 0.34} ${hz} Z" fill="#7aa48a"/>`;
      for (let i = 0; i < 9; i++) { const xx = Z.L + r() * Z.W * 0.28, yy = hz - 14 - r() * 40; o += `<rect x="${f1(xx)}" y="${f1(yy)}" width="${f1(8 + r() * 8)}" height="${f1(6 + r() * 6)}" fill="#f6f2ea"/><rect x="${f1(xx)}" y="${f1(yy - 2)}" width="${f1(8 + r() * 8)}" height="2" fill="#d9603a"/>`; }
      // the sea: deep blue at the horizon to turquoise near the shore, sun glitter
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#1a6ab8'], [0.5, '#2ab0d0'], [1, '#6ae0d8']])}"/>`;
      for (let i = 0; i < 40; i++) { const xx = Z.L + r() * Z.W, yy = hz + 6 + Math.pow(r(), 1.6) * (Z.gb - hz); o += `<rect x="${f1(xx)}" y="${f1(yy)}" width="${f1(6 + r() * 18)}" height="1.4" fill="#ffffff" opacity="${(0.25 + r() * 0.4).toFixed(2)}">${i % 4 === 0 ? K.twinkle(0.1, 0.8, 1.6 + r() * 2, r() * 3) : ''}</rect>`; }
      // sailboat crossing behind the board
      o += '<g opacity=".6">'; // behind the cells: kept quiet so the bags read first
      const bx = Z.L + Z.W * 0.4, byy = hz + 40;
      o += `<g><path d="M${bx - 24} ${byy} h48 l-8 8 h-32 Z" fill="#f6f2ea"/><path d="M${bx} ${byy - 2} V${byy - 60}" stroke="#4a3a2a" stroke-width="1.6"/><path d="M${bx + 2} ${byy - 58} L${bx + 26} ${byy - 6} H${bx + 2} Z" fill="#ffffff"/><path d="M${bx - 2} ${byy - 50} L${bx - 20} ${byy - 6} H${bx - 2} Z" fill="#e5533a"/>${K.drift(Z.W * 0.25, 0, 60, 0)}</g>`;
      o += '</g>';
      // NEAR: sand with a foam line
      const top = Math.max(Z.gb + 30, G - 70);
      o += `<path d="M${Z.L - 20} ${top - 6} Q${Z.cx} ${top + 8} ${Z.R + 20} ${top - 12}" stroke="#ffffff" stroke-width="5" fill="none" opacity=".85"><animate attributeName="opacity" values=".85;.4;.85" dur="4s" repeatCount="indefinite"/></path>`;
      o += `<path d="M${Z.L - 20} ${BZ} L${Z.L - 20} ${top} Q${Z.cx} ${top + 14} ${Z.R + 20} ${top - 6} L${Z.R + 20} ${BZ} Z" fill="${K.lin([[0, '#f6e0b0'], [1, '#e8c890']])}"/>`;
      for (let i = 0; i < 40; i++) o += `<circle cx="${f1(Z.L + r() * Z.W)}" cy="${f1(top + 8 + r() * (BZ - top))}" r=".9" fill="#c8a870" opacity=".6"/>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // RIGHT: wooden pier running out to sea from the right edge (behind the board's lower right) + lifeguard tower
      o += '<g opacity=".45">'; // behind the cells: kept quiet so the bags read first
      const py = hz + (Z.gb - hz) * 0.55;
      o += `<path d="M${Z.R + 20} ${f1(py + 30)} L${f1(Z.R - Z.W * 0.3)} ${f1(py)} L${f1(Z.R - Z.W * 0.3)} ${f1(py + 5)} L${Z.R + 20} ${f1(py + 38)} Z" fill="#a8825a"/>`;
      for (let k = 0; k < 8; k++) { const t = k / 7, xx = Z.R + 20 - (Z.W * 0.3 + 20) * t, yy = py + 38 - 33 * t; o += `<rect x="${f1(xx - 1.5)}" y="${f1(yy)}" width="3" height="${f1(22 - t * 14)}" fill="#6a4a32"/>`; }
      o += '</g>';
      const lh = clamp(top - Z.gb - 10, 80, 220), lx = Z.R - clamp(Z.gutR * 0.5, 30, 90);
      o += `<g><path d="M${lx - 20} ${top + 10} L${lx - 12} ${top + 10 - lh * 0.6} M${lx + 20} ${top + 10} L${lx + 12} ${top + 10 - lh * 0.6} M${lx - 16} ${top - lh * 0.2} H${lx + 16} M${lx - 18} ${top - 4} L${lx + 14} ${top - lh * 0.4}" stroke="#f6f2ea" stroke-width="3"/><rect x="${lx - 20}" y="${top + 10 - lh * 0.6 - 4}" width="40" height="6" fill="#f6f2ea"/><rect x="${lx - 16}" y="${top + 10 - lh * 0.6 - 30}" width="32" height="26" fill="#e5533a"/><rect x="${lx - 10}" y="${top + 10 - lh * 0.6 - 24}" width="20" height="12" fill="#bfe8ff"/><path d="M${lx - 22} ${top + 10 - lh * 0.6 - 30} L${lx} ${top + 10 - lh} L${lx + 22} ${top + 10 - lh * 0.6 - 30} Z" fill="#f6f2ea"/><path d="M${lx} ${top + 10 - lh} v-14" stroke="#4a3a2a" stroke-width="1.4"/><path d="M${lx} ${top - 4 - lh} h12 l-3 4 l3 4 h-12" fill="#e5533a">${K.sway(lx, top - lh, 6, 2.4, 0)}</path></g>`;
      // LEFT: umbrellas, towel, ball, a sandcastle
      const uh = clamp(top - Z.gb, 70, 150);
      o += `<rect x="${Z.L + 30}" y="${top + 24}" width="58" height="22" rx="3" fill="#ffd23f" transform="rotate(-8 ${Z.L + 59} ${top + 35})"/><path d="M${Z.L + 30} ${top + 30} h58 M${Z.L + 30} ${top + 38} h58" stroke="#e5533a" stroke-width="3" transform="rotate(-8 ${Z.L + 59} ${top + 35})"/>`;
      o += umbrella(Z.L + 60, top + 24, uh, '#e5533a', '#ffffff', 10) + umbrella(Z.L + 150, top + 30, uh * 0.85, '#2a8ae0', '#ffffff', -14);
      const bcx = Z.L + 120, bcy = top + 40;
      o += `<circle cx="${bcx}" cy="${bcy}" r="11" fill="#ffffff"/><path d="M${bcx - 11} ${bcy} A11 11 0 0 1 ${bcx} ${bcy - 11} L${bcx} ${bcy} Z" fill="#e5533a"/><path d="M${bcx} ${bcy - 11} A11 11 0 0 1 ${bcx + 11} ${bcy} L${bcx} ${bcy} Z" fill="#2a8ae0"/><path d="M${bcx} ${bcy + 11} A11 11 0 0 1 ${bcx - 11} ${bcy} L${bcx} ${bcy} Z" fill="#ffd23f"/><circle cx="${bcx - 3}" cy="${bcy - 4}" r="2.4" fill="#fff" opacity=".8"/>`;
      const scx = Z.cx + 30;
      o += `<path d="M${scx - 26} ${top + 34} v-16 h8 v-6 h6 v6 h8 v-14 h8 v14 h8 v-6 h6 v6 h8 v16 Z" fill="#e0c088"/><path d="M${scx} ${top + 4} v-12 l8 4 l-8 4" stroke="#4a3a2a" fill="#e5533a" stroke-width="1"/>`;
      o += starfish(Z.cx - 60, top + 44, 9, 18, '#ff8a5a');
      o += K.grain(0.03);
      return o;
    },
    boardFn(K, Z, s, C) {
      const g = Z.g, { x0, y0, w, h, b } = band(Z, 10, 14);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="6" fill="${K.lin([[0, '#0a3048', 0.32], [1, '#0a3048', 0.42]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#f0fbff', 0.09], [1, '#f0fbff', 0.03]]), dark: '#06202e', darkA: 0.5, darkW: 2.5, light: '#e0f6ff', lightA: 0.66, lightW: 1, r: C.cs * 0.12 });
      for (const j of C.junc) o += `<circle cx="${f1(j.x)}" cy="${f1(j.y)}" r="1.8" fill="#f6e0b0" opacity=".7"/>`;
      o += C.spin;
      // planks: the band is cut into short planks alternating white and sky blue, with nail heads
      let pl = '';
      const L = 46;
      for (let x = x0, k = 0; x < x0 + w; x += L, k++) { const ww = Math.min(L, x0 + w - x); for (const y of [y0, y0 + h - b]) pl += `<rect x="${f1(x)}" y="${y}" width="${f1(ww - 1)}" height="${b}" fill="${(k + (y === y0 ? 0 : 1)) % 2 ? '#7ac8f0' : '#f6faff'}"/><circle cx="${f1(x + 4)}" cy="${y + b / 2}" r=".9" fill="#5a6a7a"/>`; }
      for (let y = y0 + b, k = 0; y < y0 + h - b; y += L, k++) { const hh = Math.min(L, y0 + h - b - y); for (const x of [x0, x0 + w - b]) pl += `<rect x="${x}" y="${f1(y)}" width="${b}" height="${f1(hh - 1)}" fill="${(k + (x === x0 ? 1 : 0)) % 2 ? '#7ac8f0' : '#f6faff'}"/><circle cx="${x + b / 2}" cy="${f1(y + 4)}" r=".9" fill="#5a6a7a"/>`; }
      o += pl + `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#3a6a8a" stroke-width="1.2"/><rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#3a6a8a" stroke-width="1.2"/>`;
      o += `<rect x="${x0}" y="${y0 + b - 3}" width="${w}" height="3" fill="#000" opacity=".1"/>`;
      // starfish lower-left, shell upper-right
      o += starfish(x0 + 8, y0 + h - 8, 15, -12, '#ff8a5a') + shell(x0 + w - 10, y0 + 8, 14, 30);
      return o;
    },
  };
})();
