// Sixfin Studio brand generator: builds SVGs (no font dependency) and renders PNGs with sharp.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const OUT = process.argv[2];
fs.mkdirSync(path.join(OUT, 'svg'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'png'), { recursive: true });

const C = {
  ink: '#14161F',
  ink2: '#1E2130',
  cream: '#F6F1E7',
  coral: '#FF5A4E',
  sun: '#FFC23D',
  lime: '#7BD66B',
  teal: '#1FB8C9',
  blue: '#4A6CFF',
  pink: '#FF5FA2',
};
const SIX = [C.coral, C.sun, C.lime, C.teal, C.blue, C.pink];

const f = (n) => +n.toFixed(2);

// ---------- The mark: six fins circling a centre ----------
// One fin in local coords: base on y=0 from x=0..w, tip up (-y) and swept back.
function finPath(w, h) {
  return [
    `M0,0`,
    `C${f(-w * 0.02)},${f(-h * 0.5)} ${f(w * 0.32)},${f(-h * 0.98)} ${f(w * 1.08)},${f(-h)}`,
    `C${f(w * 0.8)},${f(-h * 0.74)} ${f(w * 0.74)},${f(-h * 0.32)} ${f(w)},0`,
    `Z`,
  ].join(' ');
}

// colors: array of 6 fills (or a single string). Returns <g> centred at 0,0 fitting radius ~100.
function mark({ colors = SIX, hole = null } = {}) {
  const fills = typeof colors === 'string' ? Array(6).fill(colors) : colors;
  const a = 34; // apothem of inner hexagon where fin bases sit
  const side = (2 * a) / Math.sqrt(3);
  const w = side * 1.0;
  const h = 58;
  const d = finPath(w, h);
  let g = '';
  for (let k = 0; k < 6; k++) {
    const rot = k * 60;
    g += `<path d="${d}" fill="${fills[k]}" transform="rotate(${rot}) translate(${f(-side / 2)},${-a + 0.01})"/>`;
  }
  // inner hexagon
  const pts = [];
  for (let k = 0; k < 6; k++) {
    const ang = ((k * 60 - 90 - 30) * Math.PI) / 180;
    const R = side;
    pts.push(`${f(R * Math.cos(ang))},${f(R * Math.sin(ang))}`);
  }
  g += `<polygon points="${pts.join(' ')}" fill="${hole ? hole.hex : fills[0]}"/>`;
  if (hole && hole.eye) g += `<circle r="${f(a * 0.42)}" fill="${hole.eye}"/>`;
  return g;
}

// ---------- Monoline lettering (centrelines stroked) ----------
// Each glyph: (sw) => { w, d } in a 100-high box. Strokes inset by sw/2.
const G = {
  S: (sw) => {
    const i = sw / 2, W = 70, cx = W / 2;
    const rx = (W - 2 * i) / 2, ry = (100 - 2 * i) / 4;
    const ty = i + ry, by = 100 - i - ry;
    const pt = (cy, deg) => [cx + rx * Math.cos((deg * Math.PI) / 180), cy + ry * Math.sin((deg * Math.PI) / 180)];
    const s = pt(ty, -25), m = [cx, 50], e = pt(by, 155);
    return { w: W, d: `M${f(s[0])},${f(s[1])} A${f(rx)},${f(ry)} 0 1 0 ${f(m[0])},${f(m[1])} A${f(rx)},${f(ry)} 0 1 1 ${f(e[0])},${f(e[1])}` };
  },
  I: (sw) => ({ w: sw, d: `M${sw / 2},${sw / 2} V${100 - sw / 2}` }),
  X: (sw) => {
    const i = sw / 2, W = 78;
    return { w: W, d: `M${i},${i} L${W - i},${100 - i} M${W - i},${i} L${i},${100 - i}` };
  },
  F: (sw) => {
    const i = sw / 2, W = 60;
    return { w: W, d: `M${W - i},${i} H${i} V${100 - i} M${i},50 H${W - i - 8}` };
  },
  N: (sw) => {
    const i = sw / 2, W = 76;
    return { w: W, d: `M${i},${100 - i} V${i} L${W - i},${100 - i} V${i}` };
  },
  T: (sw) => {
    const i = sw / 2, W = 64;
    return { w: W, d: `M${i},${i} H${W - i} M${W / 2},${i} V${100 - i}` };
  },
  U: (sw) => {
    const i = sw / 2, W = 70, r = (W - 2 * i) / 2;
    return { w: W, d: `M${i},${i} V${100 - i - r} A${r},${r} 0 0 0 ${W - i},${100 - i - r} V${i}` };
  },
  D: (sw) => {
    const i = sw / 2, r = (100 - 2 * i) / 2, W = 2 * i + r + 18;
    return { w: W, d: `M${i},${i} H${W - i - r} A${r},${r} 0 0 1 ${W - i - r},${100 - i} H${i} Z` };
  },
  O: (sw) => {
    const i = sw / 2, W = 92, rx = (W - 2 * i) / 2, ry = (100 - 2 * i) / 2;
    return { w: W, d: `M${i},50 A${f(rx)},${f(ry)} 0 1 0 ${W - i},50 A${f(rx)},${f(ry)} 0 1 0 ${i},50 Z` };
  },
};

