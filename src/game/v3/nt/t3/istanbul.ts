// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/istanbul.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: istanbul. Adds window.NT3_THEMES.istanbul = { base, kzUpper?, draw(K, Z), boardFn(K, Z, s, C) }.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, snowPine, fitW, glint, f1, gridCells, mirror, frost, flakeSym } = NT3_LIB;
  // ====================================================================== İSTANBUL: Karaköy at blue hour
  // Story: from the Karaköy quay at dusk: Galata Tower over its hill on the left, one imperial mosque on the far
  // hill to the right, the Bosphorus (with Kız Kulesi far off) behind the board, a ferry crossing, gulls, a simit
  // cart under a lamp on the quay and the red tram passing. Afterglow from the left, crescent moon upper right.
  function galata(K, x, base, h) {
    const w = h * 0.2, top = base - h, ring = top + h * 0.16, cone = h * 0.22;
    let o = '';
    // stone shaft, lit from the left (afterglow), with courses of stone
    o += `<rect x="${x - w / 2}" y="${ring}" width="${w}" height="${base - ring}" fill="${K.lin([[0, '#b49a8a'], [0.35, '#8f7a72'], [1, '#3e3a4c']], 0, 0, 1, 0)}"/>`;
    for (let yy = ring + 8; yy < base; yy += 7) o += `<path d="M${x - w / 2} ${f1(yy)} H${x + w / 2}" stroke="#2c2838" stroke-width=".5" opacity=".35"/>`;
    // arrow-slit windows, a few lit
    for (let i = 0; i < 5; i++) { const yy = ring + 30 + i * ((base - ring - 60) / 5); o += `<rect x="${x - 2}" y="${f1(yy)}" width="4" height="9" rx="2" fill="${i % 2 ? '#ffcf7a' : '#2a2536'}"/>`; }
    // the observation gallery: arched windows all round, lit warm; balcony ring
    o += `<rect x="${x - w * 0.56}" y="${ring - 3}" width="${w * 1.12}" height="5" fill="#3e3a4c"/>`;
    o += `<rect x="${x - w / 2}" y="${top + h * 0.05}" width="${w}" height="${h * 0.11}" fill="${K.lin([[0, '#c4ab9a'], [1, '#4a4558']], 0, 0, 1, 0)}"/>`;
    for (let i = 0; i < 5; i++) { const wx = x - w / 2 + 3 + i * ((w - 6) / 5); o += `<path d="M${f1(wx)} ${f1(top + h * 0.15)} v${f1(-h * 0.06)} a${f1((w - 6) / 10 - 1)} ${f1((w - 6) / 10 - 1)} 0 0 1 ${f1((w - 6) / 5 - 2)} 0 v${f1(h * 0.06)} Z" fill="#ffcf7a" opacity="${0.7 + (i % 2) * 0.3}"/>`; }
    o += K.glow(x, top + h * 0.11, w * 1.6, '#ffcf7a', 0.35);
    o += `<rect x="${x - w * 0.62}" y="${top + h * 0.04}" width="${w * 1.24}" height="3.5" fill="#2c2838"/>`;
    // the conical lead roof and finial
    o += `<path d="M${x - w * 0.6} ${top + h * 0.045} L${x} ${top + h * 0.045 - cone} L${x + w * 0.6} ${top + h * 0.045} Z" fill="${K.lin([[0, '#7d8aa3'], [0.45, '#55607a'], [1, '#262b3c']], 0, 0, 1, 0)}"/>`;
    o += `<rect x="${x - 0.8}" y="${top + h * 0.045 - cone - 10}" width="1.6" height="10" fill="#e0b552"/><circle cx="${x}" cy="${top + h * 0.045 - cone - 11}" r="1.8" fill="#e0b552"/>`;
    return o;
  }
  function houses(K, x0, x1, base, hillTop, seed) {
    // stacked Beyoğlu houses climbing the hill, warm windows, dark roofs
    const r = R(seed);
    let o = `<path d="M${x0} ${base} L${x0} ${hillTop + 30} Q${(x0 + x1) * 0.45} ${hillTop - 10} ${x1} ${base - 20} L${x1} ${base} Z" fill="#20213a"/>`;
    for (let row = 0; row < 6; row++) {
      let x = x0 + row * 6;
      while (x < x1 - 10) {
        const t = (x - x0) / (x1 - x0), yb = base - 6 - row * 22 + t * row * 8, hh = 18 + r() * 14, ww = 14 + r() * 14;
        if (yb - hh < hillTop - 10 + t * 60) { x += ww; continue; }
        o += `<rect x="${f1(x)}" y="${f1(yb - hh)}" width="${f1(ww)}" height="${f1(hh)}" fill="${['#2d2c48', '#34314f', '#3a3352', '#2a2a44'][Math.floor(r() * 4)]}"/>`;
        o += `<path d="M${f1(x - 1)} ${f1(yb - hh)} L${f1(x + ww / 2)} ${f1(yb - hh - 6)} L${f1(x + ww + 1)} ${f1(yb - hh)} Z" fill="#4a2a36"/>`;
        for (let k = 0; k < 2; k++) if (r() > 0.45) o += `<rect x="${f1(x + 3 + k * (ww / 2))}" y="${f1(yb - hh + 5)}" width="3" height="4.5" fill="#ffcf7a" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
        x += ww + 1;
      }
    }
    return o;
  }
  function mosqueOne(K, Z, cx, base, s) {
    // one imperial mosque, Süleymaniye-like: central dome on a drum, two semi-domes, small domes on the
    // sides, four minarets at the courtyard corners (two tall with three balconies, two lower with two).
    const P = { body: '#1d2238', lit: '#6b6f93', dome: K.lin([[0, '#8d8fb3'], [0.4, '#545a80'], [1, '#22263e']], 0, 0, 1, 0.4), win: '#ffcf7a', gold: '#e0b552' };
    let o = '';
    const minaret = (x, h, n, w) => {
      h = limH(Z, x - w * 2, x + w * 2, base - w * 4, h);
      if (h < s * 0.35) return '';
      let m = `<rect x="${f1(x - w / 2)}" y="${f1(base - h)}" width="${f1(w)}" height="${f1(h)}" fill="${K.lin([[0, '#a7a1b8'], [0.4, '#5e5d7d'], [1, '#262a40']], 0, 0, 1, 0)}"/>`;
      for (let k = 0; k < n; k++) { const yy = base - h * (0.6 + k * 0.14); m += `<rect x="${f1(x - w)}" y="${f1(yy)}" width="${f1(w * 2)}" height="${f1(w * 0.35)}" rx="${f1(w * 0.15)}" fill="#2a2d45"/><rect x="${f1(x - w)}" y="${f1(yy + w * 0.35)}" width="${f1(w * 2)}" height="1" fill="${P.win}" opacity=".75"/>`; }
      m += `<path d="M${f1(x - w * 0.55)} ${f1(base - h)} L${f1(x)} ${f1(base - h - w * 4)} L${f1(x + w * 0.55)} ${f1(base - h)} Z" fill="${K.lin([[0, '#8d8fb3'], [1, '#22263e']], 0, 0, 1, 0)}"/><rect x="${f1(x - 0.6)}" y="${f1(base - h - w * 4.8)}" width="1.2" height="${f1(w * 0.8)}" fill="${P.gold}"/>`;
      return m;
    };
    const dome = (x, y, rr) => `<path d="M${f1(x - rr)} ${f1(y)} A${f1(rr)} ${f1(rr * 0.9)} 0 0 1 ${f1(x + rr)} ${f1(y)} Z" fill="${P.dome}"/>` + `<path d="M${f1(x - rr * 0.92)} ${f1(y - rr * 0.32)} A${f1(rr)} ${f1(rr * 0.9)} 0 0 1 ${f1(x - rr * 0.15)} ${f1(y - rr * 0.89)}" stroke="#d9c7c9" stroke-width="${f1(Math.max(0.8, rr * 0.03))}" fill="none" opacity=".55"/>` + `<rect x="${f1(x - 0.6)}" y="${f1(y - rr * 0.9 - rr * 0.25)}" width="1.2" height="${f1(rr * 0.25)}" fill="${P.gold}"/>`;
    o += minaret(cx - s * 0.78, s * 1.05, 3, s * 0.035) + minaret(cx - s * 0.5, s * 0.85, 2, s * 0.03);
    // courtyard wall and the prayer hall
    o += `<rect x="${f1(cx - s * 0.8)}" y="${f1(base - s * 0.12)}" width="${f1(s * 1.6)}" height="${f1(s * 0.12)}" fill="${P.body}"/>`;
    for (let i = 0; i < 12; i++) o += `<path d="M${f1(cx - s * 0.76 + i * s * 0.13)} ${f1(base - s * 0.02)} v${f1(-s * 0.05)} a${f1(s * 0.018)} ${f1(s * 0.018)} 0 0 1 ${f1(s * 0.036)} 0 v${f1(s * 0.05)} Z" fill="${P.win}" opacity="${0.3 + (i % 3) * 0.2}"/>`;
    o += `<rect x="${f1(cx - s * 0.36)}" y="${f1(base - s * 0.3)}" width="${f1(s * 0.72)}" height="${f1(s * 0.3)}" fill="${K.lin([[0, '#3c3f60'], [1, P.body]], 0, 0, 1, 0)}"/>`;
    for (let i = 0; i < 7; i++) o += `<path d="M${f1(cx - s * 0.3 + i * s * 0.1)} ${f1(base - s * 0.08)} v${f1(-s * 0.08)} a${f1(s * 0.022)} ${f1(s * 0.022)} 0 0 1 ${f1(s * 0.044)} 0 v${f1(s * 0.08)} Z" fill="${P.win}" opacity=".55"/>`;
    // buttress turrets, side domes, semi-domes, drum with windows, main dome
    for (const dx of [-0.34, -0.17, 0.17, 0.34]) o += `<rect x="${f1(cx + dx * s - s * 0.012)}" y="${f1(base - s * 0.4)}" width="${f1(s * 0.024)}" height="${f1(s * 0.1)}" fill="${P.body}"/><path d="M${f1(cx + dx * s - s * 0.016)} ${f1(base - s * 0.4)} L${f1(cx + dx * s)} ${f1(base - s * 0.43)} L${f1(cx + dx * s + s * 0.016)} ${f1(base - s * 0.4)} Z" fill="#545a80"/>`;
    o += dome(cx - s * 0.27, base - s * 0.3, s * 0.08) + dome(cx + s * 0.27, base - s * 0.3, s * 0.08);
    o += dome(cx - s * 0.17, base - s * 0.34, s * 0.14) + dome(cx + s * 0.17, base - s * 0.34, s * 0.14);
    o += `<rect x="${f1(cx - s * 0.22)}" y="${f1(base - s * 0.42)}" width="${f1(s * 0.44)}" height="${f1(s * 0.09)}" fill="${P.body}"/>`;
    for (let i = 0; i < 11; i++) o += `<rect x="${f1(cx - s * 0.2 + i * s * 0.038)}" y="${f1(base - s * 0.405)}" width="${f1(s * 0.014)}" height="${f1(s * 0.04)}" rx="${f1(s * 0.007)}" fill="${P.win}" opacity=".7"/>`;
    o += dome(cx, base - s * 0.42, s * 0.24);
    o += minaret(cx + s * 0.5, s * 0.85, 2, s * 0.03) + minaret(cx + s * 0.78, s * 1.05, 3, s * 0.035);
    return o;
  }
  function tram(K, x, base, s) {
    // the red nostalgic tram, side-on, lit windows, pantograph
    return `<g transform="translate(${x} ${base}) scale(${s})">`
      + `<path d="M-4 -40 L-4 -10 L4 -2 L116 -2 L124 -10 L124 -40 Q60 -48 -4 -40 Z" fill="${K.lin([[0, '#d6453a'], [1, '#8e2620']])}"/>`
      + `<rect x="-4" y="-16" width="128" height="3" fill="#f2e6d0"/>`
      + Array.from({ length: 7 }, (_, i) => `<rect x="${6 + i * 16}" y="-36" width="12" height="14" rx="1.5" fill="#ffd894"/>`).join('')
      + `<path d="M-4 -40 Q60 -48 124 -40 L124 -44 Q60 -52 -4 -44 Z" fill="#f2e6d0"/><path d="M54 -48 L64 -62 L72 -48" stroke="#2a2536" stroke-width="1.6" fill="none"/><path d="M48 -62 H80" stroke="#2a2536" stroke-width="1.4"/>`
      + `<circle cx="14" cy="0" r="5" fill="#1d1a26"/><circle cx="34" cy="0" r="5" fill="#1d1a26"/><circle cx="86" cy="0" r="5" fill="#1d1a26"/><circle cx="106" cy="0" r="5" fill="#1d1a26"/>`
      + `<text x="60" y="-6" font-size="6" fill="#f2e6d0" text-anchor="middle" font-family="sans-serif" font-weight="700">TAKSİM · TÜNEL</text></g>`;
  }
  function simit(K, x, base) {
    // the simitçi's red cart: glass case of simits, a lamp, a small striped umbrella
    let o = K.glow(x + 16, base - 44, 40, '#ffcf7a', 0.5);
    o += `<rect x="${x}" y="${base - 30}" width="34" height="16" rx="2" fill="#b8322a"/><rect x="${x + 2}" y="${base - 46}" width="30" height="16" fill="#ffe7b0" opacity=".85" stroke="#7a1e18" stroke-width="1.4"/>`;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) o += `<circle cx="${x + 8 + i * 9}" cy="${base - 42 + j * 7}" r="3.4" fill="none" stroke="#b87a3c" stroke-width="2"/>`;
    o += `<circle cx="${x + 6}" cy="${base - 9}" r="5" fill="none" stroke="#2a2536" stroke-width="1.6"/><circle cx="${x + 28}" cy="${base - 9}" r="5" fill="none" stroke="#2a2536" stroke-width="1.6"/>`;
    o += `<rect x="${x + 16}" y="${base - 70}" width="1.4" height="24" fill="#2a2536"/><path d="M${x + 2} ${base - 66} Q${x + 17} ${base - 80} ${x + 32} ${base - 66} Z" fill="#e8e0d0"/><path d="M${x + 10} ${base - 66} Q${x + 17} ${base - 79} ${x + 17} ${base - 73} Q${x + 17} ${base - 79} ${x + 24} ${base - 66} Z" fill="#b8322a"/>`;
    return o;
  }
  T.istanbul = {
    kzUpper: true,
    base: 0x0c1631,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The Golden Horn opens up: the old houses keep climbing the Galata side, and on the water a white city ferry
      // crosses with lit windows. The quay runs the full width.
      const hz = g.y + g.h * 0.5, qy = Math.max(Z.gb + 60, G - 70);
      if (B.has(-1)) o += B.big(-1, houses(K, Z.L - 10, F.L + 60, qy, qy - 110, 9));
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 170), y = hz + (qy - hz) * 0.5;
        o += `<path d="M${x - 70} ${y} h140 l-10 13 h-120 Z" fill="#141826"/><rect x="${x - 54}" y="${y - 12}" width="104" height="12" fill="#e8e4ec"/><rect x="${x - 38}" y="${y - 21}" width="66" height="9" fill="#d8d2e0"/>`;
        for (let i = 0; i < 10; i++) o += `<rect x="${x - 50 + i * 10}" y="${y - 9}" width="5" height="4" fill="#ffd48a"/>`;
        o += `<rect x="${x - 2}" y="${y - 36}" width="9" height="15" fill="#141826"/><rect x="${x - 2}" y="${y - 32}" width="9" height="3" fill="#e8e4ec"/>`;
        o += `<path d="M${x - 62} ${y + 16} h124" stroke="#ffd48a" stroke-width="2" opacity=".25"/><path d="M${x + 74} ${y + 10} q30 4 60 2" stroke="#c8c0e0" stroke-width="1.2" fill="none" opacity=".4"/>`;
        // (sky/water piece: stays at its own distance, not enlarged)
      }
      o += `<rect x="${Z.L}" y="${qy}" width="${Z.W}" height="${Z.B + 10 - qy}" fill="${K.lin([[0, '#3a3350'], [0.08, '#2a2640'], [1, '#17152a']])}"/><rect x="${Z.L}" y="${qy}" width="${Z.W}" height="3" fill="#8c7a8c" opacity=".7"/>`;
      for (const s of [-1, 1]) if (B.has(s)) { const lx = B.at(s, 60); o += `<path d="M${lx} ${qy} v-64" stroke="#141224" stroke-width="3"/><circle cx="${lx}" cy="${qy - 66}" r="5" fill="#ffe2a0"/>` + K.glow(lx, qy - 66, 40, '#ffd48a', 0.35); }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(41);
      const hz = g.y + g.h * 0.5; // the far (Asian) shore, behind the board
      let o = K.bg([[0, '#0b1330'], [0.35, '#1a2452'], [0.58, '#3a3466'], [0.75, '#7a5274'], [0.86, '#c27a72'], [1, '#e7a47a']]);
      // afterglow is stronger to the left (the sun has just set behind Galata's hill)
      o += `<rect x="${Z.L}" y="${Z.T}" width="${Z.W}" height="${hz - Z.T + 20}" fill="${K.lin([[0, '#ffae7a', 0.3], [0.55, '#ffae7a', 0], [1, '#ffae7a', 0]], 0, 0, 1, 0)}"/>`;
      o += '<!--UPPER-->';
      // crescent and evening star, upper right
      const C = Z.F || Z; // sun/moon sit where the focus scene puts them, also in the wide layer
      const mx = C.R - Math.max(28, Math.min(C.gutR * 0.5, 120)), my = g.y + g.h * 0.12;
      o += K.glow(mx, my, 160, '#f7ebc4', 0.22) + `<g transform="translate(${mx} ${my}) rotate(-20)"><circle r="20" fill="#f7ebc4"/><circle cx="9" cy="-5" r="17.5" fill="#24295a"/></g>` + glint(mx - 34, my + 6, 4.5, '#f7ebc4', 0.95);
      for (let i = 0; i < 70; i++) { const x = Z.L + r() * Z.W, y = Z.T + r() * (hz - Z.T - 160); o += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.5 + r() * 1.1)}" fill="#fff6d8" opacity="${(0.25 + r() * 0.5).toFixed(2)}">${i % 8 === 0 ? K.twinkle(0.2, 0.9, 3 + r() * 3, r() * 4) : ''}</circle>`; }
      // FAR: Asian shore low hills with scattered lights, Kız Kulesi on its rock (behind the board, right)
      o += `<path d="M${Z.L - 20} ${hz} Q${Z.L + Z.W * 0.25} ${hz - 28} ${Z.L + Z.W * 0.5} ${hz - 12} T${Z.R + 20} ${hz - 22} V${hz + 4} H${Z.L - 20} Z" fill="#3d3560"/>`;
      for (let i = 0; i < 70; i++) { const x = Z.L + r() * Z.W; o += `<rect x="${f1(x)}" y="${f1(hz - 4 - r() * 14)}" width="1.6" height="1.6" fill="#ffcf7a" opacity="${(0.4 + r() * 0.5).toFixed(2)}"/>`; }
      // the water: the Bosphorus, from the far shore down to the quay
      const qy = Math.max(Z.gb + 60, G - 70); // quay edge
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${qy - hz}" fill="${K.lin([[0, '#5a4a74'], [0.25, '#2e3462'], [1, '#141c3c']])}"/>`;
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${qy - hz}" fill="${K.lin([[0, '#ffae7a', 0.25], [0.5, '#ffae7a', 0], [1, '#ffae7a', 0]], 0, 0, 1, 0)}"/>`;
      // Kız Kulesi
      const kx = Z.L + Z.W * 0.66, ky = hz + 34;
      o += `<ellipse cx="${kx}" cy="${ky + 2}" rx="22" ry="4" fill="#20203a"/><rect x="${kx - 14}" y="${ky - 10}" width="28" height="11" fill="#c9b8b0"/><rect x="${kx - 5}" y="${ky - 30}" width="10" height="21" fill="#d8c7bd"/><path d="M${kx - 7} ${ky - 30} L${kx} ${ky - 42} L${kx + 7} ${ky - 30} Z" fill="#5a6888"/><rect x="${kx - 2}" y="${ky - 24}" width="4" height="5" fill="#ffcf7a"/><rect x="${kx - 10}" y="${ky - 6}" width="20" height="2" fill="#ffcf7a" opacity=".7"/>${K.glow(kx, ky - 20, 30, '#ffcf7a', 0.3)}`;
      o += `<rect x="${kx - 2}" y="${ky + 4}" width="4" height="40" fill="${K.lin([[0, '#ffcf7a', 0.5], [1, '#ffcf7a', 0]])}"/>`;
      // reflections of the shore lights and the afterglow, streaked
      for (let i = 0; i < 60; i++) { const x = Z.L + r() * Z.W, yy = hz + 6 + Math.pow(r(), 0.8) * (qy - hz - 12), w = 6 + r() * 26; o += `<rect x="${f1(x)}" y="${f1(yy)}" width="${f1(w)}" height="1.4" rx=".7" fill="${r() > 0.35 ? '#ffcf7a' : '#c6b6e8'}" opacity="${(0.12 + r() * 0.35).toFixed(2)}">${i % 6 === 0 ? K.twinkle(0.08, 0.5, 2 + r() * 2, r() * 3) : ''}</rect>`; }
      // a ferry crossing slowly below the board, with its lit cabin and wake
      const fy = qy - 26;
      if (fy - 20 > Z.gb + 4) o += `<g><g transform="translate(${Z.L + Z.W * 0.32} ${fy})"><path d="M-46 8 L46 8 L40 16 L-40 16 Z" fill="#141a30"/><rect x="-38" y="0" width="76" height="8" fill="#e9eef5"/><rect x="-28" y="-7" width="56" height="7" fill="#e9eef5"/><rect x="4" y="-17" width="7" height="10" fill="#141a30"/><rect x="4" y="-17" width="7" height="3" fill="#c9302c"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${-34 + i * 7}" y="2" width="4" height="3.4" fill="#ffcf7a"/>`).join('')}${Array.from({ length: 7 }, (_, i) => `<rect x="${-24 + i * 7}" y="-5" width="4" height="3" fill="#ffcf7a"/>`).join('')}<path d="M-46 16 h-40" stroke="#c6d4ec" stroke-width="1.2" opacity=".5"/><path d="M-42 18 h-60" stroke="#c6d4ec" stroke-width="1" opacity=".3"/></g>${K.drift(Z.W * 0.22, 0, 60)}</g>`;
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // RIGHT: the one mosque on its hill, on the far side of the water, minarets up the right gutter
      const ms = clamp(Math.min((qy - Z.gb - 10) / 0.48, Z.W * 0.42), 150, 360);
      const mcx = Z.R - ms * 0.5;
      o += `<path d="M${mcx - ms * 1.1} ${qy - 8} Q${mcx - ms * 0.5} ${qy - ms * 0.14} ${mcx} ${qy - ms * 0.12} T${Z.R + 20} ${qy - ms * 0.1} V${qy} H${mcx - ms * 1.1} Z" fill="#232848"/>`;
      o += mosqueOne(K, Z, mcx, qy - ms * 0.11, ms);
      o += `<rect x="${mcx - ms * 0.9}" y="${qy - 6}" width="${ms * 1.9}" height="6" fill="#141c3c"/>`;
      // LEFT: Galata hill with its houses and the tower climbing the left gutter
      const gh = clamp(qy - Z.T - 520 + Z.room * 0.4, 260, 720);
      const gx = Z.L + clamp(Z.gutL * 0.5, 24, 90);
      const ghFit = Math.min(gh, gh * (fitW(Z, gx, qy - 40, gh, gh * 0.2, true) / (gh * 0.2)));
      o += houses(K, Z.L - 10, Z.L + Z.W * 0.42, qy, qy - 120, 7);
      o += galata(K, gx, qy - 40, ghFit);
      // NEAR: the quay: stone edge, lamps, the simit cart, the tram passing slowly on its rails
      o += `<rect x="${Z.L}" y="${qy}" width="${Z.W}" height="${BZ - qy}" fill="${K.lin([[0, '#3a3350'], [0.08, '#2a2640'], [1, '#17152a']])}"/>`;
      o += `<rect x="${Z.L}" y="${qy}" width="${Z.W}" height="3" fill="#8c7a8c" opacity=".7"/>`;
      for (let x = Z.L; x < Z.R; x += 26) o += `<path d="M${f1(x)} ${qy + 3} v6" stroke="#0f0e1c" stroke-width="1" opacity=".5"/>`;
      o += `<path d="M${Z.L} ${qy + 26} H${Z.R} M${Z.L} ${qy + 32} H${Z.R}" stroke="#8c7a8c" stroke-width="1.2" opacity=".5"/>`;
      for (const lx of [Z.L + Z.W * 0.47, Z.L + Z.W * 0.82]) o += K.glow(lx, qy - 44, 46, '#ffcf7a', 0.45) + `<rect x="${f1(lx - 1.4)}" y="${qy - 44}" width="2.8" height="46" fill="#15131f"/><circle cx="${f1(lx)}" cy="${qy - 47}" r="5" fill="#ffe2a8"/><path d="M${f1(lx - 6)} ${qy - 51} h12" stroke="#15131f" stroke-width="2"/>`;
      o += simit(K, Z.L + Z.W * 0.5, qy + 22);
      const ts = clamp(Z.W / 950, 0.75, 1);
      o += `<g>${tram(K, Z.L + Z.W * 0.08, qy + 30, ts)}${K.drift(Z.W * 0.55, 0, 60)}</g>`;
      // gulls, gliding over the water on the left
      for (const [dx, dy, k, d] of [[0.16, -90, 1, 7], [0.24, -130, 0.75, 9], [0.1, -160, 0.6, 8]]) { const x = Z.L + Z.W * dx, y = Math.max(Z.gb + 14, qy + dy); o += `<g><path d="M${f1(x - 11 * k)} ${f1(y)} q${f1(5.5 * k)} ${f1(-6 * k)} ${f1(11 * k)} 0 q${f1(5.5 * k)} ${f1(-6 * k)} ${f1(11 * k)} 0" stroke="#eef2f8" stroke-width="1.8" fill="none" stroke-linecap="round"/>${K.drift(14 * k, -8 * k, d)}</g>`; }
      o += K.grain(0.05);
      return o;
    },
    // Board: an İznik tile border: a white-ground band of cobalt saz leaves and coral tulips between
    // cobalt rules, square corner tiles with a rosette; the glass shows the Bosphorus through it.
    boardFn(K, Z, s, C) {
      const g = Z.g, b = 18, x0 = g.x - 14, y0 = g.y - 14, w = g.w + 28, h = g.h + 28;
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" fill="${K.lin([[0, '#0b1a33', 0.36], [1, '#0b1a33', 0.48]])}"/>`;
      o += gridCells(C, { cellFill: K.lin([[0, '#bfe9f0', 0.08], [1, '#bfe9f0', 0.03]]), dark: '#04101f', darkA: 0.55, darkW: 2.6, light: '#7fd7e0', lightA: 0.72, lightW: 1.1, r: C.cs * 0.1 });
      // junctions: a tiny cobalt-and-turquoise quatrefoil
      for (const j of C.junc) { const q = C.cs * 0.045; o += `<g transform="translate(${f1(j.x)} ${f1(j.y)})" opacity=".8"><circle cx="0" cy="${-q}" r="${f1(q * 0.7)}" fill="#2aa6a0"/><circle cx="0" cy="${q}" r="${f1(q * 0.7)}" fill="#2aa6a0"/><circle cx="${-q}" cy="0" r="${f1(q * 0.7)}" fill="#1d4e9e"/><circle cx="${q}" cy="0" r="${f1(q * 0.7)}" fill="#1d4e9e"/><circle r="${f1(q * 0.45)}" fill="#f3efe6"/></g>`; }
      o += C.spin;
      // the tile band
      const id = 'izb';
      const tile = 40;
      const motif = `<rect width="${tile}" height="${b}" fill="#f3efe6"/>`
        + `<path d="M3 ${b / 2} Q${tile * 0.25} ${b * 0.05} ${tile * 0.5} ${b / 2} Q${tile * 0.75} ${b * 0.95} ${tile - 3} ${b / 2}" stroke="#1d4e9e" stroke-width="1.6" fill="none"/>`
        + `<path d="M${tile * 0.18} ${b * 0.3} q5 -5 10 -1 q-5 6 -10 1 Z" fill="#1d4e9e"/><path d="M${tile * 0.7} ${b * 0.7} q5 5 10 1 q-5 -6 -10 -1 Z" fill="#2aa6a0"/><circle cx="${tile * 0.82}" cy="${b * 0.25}" r="1.3" fill="#d2412e"/><circle cx="${tile * 0.18}" cy="${b * 0.78}" r="1.3" fill="#1d4e9e"/>`
        + `<g transform="translate(${tile * 0.5} ${b / 2}) scale(1.6)"><path d="M0 2.6 C-3 1 -3 -2.6 -1.6 -3.4 L0 -1.6 L1.6 -3.4 C3 -2.6 3 1 0 2.6 Z" fill="#d2412e"/></g>`
        + `<circle cx="1" cy="${b / 2}" r="1" fill="#2aa6a0"/>`;
      o += `<defs><pattern id="${id}h" width="${tile}" height="${b}" patternUnits="userSpaceOnUse" x="${x0}" y="${y0}">${motif}</pattern><pattern id="${id}v" width="${b}" height="${tile}" patternUnits="userSpaceOnUse" x="${x0}" y="${y0}"><g transform="translate(${b} 0) rotate(90)">${motif}</g></pattern></defs>`;
      o += `<rect x="${x0 + b}" y="${y0}" width="${w - b * 2}" height="${b}" fill="url(#${id}h)"/><rect x="${x0 + b}" y="${y0 + h - b}" width="${w - b * 2}" height="${b}" fill="url(#${id}h)"/>`;
      o += `<rect x="${x0}" y="${y0 + b}" width="${b}" height="${h - b * 2}" fill="url(#${id}v)"/><rect x="${x0 + w - b}" y="${y0 + b}" width="${b}" height="${h - b * 2}" fill="url(#${id}v)"/>`;
      // a soft glaze sheen and crackle, then cobalt rules on both sides and a gold hairline outside
      o += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="${K.lin([[0, '#ffffff', 0.25], [1, '#ffffff', 0]], 0, 0, 1, 1)}" stroke-width="${b}" transform="translate(${b / 2} ${b / 2})" style="transform-box:fill-box" opacity="0"/>`;
      o += `<rect x="${x0 + 0.6}" y="${y0 + 0.6}" width="${w - 1.2}" height="${h - 1.2}" fill="none" stroke="#1d4e9e" stroke-width="1.6"/><rect x="${x0 + b - 0.6}" y="${y0 + b - 0.6}" width="${w - b * 2 + 1.2}" height="${h - b * 2 + 1.2}" fill="none" stroke="#1d4e9e" stroke-width="1.6"/>`;
      o += `<rect x="${x0 - 1.6}" y="${y0 - 1.6}" width="${w + 3.2}" height="${h + 3.2}" fill="none" stroke="#e0b552" stroke-width="1" opacity=".85"/>`;
      // corner tiles: square, cobalt ground, an eight-petal rosette in turquoise, coral and white
      for (const [cx, cy] of [[x0, y0], [x0 + w - b, y0], [x0, y0 + h - b], [x0 + w - b, y0 + h - b]]) {
        o += `<rect x="${cx}" y="${cy}" width="${b}" height="${b}" fill="#1d4e9e"/>`;
        const ox = cx + b / 2, oy = cy + b / 2;
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; o += `<ellipse cx="${f1(ox + Math.cos(a) * b * 0.24)}" cy="${f1(oy + Math.sin(a) * b * 0.24)}" rx="${f1(b * 0.18)}" ry="${f1(b * 0.08)}" transform="rotate(${f1((a * 180) / Math.PI)} ${f1(ox + Math.cos(a) * b * 0.24)} ${f1(oy + Math.sin(a) * b * 0.24)})" fill="${k % 2 ? '#2aa6a0' : '#f3efe6'}"/>`; }
        o += `<circle cx="${ox}" cy="${oy}" r="${f1(b * 0.12)}" fill="#d2412e"/>`;
      }
      return o;
    },
  };
})();
