/**
 * Drawing kit for the city postcards: flat shapes in a 320 × 200 box, horizon around y = 140.
 * Every helper returns an SVG string; colours are hex strings. Nothing here draws a real
 * building exactly: shapes are simple, recognisable outlines of what a city is known for.
 */

export const f1 = (n: number) => String(Math.round(n * 10) / 10);

/** Lighter (f > 0) or darker (f < 0) version of a #rrggbb colour. */
export function sh(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

export const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = '') =>
  `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}"${rx ? ` rx="${f1(rx)}"` : ''} fill="${fill}"${extra}/>`;
export const path = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
export const circ = (cx: number, cy: number, r: number, fill: string, extra = '') =>
  `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${fill}"${extra}/>`;
export const ell = (cx: number, cy: number, rx: number, ry: number, fill: string, extra = '') =>
  `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}"${extra}/>`;
export const stroke = (d: string, c: string, w: number, extra = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
export const g = (inner: string, x = 0, y = 0, s = 1, flip = false) =>
  `<g transform="translate(${f1(x)} ${f1(y)})${s !== 1 || flip ? ` scale(${flip ? -s : s} ${s})` : ''}">${inner}</g>`;
export const poly = (pts: number[][], fill: string, extra = '') => path(`M${pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L')}Z`, fill, extra);

/** Smooth closed-at-the-bottom outline through `pts`, filled down to `base`. */
export function ridge(pts: number[][], base: number, fill: string, extra = '') {
  let d = `M${f1(pts[0][0])} ${f1(base)}L${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  d += `L${f1(pts[pts.length - 1][0])} ${f1(base)}Z`;
  return path(d, fill, extra);
}

/** Jagged mountains through `pts` (peaks and valleys) with snow on peaks higher than `snowY`. */
export function mountains(pts: number[][], base: number, fill: string, snowY = -1, snow = '#F4F7FA') {
  let out = poly([[pts[0][0], base], ...pts, [pts[pts.length - 1][0], base]], fill);
  // Shadow side: right slope of every peak, a little darker.
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], l = pts[i - 1], r = pts[i + 1];
    if (p[1] < l[1] && p[1] < r[1]) out += poly([p, r, [p[0] + (r[0] - p[0]) * 0.35, base]], sh(fill, -0.16), ' opacity=".7"');
    if (snowY > 0 && p[1] < snowY && p[1] < l[1] && p[1] < r[1]) {
      const t = Math.min(0.55, (snowY - p[1]) / Math.max(1, Math.min(r[1], l[1]) - p[1]));
      const a = [p[0] + (l[0] - p[0]) * t, p[1] + (l[1] - p[1]) * t];
      const b = [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t];
      const m1 = [a[0] + (p[0] - a[0]) * 0.33, a[1] + 4], m2 = [p[0], (a[1] + b[1]) / 2 - 2], m3 = [b[0] - (b[0] - p[0]) * 0.33, b[1] + 3];
      out += poly([p, b, m3, m2, m1, a], snow);
    }
  }
  return out;
}

/** Water from `y` to the bottom with a light edge and a few wave strokes. */
export function sea(y: number, c: string, waves = 5, seed = 1) {
  let out = rect(0, y, 320, 200 - y, c) + rect(0, y, 320, 2.5, sh(c, 0.35));
  out += rect(0, y + (200 - y) * 0.55, 320, (200 - y) * 0.45, sh(c, -0.12));
  for (let i = 0; i < waves * 3; i++) {
    const x = ((i * 67 + seed * 41) % 300) + 6;
    const yy = y + 8 + ((i * 29 + seed * 13) % Math.max(8, 200 - y - 12));
    out += stroke(`M${x} ${yy}q4 -3 8 0t8 0`, sh(c, 0.4), 1.4, ' opacity=".7"');
  }
  return out;
}

export function sun(x: number, y: number, r: number, c = '#FFF3C4') {
  return circ(x, y, r * 1.9, c, ' opacity=".25"') + circ(x, y, r, c);
}

export function cloud(x: number, y: number, s = 1, c = '#FFFFFF', o = 0.85) {
  return g(path('M0 10a8 8 0 0 1 8-8a11 11 0 0 1 20-1a8 8 0 0 1 12 9z', c, ` opacity="${o}"`), x, y, s);
}

export function gulls(list: number[][], c = '#2B3442') {
  return list.map(([x, y, s = 1]) => stroke(`M${f1(x - 6 * s)} ${f1(y)}q${f1(3 * s)} ${f1(-4 * s)} ${f1(6 * s)} 0q${f1(3 * s)} ${f1(-4 * s)} ${f1(6 * s)} 0`, c, 1.4)).join('');
}

/** Rows of small windows on a w × h facade starting at x, y. */
export function windows(x: number, y: number, w: number, h: number, c: string, cols: number, rows: number, ww = 3, wh = 4) {
  let out = '';
  const gx = w / cols, gy = h / rows;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) out += rect(x + gx * k + (gx - ww) / 2, y + gy * r + (gy - wh) / 2, ww, wh, c);
  return out;
}

export type Roof = 'gable' | 'flat' | 'tile' | 'mansard' | 'step' | 'bell' | 'curve' | 'dome' | 'none';
export interface BOpts { roof?: Roof; rc?: string; win?: string; cols?: number; rows?: number; door?: string; trim?: string }

/** A building standing on `base`: body, a darker side, windows and a roof. */
export function bld(x: number, base: number, w: number, h: number, c: string, o: BOpts = {}) {
  const y = base - h;
  const rc = o.rc ?? sh(c, -0.35);
  let out = rect(x, y, w, h, c) + rect(x + w * 0.78, y, w * 0.22, h, sh(c, -0.12));
  const rf = o.roof ?? 'flat';
  if (rf === 'gable') out += poly([[x - 1.5, y], [x + w / 2, y - Math.min(w * 0.55, 16)], [x + w + 1.5, y]], rc);
  else if (rf === 'tile') out += poly([[x - 2, y], [x + w * 0.2, y - 6], [x + w * 0.8, y - 6], [x + w + 2, y]], rc);
  else if (rf === 'mansard') {
    out += poly([[x - 1, y], [x + 3, y - 9], [x + w - 3, y - 9], [x + w + 1, y]], rc);
    for (let k = 0; k < Math.floor(w / 9); k++) out += rect(x + 4 + k * 9, y - 7, 3, 4, sh(rc, 0.35));
  } else if (rf === 'step') {
    const s = w / 5;
    out += poly([[x, y], [x, y - 4], [x + s, y - 4], [x + s, y - 8], [x + 2 * s, y - 8], [x + 2 * s, y - 12], [x + 3 * s, y - 12], [x + 3 * s, y - 8], [x + 4 * s, y - 8], [x + 4 * s, y - 4], [x + w, y - 4], [x + w, y]], c);
  } else if (rf === 'bell') out += path(`M${f1(x)} ${f1(y)}c0 -6 ${f1(w * 0.2)} -6 ${f1(w * 0.25)} -10c0 -4 ${f1(w * 0.15)} -6 ${f1(w * 0.25)} -6s${f1(w * 0.25)} 2 ${f1(w * 0.25)} 6c${f1(w * 0.05)} 4 ${f1(w * 0.25)} 4 ${f1(w * 0.25)} 10z`, c);
  else if (rf === 'curve') out += path(`M${f1(x - 6)} ${f1(y + 1)}q${f1(6)} -2 ${f1(10)} -8h${f1(w - 8)}q4 6 ${f1(10)} 8z`, rc);
  else if (rf === 'dome') out += path(`M${f1(x + w * 0.1)} ${f1(y)}a${f1(w * 0.4)} ${f1(w * 0.4)} 0 0 1 ${f1(w * 0.8)} 0z`, rc);
  else if (rf === 'flat') out += rect(x - 1, y - 2, w + 2, 2.5, o.trim ?? sh(c, -0.25));
  if (o.win) out += windows(x + 2, y + 3, w - 4, h - 9, o.win, o.cols ?? Math.max(1, Math.round(w / 7)), o.rows ?? Math.max(1, Math.round(h / 9)));
  if (o.door) out += rect(x + w / 2 - 2.5, base - 7, 5, 7, o.door, 1);
  return out;
}

// ---------------------------------------------------------------- plants

export type Tree = 'round' | 'cypress' | 'palm' | 'pine' | 'cherry' | 'umbrella' | 'acacia' | 'maple' | 'orange' | 'jacaranda' | 'cactus' | 'willow' | 'olive';
export function tree(x: number, base: number, s: number, kind: Tree) {
  const trunk = '#6B4A2E';
  let inner = '';
  switch (kind) {
    case 'round': inner = rect(-1.5, -10, 3, 10, trunk) + circ(0, -16, 9, '#4E8B3E') + circ(-3, -19, 5, '#69A64F'); break;
    case 'cherry': inner = rect(-1.5, -10, 3, 10, trunk) + circ(-5, -15, 7, '#F4A7C0') + circ(5, -16, 7, '#F7B9CF') + circ(0, -21, 7, '#FAD0DE'); break;
    case 'maple': inner = rect(-1.5, -10, 3, 10, trunk) + circ(-5, -15, 7, '#D9542B') + circ(5, -16, 7, '#E8743A') + circ(0, -21, 7, '#F29A4A'); break;
    case 'jacaranda': inner = rect(-1.5, -10, 3, 10, trunk) + circ(-5, -15, 7, '#8E6CC8') + circ(5, -16, 7, '#A487D8') + circ(0, -21, 7, '#BBA4E4'); break;
    case 'orange': inner = rect(-1.5, -9, 3, 9, trunk) + circ(0, -15, 9, '#3F7D3A') + [[-4, -17], [3, -12], [4, -19], [-3, -11]].map(([a, b]) => circ(a, b, 1.6, '#F39A1E')).join(''); break;
    case 'olive': inner = path('M-1 0c0-5 -3-8 -1-12h2c2 4 0 7 1 12z', trunk) + ell(0, -16, 10, 6, '#8A9A5B') + ell(-3, -19, 6, 4, '#A3B36F'); break;
    case 'cypress': inner = rect(-1, -4, 2, 4, trunk) + path('M0 -34c5 8 6 20 4 30h-8c-2-10 -1-22 4-30z', '#2F5A3A'); break;
    case 'pine': inner = rect(-1.5, -6, 3, 6, trunk) + poly([[0, -34], [9, -16], [-9, -16]], '#2E5E45') + poly([[0, -24], [11, -6], [-11, -6]], '#2A5540'); break;
    case 'umbrella': inner = path('M-1 0c0-8 1-14 -2-20h3c2 6 1 12 2 20z', trunk) + ell(0, -22, 15, 5.5, '#3E6B3A') + ell(-4, -24, 9, 3.5, '#4F7F45'); break;
    case 'acacia': inner = path('M-1 0v-14l-6-5h2l5 3 5-4h2l-6 6v14z', trunk) + ell(0, -21, 16, 4.5, '#5C7A34'); break;
    case 'willow': inner = rect(-1.5, -12, 3, 12, trunk) + path('M-12 -2c0-14 4-22 12-22s12 8 12 22c-3-6 -4-10 -6-12c0 6 -1 9 -3 12c0-5 -1-8 -3-10c-1 3 -2 6 -4 9c0-5 -1-8 -2-10c-2 3 -4 6 -6 11z', '#7DA85A'); break;
    case 'cactus': inner = path('M-2 0v-22a2 2 0 0 1 4 0v22zM-2 -10h-5v-6a1.5 1.5 0 0 1 3 0v3h2zM2 -13h5v-7a1.5 1.5 0 0 0 -3 0v4h-2z', '#4E8A45'); break;
    case 'palm':
      inner = path('M-1 0c1-10 3-20 2-30h2c1 10 -1 20 -2 30z', '#8A6A44')
        + path('M1 -30c-6-4 -14-3 -18 3c6-3 12-3 18-3zM1 -30c6-5 14-4 17 2c-6-3 -11-3 -17-2zM1 -30c-3-6 -10-9 -15-7c6 1 11 4 15 7zM1 -30c3-7 10-9 15-6c-6 0 -11 3 -15 6zM1 -30c0-6 1-10 4-12c-1 4 -2 8 -4 12z', '#3E8A4C');
      break;
  }
  return g(inner, x, base, s);
}

export function flowers(x: number, base: number, n: number, colors: string[], step = 5, s = 1) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const px = x + i * step, h = 7 + ((i * 7) % 5);
    out += rect(px - 0.5, base - h, 1, h, '#4A7D3B');
    out += circ(px, base - h, 2.2 * s, colors[i % colors.length]);
  }
  return out;
}

export function tulips(x: number, base: number, n: number, c = '#D93A3A') {
  let out = '';
  for (let i = 0; i < n; i++) {
    const px = x + i * 6, h = 10 + ((i * 5) % 6);
    out += rect(px - 0.6, base - h, 1.2, h, '#3F7A3A') + path(`M${px - 2.5} ${base - h}c0 -4 1 -6 2.5 -6s2.5 2 2.5 6z`, i % 3 === 2 ? '#F2C230' : c);
    out += path(`M${px} ${base - 3}c-3 -2 -4 -4 -4 -6c2 1 3 3 4 6z`, '#4E8B3E');
  }
  return out;
}

/** A string of little flags (bunting) between two points. */
export function bunting(x1: number, y1: number, x2: number, y2: number, colors: string[], n = 9) {
  let out = stroke(`M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 8} ${x2} ${y2}`, '#3A3A3A', 0.8);
  for (let i = 1; i < n; i++) {
    const t = i / n, x = x1 + (x2 - x1) * t;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + 8) + t * t * y2;
    out += poly([[x - 3, y], [x + 3, y], [x, y + 6]], colors[i % colors.length]);
  }
  return out;
}

export function lanterns(xs: number[], y: number, c = '#D9342B') {
  return xs.map((x, i) => {
    const yy = y + (i % 2) * 4;
    return stroke(`M${x} ${yy - 8}v4`, '#3A3A3A', 0.8) + ell(x, yy, 3.6, 4.6, c) + rect(x - 2, yy - 5.2, 4, 1.4, '#3A2A1A') + rect(x - 2, yy + 3.8, 4, 1.4, '#3A2A1A') + rect(x - 0.5, yy + 5, 1, 3, '#F2C230');
  }).join('');
}

// ---------------------------------------------------------------- vehicles and boats (side view, facing right, standing on y = 0)

export function wheel(x: number, y: number, r: number) {
  return circ(x, y, r, '#23262D') + circ(x, y, r * 0.45, '#9AA1AD');
}

export function car(c: string, kind: 'taxi' | 'classic' | 'convertible' | 'jeep' = 'classic') {
  let out = '';
  if (kind === 'convertible') {
    out = path('M-22 -4c0-4 2-6 6-6h10l6-4h6l3 4h10c4 0 6 2 6 6v2h-47z', c) + rect(-5, -16, 1.5, 6, '#BFD8EA');
  } else if (kind === 'jeep') {
    out = rect(-20, -16, 36, 12, c, 2) + rect(-14, -24, 20, 9, sh(c, -0.1), 1) + rect(-12, -22, 7, 5, '#BFD8EA') + rect(-3, -22, 7, 5, '#BFD8EA') + rect(16, -12, 5, 6, sh(c, -0.2)) + rect(-23, -14, 4, 8, '#3A3A3A', 1);
  } else {
    out = path('M-22 -4c0-5 2-7 6-7l6-7h16l7 7h6c3 0 5 2 5 7v1h-46z', c) + path('M-8 -17h7v6h-12zM1 -17h5l5 6h-10z', '#BFD8EA');
    if (kind === 'taxi') out += rect(-4, -21, 8, 3, '#2B2B2B', 1) + path('M-22 -6h46v2h-46z', '#2B2B2B', ' opacity=".7"');
  }
  return out + wheel(-12, -3, 4) + wheel(13, -3, 4) + rect(20, -9, 3, 2, '#FFF3B0');
}

export function bus(c: string, decks: 1 | 2 = 1, win = '#CFE3F2') {
  const h = decks === 2 ? 34 : 20;
  let out = rect(-30, -h - 3, 60, h, c, 3) + rect(-30, -8, 60, 3, sh(c, -0.25));
  for (let d = 0; d < decks; d++) for (let k = 0; k < 6; k++) out += rect(-26 + k * 9, -h + 2 + d * 15, 7, 7, win, 1);
  return out + wheel(-18, -3, 4.5) + wheel(18, -3, 4.5);
}

export function tram(c: string, stripe = '#FFFFFF', len = 70) {
  let out = stroke(`M${-len / 2 + 10} -30l8 -6M${-len / 2 + 18} -36l-8 -6`, '#3A3A3A', 1) + rect(-len / 2, -28, len, 24, c, 5) + rect(-len / 2, -12, len, 3, stripe);
  for (let k = 0; k < Math.floor((len - 10) / 10); k++) out += rect(-len / 2 + 6 + k * 10, -24, 7, 8, '#CFE3F2', 1);
  return out + wheel(-len / 2 + 12, -3, 3.5) + wheel(len / 2 - 12, -3, 3.5);
}

export function boat(hull: string, cabin = '#F4F1E8', kind: 'ferry' | 'small' | 'sail' | 'dhow' | 'long' | 'steam' | 'gulet' | 'canal' = 'small') {
  switch (kind) {
    case 'ferry':
      return path('M-40 -10h82l-8 10h-66z', hull) + rect(-34, -12, 68, 2, '#E6E3DA')
        + rect(-30, -22, 58, 11, cabin) + rect(-24, -30, 42, 9, cabin) + windows(-28, -20, 54, 6, '#5C6F86', 9, 1, 3, 3) + windows(-22, -29, 38, 6, '#5C6F86', 6, 1, 3, 3)
        + rect(-2, -40, 7, 11, '#2B2B2B') + rect(-2, -36, 7, 2, '#E6E3DA');
    case 'steam':
      return path('M-36 -9h74l-7 9h-62z', hull) + rect(-28, -19, 52, 10, cabin) + windows(-26, -17, 48, 5, '#5C6F86', 8, 1, 3, 3) + rect(-4, -32, 7, 13, '#2B2B2B') + rect(-4, -30, 7, 3, '#D9A33A');
    case 'sail':
      return path('M-18 -5h38l-6 5h-26z', hull) + rect(0, -44, 1.4, 40, '#5A4630') + path('M2 -43c10 10 14 22 14 36h-14z', '#F4F1E8') + path('M-1 -38c-8 10 -13 20 -14 30h14z', sh('#F4F1E8', -0.08));
    case 'dhow':
      return path('M-26 -9h56l-10 9h-38zM-26 -9l-6 -5h6z', hull) + rect(-2, -46, 1.6, 38, '#5A4630') + path('M-22 -40q22 -6 40 2l-18 30z', '#EFE2C6');
    case 'gulet':
      return path('M-34 -9h70l-10 9h-54zM-34 -9l-6 -5h6z', hull) + rect(-22, -16, 40, 7, '#F4F1E8') + rect(-8, -50, 1.4, 34, '#5A4630') + rect(12, -42, 1.4, 26, '#5A4630') + path('M-6 -48q14 14 12 30h-12z', '#F4F1E8') + path('M14 -40q10 10 10 22h-10z', '#F4F1E8');
    case 'long':
      return path('M-30 -6q30 6 62 -2l-4 8h-54z', hull) + path('M30 -8l6 -6v4z', hull) + rect(-14, -10, 22, 4, cabin);
    case 'canal':
      return path('M-34 -7h70l-5 7h-60z', hull) + rect(-26, -15, 50, 8, cabin, 3) + windows(-24, -14, 46, 5, '#5C6F86', 7, 1, 3, 3) + rect(-34, -7, 70, 1.5, sh(hull, 0.3));
    default:
      return path('M-18 -6h38l-6 6h-26z', hull) + rect(-6, -13, 14, 7, cabin) + rect(-4, -11, 4, 3, '#5C6F86');
  }
}

export function bicycle(c = '#2B3442', rider = '') {
  return circ(-9, -6, 6, 'none', ` stroke="${c}" stroke-width="1.4"`) + circ(9, -6, 6, 'none', ` stroke="${c}" stroke-width="1.4"`) + stroke('M-9 -6l6 -9h10l2 9M-3 -15l-2 -3M7 -15l1 -3h3M3 -15l-6 9', c, 1.4) + rider;
}

export function person(c: string, skin = '#C98E64', hat = '') {
  return circ(0, -27, 3.2, skin) + path('M-4 -23h8l2 13h-12z', c) + rect(-3.5, -10, 2.6, 10, '#2B3442') + rect(0.9, -10, 2.6, 10, '#2B3442') + hat;
}
