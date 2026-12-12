// Artwork for the apron themes, as SVG, loaded into Phaser textures in the scene's preload.
// Kept as code so it ships with the game and needs no downloads.

const svg = (w: number, h: number, body: string) =>
  `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)))}`;

/** A six-armed snowflake. */
const flake = svg(32, 32, `<g stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none">${[0, 60, 120].map((a) => `<g transform="rotate(${a} 16 16)"><path d="M16 3v26"/><path d="M16 8l-4-4M16 8l4-4M16 24l-4 4M16 24l4 4"/></g>`).join('')}</g><circle cx="16" cy="16" r="2.6" fill="#fff"/>`);

/** A soft snow drift, tileable left to right (both ends at the same height). */
const drift = svg(240, 44, `<defs><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#e3eef9"/><stop offset="1" stop-color="#bcd3ea"/></linearGradient></defs>
<path d="M0 22 C20 10 40 8 60 16 C78 23 92 6 118 8 C142 10 152 24 176 20 C200 16 214 8 240 22 L240 44 L0 44 Z" fill="url(#d)"/>
<path d="M0 22 C20 10 40 8 60 16 C78 23 92 6 118 8 C142 10 152 24 176 20 C200 16 214 8 240 22" fill="none" stroke="#ffffff" stroke-width="3" opacity=".9"/>
<g fill="#cfe1f2" opacity=".7"><ellipse cx="46" cy="30" rx="16" ry="3"/><ellipse cx="150" cy="32" rx="20" ry="3"/><ellipse cx="210" cy="30" rx="10" ry="2.5"/></g>`);

/** Snow cap with drips for the belt covers (84 × 40). */
const hoodCap = svg(96, 44, `<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d6e6f6"/></linearGradient></defs>
<path d="M4 26 C4 12 18 6 30 10 C38 2 58 2 66 10 C78 6 92 12 92 26 C92 30 86 30 84 30 L82 38 C81 42 77 42 76 38 L74 30 L52 30 L50 34 C49 37 46 37 45 34 L43 30 L22 30 L20 40 C19 44 15 44 14 40 L12 30 C8 30 4 30 4 26 Z" fill="url(#c)"/>
<path d="M10 18 C18 12 26 12 32 14" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`);

/** A row of icicles (tileable). */
const icicles = svg(120, 26, `<defs><linearGradient id="i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#bfe3ff" stop-opacity=".55"/></linearGradient></defs>
<path d="M0 0 H120 V4 L114 4 L110 20 L106 4 L92 4 L89 12 L86 4 L70 4 L66 24 L62 4 L46 4 L43 14 L40 4 L24 4 L20 18 L16 4 L4 4 L2 9 L0 4 Z" fill="url(#i)"/>`);

/** A palm frond: a curved midrib with leaflets, light to dark green (180 × 80, base on the left). */
const frond = (dark: string, light: string) => svg(190, 90, `<defs><linearGradient id="f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${dark}"/><stop offset="1" stop-color="${light}"/></linearGradient></defs>
${Array.from({ length: 13 }, (_, i) => {
  const t = 14 + i * 13, y = 45 - Math.sin((t / 190) * Math.PI) * 14, len = 30 * Math.sin(((t + 10) / 200) * Math.PI) + 6;
  return `<path d="M${t} ${y} Q${t + 10} ${y - len * 0.6} ${t + 18} ${y - len}" stroke="url(#f)" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M${t} ${y} Q${t + 10} ${y + len * 0.6} ${t + 18} ${y + len}" stroke="url(#f)" stroke-width="7" stroke-linecap="round" fill="none"/>`;
}).join('')}
<path d="M4 46 Q95 22 186 44" stroke="#0f4a34" stroke-width="4" fill="none" stroke-linecap="round"/>`);

/** A hibiscus flower. */
const hibiscus = (petal: string) => svg(40, 40, `${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="20" cy="10" rx="8" ry="10" fill="${petal}" transform="rotate(${a} 20 20)"/>`).join('')}
<circle cx="20" cy="20" r="5" fill="#7a1f3d"/><path d="M20 20 L29 9" stroke="#f4d35e" stroke-width="2"/><circle cx="29" cy="9" r="2.4" fill="#f4d35e"/>`);

/** Gentle sea waves (tileable). */
const waves = svg(160, 34, `<path d="M0 14 Q20 2 40 14 T80 14 T120 14 T160 14 V34 H0 Z" fill="#2fd4b0" opacity=".35"/><path d="M0 22 Q20 10 40 22 T80 22 T120 22 T160 22 V34 H0 Z" fill="#1fa58a" opacity=".55"/>
<path d="M0 14 Q20 2 40 14 T80 14 T120 14 T160 14" stroke="#c9fff2" stroke-width="2" fill="none" opacity=".8"/>`);

/** A soft pink cloud. */
const cloud = svg(180, 70, `<g fill="#ffd0c2" opacity=".55"><ellipse cx="60" cy="44" rx="48" ry="20"/><ellipse cx="96" cy="32" rx="40" ry="24"/><ellipse cx="132" cy="46" rx="38" ry="18"/></g><g fill="#fff3ea" opacity=".45"><ellipse cx="92" cy="26" rx="26" ry="12"/></g>`);

