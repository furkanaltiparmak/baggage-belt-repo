// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/snow.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: snow. Adds window.NT3_THEMES.snow = { base, kzUpper?, draw(K, Z), boardFn(K, Z, s, C) }.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, snowPine, fitW, glint, f1, gridCells, mirror, frost, flakeSym } = NT3_LIB;
  // ====================================================================== KAR: a mountain cabin at night
  // Story: a log cabin in a snowy valley; the moon (upper left) is the only cold light, the cabin's windows the
  // only warm one. Valley, frozen lake and mountains continue behind the board. Board: frosted wooden frame.
  function cabin(K, x, base, w, P) {
    const h = w * 0.55, roofH = w * 0.42, ov = w * 0.08;
    const wallT = base - h;
    let o = '';
    // light pool on the snow from the windows
    o += `<ellipse cx="${x + w * 0.55}" cy="${base + 10}" rx="${w * 0.75}" ry="${w * 0.12}" fill="${K.radial([[0, '#ffc777', 0.55], [1, '#ffb060', 0]])}"/>`;
    // chimney (stone)
    const chx = x + w * 0.72;
    o += `<rect x="${chx}" y="${wallT - roofH * 0.95}" width="${w * 0.1}" height="${roofH * 0.8}" fill="#4a4f5c"/>`;
    for (let i = 0; i < 6; i++) o += `<rect x="${chx + (i % 2) * w * 0.05}" y="${wallT - roofH * 0.95 + i * roofH * 0.13}" width="${w * 0.05}" height="${roofH * 0.12}" fill="#5d6372" opacity=".7"/>`;
    o += `<path d="M${chx - 3} ${wallT - roofH * 0.95} q${w * 0.08} -9 ${w * 0.1 + 6} 0 Z" fill="#f3f8ff"/>`;
    // walls: horizontal logs, round log ends at the corners
    o += `<rect x="${x}" y="${wallT}" width="${w}" height="${h}" fill="#5b3a26"/>`;
    const n = 8;
    for (let i = 0; i < n; i++) {
      const yy = wallT + (i * h) / n, lh = h / n;
      o += `<rect x="${x}" y="${yy}" width="${w}" height="${lh}" rx="${lh / 2}" fill="${K.lin([[0, '#8a5d3e'], [0.5, '#6e4730'], [1, '#4a2e1e']])}"/>`;
      o += `<path d="M${x + 4} ${yy + lh * 0.35} H${x + w - 6}" stroke="#a37552" stroke-width=".8" opacity=".5"/>`;
      for (const ex of [x - lh * 0.3, x + w - lh * 0.7]) o += `<circle cx="${ex + lh / 2}" cy="${yy + lh / 2}" r="${lh * 0.55}" fill="#9c6c48"/><circle cx="${ex + lh / 2}" cy="${yy + lh / 2}" r="${lh * 0.3}" fill="none" stroke="#6e4730" stroke-width=".8"/>`;
    }
    // moonlight from the left on the wall's left part; shadow under the eaves
    o += `<rect x="${x}" y="${wallT}" width="${w}" height="${h}" fill="${K.lin([[0, '#9fc0ff', 0.22], [0.45, '#9fc0ff', 0], [1, '#000', 0.25]], 0, 0, 1, 0)}"/>`;
    o += `<rect x="${x}" y="${wallT}" width="${w}" height="${h * 0.16}" fill="#000" opacity=".3"/>`;
    // windows with warm light, mullions, a little snow on the sill
    for (const wx of [x + w * 0.14, x + w * 0.62]) {
      const ww = w * 0.22, wh = h * 0.42, wy = wallT + h * 0.3;
      o += K.glow(wx + ww / 2, wy + wh / 2, ww * 1.4, '#ffc46e', 0.5);
      o += `<rect x="${wx - 3}" y="${wy - 3}" width="${ww + 6}" height="${wh + 6}" fill="#3a2416"/><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="${K.lin([[0, '#ffe7a8'], [1, '#ffb45a']])}"/>`;
      o += `<path d="M${wx + ww / 2} ${wy} V${wy + wh} M${wx} ${wy + wh / 2} H${wx + ww}" stroke="#3a2416" stroke-width="2.2"/>`;
      o += `<path d="M${wx - 5} ${wy + wh + 3} h${ww + 10} q-${ww / 2} 6 -${ww + 10} 0 Z" fill="#f3f8ff"/>`;
    }
    // door (between the windows) with a lantern
    const dx = x + w * 0.42, dw = w * 0.16, dh = h * 0.62;
    o += `<rect x="${dx}" y="${base - dh}" width="${dw}" height="${dh}" fill="#3e2719"/><path d="M${dx + dw * 0.33} ${base - dh} V${base} M${dx + dw * 0.66} ${base - dh} V${base}" stroke="#2c1b10" stroke-width="1.2"/><circle cx="${dx + dw * 0.8}" cy="${base - dh * 0.5}" r="1.6" fill="#d9a441"/>`;
    // roof: dark shingles under a thick soft blanket of snow, with an overhang and drips
    const rx0 = x - ov, rx1 = x + w + ov, apex = x + w / 2, ry = wallT - roofH;
    o += `<path d="M${rx0} ${wallT + 2} L${apex} ${ry} L${rx1} ${wallT + 2} Z" fill="#3a2a24"/>`;
    const snow = `M${rx0 - 6} ${wallT + 4} Q${rx0 + w * 0.05} ${wallT - 10} ${apex - w * 0.05} ${ry - 7} Q${apex} ${ry - 11} ${apex + w * 0.05} ${ry - 7} Q${rx1 - w * 0.05} ${wallT - 10} ${rx1 + 6} ${wallT + 4}`
      + ` Q${rx1 - 2} ${wallT + 12} ${rx1 - 14} ${wallT + 9} Q${rx1 - 22} ${wallT + 17} ${rx1 - 30} ${wallT + 9} L${rx0 + 34} ${wallT + 9} Q${rx0 + 24} ${wallT + 19} ${rx0 + 16} ${wallT + 9} Q${rx0 + 4} ${wallT + 13} ${rx0 - 6} ${wallT + 4} Z`;
    o += `<path d="${snow}" fill="${K.lin([[0, '#ffffff'], [0.7, '#e6f0fb'], [1, '#b8cde4']])}"/>`;
    o += `<path d="M${rx0 - 6} ${wallT + 4} Q${rx0 + w * 0.05} ${wallT - 10} ${apex - w * 0.05} ${ry - 7}" stroke="#fff" stroke-width="2" fill="none"/>`;
    o += `<path d="M${apex + w * 0.05} ${ry - 7} Q${rx1 - w * 0.05} ${wallT - 10} ${rx1 + 6} ${wallT + 4} L${rx1 - 14} ${wallT + 9} Z" fill="#9db6d3" opacity=".35"/>`;
    // icicles under the eave
    for (let i = 0; i < 9; i++) { const ix = rx0 + 10 + i * ((rx1 - rx0 - 20) / 8), il = 4 + ((i * 7) % 5) * 2.4; o += `<path d="M${ix - 1.6} ${wallT + 9} L${ix} ${wallT + 9 + il} L${ix + 1.6} ${wallT + 9} Z" fill="#e8f4ff" opacity=".85"/>`; }
    // woodpile at the right wall, a sled leaning at the left
    const wpx = x + w + 4;
    for (let r2 = 0; r2 < 3; r2++) for (let c = 0; c < 4 - r2; c++) o += `<circle cx="${wpx + 6 + c * 9 + r2 * 4.5}" cy="${base - 4 - r2 * 8}" r="4.2" fill="#8a5d3e"/><circle cx="${wpx + 6 + c * 9 + r2 * 4.5}" cy="${base - 4 - r2 * 8}" r="2" fill="#c49a6c"/>`;
    o += `<path d="M${wpx} ${base - 26} q18 -8 38 0" stroke="#f3f8ff" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    o += `<g transform="rotate(-72 ${x - 8} ${base})"><rect x="${x - 8}" y="${base - 6}" width="${w * 0.28}" height="5" rx="2" fill="#b3352b"/><path d="M${x - 8} ${base + 2} h${w * 0.3} q6 0 6 -6" stroke="#2c2c34" stroke-width="1.8" fill="none"/></g>`;
    return o;
  }
  function birch(K, x, base, h, lean, seed) {
    const r = R(seed);
    let o = `<path d="M${x - 7} ${base} Q${x - 5 + lean * 0.3} ${base - h * 0.5} ${x + lean - 2} ${base - h} L${x + lean + 2} ${base - h} Q${x + 5 + lean * 0.3} ${base - h * 0.5} ${x + 7} ${base} Z" fill="${K.lin([[0, '#f4f1ea'], [0.6, '#d9d4ca'], [1, '#9d978c']], 0, 0, 1, 0)}"/>`;
    for (let i = 0; i < 12; i++) { const t = r(), yy = base - h * t, xx = x + lean * t * t; o += `<rect x="${xx - 3 + r() * 2}" y="${yy}" width="${2 + r() * 3}" height="1.4" fill="#2b2a2e" opacity=".8"/>`; }
    // bare branches with snow on top
    for (let i = 0; i < 9; i++) {
      const t = 0.3 + i * 0.075, yy = base - h * t, xx = x + lean * t * t, d = i % 2 ? 1 : -1, L = h * (0.16 - i * 0.012);
      o += `<path d="M${xx} ${yy} q${d * L * 0.5} ${-L * 0.3} ${d * L} ${-L * 0.55} m${-d * L * 0.4} ${L * 0.25} q${d * L * 0.15} ${-L * 0.25} ${d * L * 0.1} ${-L * 0.45} m${-d * L * 0.2} ${L * 0.5} q${d * L * 0.2} ${L * 0.02} ${d * L * 0.35} ${-L * 0.1}" stroke="#4a4540" stroke-width="1.6" fill="none"/><path d="M${xx + d * 2} ${yy - 1.5} q${d * L * 0.5} ${-L * 0.3} ${d * L} ${-L * 0.55}" stroke="#f6fbff" stroke-width="1.1" fill="none" opacity=".9"/>`;
    }
    return o;
  }
  T.snow = {
    base: 0x142338,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The valley goes on: on the moon side a pair of birches and a snowed-in split-rail fence leading to the
      // cabin; on the far side the spruce wood thins out (two smaller spruces, then the open slope).
      const top = Math.max(Z.gb + 30, G - 120), P = { dark: '#13263a', mid: '#1d3953', trunk: '#2a2330', snowShade: '#b4cbe4', rim: '#d9e9ff' };
      if (B.has(-1)) { const o0 = o.length;
        const x = B.at(-1, 90), fy = top + 54;
        let f = '';
        for (let px = x + 26; px < F.L + 30; px += 34) f += `<rect x="${f1(px)}" y="${fy - 22}" width="4" height="24" fill="#3a2f3a"/><rect x="${f1(px - 1)}" y="${fy - 25}" width="6" height="4" rx="2" fill="#f4f8ff"/>`;
        o += `<path d="M${f1(x + 26)} ${fy - 16} H${f1(F.L + 34)} M${f1(x + 26)} ${fy - 7} H${f1(F.L + 34)}" stroke="#3a2f3a" stroke-width="2.4"/><path d="M${f1(x + 26)} ${fy - 17.5} H${f1(F.L + 34)}" stroke="#f4f8ff" stroke-width="1.4" opacity=".9"/>` + f;
        o += birch(K, x, top + 62, 170, -8, 71) + birch(K, x - 38, top + 66, 120, 6, 72);
        o = o.slice(0, o0) + B.big(-1, o.slice(o0));
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 80);
        o += snowPine(K, x, top + 50, 200, 84, P, 73, false) + snowPine(K, x + 70, top + 58, 132, 58, P, 74, false) + snowPine(K, x - 40, top + 62, 80, 36, P, 75, false);
        o = o.slice(0, o0) + B.big(1, o.slice(o0));
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(31);
      const hz = g.y + g.h * 0.56; // the valley's horizon sits behind the board
      let o = K.bg([[0, '#0b1626'], [0.35, '#16294a'], [0.62, '#24426a'], [1, '#3b5f87']]);
      // MOON upper left, behind the board's top-left: cold light falling to the right
      const C = Z.F || Z; // sun/moon sit where the focus scene puts them, also in the wide layer
      const mx = C.L + Math.max(30, Math.min(C.gutL * 0.5, 120)), my = g.y + g.h * 0.34;
      o += K.glow(mx, my, 420, '#cfe0ff', 0.22) + K.glow(mx, my, 110, '#ffffff', 0.35) + `<circle cx="${mx}" cy="${my}" r="30" fill="${K.radial([[0, '#ffffff'], [0.75, '#eef3fa'], [1, '#c9d6e8']], 0.4, 0.38, 0.62)}"/><circle cx="${mx - 9}" cy="${my - 6}" r="6" fill="#d4dfec" opacity=".7"/><circle cx="${mx + 8}" cy="${my + 9}" r="4" fill="#d4dfec" opacity=".6"/>`;
      for (let i = 0; i < 90; i++) { const x = Z.L + r() * Z.W, y = Z.T + r() * (hz - Z.T - 120); o += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.5 + r() * 1.2)}" fill="#fff" opacity="${(0.25 + r() * 0.55).toFixed(2)}">${i % 7 === 0 ? K.twinkle(0.2, 0.9, 3 + r() * 3, r() * 4) : ''}</circle>`; }
      // FAR mountains behind the board: faces toward the moon (left) are lit
      const peaks = [[Z.L - 40, hz - 40], [Z.L + Z.W * 0.12, hz - 150], [Z.L + Z.W * 0.27, hz - 70], [Z.L + Z.W * 0.43, hz - 230], [Z.L + Z.W * 0.58, hz - 110], [Z.L + Z.W * 0.74, hz - 190], [Z.L + Z.W * 0.9, hz - 90], [Z.R + 40, hz - 140]];
      let md = `M${Z.L - 40} ${hz + 10}`; peaks.forEach(([x, y]) => (md += ` L${f1(x)} ${f1(y)}`)); md += ` L${Z.R + 40} ${hz + 10} Z`;
      o += `<path d="${md}" fill="${K.lin([[0, '#5d7ea6'], [1, '#3c5a80']])}"/>`;
      for (let i = 1; i < peaks.length - 1; i++) {
        const [px, py] = peaks[i], [ax, ay] = peaks[i - 1], [bx, by] = peaks[i + 1];
        if (py > ay || py > by) continue;
        o += `<path d="M${f1(px)} ${f1(py)} L${f1(ax + (px - ax) * 0.5)} ${f1(ay + (py - ay) * 0.5)} L${f1(ax + (px - ax) * 0.5)} ${f1(hz)} L${f1(px + 6)} ${f1(hz)} Z" fill="#cfe0f4" opacity=".28"/>`; // lit (left) face
        o += `<path d="M${f1(px)} ${f1(py)} L${f1(px - (px - ax) * 0.22)} ${f1(py + (ay - py) * 0.3)} L${f1(px - 4)} ${f1(py + 26)} L${f1(px + (bx - px) * 0.18)} ${f1(py + (by - py) * 0.28)} Z" fill="#f4f9ff" opacity=".9"/>`; // snow cap
        o += `<path d="M${f1(px)} ${f1(py)} L${f1(px + (bx - px) * 0.6)} ${f1(py + (by - py) * 0.6)}" stroke="#7f9cc0" stroke-width="1" opacity=".6"/>`;
      }
      o += `<rect x="${Z.L}" y="${hz - 120}" width="${Z.W}" height="140" fill="${K.lin([[0, '#a9c2df', 0], [1, '#a9c2df', 0.35]])}"/>`;
      // valley floor with a frozen lake reflecting the moon (also behind the board)
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#c7d8ec'], [0.4, '#aec5e0'], [1, '#d9e6f4']])}"/>`;
      // a line of tiny far pines on the far shore
      for (let x = Z.L; x < Z.R; x += 9 + r() * 10) { const h = 10 + r() * 16; o += `<path d="M${f1(x)} ${f1(hz + 6)} l${f1(h * 0.22)} ${f1(-h)} l${f1(h * 0.22)} ${f1(h)} Z" fill="#3f5c80" opacity=".7"/>`; }
      const ly = hz + 26, lh = Math.max(40, Math.min(110, (Z.gb - ly) * 0.5));
      o += `<ellipse cx="${Z.cx + Z.W * 0.05}" cy="${ly + lh / 2}" rx="${Z.W * 0.42}" ry="${lh / 2}" fill="${K.lin([[0, '#6f8fb6'], [1, '#93b0d2']])}"/>`;
      o += `<ellipse cx="${mx + 20}" cy="${ly + lh * 0.45}" rx="26" ry="${lh * 0.32}" fill="#e8f2ff" opacity=".35"/>`;
      for (let i = 0; i < 7; i++) o += `<path d="M${f1(Z.cx - Z.W * 0.3 + r() * Z.W * 0.6)} ${f1(ly + 8 + r() * (lh - 16))} h${f1(18 + r() * 40)}" stroke="#e8f2ff" stroke-width="1" opacity=".35"/>`;
      o += K.grain(0.06);

      // NEAR: rolling snow across the bottom, its shadows fall to the right (moon on the left)
      const top = Math.max(Z.gb + 30, G - 120);
      o += `<path d="M${Z.L - 20} ${BZ} L${Z.L - 20} ${top + 20} C${Z.L + Z.W * 0.2} ${top - 10} ${Z.L + Z.W * 0.45} ${top + 30} ${Z.L + Z.W * 0.62} ${top + 18} C${Z.L + Z.W * 0.8} ${top + 6} ${Z.R - 40} ${top + 26} ${Z.R + 20} ${top + 14} L${Z.R + 20} ${BZ} Z" fill="${K.lin([[0, '#f6faff'], [0.5, '#e1ecf8'], [1, '#bcd1e8']])}"/>`;
      o += `<path d="M${Z.L + Z.W * 0.45} ${top + 34} C${Z.L + Z.W * 0.6} ${top + 26} ${Z.L + Z.W * 0.7} ${top + 44} ${Z.L + Z.W * 0.85} ${top + 52} L${Z.L + Z.W * 0.85} ${top + 70} C${Z.L + Z.W * 0.7} ${top + 60} ${Z.L + Z.W * 0.6} ${top + 50} ${Z.L + Z.W * 0.45} ${top + 34} Z" fill="#9bb5d4" opacity=".35"/>`;

      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // RIGHT: a tall spruce climbing the right gutter, a smaller one, and a leaning birch in front
      const P = { dark: '#13263a', mid: '#1d3953', trunk: '#2a2330', snowShade: '#b4cbe4', rim: '#d9e9ff' };
      const hT = clamp(Z.room + 260, 300, 640);
      const sx1 = Z.R - clamp(Z.gutR * 0.45, 22, 90);
      o += snowPine(K, sx1, top + 40, hT, fitW(Z, sx1, top + 40, hT, hT * 0.4, false), P, 51, false);
      const sx2 = sx1 - 70, h2 = Math.max(60, limH(Z, sx2 - 40, sx2 + 40, top + 46, hT * 0.5));
      o += snowPine(K, sx2, top + 46, h2, h2 * 0.46, P, 52, false);
      o += snowPine(K, sx1 + 46, top + 52, hT * 0.34, hT * 0.34 * 0.5, P, 53, false);
      const bh = Math.max(90, limH(Z, sx2 - 80, sx2 - 40, top + 62, hT * 0.55));
      o += birch(K, sx2 - 56, top + 62, bh, 10, 54);
      // a lantern on a post by the path, warm
      const lpx = Z.L + Z.W * 0.6, lpy = top + 30, lph = Math.min(70, Math.max(36, lpy - Z.gb - 14));
      o += `<ellipse cx="${lpx}" cy="${lpy + 4}" rx="40" ry="8" fill="${K.radial([[0, '#ffd08a', 0.6], [1, '#ffb060', 0]])}"/>` + K.glow(lpx, lpy - lph, 34, '#ffcf8a', 0.6);
      o += `<rect x="${lpx - 1.6}" y="${lpy - lph}" width="3.2" height="${lph}" fill="#2a2330"/><rect x="${lpx - 5}" y="${lpy - lph - 10}" width="10" height="11" rx="1.5" fill="#ffe2a8" stroke="#2a2330" stroke-width="1.6"/><path d="M${lpx - 7} ${lpy - lph - 11} h14 l-3 -4 h-8 Z" fill="#2a2330"/><path d="M${lpx - 8} ${lpy - lph - 15} q8 -5 16 0" fill="#f6faff"/>`;

      // LEFT: the cabin, its smoke rising up the left gutter
      const cw = clamp(Math.min(Z.W * 0.36, (G - Z.gb) * 1.05), 150, 300);
      const cbx = Z.L + clamp(Z.gutL * 0.2, 6, 40), cbase = top + 44;
      const chTop = cbase - cw * 0.55 - cw * 0.42 * 0.95;
      // keep the cabin's chimney top out from under the board
      const scale = chTop < Z.gb + 40 ? Math.max(0.5, (cbase - Z.gb - 40) / (cbase - chTop)) : 1;
      const cW = cw * scale;
      // footprints from the door toward the lantern
      for (let i = 0; i < 9; i++) { const t = i / 8, fx = cbx + cW * 0.5 + (lpx - cbx - cW * 0.5) * t, fy = cbase + 8 + Math.sin(t * 3) * 4; o += `<ellipse cx="${f1(fx + (i % 2) * 5)}" cy="${f1(fy + (i % 2) * 3)}" rx="3.2" ry="1.6" fill="#8fa9c9" opacity=".55"/>`; }
      o += cabin(K, cbx, cbase, cW, P);
      const smx = cbx + cW * 0.77, smy = cbase - cW * 0.55 - cW * 0.42 * 0.95;
      const sb = K.blur(4);
      for (let i = 0; i < 5; i++) o += `<circle cx="${smx}" cy="${smy - 6}" r="${8 + i * 3}" fill="#dfe8f4" opacity="0" filter="url(#${sb})"><animate attributeName="opacity" values="0;.5;0" dur="9s" begin="${-i * 1.8}s" repeatCount="indefinite"/>${K.fall(-14 + i * 2, -Math.min(260, smy - Z.T - 40), 9, i * 1.8)}</circle>`;
      // a few soft near flakes (the game's own snowfall stays on top)
      const fb = K.blur(1.3);
      for (let i = 0; i < 12; i++) { const x = Z.L + r() * Z.W, y0 = Z.T + r() * Z.H * 0.4; o += `<circle cx="${f1(x)}" cy="${f1(y0)}" r="${f1(2.6 + r() * 3)}" fill="#fff" opacity=".65" filter="url(#${fb})">${K.fall(12 - r() * 24, Z.H * 0.6, 18 + r() * 10, r() * 20)}</circle>`; }
      return o;
    },
    // Board: a frame of dark planks, frosted; snow lies along the top, icicles hang off the bottom,
    // iron nails at the lower corners. Cells are frosted glass: the valley shows through.
    boardFn(K, Z, s, C) {
      const g = Z.g, x0 = g.x - 7, y0 = g.y - 7, w = g.w + 14, h = g.h + 14, r = R(77);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="16" fill="${K.lin([[0, '#0d1a2c', 0.36], [1, '#0d1a2c', 0.46]])}"/>`;
      // frost bloom at the inner edges of the glass
      o += `<rect x="${g.x + 4}" y="${g.y + 4}" width="${g.w - 8}" height="${g.h - 8}" rx="13" fill="none" stroke="#e8f4ff" stroke-width="10" opacity=".07" filter="url(#${K.blur(5)})"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#e8f4ff', 0.1], [1, '#e8f4ff', 0.035]]), dark: '#06101d', darkA: 0.5, darkW: 2.8, light: '#dcecff', lightA: 0.62, lightW: 1.1, r: C.cs * 0.12 });
      o += C.spin;
      // the wooden frame: four planks with grain, lit from the upper left
      const plank = (x, y, ww, hh, vert, lit) => {
        let p = `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(ww)}" height="${f1(hh)}" fill="${K.lin(vert ? [[0, lit ? '#8c6446' : '#5e3f2b'], [1, lit ? '#6b4a33' : '#45301f']] : [[0, lit ? '#93694a' : '#6b4a33'], [1, lit ? '#5e3f2b' : '#3f2a1c']], 0, 0, vert ? 1 : 0, vert ? 0 : 1)}"/>`;
        const n = vert ? Math.floor(ww / 2.4) : Math.floor(hh / 2.4);
        for (let i = 1; i < n; i++) {
          const k = i * 2.4 + r() * 0.8;
          p += vert ? `<path d="M${f1(x + k)} ${f1(y + 2)} Q${f1(x + k + (r() - 0.5) * 3)} ${f1(y + hh / 2)} ${f1(x + k)} ${f1(y + hh - 2)}" stroke="#2c1c12" stroke-width=".6" opacity=".45" fill="none"/>`
            : `<path d="M${f1(x + 2)} ${f1(y + k)} Q${f1(x + ww / 2)} ${f1(y + k + (r() - 0.5) * 3)} ${f1(x + ww - 2)} ${f1(y + k)}" stroke="#2c1c12" stroke-width=".6" opacity=".45" fill="none"/>`;
        }
        for (let i = 0; i < Math.max(vert ? hh : ww, 1) / 160; i++) { const kx = vert ? x + ww / 2 : x + 60 + r() * (ww - 120), ky = vert ? y + 60 + r() * (hh - 120) : y + hh / 2; p += `<ellipse cx="${f1(kx)}" cy="${f1(ky)}" rx="${vert ? 2.4 : 5}" ry="${vert ? 5 : 2.4}" fill="#3a2618" opacity=".6"/>`; }
        return p;
      };
      const bw = 11;
      o += plank(x0, y0 + bw, bw, h - bw * 2, true, true) + plank(x0 + w - bw, y0 + bw, bw, h - bw * 2, true, false);
      o += plank(x0, y0, w, bw, false, true) + plank(x0, y0 + h - bw, w, bw, false, false);
      o += `<path d="M${x0} ${y0 + h} V${y0} H${x0 + w}" stroke="#c4936a" stroke-width="1.2" fill="none" opacity=".7"/>`; // lit edge
      o += `<rect x="${x0 + bw}" y="${y0 + bw}" width="${w - bw * 2}" height="${h - bw * 2}" fill="none" stroke="#1d120b" stroke-width="1.4" opacity=".8"/>`;
      // mitre joints and iron nails (lower corners only: the top ones are under the snow)
      for (const [cx, cy, sx] of [[x0, y0 + h, 1], [x0 + w, y0 + h, -1]]) {
        o += `<path d="M${cx} ${cy} L${cx + sx * bw} ${cy - bw}" stroke="#1d120b" stroke-width="1.2"/>`;
        for (const [nx, ny] of [[sx * 5.5, -3], [sx * 3, -7.5]]) o += `<circle cx="${cx + nx}" cy="${cy + ny}" r="1.8" fill="#2b2d33"/><circle cx="${cx + nx - 0.5}" cy="${cy + ny - 0.5}" r=".7" fill="#9aa3b2"/>`;
      }
      // frost rime creeping along the lower plank
      for (let i = 0; i < 60; i++) o += `<circle cx="${f1(x0 + 6 + r() * (w - 12))}" cy="${f1(y0 + h - bw + r() * 4)}" r="${f1(0.4 + r() * 1.1)}" fill="#eaf4ff" opacity="${(0.35 + r() * 0.5).toFixed(2)}"/>`;
      // snow lying along the whole top plank, thicker at the left (wind), spilling over the top corners
      let d = `M${x0 - 6} ${y0 + 6}`;
      const n = Math.round(w / 40);
      for (let i = 0; i <= n; i++) { const x = x0 + (w * i) / n, th = 10 - (i / n) * 5 + r() * 3; d += ` Q${f1(x - w / n / 2)} ${f1(y0 - th - 3)} ${f1(x)} ${f1(y0 - th)}`; }
      d += ` Q${x0 + w + 8} ${y0 - 2} ${x0 + w + 5} ${y0 + 6}`;
      for (let i = n; i >= 0; i--) { const x = x0 + (w * i) / n, drip = i % 4 === 2 ? 6 : 1.5; d += ` Q${f1(x + 9)} ${f1(y0 + bw - 2)} ${f1(x)} ${f1(y0 + bw - 3 + drip)}`; }
      o += `<path d="${d} Z" fill="${K.lin([[0, '#ffffff'], [1, '#d7e6f6']])}"/><path d="${d} Z" fill="none" stroke="#a9c2de" stroke-width=".7"/>`;
      // icicles hanging off the bottom plank, uneven, outside the board
      for (let i = 0; i < 22; i++) { const ix = x0 + 14 + r() * (w - 28), il = 5 + Math.pow(r(), 2) * 22; o += `<path d="M${f1(ix - 2)} ${y0 + h} L${f1(ix)} ${f1(y0 + h + il)} L${f1(ix + 2)} ${y0 + h} Z" fill="${K.lin([[0, '#ffffff', 0.95], [1, '#cfe4fa', 0.6]])}"/>`; }
      return o;
    },
  };

})();
