// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/t3/sunrise.js. Do not edit by hand:
// change the source and import it again.
import { NT3_LIB } from '../lib3.ts';
import { NT3_THEMES } from '../registry.ts';
// v3 theme: sunrise. Adds window.NT3_THEMES.sunrise = { base, kzUpper?, draw(K, Z), boardFn(K, Z, s, C) }.
(() => {
  const T = NT3_THEMES;
  const { clamp, R, limH, snowPine, fitW, glint, f1, gridCells, mirror, frost, flakeSym } = NT3_LIB;
  // ====================================================================== GÜN DOĞUMU: dawn over the runway
  // Story: the sun rises at the right end of the runway; all light flows from right to left: rays fan across the
  // sky (and through the board), every edge facing right is gilded, every shadow points left.
  function cumulus(K, x, y, w, seed) {
    const r = R(seed), h = w * 0.34, id = `cu${seed}`, puffs = [];
    const n = 7;
    for (let i = 0; i < n; i++) { const u = i / (n - 1); puffs.push([x + w * (0.08 + u * 0.84), y + h * 0.6 - Math.sin(u * Math.PI) * h * (0.4 + r() * 0.25), w * (0.11 + Math.sin(u * Math.PI) * 0.1 + r() * 0.04)]); }
    const body = puffs.map(([cx, cy, rr]) => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(rr)}"/>`).join('') + `<rect x="${f1(x + w * 0.08)}" y="${f1(y + h * 0.5)}" width="${f1(w * 0.84)}" height="${f1(h * 0.28)}" rx="${f1(h * 0.14)}"/>`;
    return `<clipPath id="${id}">${body}</clipPath><g fill="${K.lin([[0, '#7d5a93'], [1, '#a2607e']], 0, 0, 1, 0)}">${body}</g>`
      + `<g clip-path="url(#${id})">${puffs.map(([cx, cy, rr]) => `<circle cx="${f1(cx + rr * 0.45)}" cy="${f1(cy - rr * 0.1)}" r="${f1(rr * 0.8)}" fill="${K.lin([[0, '#ffd6a0', 0], [1, '#ffd6a0', 0.85]], 0, 0, 1, 0)}"/>`).join('')}<rect x="${f1(x)}" y="${f1(y + h * 0.66)}" width="${f1(w)}" height="${f1(h)}" fill="#5b3f73" opacity=".35"/></g>`;
  }
  function plane(K, x, y, s) {
    // a jet seen side-on, nose to the right, its right-facing edges catching the sun
    return `<g transform="translate(${x} ${y}) scale(${s})">`
      + `<path d="M-60 -4 Q-20 -9 40 -8 Q58 -7 64 -2 Q58 3 40 4 L-56 4 Q-62 2 -60 -4 Z" fill="#2f1d33"/>`
      + `<path d="M40 -8 Q58 -7 64 -2 L40 -2 Z" fill="#ffcf8a" opacity=".9"/>`
      + `<path d="M-52 -4 L-62 -30 L-50 -30 L-36 -5 Z" fill="#2f1d33"/><path d="M-62 -30 L-50 -30 L-49 -27 L-60 -27 Z" fill="#ffb35c"/>`
      + `<path d="M-6 1 L-28 16 L-18 16 L12 2 Z" fill="#24152a"/><rect x="-20" y="6" width="16" height="5" rx="2.5" fill="#24152a"/>`
      + Array.from({ length: 12 }, (_, i) => `<rect x="${-34 + i * 6}" y="-5" width="2.4" height="2.4" rx=".8" fill="#ffd28a" opacity=".85"/>`).join('')
      + `<path d="M-58 -4 Q-20 -9 40 -8 Q58 -7 64 -2" stroke="#ffcf8a" stroke-width=".9" fill="none" opacity=".7"/>`
      + `<rect x="-26" y="4" width="2" height="9" fill="#24152a"/><rect x="34" y="4" width="2" height="8" fill="#24152a"/></g>`;
  }
  T.sunrise = {
    base: 0x3a2233,
    wide(K, Z, F) {
      const B = NT3_LIB.bands(Z, F), g = Z.g, G = Z.ground;
      let o = '';
      // The airfield widens: a hangar in shadow on the far left with a windsock catching the dawn breeze; on the sun
      // side a second jet just lifting off, leaving a thin gilded contrail.
      const hz = g.y + g.h * 0.66;
      if (B.has(-1)) { const o0 = o.length;
        const w = 210, x0 = B.at(-1, 250), h = 58, b = hz + 3;
        o += `<path d="M${x0} ${b} V${b - h * 0.55} Q${x0 + w / 2} ${b - h * 1.35} ${x0 + w} ${b - h * 0.55} V${b} Z" fill="#3a2236"/>`;
        o += `<path d="M${x0 + w * 0.5} ${b - h * 0.95} Q${x0 + w * 0.78} ${b - h * 0.9} ${x0 + w} ${b - h * 0.55}" stroke="#ffb98a" stroke-width="2" fill="none" opacity=".6"/>`;
        o += `<rect x="${x0 + w * 0.22}" y="${b - h * 0.5}" width="${w * 0.56}" height="${h * 0.5}" fill="#ffcf8a" opacity=".22"/>`;
        for (let i = 1; i < 6; i++) o += `<path d="M${f1(x0 + w * 0.22 + w * 0.56 * i / 6)} ${f1(b - h * 0.5)} v${f1(h * 0.5)}" stroke="#3a2236" stroke-width="1.5"/>`;
        const wx = x0 + w + 40;
        o += `<path d="M${wx} ${b} v-46" stroke="#2a1828" stroke-width="2"/><path d="M${wx} ${b - 46} l26 4 l-1 7 l-25 1 Z" fill="#ff8a4a"><animateTransform attributeName="transform" type="rotate" values="0 ${wx} ${b - 42};-5 ${wx} ${b - 42};0 ${wx} ${b - 42}" dur="4s" repeatCount="indefinite"/></path>`;
        // (horizon piece: stays at its own distance, not enlarged)
      }
      if (B.has(1)) { const o0 = o.length;
        const x = B.at(1, 150), y = hz - 170;
        o += `<path d="M${f1(x - 10)} ${f1(y + 6)} L${f1(x - 230)} ${f1(y + 92)}" stroke="#ffe0b8" stroke-width="2.4" opacity=".35" stroke-linecap="round"/>`;
        o += `<g transform="rotate(-14 ${x} ${y})" opacity=".85">${plane(K, x, y, 0.42)}</g>`;
        // (sky/water piece: stays at its own distance, not enlarged)
      }
      return o;
    },
    draw(K, Z) {
      const G = Z.ground, BZ = Z.B + 10, g = Z.g, r = R(19);
      const hz = g.y + g.h * 0.66; // horizon behind the board's lower third
      const C = Z.F || Z; // sun/moon sit where the focus scene puts them, also in the wide layer
      const sx = C.R - 26, sy = hz - 4; // the sun at the right end of the runway
      let o = K.bg([[0, '#24183f'], [0.3, '#4a2752'], [0.55, '#8c3f5d'], [0.75, '#d46a5a'], [0.9, '#f59b5e'], [1, '#ffc27a']]);
      // sky warms toward the sun: a horizontal wash, strongest at the right
      o += `<rect x="${Z.L}" y="${Z.T}" width="${Z.W}" height="${hz - Z.T}" fill="${K.lin([[0, '#ffb070', 0], [0.6, '#ffb070', 0.1], [1, '#ffcf8a', 0.38]], 0, 0, 1, 0)}"/>`;
      // RAYS fan from the sun to the left, through the whole sky (and the board)
      const mid = 'srm';
      let rays = '';
      for (let i = 0; i < 16; i++) { const a = Math.PI * 0.88 + (i - 7) * 0.055, ww = 0.012 + (i % 3) * 0.009; rays += `<path d="M${sx} ${sy} L${f1(sx + Math.cos(a - ww) * 2400)} ${f1(sy + Math.sin(a - ww) * 2400)} L${f1(sx + Math.cos(a + ww) * 2400)} ${f1(sy + Math.sin(a + ww) * 2400)} Z" fill="#ffe2b0" opacity="${(0.1 + (i % 2) * 0.07).toFixed(2)}"/>`; }
      o += `<mask id="${mid}"><rect x="${Z.L}" y="${Z.T}" width="${Z.W}" height="${hz - Z.T}" fill="${K.radial([[0, '#fff'], [0.55, '#999'], [1, '#000']], (sx - Z.L) / Z.W, (sy - Z.T) / Z.H, 1.0)}"/></mask><g mask="url(#${mid})">${rays}</g>`;
      // CLOUDS: shaded on the left, gilded on the right, drifting very slowly left
      o += `<g opacity=".95">${cumulus(K, Z.L - 80, g.y + g.h * 0.06, 260, 3)}${K.drift(-18, 0, 40)}</g>`;
      o += `<g opacity=".8">${cumulus(K, Z.L + Z.W * 0.42, g.y + g.h * 0.18, 260, 4)}${K.drift(-14, 0, 46)}</g>`;
      o += `<g opacity=".7">${cumulus(K, Z.L + Z.W * 0.05, g.y + g.h * 0.42, 200, 5)}${K.drift(-12, 0, 38)}</g>`;
      // a thin cirrus band, sun-lit, high on the left
      o += `<path d="M${Z.L - 20} ${g.y + 40} q${Z.W * 0.3} -26 ${Z.W * 0.7} -6" stroke="#ffd6a0" stroke-width="5" opacity=".25" fill="none" stroke-linecap="round" filter="url(#${K.blur(3)})"/>`;
      // the SUN and its bloom
      o += K.glow(sx, sy, 640, '#ffb070', 0.45) + K.glow(sx, sy, 190, '#ffe7b0', 0.75) + `<circle cx="${sx}" cy="${sy}" r="46" fill="${K.radial([[0, '#fffdf0'], [0.65, '#ffeab0'], [1, '#ffc770']])}"/>`;
      // FAR: hazy hills and a far city on the left horizon, its right faces lit
      o += `<path d="M${Z.L - 20} ${hz} Q${Z.L + Z.W * 0.2} ${hz - 34} ${Z.L + Z.W * 0.45} ${hz - 14} T${Z.R + 20} ${hz - 8} V${hz + 2} H${Z.L - 20} Z" fill="#b86a72" opacity=".75"/>`;
      let x = Z.L;
      while (x < Z.L + Z.W * 0.5) { const w = 8 + r() * 16, h = 14 + r() * 46; o += `<rect x="${f1(x)}" y="${f1(hz - 10 - h)}" width="${f1(w)}" height="${f1(h + 10)}" fill="#9a5768" opacity=".8"/><rect x="${f1(x + w - 1.4)}" y="${f1(hz - 10 - h)}" width="1.4" height="${f1(h)}" fill="#ffc890" opacity=".7"/>`; x += w + 1 + r() * 4; }
      o += `<rect x="${Z.L}" y="${hz - 70}" width="${Z.W}" height="80" fill="${K.lin([[0, '#ffb98a', 0], [1, '#ffb98a', 0.5]])}"/>`;
      // GROUND: the airfield in morning shadow, warmer toward the sun
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#6e3a4e'], [0.3, '#4e2a40'], [1, '#2c1828']])}"/>`;
      o += `<rect x="${Z.L}" y="${hz}" width="${Z.W}" height="${BZ - hz}" fill="${K.lin([[0, '#ffb070', 0], [1, '#ffb070', 0.25]], 0, 0, 1, 0)}"/>`;
      // RUNWAY in perspective, vanishing at the sun
      const ry0 = Math.max(Z.gb + 70, G - 60), rl = Z.L - 80, rr = Z.L + Z.W * 0.9;
      o += `<path d="M${sx - 30} ${hz + 1} L${sx + 6} ${hz + 1} L${rr} ${ry0 + 60} L${rl} ${ry0 + 60} Z" fill="${K.lin([[0, '#a66a6e'], [1, '#3a2232']], 0, 0, 0, 1)}" opacity=".9"/>`;
      o += `<path d="M${sx - 30} ${hz + 1} L${rl} ${ry0 + 60}" stroke="#ffd6a0" stroke-width="1.4" opacity=".55"/><path d="M${sx + 6} ${hz + 1} L${rr} ${ry0 + 60}" stroke="#ffd6a0" stroke-width="1.4" opacity=".7"/>`;
      for (let i = 0; i < 14; i++) { const t0 = Math.pow(i / 14, 1.8), t1 = Math.pow((i + 0.45) / 14, 1.8); const ax = sx - 12 + ((rl + rr) / 2 - sx + 12) * t0, ay = hz + 1 + (ry0 + 60 - hz - 1) * t0, bx = sx - 12 + ((rl + rr) / 2 - sx + 12) * t1, by = hz + 1 + (ry0 + 60 - hz - 1) * t1; o += `<path d="M${f1(ax)} ${f1(ay)} L${f1(bx)} ${f1(by)}" stroke="#ffe7c4" stroke-width="${f1(0.6 + t1 * 4)}" opacity=".75"/>`; }
      // grass verges either side, warm where the light rakes across, with taxiway edge lights
      for (let i = 0; i < 40; i++) { const t = Math.pow(r(), 0.7), yy = hz + 4 + (ry0 + 60 - hz) * t, xx = Z.L + r() * Z.W; o += `<path d="M${f1(xx)} ${f1(yy)} h${f1(10 + t * 60)}" stroke="${r() > 0.5 ? '#ffb98a' : '#2a1626'}" stroke-width="${f1(0.6 + t * 1.6)}" opacity="${(0.12 + t * 0.2).toFixed(2)}"/>`; }
      for (let i = 0; i < 16; i++) { const t = Math.pow((i + 1) / 17, 1.5); o += `<circle cx="${f1(sx - 60 + (Z.L - 40 - sx + 60) * t)}" cy="${f1(hz + 3 + (ry0 + 40 - hz) * t * 0.9)}" r="${f1(0.6 + t * 1.8)}" fill="#6fb3ff" opacity=".7"/>`; }
      // approach lights running toward the sun, one after another (the one bright loop)
      for (let i = 0; i < 12; i++) { const t = Math.pow((i + 1) / 13, 1.6); const lx = sx - 12 + ((rl + rr) / 2 - sx + 12) * t, ly2 = hz + 1 + (ry0 + 60 - hz - 1) * t; for (const off of [-1, 1]) o += `<circle cx="${f1(lx + off * (8 + t * 70))}" cy="${f1(ly2)}" r="${f1(0.8 + t * 2.4)}" fill="#fff4d6" opacity=".25"><animate attributeName="opacity" values=".25;1;.25;.25" keyTimes="0;.08;.2;1" dur="2.4s" begin="${-(12 - i) * 0.2}s" repeatCount="indefinite"/></circle>`; }
      if (Z.farOnly) return o; // wide screens: far layers only, drawn over the full width (see wide)
      if (Z.nearOnly) o = ''; // wide screens: the focus pass keeps only the pieces; the far layers come from the full-width pass
      // RIGHT: a jet on the taxiway catching the sun, long shadow to the left
      const ps = clamp(Z.W / 600, 1.2, 1.7), pxp = Z.R - 120 * ps, pyp = Math.max(Z.gb + 40, ry0 - 8);
      if (pyp - 34 * ps > Z.gb + 4) o += `<ellipse cx="${pxp - 40 * ps}" cy="${pyp + 15 * ps}" rx="${80 * ps}" ry="${5 * ps}" fill="#1a0e18" opacity=".45"/>` + plane(K, pxp, pyp, ps);
      // LEFT: terminal in shadow, its glass catching the sunrise, and the control tower up the left gutter
      const tb = ry0 + 6, th = clamp(tb - Z.gb - 30, 50, 120), tw = Z.W * 0.46;
      o += `<path d="M${Z.L - 10} ${tb} V${tb - th * 0.62} Q${Z.L + tw * 0.5} ${tb - th * 0.9} ${Z.L + tw} ${tb - th * 0.6} V${tb} Z" fill="#3a1f33"/>`;
      o += `<path d="M${Z.L - 10} ${tb - th * 0.62} Q${Z.L + tw * 0.5} ${tb - th * 0.9} ${Z.L + tw} ${tb - th * 0.6}" stroke="#ffc27a" stroke-width="2" fill="none" opacity=".85"/>`;
      for (let i = 0; i < 16; i++) { const gx = Z.L + 6 + i * (tw - 12) / 16, gh = th * 0.42; o += `<rect x="${f1(gx)}" y="${f1(tb - gh - 6)}" width="${f1((tw - 12) / 16 - 2)}" height="${f1(gh)}" fill="${K.lin([[0, '#ffcf8a', 0.25 + (i / 16) * 0.6], [1, '#ff9a6a', 0.15 + (i / 16) * 0.4]])}"/>`; }
      o += `<path d="M${Z.L + tw} ${tb} L${Z.L + tw + 80} ${tb + 10} L${Z.L - 10} ${tb + 12} Z" fill="#1a0e18" opacity=".0"/>`;
      // tower: tall, slim, in the left gutter; right edge lit; red light blinking
      const tx = Z.L + clamp(Z.gutL * 0.5, 26, 80), tH = clamp(tb - Z.T - 640 + Z.room * 0.3, 260, 760), cab = tb - tH;
      const twd = Math.max(0.85, fitW(Z, tx, tb, tH, 26, true) / 26);
      o += `<path d="M${tx - 9 * twd} ${tb} L${tx - 5 * twd} ${cab + 26} L${tx + 5 * twd} ${cab + 26} L${tx + 9 * twd} ${tb} Z" fill="#2c1628"/><path d="M${tx + 5 * twd} ${cab + 26} L${tx + 9 * twd} ${tb} L${tx + 6.5 * twd} ${tb} L${tx + 3 * twd} ${cab + 26} Z" fill="#ffb070" opacity=".55"/>`;
      o += `<path d="M${tx - 20 * twd} ${cab + 26} L${tx + 20 * twd} ${cab + 26} L${tx + 16 * twd} ${cab + 8} L${tx - 16 * twd} ${cab + 8} Z" fill="#2c1628"/><path d="M${tx - 15 * twd} ${cab + 10} L${tx + 15 * twd} ${cab + 10} L${tx + 18 * twd} ${cab + 23} L${tx - 18 * twd} ${cab + 23} Z" fill="${K.lin([[0, '#ff9a6a', 0.6], [1, '#ffe0a8', 0.95]], 0, 0, 1, 0)}"/>`;
      o += `<rect x="${tx - 13 * twd}" y="${cab}" width="${26 * twd}" height="8" fill="#2c1628"/><rect x="${tx - 0.8}" y="${cab - 22}" width="1.6" height="22" fill="#2c1628"/><circle cx="${tx}" cy="${cab - 22}" r="2.6" fill="#ff5a4a">${K.twinkle(0.15, 1, 1.8)}</circle>`;
      // dust motes adrift in the light, on the sun's side
      for (let i = 0; i < 18; i++) { const mx2 = Z.R - r() * Z.W * 0.6, my2 = hz - 40 - r() * 600; o += `<circle cx="${f1(mx2)}" cy="${f1(my2)}" r="${f1(0.8 + r() * 1.5)}" fill="#ffe7b0" opacity="${(0.3 + r() * 0.5).toFixed(2)}">${K.drift(-10 - r() * 14, -6 - r() * 8, 9 + r() * 6, r() * 8)}</circle>`; }
      o += K.grain(0.06);
      return o;
    },
    // Board: a sandstone frame struck by the sun from the right: right and top faces glow, left and bottom
    // fall into shade; masonry joints; one carved sun keystone at the top centre. Lines are engraved grooves.
    boardFn(K, Z, s, C) {
      const g = Z.g, b = 15, x0 = g.x - 11, y0 = g.y - 11, w = g.w + 22, h = g.h + 22, r = R(5);
      let o = `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="10" fill="${K.lin([[0, '#3a1f2e', 0.42], [1, '#3a1f2e', 0.32]], 0, 0, 1, 0)}"/>`;
      // sunlight falls on the glass from the right
      o += `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="10" fill="${K.lin([[0, '#ffcf8a', 0], [1, '#ffcf8a', 0.1]], 0, 0, 1, 0)}"/>`;
      o += gridCells(C, { cellFill: '#fff1dc' + '', dark: '#1e0f1a', darkA: 0.55, darkW: 2.2, dx: -0.9, dy: 0.9, light: '#ffd9a6', lightA: 0.75, lightW: 1.1, r: C.cs * 0.08 }).replace(/fill="#fff1dc"/g, 'fill="#fff1dc" fill-opacity=".05"');
      o += C.spin;
      // the stone frame: four faces with directional light
      const face = (pts, c) => `<path d="M${pts.map((p) => p.map(f1).join(' ')).join(' L')} Z" fill="${c}"/>`;
      o += face([[x0, y0], [x0 + w, y0], [x0 + w - b, y0 + b], [x0 + b, y0 + b]], K.lin([[0, '#c9886a'], [1, '#ffd7a2']], 0, 0, 1, 0)); // top
      o += face([[x0 + w, y0], [x0 + w, y0 + h], [x0 + w - b, y0 + h - b], [x0 + w - b, y0 + b]], K.lin([[0, '#ffe2b4'], [1, '#e9a978']])); // right: brightest
      o += face([[x0, y0 + h], [x0 + w, y0 + h], [x0 + w - b, y0 + h - b], [x0 + b, y0 + h - b]], K.lin([[0, '#6e3f45'], [1, '#a8685c']], 0, 0, 1, 0)); // bottom: shade
      o += face([[x0, y0], [x0, y0 + h], [x0 + b, y0 + h - b], [x0 + b, y0 + b]], K.lin([[0, '#8c5552'], [1, '#6a3c44']])); // left: shade
      // stone speckle and masonry joints
      for (let i = 0; i < 160; i++) { const side = i % 4, t = r(); const [px, py] = side === 0 ? [x0 + t * w, y0 + r() * b] : side === 1 ? [x0 + w - r() * b, y0 + t * h] : side === 2 ? [x0 + t * w, y0 + h - r() * b] : [x0 + r() * b, y0 + t * h]; o += `<circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(0.4 + r() * 0.8)}" fill="${r() > 0.5 ? '#fff0d6' : '#5a2f38'}" opacity=".35"/>`; }
      for (let xx = x0 + 110; xx < x0 + w - 60; xx += 120 + r() * 30) { if (Math.abs(xx - Z.g.x - g.w / 2) < 40) continue; o += `<path d="M${f1(xx)} ${y0} V${y0 + b}" stroke="#7a4248" stroke-width="1" opacity=".7"/><path d="M${f1(xx + 1)} ${y0 + h - b} V${y0 + h}" stroke="#4a2530" stroke-width="1" opacity=".7"/>`; }
      for (let yy = y0 + 120; yy < y0 + h - 60; yy += 130 + r() * 30) o += `<path d="M${x0} ${f1(yy)} H${x0 + b}" stroke="#4a2530" stroke-width="1" opacity=".7"/><path d="M${x0 + w - b} ${f1(yy)} H${x0 + w}" stroke="#b87458" stroke-width="1" opacity=".7"/>`;
      o += `<rect x="${x0 + b}" y="${y0 + b}" width="${w - b * 2}" height="${h - b * 2}" fill="none" stroke="#2a1420" stroke-width="1.2" opacity=".7"/>`;
      o += `<path d="M${x0 + w - 0.6} ${y0} V${y0 + h}" stroke="#fff3d6" stroke-width="1.2" opacity=".9"/>`;
      // the one ornament: a carved sun keystone at the top centre, standing proud of the frame
      const kx = g.x + g.w / 2, ky = y0 + b / 2, kr = 15;
      o += `<path d="M${kx - 22} ${y0 - 7} L${kx + 22} ${y0 - 7} L${kx + 17} ${y0 + b + 4} L${kx - 17} ${y0 + b + 4} Z" fill="${K.lin([[0, '#b4735e'], [1, '#ffd9a6']], 0, 0, 1, 0)}"/><path d="M${kx + 22} ${y0 - 7} L${kx + 17} ${y0 + b + 4}" stroke="#fff3d6" stroke-width="1.2"/><path d="M${kx - 22} ${y0 - 7} L${kx - 17} ${y0 + b + 4} H${kx + 17}" stroke="#5a2f38" stroke-width="1" fill="none" opacity=".7"/>`;
      for (let k = 0; k < 12; k++) { const a = Math.PI + (k / 11) * Math.PI; o += `<path d="M${f1(kx + Math.cos(a) * kr * 0.48)} ${f1(ky + 2 + Math.sin(a) * kr * 0.48)} L${f1(kx + Math.cos(a) * kr * 0.95)} ${f1(ky + 2 + Math.sin(a) * kr * 0.95)}" stroke="${Math.cos(a) > 0 ? '#fff3d6' : '#6e3f45'}" stroke-width="1.6" stroke-linecap="round"/>`; }
      o += `<path d="M${kx - kr * 0.42} ${ky + 2} A${kr * 0.42} ${kr * 0.42} 0 0 1 ${kx + kr * 0.42} ${ky + 2} Z" fill="${K.lin([[0, '#c9886a'], [1, '#fff0c8']], 0, 0, 1, 0)}"/>`;
      return o;
    },
  };

})();
