import { CITIES, t } from './i18n.ts';

/** Build track: five pieces per city, bought with stars earned by winning levels. */
export const PIECES = ['terminal', 'tower', 'runway', 'hangar', 'plane'] as const;
export type Piece = (typeof PIECES)[number];
export const PIECES_PER_CITY = PIECES.length;
export const CITY_REWARD = 150;

export function pieceName(p: Piece) {
  return t(`b_${p}` as 'b_terminal');
}

/** Star cost of build step `b` (0-based across all cities): grows slowly city by city. */
export function costOf(b: number) {
  const city = Math.floor(b / PIECES_PER_CITY);
  return [3, 4, 5, 6, 8][b % PIECES_PER_CITY] + city;
}

export function cityLabel(i: number) {
  return CITIES[i % CITIES.length] + (i >= CITIES.length ? ` ${Math.floor(i / CITIES.length) + 1}` : '');
}

// Dusk skies (Night Terminal design system): deep top, warm horizon, one pair per city (12).
const SKIES = [
  ['#2b3a8f', '#ff9e7a'], ['#3b2466', '#ffb36b'], ['#26205e', '#e58bff'], ['#123f5c', '#7fe0c0'],
  ['#3a2a6b', '#ffd36b'], ['#3d1d4f', '#ff8a7a'], ['#1e2a78', '#9ab8ff'], ['#1f3a4a', '#c6f08a'],
  ['#2a2058', '#ffc27a'], ['#3b1f3f', '#f2a26b'], ['#24205f', '#ff9ec7'], ['#163a52', '#ffcf8a'],
];

/**
 * What makes each city's airport its own: building colours, the terminal roof, a landmark-inspired
 * silhouette on the skyline and a little local decoration. Index = city % 12, in CITIES order
 * (İstanbul, Paris, Tokyo, New York, Rio, Kahire, Sidney, Reykjavik, Dubai, Roma, Seul, Lima).
 * Silhouettes are generic shapes, not drawings of specific buildings.
 */
