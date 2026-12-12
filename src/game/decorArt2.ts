// Artwork for the second set of apron themes (seasonal and evergreen), as SVG, loaded into Phaser
// textures for the theme in play only. Drawn from the design canvas ("Yeni temalar, 2. tur").

const svg = (w: number, h: number, body: string) =>
  `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)))}`;

const starPts = (cx: number, cy: number, r: number, inner: number, n: number, rot = 0) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = -Math.PI / 2 + rot + (i * Math.PI) / n;
    const rr = i % 2 ? r * inner : r;
    return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }).join(' ');

const HEART = 'M0 6 C-8 -2 -12 -7 -6 -11 C-2 -13 0 -9 0 -7 C0 -9 2 -13 6 -11 C12 -7 8 -2 0 6Z';
const LEAF = 'M0 -12 L3 -6 L8 -8 L6 -2 L12 0 L6 3 L8 8 L2 6 L0 12 L-2 6 L-8 8 L-6 3 L-12 0 L-6 -2 L-8 -8 L-3 -6Z';

const flower = (cx: number, cy: number, s: number, fill: string, center = '#FFE08A') =>
  Array.from({ length: 5 }, (_, i) => {
    const a = (i * 2 * Math.PI) / 5;
    return `<circle cx="${cx + Math.cos(a) * 4 * s}" cy="${cy + Math.sin(a) * 4 * s}" r="${3.4 * s}" fill="${fill}"/>`;
  }).join('') + `<circle cx="${cx}" cy="${cy}" r="${2 * s}" fill="${center}"/>`;

/** Red paper lantern with gold caps and tassel (hangs from its top centre). */
const lantern = svg(48, 80, `<line x1="24" y1="0" x2="24" y2="12" stroke="#FFC72C" stroke-width="2"/>
<rect x="16" y="11" width="16" height="5" rx="2" fill="#FFC72C"/>
<ellipse cx="24" cy="36" rx="20" ry="19" fill="#E5332A"/><ellipse cx="18" cy="30" rx="6" ry="8" fill="#FF6A55" opacity=".5"/>
<path d="M14 21 Q9 36 14 51 M24 17 L24 55 M34 21 Q39 36 34 51" stroke="#00000033" stroke-width="2" fill="none"/>
<rect x="16" y="54" width="16" height="5" rx="2" fill="#FFC72C"/><path d="M24 59 L24 66 M20 66 L28 66 L26 80 L22 80Z" fill="#FFC72C" stroke="#FFC72C" stroke-width="2"/>`);

/** Ottoman-style fanous (hangs from its top centre). */
const fanous = svg(48, 84, `<line x1="24" y1="0" x2="24" y2="12" stroke="#C9A13A" stroke-width="2"/>
<path d="M17 12 L31 12 L36 20 L12 20Z" fill="#C9A13A"/>
<circle cx="24" cy="44" r="24" fill="#FFD36B" opacity=".18"/>
<path d="M12 20 L36 20 L39 46 L24 60 L9 46Z" fill="#FFD36B" opacity=".92"/>
<path d="M12 20 L36 20 L39 46 L24 60 L9 46Z M24 20 L24 60 M10 33 L38 33" stroke="#C9A13A" stroke-width="2" fill="none"/>
<path d="M21 60 L27 60 L24 70Z" fill="#C9A13A"/>`);

/** A big heart for the docks, and small ones that float up. */
const heartBig = svg(64, 60, `<path transform="translate(32 34) scale(2.6)" fill="#FF5E9C" d="${HEART}"/><path transform="translate(26 26) scale(.8)" fill="#FFD1E6" opacity=".6" d="M-6 -6 Q0 -10 4 -4" stroke="#FFD1E6" stroke-width="2"/>`);
const heartSmall = svg(24, 22, `<path transform="translate(12 13) scale(1)" fill="#fff" d="${HEART}"/>`);

