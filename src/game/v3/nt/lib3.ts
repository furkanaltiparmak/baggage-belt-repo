// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/lib3.js. Do not edit by hand:
// change the source and import it again.
// shared helpers for v3 themes (taken from v2)
export const NT3_LIB = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // deterministic noise
  const R = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
  /** Mirror a drawing made for the left side onto the right side. */
  /** Height allowed for something standing on base between x0 and x1: under the board it stops below the board. */
  const limH = (Z, x0, x1, base, h) => (x1 > Z.g.x + 6 && x0 < Z.g.x + Z.g.w - 6 ? Math.min(h, Math.max(0, base - Z.gb - 8)) : h);
  const mirror = (Z, fn) => `<g>${fn(true)}</g><g transform="translate(${Z.L + Z.R} 0) scale(-1 1)">${fn(false)}</g>`;

  // ------------------------------------------------------------------ shared pieces
  /** A snow-laden spruce: tiers with drooping tips, snow on each tier's upper half, lit side, rim light. */
  function snowPine(K, cx, base, h, w, P, seed = 1, litRight = true) {
    const r = R(seed);
    const n = Math.max(4, Math.round(h / 34));
    let o = `<rect x="${cx - w * 0.05}" y="${base - h * 0.12}" width="${w * 0.1}" height="${h * 0.13}" fill="${P.trunk}"/>`;
    const snowG = K.lin([[0, '#ffffff'], [0.6, '#eef5fd'], [1, P.snowShade]]);
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n;
      const yT = base - h + (i * h * 0.82) / n;
      const yB = yT + h * (0.2 + 0.1 * t);
      const hw = (w / 2) * (0.22 + 0.78 * t);
      const droop = h * 0.035;
      // body
      const bottom = [];
      const k = 3 + Math.round(t * 2);
      for (let j = 0; j <= k; j++) { const u = j / k, x = cx - hw + 2 * hw * u, dy = Math.sin(u * Math.PI * k) * droop * 0.5 + (j % 2 ? -droop * 0.6 : 0); bottom.push([x, yB + dy]); }
      let d = `M${cx} ${yT} Q${cx - hw * 0.45} ${yB - (yB - yT) * 0.45} ${cx - hw} ${yB + droop}`;
      bottom.forEach(([x, yy]) => (d += ` L${x.toFixed(1)} ${yy.toFixed(1)}`));
      d += ` L${cx + hw} ${yB + droop} Q${cx + hw * 0.45} ${yB - (yB - yT) * 0.45} ${cx} ${yT} Z`;
      o += `<path d="${d}" fill="${P.dark}"/>`;
      // lit half
      const side = litRight ? 1 : -1;
      o += `<path d="M${cx} ${yT} Q${cx + side * hw * 0.45} ${yB - (yB - yT) * 0.45} ${cx + side * hw} ${yB + droop} L${cx + side * hw * 0.2} ${yB + droop * 0.4} Z" fill="${P.mid}"/>`;
      // snow on the upper part, with a soft wavy lower edge
      const sy = yT + (yB - yT) * (0.5 + r() * 0.12);
      const sw = hw * 0.78;
      let sd = `M${cx} ${yT - 1} Q${cx - hw * 0.4} ${sy - (sy - yT) * 0.5} ${cx - sw - 3} ${sy + 2}`;
      const m = 4;
      for (let j = 1; j <= m; j++) { const u = j / m, x = cx - sw + 2 * sw * u; sd += ` Q${x - sw / m} ${sy + 5 + r() * 4} ${x} ${sy + (j % 2 ? -1 : 2)}`; }
      sd += ` L${cx + sw + 3} ${sy + 2} Q${cx + hw * 0.4} ${sy - (sy - yT) * 0.5} ${cx} ${yT - 1} Z`;
      o += `<path d="${sd}" fill="${snowG}"/>`;
      // rim light on the lit edge
      o += `<path d="M${cx + side * 1.5} ${yT + 1} Q${cx + side * hw * 0.45} ${yB - (yB - yT) * 0.45} ${cx + side * hw} ${yB + droop}" stroke="${P.rim}" stroke-width="1.2" fill="none" opacity=".75"/>`;
    }
    o += `<path d="M${cx} ${base - h - 3} l2.2 6 l-4.4 0 Z" fill="#fff"/>`;
    return o;
  }
  /** Fit a tree's width so that, above the board's bottom edge, it never reaches under the board. */
  function fitW(Z, cx, base, h, w, left = true) {
    const hb = base - Z.gb; // height from the base up to the board's bottom
    if (h <= hb) return w;
    const room = left ? Z.g.x - 8 - cx : cx - (Z.g.x + Z.g.w + 8);
    const hwAt = (w / 2) * (1 - Math.max(0, hb) / h);
    return hwAt <= room ? w : Math.max(10, (room / Math.max(0.05, 1 - Math.max(0, hb) / h)) * 2);
  }
  /** Branching frost in a screen corner. */
  function frost(x, y, sx, sy, size, c, op) {
    const r = R(17);
    let o = '';
    const br = (x0, y0, a, len, d) => {
      const x1 = x0 + Math.cos(a) * len * sx, y1 = y0 + Math.sin(a) * len * sy;
      o += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${c}" stroke-width="${0.5 + d * 0.45}" stroke-linecap="round"/>`;
      if (d > 0) for (let k = 0; k < 3; k++) br(x0 + (x1 - x0) * (0.35 + k * 0.25), y0 + (y1 - y0) * (0.35 + k * 0.25), a + (k % 2 ? 0.7 : -0.7), len * 0.45, d - 1);
    };
    for (let i = 0; i < 6; i++) br(x, y, 0.1 + i * 0.26, size * (0.6 + r() * 0.4), 2);
    return `<g opacity="${op}">${o}</g>`;
  }
  const flakeSym = (x, y, s, c, op = 1, sw = 1.1) => `<g transform="translate(${x} ${y})" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" opacity="${op}">${[0, 60, 120].map((a) => `<g transform="rotate(${a})"><path d="M0 ${-s} V${s}"/><path d="M0 ${-s * 0.6} l${-s * 0.28} ${-s * 0.28} M0 ${-s * 0.6} l${s * 0.28} ${-s * 0.28} M0 ${s * 0.6} l${-s * 0.28} ${s * 0.28} M0 ${s * 0.6} l${s * 0.28} ${s * 0.28}"/></g>`).join('')}</g>`;
  const glint = (x, y, s, c = '#fff', op = 0.9) => `<path d="M${x} ${y - s} Q${x + s * 0.12} ${y - s * 0.12} ${x + s} ${y} Q${x + s * 0.12} ${y + s * 0.12} ${x} ${y + s} Q${x - s * 0.12} ${y + s * 0.12} ${x - s} ${y} Q${x - s * 0.12} ${y - s * 0.12} ${x} ${y - s} Z" fill="${c}" opacity="${op}"/>`;

  const f1 = (v) => Math.round(v * 10) / 10;
  /** Grid lines that read on any background: a dark under-stroke and a light top stroke. */
  function gridCells(C, o) {
    const { cs, ins } = C, r = o.r ?? cs * 0.14;
    let s = '';
    for (const p of C.cells) {
      const x = p.x - cs / 2 + ins, y = p.y - cs / 2 + ins, w = cs - ins * 2;
      if (o.cellFill) s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(w)}" rx="${f1(r)}" fill="${o.cellFill}"/>`;
      if (o.dark) s += `<rect x="${f1(x + (o.dx || 0))}" y="${f1(y + (o.dy || 0))}" width="${f1(w)}" height="${f1(w)}" rx="${f1(r)}" fill="none" stroke="${o.dark}" stroke-opacity="${o.darkA ?? 0.4}" stroke-width="${o.darkW ?? 2.6}"/>`;
      s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(w)}" rx="${f1(r)}" fill="none" stroke="${o.light}" stroke-opacity="${o.lightA ?? 0.7}" stroke-width="${o.lightW ?? 1.2}"/>`;
      if (o.extra) s += o.extra(x, y, w, r, p);
    }
    return s;
  }

  /** Frame band coordinates: out = how far it starts outside the board box, b = its width. */
  const band = (Z, out, b) => ({ x0: Z.g.x - out, y0: Z.g.y - out, w: Z.g.w + out * 2, h: Z.g.h + out * 2, b });
  /** Stars in the sky, kept off the board. */
  function skyStars(K, Z, n, seed, yMax, col = '#fff', tw = 7) {
    const r = R(seed); let o = '';
    for (let i = 0; i < n; i++) {
      const x = Z.L + r() * Z.W, y = Z.T + r() * (yMax - Z.T);
      o += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.5 + r() * 1.2)}" fill="${col}" opacity="${(0.25 + r() * 0.55).toFixed(2)}">${i % tw === 0 ? K.twinkle(0.2, 0.9, 3 + r() * 3, r() * 4) : ''}</circle>`;
    }
    return o;
  }
  /** Is a point outside the board (with a margin)? */
  const off = (Z, x, y, m = 6) => x < Z.g.x - m || x > Z.g.x + Z.g.w + m || y < Z.g.y - m || y > Z.gb + m;
  /** Lit windows grid on a facade. */
  function windows(r, x, y, w, h, cw, ch, gx, gy, col, p = 0.55) {
    let o = '';
    for (let yy = y; yy + ch <= y + h; yy += ch + gy) for (let xx = x; xx + cw <= x + w; xx += cw + gx) if (r() < p) o += `<rect x="${f1(xx)}" y="${f1(yy)}" width="${cw}" height="${ch}" fill="${col}" opacity="${(0.55 + r() * 0.45).toFixed(2)}"/>`;
    return o;
  }
  // wide screens: the two bands outside the focus frame, and a helper that places a piece a given distance OUT
  // from the focus edge (never further than the band allows, so key pieces stay near the board)
  function bands(Z, F) {
    const wl = Math.max(0, F.L - Z.L), wr = Math.max(0, Z.R - F.R);
    const at = (side, k) => (side < 0 ? F.L - Math.min(k, Math.max(30, (wl - 70) / 1.5)) : F.R + Math.min(k, Math.max(30, (wr - 70) / 1.5)));
    // mid-layer pieces are drawn at 1.5× around the focus edge at ground level, so they match the focus scene's scale
    const k = 1.5, big = (side, svg) => { const ex = side < 0 ? F.L : F.R, gy = Z.ground; return svg ? `<g transform="translate(${ex} ${gy}) scale(${k}) translate(${-ex} ${-gy})">${svg}</g>` : ''; };
    return { wl, wr, at, big, has: (side) => (side < 0 ? wl : wr) > 90 };
  }
  return { bands, clamp, R, limH, mirror, snowPine, fitW, frost, flakeSym, glint, f1, gridCells, band, skyStars, off, windows };
})();