/** Distant hills and a control tower against the sunrise (780 × 150). */
const skyline = svg(780, 150, `<path d="M0 90 C120 60 220 80 320 70 C440 58 540 86 640 66 C700 56 750 62 780 70 V150 H0 Z" fill="#5a2f45" opacity=".75"/>
<path d="M0 118 C140 96 260 112 380 104 C500 96 620 116 780 100 V150 H0 Z" fill="#3a1d2f"/>
<g fill="#2a1424"><rect x="600" y="40" width="14" height="70"/><path d="M588 40 h38 l-6 -16 h-26 Z"/><rect x="596" y="18" width="22" height="8" rx="2"/><rect x="605" y="6" width="4" height="12"/></g>
<g fill="#ffcf7a"><rect x="594" y="27" width="5" height="4"/><rect x="603" y="27" width="5" height="4"/><rect x="612" y="27" width="5" height="4"/></g>`);

/** A Christmas light bulb, white (tinted in the scene). */
const bulb = svg(16, 24, `<rect x="5" y="0" width="6" height="6" rx="1.5" fill="#3a4a3e"/><path d="M8 5 C2 9 2 18 8 23 C14 18 14 9 8 5 Z" fill="#fff"/><ellipse cx="6" cy="12" rx="1.6" ry="3" fill="#fff" opacity=".7"/>`);

/** A pine garland with baubles (tileable). */
const garland = svg(200, 40, `${Array.from({ length: 26 }, (_, i) => {
  const x = i * 8, y = 14 + Math.sin((i / 26) * Math.PI * 2) * 4;
  return `<path d="M${x} ${y} l7 -6 M${x} ${y} l7 6 M${x} ${y} l9 0" stroke="${i % 2 ? '#2f7d4f' : '#1f5c39'}" stroke-width="3.2" stroke-linecap="round"/>`;
}).join('')}
<circle cx="40" cy="28" r="6" fill="#e5533c"/><circle cx="38" cy="26" r="1.8" fill="#fff" opacity=".7"/>
<circle cx="110" cy="27" r="6" fill="#ffc72c"/><circle cx="108" cy="25" r="1.8" fill="#fff" opacity=".7"/>
<circle cx="170" cy="28" r="6" fill="#3d8bf2"/><circle cx="168" cy="26" r="1.8" fill="#fff" opacity=".7"/>`);

/** A wrapped gift. */
const gift = (box: string, ribbon: string) => svg(46, 46, `<rect x="4" y="16" width="38" height="28" rx="3" fill="${box}"/><rect x="2" y="11" width="42" height="9" rx="2" fill="${box}" opacity=".9"/>
<rect x="20" y="11" width="6" height="33" fill="${ribbon}"/><path d="M23 11 C14 2 8 8 14 11 Z M23 11 C32 2 38 8 32 11 Z" fill="${ribbon}"/>`);

/** A star for the top of things. */
const star = svg(40, 40, `<path d="M20 2 L25 15 L39 15 L28 24 L32 38 L20 30 L8 38 L12 24 L1 15 L15 15 Z" fill="#ffd34d" stroke="#fff3b0" stroke-width="2"/>`);

export const DECOR_ART: Record<string, { url: string; w: number; h: number }> = {
  'dc-flake': { url: flake, w: 32, h: 32 },
  'dc-drift': { url: drift, w: 240, h: 44 },
  'dc-hoodcap': { url: hoodCap, w: 96, h: 44 },
  'dc-icicles': { url: icicles, w: 120, h: 26 },
  'dc-frond': { url: frond('#0f5a3c', '#3fbf7f'), w: 190, h: 90 },
  'dc-frond2': { url: frond('#13684a', '#5fd496'), w: 190, h: 90 },
  'dc-hibiscus': { url: hibiscus('#f25c8a'), w: 40, h: 40 },
  'dc-hibiscus2': { url: hibiscus('#ff8a3d'), w: 40, h: 40 },
  'dc-waves': { url: waves, w: 160, h: 34 },
  'dc-cloud': { url: cloud, w: 180, h: 70 },
  'dc-skyline': { url: skyline, w: 780, h: 150 },
  'dc-bulb': { url: bulb, w: 16, h: 24 },
  'dc-garland': { url: garland, w: 200, h: 40 },
  'dc-gift': { url: gift('#e5533c', '#ffd34d'), w: 46, h: 46 },
  'dc-gift2': { url: gift('#2f9e5e', '#f4f1e8'), w: 46, h: 46 },
  'dc-star': { url: star, w: 40, h: 40 },
};

/** Which artwork each theme uses (loaded only for the theme in play). */
export const ART_FOR: Record<string, string[]> = {
  snow: ['dc-flake', 'dc-drift', 'dc-hoodcap', 'dc-icicles'],
  tropic: ['dc-frond', 'dc-frond2', 'dc-hibiscus', 'dc-hibiscus2', 'dc-waves'],
  sunrise: ['dc-cloud', 'dc-skyline'],
  xmas: ['dc-flake', 'dc-drift', 'dc-hoodcap', 'dc-bulb', 'dc-garland', 'dc-gift', 'dc-gift2', 'dc-star'],
};