// Returns { g, w } for a word at cap height 100 (scale it with a transform).
function word(text, sw, gap, color) {
  let x = 0, g = '';
  for (const ch of text) {
    const gl = G[ch](sw);
    g += `<path d="${gl.d}" transform="translate(${f(x)},0)"/>`;
    x += gl.w + gap;
  }
  const w = x - gap;
  return {
    w,
    g: `<g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${g}</g>`,
  };
}

// Lockups --------------------------------------------------------------
// Horizontal: mark left, SIXFIN over STUDIO. Returns {g,w,h} at nominal scale.
function lockupH({ fg, markColors, hole, studio }) {
  const m = 100; // mark radius
  const big = word('SIXFIN', 21, 15, fg);
  const small = word('STUDIO', 9, 34, studio || fg);
  const bigS = 1.0, smallS = 0.36;
  const textX = 2 * m + 46;
  const textW = Math.max(big.w * bigS, small.w * smallS);
  const g = `
    <g transform="translate(${m},${m})">${mark({ colors: markColors, hole })}</g>
    <g transform="translate(${textX},${m - 72})">${big.g}</g>
    <g transform="translate(${textX + 2},${m + 46}) scale(${smallS})">${small.g}</g>`;
  // stretch STUDIO tracking to match SIXFIN width
  return { g, w: textX + textW, h: 2 * m, bigW: big.w, smallW: small.w * smallS };
}

function lockupV({ fg, markColors, hole, studio }) {
  const big = word('SIXFIN', 21, 15, fg);
  const small = word('STUDIO', 9, 0, studio || fg);
  // compute tracking for STUDIO so it spans SIXFIN width
  const smallS = 0.36;
  const letters = 'STUDIO'.split('').map((c) => G[c](9).w);
  const sumW = letters.reduce((a, b) => a + b, 0);
  const gap = (big.w / smallS - sumW) / 5;
  const st = word('STUDIO', 9, gap, studio || fg);
  const W = big.w;
  const g = `
    <g transform="translate(${W / 2},100)">${mark({ colors: markColors, hole })}</g>
    <g transform="translate(0,250)">${big.g}</g>
    <g transform="translate(0,378) scale(${smallS})">${st.g}</g>`;
  return { g, w: W, h: 414 };
}