/** A rose with two leaves. */
const rose = svg(44, 32, `<ellipse cx="13" cy="21" rx="9" ry="4" fill="#3E8A4E" transform="rotate(-30 13 21)"/><ellipse cx="31" cy="21" rx="9" ry="4" fill="#3E8A4E" transform="rotate(30 31 21)"/>
<circle cx="22" cy="14" r="10" fill="#E8336E"/><path d="M16 12 Q22 5 28 12 Q22 19 16 12Z M14 16 Q22 25 30 16" stroke="#9E1F48" stroke-width="1.6" fill="none"/>`);

/** Ribbon bow. */
const bow = svg(40, 36, `<path d="M20 14 L4 4 L4 24Z M20 14 L36 4 L36 24Z" fill="#FF5E9C"/><path d="M20 14 L13 34 M20 14 L27 34" stroke="#FF5E9C" stroke-width="3.5"/><circle cx="20" cy="14" r="4.5" fill="#FFD1E6"/>`);

/** Sakura: a blossom, and a branch (base at the left, at mid height). */
const blossom = svg(40, 40, flower(20, 20, 2.8, '#FFB7D0', '#FFF0C0'));
const sakuraBranch = svg(200, 150, `<path d="M0 100 Q60 86 100 40 M50 88 Q66 120 60 148" stroke="#4A2E2A" stroke-width="9" fill="none" stroke-linecap="round"/>
${[[100, 40], [76, 54], [40, 92], [58, 112], [58, 134], [14, 98], [118, 30], [88, 70]].map(([x, y], k) => flower(x, y, k % 2 ? 2.4 : 2.9, k % 3 ? '#FFB7D0' : '#FFD6E4', '#FFF0C0')).join('')}`);
/** Plum blossom branch (Lunar New Year), same shape, deeper pink. */
const plumBranch = svg(200, 150, `<path d="M0 100 Q60 86 100 40 M50 88 Q66 120 60 148" stroke="#5A3020" stroke-width="8" fill="none" stroke-linecap="round"/>
${[[100, 40], [76, 54], [40, 92], [58, 112], [58, 134], [14, 98]].map(([x, y]) => flower(x, y, 2.4, '#FF9BB3', '#FFE08A')).join('')}`);

/** A petal (tinted per use). */
const petal = svg(14, 10, `<path d="M1 5 Q7 -2 13 5 Q7 12 1 5Z" fill="#fff"/>`);

/** Gold coin with a square hole (Lunar New Year). */
const coin = svg(20, 20, `<circle cx="10" cy="10" r="8.5" fill="#FFCF4D" stroke="#B5861E" stroke-width="2"/><rect x="7" y="7" width="6" height="6" fill="#B5861E"/>`);

/** Spring: tulip, painted egg nest, small flower, butterfly. */
const tulip = (c: string) => svg(30, 50, `<line x1="15" y1="20" x2="15" y2="50" stroke="#3E8A4E" stroke-width="3"/><path d="M15 40 Q6 32 4 24 Q12 30 15 38Z" fill="#3E8A4E"/>
<path d="M4 6 L9 14 L15 4 L21 14 L26 6 L26 18 Q15 28 4 18Z" fill="${c}"/>`);
const egg = (c: string, band: string) => `<g><ellipse cx="0" cy="0" rx="9" ry="12" fill="${c}"/><path d="M-9 -1 Q-4 -5 0 -1 T9 -1" stroke="${band}" stroke-width="2.6" fill="none"/><circle cx="-3.5" cy="6" r="1.6" fill="${band}"/><circle cx="3.5" cy="6" r="1.6" fill="${band}"/></g>`;
const nest = svg(90, 50, `<g transform="translate(26 22)">${egg('#FFB7D0', '#9B6BF0')}</g><g transform="translate(45 17)">${egg('#A8D8FF', '#FF8A1F')}</g><g transform="translate(64 22)">${egg('#FFE08A', '#2FB37A')}</g>
<path d="M6 30 Q45 56 84 30Z" fill="#8A5A2E"/><path d="M9 32 Q45 50 81 32" stroke="#B07A44" stroke-width="2.5" fill="none"/><path d="M14 36 Q45 48 76 36" stroke="#6E4422" stroke-width="2" fill="none"/>`);
const dayflower = (c: string) => svg(24, 24, flower(12, 12, 1.6, c));
const butterfly = svg(32, 28, `<ellipse cx="10" cy="10" rx="7" ry="8" fill="#FFD36B"/><ellipse cx="22" cy="10" rx="7" ry="8" fill="#FFD36B"/>
<ellipse cx="11" cy="20" rx="5" ry="5.5" fill="#FF8A1F"/><ellipse cx="21" cy="20" rx="5" ry="5.5" fill="#FF8A1F"/><rect x="15" y="4" width="2.4" height="20" rx="1.2" fill="#2B2B2B"/>`);
const flag = (c: string) => svg(24, 24, `<path d="M2 2 L22 2 L12 22Z" fill="${c}"/>`);