interface CityLook { wall: string; roof: string; lit: string; roofShape: 0 | 1 | 2; landmark: string; deco: string }
const tree = (x: number, c: string) => `<g><rect x="${x - 1.5}" y="128" width="3" height="10" fill="#4a2f1f"/><circle cx="${x}" cy="125" r="7" fill="${c}"/></g>`;
const palm = (x: number) => `<g fill="#1f6b4a"><rect x="${x - 1.2}" y="116" width="2.4" height="22" fill="#6b4a2a"/><path d="M${x} 116 q-10 -2 -14 6 q8 -6 14 -6 q-6 -8 -14 -6 q8 0 14 6 q4 -10 12 -8 q-8 2 -12 8 q10 -4 14 4 q-6 -6 -14 -4z"/></g>`;
const LOOKS: CityLook[] = [
  { // İstanbul: dome and two minarets, tulip trees
    wall: '#f4efe6', roof: '#c0392b', lit: '#ffe08a', roofShape: 1,
    landmark: '<path d="M38 138 v-34 a20 20 0 0 1 40 0 v34z"/><rect x="56" y="78" width="4" height="8"/><rect x="30" y="66" width="4" height="72"/><path d="M29 66 l3 -10 l3 10z"/><rect x="82" y="66" width="4" height="72"/><path d="M81 66 l3 -10 l3 10z"/>',
    deco: tree(170, '#e84a6f') + tree(312, '#e84a6f'),
  },
  { // Paris: lattice tower, plane trees
    wall: '#f1ece3', roof: '#4a5a8c', lit: '#ffd88a', roofShape: 0,
    landmark: '<path d="M58 34 l3 30 l9 40 l8 34 h-8 l-6 -18 h-12 l-6 18 h-8 l8 -34 l9 -40z"/><rect x="47" y="102" width="22" height="3"/><rect x="51" y="82" width="14" height="2.5"/>',
    deco: tree(168, '#4f8a3a') + tree(312, '#4f8a3a'),
  },
  { // Tokyo: pagoda, cherry trees
    wall: '#fbf6f0', roof: '#d64545', lit: '#ffe9b0', roofShape: 2,
    landmark: '<rect x="50" y="56" width="16" height="82"/><path d="M36 76 h44 l-8 -8 h-28z M38 98 h40 l-8 -8 h-24z M34 118 h48 l-8 -8 h-32z M42 58 h32 l-8 -8 h-16z"/><rect x="57" y="36" width="2" height="16"/>',
    deco: tree(168, '#ffb3cf') + tree(312, '#ffb3cf'),
  },
  { // New York: skyscrapers with a spire
    wall: '#eef1f6', roof: '#2f6fd6', lit: '#ffe08a', roofShape: 2,
    landmark: '<rect x="26" y="84" width="14" height="54"/><rect x="46" y="54" width="22" height="84"/><rect x="51" y="44" width="12" height="12"/><rect x="56" y="24" width="2" height="22"/><rect x="74" y="72" width="16" height="66"/>',
    deco: tree(168, '#3f7a4a'),
  },
  { // Rio: rounded peaks by the sea, palms
    wall: '#fff8ec', roof: '#16a37f', lit: '#ffe08a', roofShape: 1,
    landmark: '<path d="M8 138 q14 -52 34 -52 q14 0 22 30 q10 -60 30 -60 q20 0 28 82z"/><rect x="92" y="54" width="3" height="10"/><rect x="88" y="57" width="11" height="2"/>',
    deco: palm(170) + palm(310),
  },
  { // Kahire: pyramids, palms
    wall: '#f6ead3', roof: '#c98a2b', lit: '#ffe08a', roofShape: 2,
    landmark: '<path d="M4 138 l44 -66 l44 66z M60 138 l30 -46 l30 46z"/><path d="M48 72 l-8 12 h16z" fill="#ffe9b0" opacity=".35"/>',
    deco: palm(168) + palm(312),
  },
  { // Sidney: sail-shaped roofs by the water
    wall: '#f7f9fb', roof: '#2b8fd1', lit: '#ffe08a', roofShape: 1,
    landmark: '<path d="M20 138 q6 -40 26 -48 q-6 24 -2 48z M42 138 q8 -50 32 -58 q-8 30 -4 58z M68 138 q6 -34 24 -40 q-6 20 -2 40z"/>',
    deco: palm(170),
  },
  { // Reykjavik: stepped church tower, snowy mountains, aurora
    wall: '#f3f6fa', roof: '#3b4a6b', lit: '#fff1b8', roofShape: 0,
    landmark: '<path d="M0 138 l30 -40 l18 18 l22 -30 l40 52z"/><path d="M24 104 l6 -8 l6 8z M60 92 l10 -6 l8 10z" fill="#e8eef8" opacity=".9"/><path d="M48 138 v-30 h6 v-14 h6 v-18 h6 v-14 l4 -10 l4 10 v14 h6 v18 h6 v14 h6 v30z"/>',
    deco: '<path d="M0 30 q60 30 120 6 t200 10" stroke="#7cf5c0" stroke-width="10" fill="none" opacity=".28"/><path d="M0 46 q80 20 160 -4 t160 12" stroke="#9b8cff" stroke-width="6" fill="none" opacity=".22"/>',
  },
  { // Dubai: needle tower, palms
    wall: '#fbf7ef', roof: '#b8892f', lit: '#ffe08a', roofShape: 1,
    landmark: '<path d="M52 138 v-44 h4 v-26 h3 v-22 h2 v-24 h2 v24 h2 v22 h3 v26 h4 v44z"/><rect x="26" y="96" width="14" height="42"/><path d="M76 138 v-50 q10 4 10 50z"/>',
    deco: palm(168) + palm(312),
  },
  { // Roma: arena arches and a dome, cypress trees
    wall: '#f5ece0', roof: '#b5532e', lit: '#ffe08a', roofShape: 0,
    landmark: '<path d="M14 138 v-58 q44 -14 88 0 v58z"/><g fill="#0b0d2e" opacity=".9">' + [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${20 + i * 13}" y="88" width="7" height="12" rx="3.5" fill-opacity=".0" stroke="#fff" stroke-opacity=".25"/>`).join('') + '</g>',
    deco: '<path d="M168 138 q-5 -10 0 -26 q5 16 0 26z M312 138 q-5 -10 0 -26 q5 16 0 26z" fill="#2f5a3a"/>',
  },
  { // Seul: tower on a hill, cherry trees
    wall: '#f4f6fb', roof: '#5a4fcf', lit: '#ffe9b0', roofShape: 2,
    landmark: '<path d="M0 138 q50 -40 110 0z"/><rect x="54" y="52" width="4" height="56"/><path d="M48 62 h16 l-2 -10 h-12z"/><rect x="55.5" y="30" width="1.5" height="22"/>',
    deco: tree(168, '#ffb3cf') + tree(312, '#ffb3cf'),
  },
  { // Lima: jagged mountains, cacti
    wall: '#fbf1e4', roof: '#d1572a', lit: '#ffe08a', roofShape: 0,
    landmark: '<path d="M0 138 l20 -36 l12 14 l22 -44 l16 26 l14 -18 l28 58z"/><path d="M48 80 l6 -8 l7 10z" fill="#e8eef8" opacity=".9"/>',
    deco: '<path d="M168 138 v-18 m0 6 h-5 v-6 m5 4 h5 v-8" stroke="#3f8a4a" stroke-width="3.5" stroke-linecap="round" fill="none"/>',
  },
];
const ROOFS = ['M18 98 L90 80 L162 98 Z', 'M18 98 Q90 64 162 98 Z', 'M18 98 L18 91 Q54 82 90 91 Q126 100 162 91 L162 98 Z'];

/**
 * Flat illustration of a city's airport. `built` pieces are drawn solid, the next one pulses as a
 * dashed outline, the rest are faint outlines, so the player always sees what comes next.
 */
export function airportSvg(city: number, built: number, popIndex = -1): string {
  const [skyTop, skyBottom] = SKIES[city % SKIES.length];
  const look = LOOKS[city % LOOKS.length];
  const rnd = (k: number) => ((Math.sin(city * 97 + k * 13.7) + 1) / 2);
  const skyline = Array.from({ length: 11 }, (_, i) => {
    const h = 18 + rnd(i) * 34;
    const w = 18 + rnd(i + 20) * 12;
    return `<rect x="${i * 30 - 4}" y="${132 - h}" width="${w}" height="${h}" rx="2"/>`;
  }).join('');
  const state = (i: number) => (i < built ? `built${i === popIndex ? ' pop' : ''}` : i === built ? 'next' : 'ghost');
  const piece: Record<Piece, string> = {
    terminal: `<g class="pc ${state(0)}">
      <rect x="24" y="96" width="132" height="44" rx="6" class="f1"/>
      <path d="${ROOFS[look.roofShape]}" class="f2"/>
      ${Array.from({ length: 7 }, (_, i) => `<rect x="${32 + i * 17}" y="106" width="12" height="18" rx="2" class="win"/>`).join('')}
      <rect x="80" y="122" width="20" height="18" rx="2" class="f2"/></g>`,
    tower: `<g class="pc ${state(1)}">
      <rect x="182" y="72" width="12" height="68" class="f1"/>
      <path d="M172 60 h32 l-4 16 h-24 z" class="f2"/>
      <rect x="176" y="62" width="24" height="9" rx="2" class="win"/>
      <rect x="186" y="50" width="4" height="10" class="f2"/><circle cx="188" cy="48" r="3" class="light"/></g>`,
    runway: `<g class="pc ${state(2)}">
      <rect x="0" y="166" width="320" height="22" class="rw"/>
      ${Array.from({ length: 9 }, (_, i) => `<rect x="${10 + i * 36}" y="175" width="20" height="4" rx="2" class="dash"/>`).join('')}</g>`,
    hangar: `<g class="pc ${state(3)}">
      <path d="M214 140 v-26 a40 30 0 0 1 92 0 v26 z" class="f1"/>
      <path d="M232 140 v-18 h56 v18 z" class="f2"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="${236 + i * 13}" y="124" width="9" height="16" class="win"/>`).join('')}</g>`,
    // The position sits on an outer group: the build animation's CSS transform on .pc would
    // otherwise replace the translate and make the plane jump while it grows.
    plane: `<g transform="translate(96 146)"><g class="pc ${state(4)}">
      <rect x="0" y="8" width="90" height="16" rx="8" class="pl"/>
      <path d="M88 16 h16 l-14 -8 z M88 16 h16 l-14 8 z" class="pl"/>
      <path d="M34 14 h30 l-22 -18 z M34 18 h30 l-22 18 z M2 14 h14 l-14 -14 z" class="pw"/>
      ${[0, 1, 2, 3, 4].map((k) => `<circle cx="${24 + k * 11}" cy="15" r="2.4" class="win"/>`).join('')}</g></g>`,
  };
  return `<svg class="airport" viewBox="0 0 320 200" aria-hidden="true" style="--wall:${look.wall};--roof:${look.roof};--lit:${look.lit}">
    <defs><linearGradient id="sky${city}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skyTop}"/><stop offset="1" stop-color="${skyBottom}"/></linearGradient></defs>
    <rect width="320" height="200" fill="url(#sky${city})"/>
    <circle cx="262" cy="40" r="16" fill="#fff6d8" opacity=".9"/><circle cx="262" cy="40" r="28" fill="#fff6d8" opacity=".15"/>
    <g fill="#0b0d2e" opacity=".35">${skyline}</g>
    <g fill="#0b0d2e" opacity=".6" transform="translate(-8 138) scale(1.5) translate(0 -138)">${look.landmark}</g>
    <rect x="0" y="138" width="320" height="62" fill="#2f5d47"/>
    <rect x="0" y="138" width="320" height="6" fill="#3f7a5c"/>
    ${look.deco}
    ${piece.runway}${piece.terminal}${piece.tower}${piece.hangar}${piece.plane}
  </svg>`;
}