// SVG wrappers ---------------------------------------------------------
const svg = (w, h, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''}${body}</svg>`;

function place(content, cw, ch, W, H, fitW, fitH, dy = 0) {
  const s = Math.min(fitW / cw, fitH / ch);
  const x = (W - cw * s) / 2, y = (H - ch * s) / 2 + dy;
  return `<g transform="translate(${f(x)},${f(y)}) scale(${f(s)})">${content}</g>`;
}

const files = {};
const add = (name, w, h, body, bg) => (files[name] = { w, h, svg: svg(w, h, body, bg) });

const holeDark = { hex: C.ink, eye: C.cream };
const holeLight = { hex: C.cream, eye: C.ink };

// Mark alone
add('mark-color', 240, 240, `<g transform="translate(120,120)">${mark({ hole: holeDark })}</g>`);
add('mark-color-light', 240, 240, `<g transform="translate(120,120)">${mark({ hole: holeLight })}</g>`);
add('mark-white', 240, 240, `<g transform="translate(120,120)">${mark({ colors: C.cream, hole: { hex: C.ink } })}</g>`);
add('mark-ink', 240, 240, `<g transform="translate(120,120)">${mark({ colors: C.ink, hole: { hex: C.cream } })}</g>`);

// Lockups (transparent)
const LHd = lockupH({ fg: C.cream, hole: holeDark, studio: C.sun });
const LHl = lockupH({ fg: C.ink, hole: holeLight, studio: C.coral });
add('logo-horizontal-dark', Math.ceil(LHd.w) + 20, 220, `<g transform="translate(10,10)">${LHd.g}</g>`);
add('logo-horizontal-light', Math.ceil(LHl.w) + 20, 220, `<g transform="translate(10,10)">${LHl.g}</g>`);
const LVd = lockupV({ fg: C.cream, hole: holeDark, studio: C.sun });
const LVl = lockupV({ fg: C.ink, hole: holeLight, studio: C.coral });
add('logo-stacked-dark', Math.ceil(LVd.w) + 40, LVd.h + 40, `<g transform="translate(20,20)">${LVd.g}</g>`);
add('logo-stacked-light', Math.ceil(LVl.w) + 40, LVl.h + 40, `<g transform="translate(20,20)">${LVl.g}</g>`);

// Social: profile pictures (safe for circle crop: content inside ~62% diameter)
const bgDark = `<defs><radialGradient id="g" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="${C.ink2}"/><stop offset="1" stop-color="${C.ink}"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>`;
add('social-avatar-dark-1080', 1080, 1080, bgDark + `<g transform="translate(540,540) scale(4.25)">${mark({ hole: holeDark })}</g>`);
add('social-avatar-light-1080', 1080, 1080, `<g transform="translate(540,540) scale(4.25)">${mark({ hole: holeLight })}</g>`, C.cream);
add('social-avatar-coral-1080', 1080, 1080, `<g transform="translate(540,540) scale(4.25)">${mark({ colors: C.cream, hole: { hex: C.coral, eye: C.ink } })}</g>`, C.coral);
add('social-avatar-stacked-dark-1080', 1080, 1080, bgDark + place(LVd.g, LVd.w, LVd.h, 1080, 1080, 560, 560, 6));

// Banners
function banner(name, W, H, tagline) {
  const L = LHd;
  const scale = (H * 0.42) / 200;
  const lw = L.w * scale;
  const x = (W - lw) / 2;
  const y = (H - 200 * scale) / 2 - (tagline ? H * 0.04 : 0);
  // Decorative: big faint fin wheel bleeding off the right edge
  const deco = `<g transform="translate(${W - H * 0.18},${H * 0.62}) scale(${(H * 0.9) / 100}) rotate(12)" opacity="0.07">${mark({ colors: C.cream, hole: { hex: C.cream } })}</g>
  <g transform="translate(${H * 0.12},${H * 0.05}) scale(${(H * 0.4) / 100}) rotate(-20)" opacity="0.05">${mark({ colors: C.cream, hole: { hex: C.cream } })}</g>`;
  const dots = SIX.map((c, k) => `<circle cx="${f(W / 2 - 50 + k * 20)}" cy="${f(H * 0.86)}" r="5" fill="${c}"/>`).join('');
  add(name, W, H, bgDark + deco + `<g transform="translate(${f(x)},${f(y)}) scale(${f(scale)})">${L.g}</g>` + (tagline ? dots : ''));
}
banner('social-banner-x-1500x500', 1500, 500, true);
banner('social-banner-youtube-2560x1440', 2560, 1440, false); // safe area centre 1546x423 handled by scale below
banner('social-banner-linkedin-1584x396', 1584, 396, true);
banner('social-banner-facebook-1640x624', 1640, 624, true);

// YouTube: logo must sit in the 1546x423 centre safe area
{
  const W = 2560, H = 1440, L = LHd;
  const s = (423 * 0.6) / 200;
  const body = bgDark +
    `<g transform="translate(${W - 520},${H * 0.6}) scale(9) rotate(12)" opacity="0.06">${mark({ colors: C.cream, hole: { hex: C.cream } })}</g>` +
    `<g transform="translate(${f((W - L.w * s) / 2)},${f((H - 200 * s) / 2)}) scale(${f(s)})">${L.g}</g>`;
  add('social-banner-youtube-2560x1440', W, H, body);
}

// Instagram post: "a Sixfin Studio game" announcement frame (game art goes in the top area)
{
  const W = 1080, H = 1350, L = LHd;
  const s = 0.95;
  const body = bgDark +
    `<rect x="60" y="60" width="960" height="960" rx="48" fill="${C.ink2}" stroke="${C.cream}" stroke-opacity="0.12" stroke-width="3" stroke-dasharray="14 14"/>` +
    `<g transform="translate(${f((W - L.w * s) / 2)},${1080 + 20}) scale(${s})">${L.g}</g>`;
  add('social-post-template-1080x1350', W, H, body);
}

// Write SVG + PNG
(async () => {
  for (const [name, { w, h, svg: s }] of Object.entries(files)) {
    fs.writeFileSync(path.join(OUT, 'svg', name + '.svg'), s);
    const density = Math.max(72, Math.min(600, 72 * (name.startsWith('social') ? 1 : 1024 / Math.max(w, h))));
    await sharp(Buffer.from(s), { density }).png().toFile(path.join(OUT, 'png', name + '.png'));
  }
  // sheet for review
  console.log(Object.keys(files).join('\n'));
})();