/** Beach: umbrella, starfish, beach ball. */
const umbrella = (c: string) => svg(64, 60, `<line x1="32" y1="14" x2="32" y2="60" stroke="#E8E2D0" stroke-width="3"/>
<path d="M2 18 Q32 -14 62 18Z" fill="${c}"/><path d="M2 18 Q14 -8 21 18Z M43 18 Q50 -8 62 18Z" fill="#FFFFFF"/>`);
const starfish = svg(32, 32, `<polygon points="${starPts(16, 17, 15, 0.42, 5, 0.3)}" fill="#FF8A1F"/><circle cx="16" cy="17" r="2" fill="#FFC27A"/>`);
const ball = svg(32, 32, `<circle cx="16" cy="16" r="15" fill="#fff"/><path d="M1 16 A15 15 0 0 1 16 1 L16 16Z" fill="#E5533C"/><path d="M16 1 A15 15 0 0 1 31 16 L16 16Z" fill="#3D8BF2"/><path d="M16 31 A15 15 0 0 1 1 16 L16 16Z" fill="#F4C430"/>`);

/** Autumn: maple leaf (tinted per use). */
const maple = svg(28, 28, `<path transform="translate(14 14) scale(1.1)" fill="#fff" d="${LEAF}"/><path d="M14 14 L14 27" stroke="#ffffff99" stroke-width="1.5"/>`);

/** Halloween: jack-o'-lantern, bat, cobweb (corner at top left), moon. */
const pumpkin = svg(44, 40, `<rect x="20" y="0" width="4" height="9" rx="1.5" fill="#4E7A2E"/><ellipse cx="13" cy="24" rx="11" ry="15" fill="#E8761C"/><ellipse cx="31" cy="24" rx="11" ry="15" fill="#E8761C"/><ellipse cx="22" cy="24" rx="11" ry="16" fill="#FF8C1A"/>
<path d="M13 20 L17 15 L21 20Z M31 20 L27 15 L23 20Z M12 28 Q22 36 32 28 L27 30 L22 27 L17 30Z" fill="#3A1A05"/>`);
const bat = svg(40, 22, `<path transform="translate(20 12) scale(1.35)" fill="#0A0510" d="M0 -3 L2 -6 L3 -2 Q9 -6 14 -2 Q11 0 10 4 Q7 1 4 3 Q2 1 0 4 Q-2 1 -4 3 Q-7 1 -10 4 Q-11 0 -14 -2 Q-9 -6 -3 -2 L-2 -6Z"/>`);
const cobweb = svg(120, 120, `<g stroke="#D9D2E8" stroke-opacity=".55" stroke-width="1.4" fill="none">${[0, 1, 2, 3, 4].map((k) => {
  const a = (k * Math.PI) / 8;
  return `<line x1="2" y1="2" x2="${2 + Math.cos(a) * 116}" y2="${2 + Math.sin(a) * 116}"/>`;
}).join('')}${[0.35, 0.65, 0.95].map((r) => `<path d="M${2 + 116 * r} 2 ${[1, 2, 3, 4].map((k) => {
  const a = (k * Math.PI) / 8, b = ((k - 0.5) * Math.PI) / 8;
  return `Q${2 + Math.cos(b) * 106 * r} ${2 + Math.sin(b) * 106 * r} ${2 + Math.cos(a) * 116 * r} ${2 + Math.sin(a) * 116 * r}`;
}).join(' ')}"/>`).join('')}</g>`);
const moon = svg(80, 80, `<circle cx="40" cy="40" r="38" fill="#F2E6C8" opacity=".95"/><circle cx="28" cy="30" r="7" fill="#D9CBA6"/><circle cx="52" cy="50" r="5" fill="#D9CBA6"/><circle cx="50" cy="26" r="3" fill="#D9CBA6"/>`);

