// @ts-nocheck
// Designer's v3 art code, imported unchanged by scripts/v3-import.mjs from kaynak/kit.js. Do not edit by hand:
// change the source and import it again.
// Drawing kit for the new theme wallpapers, in game units (the stage is 780 wide).
export const NT_KIT = (Z, ART, hex, pal, pre = '') => {
  const D = [];
  let n = 0;
  const uid = (p) => `${pre}${p}${++n}`;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const K = {
    defs: () => D.join(''),
    reseed: (v) => (seed = v),
    rnd,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    /** Vertical gradient over the whole screen. stops: [[offset, colour, opacity?], ...] */
    bg(stops, angle = 'v') {
      const id = uid('bg');
      const [x2, y2] = angle === 'v' ? [0, 1] : [1, 1];
      D.push(`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`);
      return `<rect x="${Z.L}" y="${Z.T}" width="${Z.W}" height="${Z.H}" fill="url(#${id})"/>`;
    },
    lin(stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
      const id = uid('lg');
      D.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`);
      return `url(#${id})`;
    },
    /** Soft light. */
    glow(x, y, r, c, a = 0.5) {
      const id = uid('gl');
      D.push(`<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`);
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
    },
    /** A repeating texture over the whole screen (the quiet middle). body is drawn in a size × size tile. */
    tile(body, size, op = 0.08, rot = 0) {
      const id = uid('pt');
      D.push(`<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})">${body}</pattern>`);
      return `<rect x="${Z.L}" y="${Z.T}" width="${Z.W}" height="${Z.H}" fill="url(#${id})" opacity="${op}"/>`;
    },
    /** An existing game artwork tile (d2-tile-*) as the texture. */
    artTile(key, scale, op) {
      const a = ART[key];
      return K.tile(`<image href="${a.url}" width="${a.w * scale}" height="${a.h * scale}"/>`, a.w * scale, op);
    },
    /** An existing game artwork. x, y = top-left; flip mirrors it. */
    art(key, x, y, w, op = 1, flip = false, rot = 0) {
      const a = ART[key];
      const h = (w * a.h) / a.w;
      const t = `${flip ? `translate(${x + w} ${y}) scale(-1 1)` : `translate(${x} ${y})`}${rot ? ` rotate(${rot} ${w / 2} ${h / 2})` : ''}`;
      return `<image href="${a.url}" width="${w}" height="${h}" transform="${t}" opacity="${op}"/>`;
    },
    artH: (key, w) => (w * ART[key].h) / ART[key].w,
    /** Draw body at the left edge and its mirror image at the right edge. body(xEdge, dir) gets dir = 1 (left) or -1 (right). */
    pair(fn) {
      return `<g>${fn(Z.L, 1)}</g><g transform="translate(${Z.L + Z.R} 0) scale(-1 1)">${fn(Z.L, 1)}</g>`;
    },
    /** Twinkling stars kept to the margins: above the road and in the bottom zone and gutters. */
    stars(count, c = '#fff', rmax = 3, op = 0.8, where = 'all') {
      let out = '';
      for (let i = 0; i < count; i++) {
        const x = Z.L + rnd() * Z.W;
        const y = Z.T + rnd() * Z.H;
        const inBoard = x > Z.g.x + 10 && x < Z.g.x + Z.g.w - 10 && y > Z.g.y + 10 && y < Z.g.y + Z.g.h - 10;
        if (where === 'margins' && inBoard) continue;
        const r = 0.8 + rnd() * rmax;
        out += rnd() > 0.82
          ? `<path d="M${x} ${y - r * 2.4} L${x + r * 0.5} ${y} L${x} ${y + r * 2.4} L${x - r * 0.5} ${y} Z M${x - r * 2.4} ${y} L${x} ${y - r * 0.5} L${x + r * 2.4} ${y} L${x} ${y + r * 0.5} Z" fill="${c}" opacity="${op}"/>`
          : `<circle cx="${x}" cy="${y}" r="${r * 0.6}" fill="${c}" opacity="${op * (0.4 + rnd() * 0.6)}"/>`;
      }
      return out;
    },
    /** A gaussian blur filter, cached by strength. */
    blur(std) {
      K._bl = K._bl || {};
      if (!K._bl[std]) { const id = uid('bl'); D.push(`<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${std}"/></filter>`); K._bl[std] = id; }
      return K._bl[std];
    },
    /** Fine film grain over everything (material, not pattern). */
    grain(op = 0.06) {
      const id = uid('gr');
      D.push(`<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/></filter>`);
      return `<rect x="${Z.L}" y="${Z.T}" width="${Z.W}" height="${Z.H}" filter="url(#${id})" opacity="${op}" style="mix-blend-mode:overlay"/>`;
    },
    radial(stops, cx = 0.5, cy = 0.5, r = 0.5) {
      const id = uid('rg');
      D.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`);
      return `url(#${id})`;
    },
    /** SMIL helpers: slow loops (the game would use tweens). */
    sway: (cx, cy, deg, dur, begin = 0) => `<animateTransform attributeName="transform" type="rotate" values="${-deg} ${cx} ${cy};${deg} ${cx} ${cy};${-deg} ${cx} ${cy}" dur="${dur}s" begin="${-begin}s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/>`,
    drift: (dx, dy, dur, begin = 0) => `<animateTransform attributeName="transform" type="translate" values="0 0;${dx} ${dy};0 0" dur="${dur}s" begin="${-begin}s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/>`,
    twinkle: (a0, a1, dur, begin = 0) => `<animate attributeName="opacity" values="${a0};${a1};${a0}" dur="${dur}s" begin="${-begin}s" repeatCount="indefinite"/>`,
    fall: (dx, dy, dur, begin = 0) => `<animateTransform attributeName="transform" type="translate" from="0 0" to="${dx} ${dy}" dur="${dur}s" begin="${-begin}s" repeatCount="indefinite"/>`,
    // Heights of the margins (game units).
    bottomTop: () => Z.g.y + Z.g.h,
    /** Height an ornament anchored at the bottom edge may use: the room below the board, never less than min. */
    bh: (min, max, k = 1) => K.clamp((Z.B - (Z.g.y + Z.g.h)) * k, min, max),
  };
  return K;
};