/** Ramadan: crescent with a star. */
const crescent = svg(90, 80, `<circle cx="40" cy="40" r="34" fill="#FFE6A0"/><circle cx="53" cy="35" r="29" fill="#0F1838"/><polygon points="${starPts(76, 18, 8, 0.45, 5)}" fill="#FFE6A0"/>`);

/** Space: planet with a ring, satellite, rocket. */
const planet = svg(120, 70, `<ellipse cx="60" cy="35" rx="56" ry="14" fill="none" stroke="#F7D9A8" stroke-width="4" transform="rotate(-14 60 35)"/><circle cx="60" cy="35" r="26" fill="#E8A25C"/><path d="M38 28 Q60 22 82 30" stroke="#D08A48" stroke-width="4" fill="none"/>
<path d="M4 35 A56 14 0 0 0 116 35" fill="none" stroke="#F7D9A8" stroke-width="4" transform="rotate(-14 60 35)"/>`);
const satellite = svg(56, 28, `<rect x="22" y="8" width="12" height="12" fill="#C9D0DC"/><rect x="2" y="10" width="18" height="8" fill="#3D8BF2"/><rect x="36" y="10" width="18" height="8" fill="#3D8BF2"/><line x1="28" y1="8" x2="28" y2="1" stroke="#C9D0DC" stroke-width="2"/>`);
const rocket = svg(28, 44, `<path d="M14 2 Q24 14 24 30 L4 30 Q4 14 14 2Z" fill="#E8ECF4"/><circle cx="14" cy="16" r="4" fill="#3D8BF2"/><path d="M8 30 L14 42 L20 30Z" fill="#FF8A1F"/><path d="M4 22 L0 32 L4 30Z M24 22 L28 32 L24 30Z" fill="#E5533C"/>`);

/** Aurora: a soft green-violet band (tileable left to right), and a pine tree. */
const auroraBand = svg(400, 120, `<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2FE3A8" stop-opacity="0"/><stop offset=".45" stop-color="#2FE3A8" stop-opacity=".55"/><stop offset=".75" stop-color="#9B6BF0" stop-opacity=".45"/><stop offset="1" stop-color="#9B6BF0" stop-opacity="0"/></linearGradient></defs>
<path d="M0 60 Q50 20 100 50 T200 50 T300 50 T400 60 L400 110 Q300 90 200 105 T0 110Z" fill="url(#a)"/>`);
const pine = svg(40, 70, `<path d="M20 0 L36 40 L28 40 L40 70 L0 70 L12 40 L4 40Z" fill="#06101A"/>`);

/** Small four-point twinkle (stars, sparks). */
const twinkle = svg(16, 16, `<polygon points="${starPts(8, 8, 8, 0.32, 4)}" fill="#fff"/>`);

/** Wallpaper tiles (drawn faint over the whole ground). */
const tileCoins = svg(64, 64, `<circle cx="32" cy="32" r="11" fill="none" stroke="#E8B23A" stroke-width="2"/><rect x="27" y="27" width="10" height="10" fill="none" stroke="#E8B23A" stroke-width="1.8"/>`);
const tileHearts = svg(72, 72, `<g fill="#FF8AC2"><path transform="translate(36 38) scale(1.3)" d="${HEART}"/><path transform="translate(0 2) scale(1.3)" d="${HEART}"/><path transform="translate(72 2) scale(1.3)" d="${HEART}"/><path transform="translate(0 74) scale(1.3)" d="${HEART}"/><path transform="translate(72 74) scale(1.3)" d="${HEART}"/></g>`);
const tileStar8 = svg(112, 112, `<polygon points="${starPts(56, 56, 31, 0.72, 8)}" fill="none" stroke="#C9A13A" stroke-width="2"/><path d="M0 56 H24 M88 56 H112 M56 0 V24 M56 88 V112" stroke="#C9A13A" stroke-width="1.8"/>`);
const tileStars = svg(96, 96, Array.from({ length: 9 }, (_, i) => `<circle cx="${(i * 37) % 96}" cy="${(i * 53) % 96}" r="${1 + (i % 3) * 0.5}" fill="#fff" opacity="${0.4 + (i % 3) * 0.2}"/>`).join(''));
/** String of fairy lights (tileable), for the Ramadan road. */
const lights = svg(60, 24, `<path d="M0 6 Q30 20 60 6" stroke="#C9A13A" stroke-width="1.5" fill="none"/><circle cx="15" cy="12" r="4" fill="#FFD36B"/><circle cx="45" cy="12" r="4" fill="#FFD36B"/>`);
/** A row of road-side flowers (tileable), for spring. */
const flowerRow = svg(84, 24, flower(14, 12, 1.4, '#FFFFFF') + flower(42, 12, 1.4, '#FFE08A') + flower(70, 12, 1.4, '#FFB7D0'));
/** A row of fallen leaves (tileable), for autumn. */
const leafRow = svg(90, 26, [['#E5533C', 15, 20], ['#FF8A1F', 45, 160], ['#F4C430', 75, 290]].map(([c, x, r]) => `<path transform="translate(${x} 13) rotate(${r}) scale(.95)" fill="${c}" d="${LEAF}"/>`).join(''));
/** Sand edge (tileable), for the beach road. */
const sand = svg(120, 18, `<path d="M0 6 Q30 0 60 6 T120 6 L120 18 L0 18Z" fill="#EBD4A0"/><circle cx="30" cy="12" r="1.6" fill="#F7E8C4"/><circle cx="90" cy="13" r="1.6" fill="#F7E8C4"/>`);

export const DECOR_ART2: Record<string, { url: string; w: number; h: number }> = {
  'd2-lantern': { url: lantern, w: 48, h: 80 },
  'd2-fanous': { url: fanous, w: 48, h: 84 },
  'd2-heart': { url: heartBig, w: 64, h: 60 },
  'd2-heart-s': { url: heartSmall, w: 24, h: 22 },
  'd2-rose': { url: rose, w: 44, h: 32 },
  'd2-bow': { url: bow, w: 40, h: 36 },
  'd2-blossom': { url: blossom, w: 40, h: 40 },
  'd2-sakura': { url: sakuraBranch, w: 200, h: 150 },
  'd2-plum': { url: plumBranch, w: 200, h: 150 },
  'd2-petal': { url: petal, w: 14, h: 10 },
  'd2-coin': { url: coin, w: 20, h: 20 },
  'd2-tulip-a': { url: tulip('#F27CB4'), w: 30, h: 50 },
  'd2-tulip-b': { url: tulip('#FFC72C'), w: 30, h: 50 },
  'd2-tulip-c': { url: tulip('#E5533C'), w: 30, h: 50 },
  'd2-tulip-d': { url: tulip('#9B6BF0'), w: 30, h: 50 },
  'd2-nest': { url: nest, w: 90, h: 50 },
  'd2-dayflower': { url: dayflower('#FFFFFF'), w: 24, h: 24 },
  'd2-butterfly': { url: butterfly, w: 32, h: 28 },
  'd2-flag': { url: flag('#ffffff'), w: 24, h: 24 },
  'd2-umbrella-a': { url: umbrella('#E5533C'), w: 64, h: 60 },
  'd2-umbrella-b': { url: umbrella('#3D8BF2'), w: 64, h: 60 },
  'd2-umbrella-c': { url: umbrella('#FFC72C'), w: 64, h: 60 },
  'd2-umbrella-d': { url: umbrella('#2FB37A'), w: 64, h: 60 },
  'd2-starfish': { url: starfish, w: 32, h: 32 },
  'd2-ball': { url: ball, w: 32, h: 32 },
  'd2-maple': { url: maple, w: 28, h: 28 },
  'd2-pumpkin': { url: pumpkin, w: 44, h: 40 },
  'd2-bat': { url: bat, w: 40, h: 22 },
  'd2-cobweb': { url: cobweb, w: 120, h: 120 },
  'd2-moon': { url: moon, w: 80, h: 80 },
  'd2-crescent': { url: crescent, w: 90, h: 80 },
  'd2-planet': { url: planet, w: 120, h: 70 },
  'd2-satellite': { url: satellite, w: 56, h: 28 },
  'd2-rocket': { url: rocket, w: 28, h: 44 },
  'd2-aurora': { url: auroraBand, w: 400, h: 120 },
  'd2-pine': { url: pine, w: 40, h: 70 },
  'd2-twinkle': { url: twinkle, w: 16, h: 16 },
  'd2-tile-coins': { url: tileCoins, w: 64, h: 64 },
  'd2-tile-hearts': { url: tileHearts, w: 72, h: 72 },
  'd2-tile-star8': { url: tileStar8, w: 112, h: 112 },
  'd2-tile-stars': { url: tileStars, w: 96, h: 96 },
  'd2-lights': { url: lights, w: 60, h: 24 },
  'd2-flowerrow': { url: flowerRow, w: 84, h: 24 },
  'd2-leafrow': { url: leafRow, w: 90, h: 26 },
  'd2-sand': { url: sand, w: 120, h: 18 },
};

/** Which artwork each of the new themes uses. */
export const ART_FOR2: Record<string, string[]> = {
  lunar: ['d2-lantern', 'd2-plum', 'd2-petal', 'd2-coin', 'd2-tile-coins', 'd2-twinkle'],
  valentine: ['d2-heart', 'd2-heart-s', 'd2-rose', 'd2-bow', 'd2-petal', 'd2-tile-hearts'],
  ramadan: ['d2-fanous', 'd2-crescent', 'd2-tile-star8', 'd2-lights', 'd2-twinkle'],
  sakura: ['d2-sakura', 'd2-blossom', 'd2-petal'],
  spring: ['d2-tulip-a', 'd2-tulip-b', 'd2-tulip-c', 'd2-tulip-d', 'd2-nest', 'd2-flowerrow', 'd2-butterfly', 'd2-flag'],
  beach: ['d2-umbrella-a', 'd2-umbrella-b', 'd2-umbrella-c', 'd2-umbrella-d', 'd2-starfish', 'd2-ball', 'd2-sand'],
  autumn: ['d2-maple', 'd2-leafrow'],
  halloween: ['d2-pumpkin', 'd2-bat', 'd2-cobweb', 'd2-moon'],
  aurora: ['d2-aurora', 'd2-pine', 'd2-twinkle', 'd2-tile-stars'],
  space: ['d2-planet', 'd2-satellite', 'd2-rocket', 'd2-twinkle', 'd2-tile-stars'],
};
