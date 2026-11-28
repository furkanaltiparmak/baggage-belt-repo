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
 * silhouette on the skyline and a little local decoration. Index = city % 40, in CITIES order
 * (the first twelve: İstanbul, Paris, Tokyo, New York, Rio, Kahire, Sidney, Reykjavik, Dubai, Roma, Seul, Lima).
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
  // ---- 28 more cities (12–39) ----
  { // Londra: clock tower
    wall: '#f2efe8', roof: '#3d5a80', lit: '#ffe08a', roofShape: 0,
    landmark: '<rect x="50" y="56" width="14" height="82"/><rect x="46" y="40" width="22" height="18"/><circle cx="57" cy="49" r="6" fill="#ffe9b0"/><path d="M46 40 l11 -18 l11 18z"/><rect x="74" y="104" width="30" height="34"/>',
    deco: tree(168, '#4f8a3a') + tree(312, '#4f8a3a'),
  },
  { // Berlin: TV tower
    wall: '#eef1f4', roof: '#4b5563', lit: '#ffe08a', roofShape: 2,
    landmark: '<rect x="55" y="34" width="4" height="104"/><circle cx="57" cy="74" r="10"/><rect x="56" y="18" width="2" height="18"/><rect x="20" y="108" width="24" height="30"/><rect x="74" y="98" width="20" height="40"/>',
    deco: tree(168, '#3f7a4a'),
  },
  { // Madrid: palace and dome
    wall: '#f7ecdc', roof: '#b0413e', lit: '#ffe08a', roofShape: 0,
    landmark: '<rect x="18" y="104" width="80" height="34"/><path d="M42 104 a16 16 0 0 1 32 0z"/><rect x="56" y="80" width="4" height="10"/><rect x="18" y="94" width="10" height="12"/><rect x="88" y="94" width="10" height="12"/>',
    deco: tree(168, '#5f8f3e') + tree(312, '#5f8f3e'),
  },
  { // Amsterdam: windmill, tulip trees
    wall: '#fbf3e6', roof: '#e0642a', lit: '#ffe08a', roofShape: 0,
    landmark: '<path d="M46 138 l6 -54 h12 l6 54z"/><g transform="rotate(20 58 84)"><rect x="56" y="48" width="4" height="72"/><rect x="22" y="82" width="72" height="4"/></g><rect x="78" y="112" width="12" height="26"/><path d="M76 112 l8 -10 l8 10z"/>',
    deco: tree(168, '#ff6f61') + tree(312, '#ffcf3c'),
  },
  { // Bangkok: temple spires
    wall: '#fff6e8', roof: '#d4a017', lit: '#ffe08a', roofShape: 2,
    landmark: '<path d="M30 138 q0 -24 12 -30 q-4 -14 0 -40 q4 26 0 40 q12 6 12 30z M56 138 q0 -30 14 -36 q-5 -18 0 -50 q5 32 0 50 q14 6 14 36z"/><rect x="84" y="114" width="20" height="24"/>',
    deco: palm(168) + palm(312),
  },
  { // Singapur: three towers with a deck on top
    wall: '#f3f7fb', roof: '#16a3a3', lit: '#fff1b8', roofShape: 2,
    landmark: '<rect x="30" y="60" width="14" height="78"/><rect x="52" y="60" width="14" height="78"/><rect x="74" y="60" width="14" height="78"/><path d="M24 58 h70 q4 0 4 4 h-78 q0 -4 4 -4z"/>',
    deco: tree(168, '#2f9e5a') + palm(312),
  },
  { // Mumbai: gateway arch with small domes
    wall: '#fbf0e0', roof: '#c2662d', lit: '#ffe08a', roofShape: 1,
    landmark: '<path d="M28 138 v-52 h60 v52 h-18 v-28 a12 12 0 0 0 -24 0 v28z"/><path d="M30 86 a6 6 0 0 1 12 0z M52 86 a6 6 0 0 1 12 0z M74 86 a6 6 0 0 1 12 0z"/>',
    deco: palm(168) + palm(312),
  },
  { // Pekin: temple hall with upturned roofs
    wall: '#fff3e2', roof: '#b3261e', lit: '#ffe08a', roofShape: 2,
    landmark: '<rect x="32" y="104" width="52" height="34"/><path d="M18 104 q8 -2 14 -12 h52 q6 10 14 12z M30 90 q6 -2 10 -10 h36 q4 8 10 10z"/>',
    deco: tree(168, '#c0392b') + tree(312, '#3f7a4a'),
  },
  { // Toronto: tall needle tower
    wall: '#eef3f8', roof: '#d62839', lit: '#ffe08a', roofShape: 0,
    landmark: '<path d="M54 138 l2 -110 h2 l2 110z"/><rect x="47" y="68" width="20" height="9" rx="4"/><rect x="51" y="54" width="12" height="5" rx="2"/><rect x="56" y="14" width="2" height="16"/><rect x="74" y="100" width="18" height="38"/><rect x="20" y="110" width="20" height="28"/>',
    deco: tree(168, '#d97706'),
  },
  { // Meksiko: step pyramid
    wall: '#fbf1df', roof: '#2e8b57', lit: '#ffe08a', roofShape: 1,
    landmark: '<rect x="14" y="122" width="88" height="16"/><rect x="24" y="108" width="68" height="14"/><rect x="34" y="94" width="48" height="14"/><rect x="44" y="80" width="28" height="14"/><rect x="50" y="70" width="16" height="10"/>',
    deco: '<path d="M168 138 v-18 m0 6 h-5 v-6 m5 4 h5 v-8" stroke="#3f8a4a" stroke-width="3.5" stroke-linecap="round" fill="none"/>' + palm(312),
  },
  { // Buenos Aires: obelisk
    wall: '#f6f1ea', roof: '#5b8bd6', lit: '#ffe08a', roofShape: 0,
    landmark: '<path d="M52 138 l2 -92 l3 -8 l3 8 l2 92z"/><rect x="18" y="104" width="22" height="34"/><rect x="76" y="96" width="24" height="42"/>',
    deco: tree(168, '#8e44ad') + tree(312, '#8e44ad'),
  },
  { // Cape Town: flat-topped mountain
    wall: '#fbf4ea', roof: '#1f7a8c', lit: '#ffe08a', roofShape: 1,
    landmark: '<path d="M0 138 l22 -48 h62 l26 48z"/><path d="M84 90 l14 -10 l12 20 l-14 0z"/>',
    deco: tree(168, '#4f8a3a'),
  },
  { // Nairobi: savannah hills, flat-top trees
    wall: '#fbf2e2', roof: '#a0522d', lit: '#ffe08a', roofShape: 2,
    landmark: '<path d="M0 138 q30 -26 60 -10 q30 -20 56 10z"/><rect x="34" y="104" width="3" height="18"/><path d="M22 106 q13 -10 28 0z"/><rect x="74" y="98" width="3" height="18"/><path d="M62 100 q14 -10 28 0z"/>',
    deco: '<rect x="167" y="124" width="2.5" height="14" fill="#6b4a2a"/><path d="M158 126 q10 -8 20 0z" fill="#3f6b2a"/>',
  },
  { // Marakeş: square minaret
    wall: '#f8e6d2', roof: '#c0563b', lit: '#ffe08a', roofShape: 2,
    landmark: '<rect x="48" y="52" width="18" height="86"/><rect x="51" y="40" width="12" height="14"/><path d="M53 40 a4 4 0 0 1 8 0z"/><rect x="16" y="110" width="26" height="28"/><rect x="74" y="106" width="28" height="32"/>',
    deco: palm(168) + palm(312),
  },
  { // Atina: temple with columns on a hill
    wall: '#f7f5ef', roof: '#2f6db5', lit: '#ffe08a', roofShape: 0,
    landmark: '<path d="M0 138 q50 -30 110 0z"/><rect x="24" y="106" width="64" height="5"/>' + [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${27 + i * 11}" y="88" width="5" height="18"/>`).join('') + '<path d="M22 88 l34 -14 l34 14z"/>',
    deco: '<path d="M168 138 q-5 -10 0 -26 q5 16 0 26z" fill="#4f7a3a"/>' + tree(312, '#7a9a3a'),
  },
  { // Viyana: cathedral spire
    wall: '#f5f0e6', roof: '#5a7d5a', lit: '#ffe08a', roofShape: 0,
    landmark: '<rect x="20" y="96" width="70" height="42"/><path d="M20 96 l35 -20 l35 20z"/><rect x="74" y="58" width="14" height="40"/><path d="M74 58 l7 -36 l7 36z"/>',
    deco: tree(168, '#4f8a3a') + tree(312, '#4f8a3a'),
  },
  { // Prag: twin spires
    wall: '#f6efe3', roof: '#b5532e', lit: '#ffe08a', roofShape: 0,
    landmark: '<rect x="24" y="100" width="66" height="38"/><rect x="34" y="64" width="12" height="38"/><path d="M34 64 l6 -30 l6 30z"/><rect x="68" y="64" width="12" height="38"/><path d="M68 64 l6 -30 l6 30z"/>',
    deco: tree(168, '#3f7a4a'),
  },
  { // Stockholm: waterfront houses
    wall: '#f3f6fa', roof: '#e3a42a', lit: '#fff1b8', roofShape: 0,
    landmark: [0, 1, 2, 3, 4].map((i) => `<rect x="${12 + i * 18}" y="${100 - (i % 2) * 10}" width="16" height="${38 + (i % 2) * 10}"/><path d="M${12 + i * 18} ${100 - (i % 2) * 10} l8 -10 l8 10z"/>`).join(''),
    deco: tree(168, '#2f6b4a'),
  },
  { // Los Angeles: hills and palms
    wall: '#fff6ea', roof: '#e2725b', lit: '#ffe08a', roofShape: 1,
    landmark: '<path d="M0 138 q30 -40 60 -18 q24 -26 56 18z"/><rect x="70" y="96" width="14" height="42"/><rect x="88" y="104" width="10" height="34"/>',
    deco: palm(166) + palm(310),
  },
  { // San Francisco: suspension bridge
    wall: '#f4f2ee', roof: '#c0392b', lit: '#ffe08a', roofShape: 0,
    landmark: '<rect x="0" y="116" width="116" height="5"/><rect x="26" y="66" width="6" height="72"/><rect x="82" y="66" width="6" height="72"/><path d="M0 118 q29 -48 29 -48 q28 44 56 0 q14 24 31 46" stroke="#0b0d2e" stroke-width="2.5" fill="none"/>',
    deco: tree(168, '#3f7a4a'),
  },
  { // Miami: beach hotels and palms
    wall: '#fffaf2', roof: '#ff7aa2', lit: '#ffe08a', roofShape: 2,
    landmark: '<rect x="16" y="78" width="20" height="60"/><rect x="42" y="66" width="18" height="72"/><rect x="66" y="88" width="22" height="50"/><path d="M42 66 q9 -12 18 0z"/>',
    deco: palm(166) + palm(312),
  },
  { // Vancouver: mountains and glass towers
    wall: '#eef4f8', roof: '#2e7d6b', lit: '#fff1b8', roofShape: 2,
    landmark: '<path d="M0 138 l30 -50 l18 20 l26 -42 l42 72z"/><path d="M68 70 l6 -6 l8 10z" fill="#e8eef8" opacity=".9"/><rect x="40" y="100" width="12" height="38"/><rect x="56" y="92" width="12" height="46"/>',
    deco: tree(168, '#2f5a3a') + tree(312, '#2f5a3a'),
  },
  { // Hanoi: karst hills by the water
    wall: '#fbf3e4', roof: '#d9534f', lit: '#ffe08a', roofShape: 2,
    landmark: '<path d="M4 138 q2 -46 18 -50 q14 4 14 50z M34 138 q0 -62 20 -66 q18 4 18 66z M70 138 q2 -40 16 -42 q14 2 16 42z"/>',
    deco: tree(168, '#4f8a3a'),
  },
  { // Doha: curved towers
    wall: '#fbf6ee', roof: '#8a4b9c', lit: '#ffe08a', roofShape: 1,
    landmark: '<path d="M30 138 v-56 q7 -22 14 0 v56z M52 138 v-74 q9 -26 18 0 v74z M78 138 v-48 q6 -18 12 0 v48z"/>',
    deco: palm(168) + palm(312),
  },
  { // Antalya: mountains over the sea
    wall: '#fbf4ea', roof: '#e07a2e', lit: '#ffe08a', roofShape: 1,
    landmark: '<path d="M0 138 l26 -44 l16 16 l24 -38 l20 28 l24 38z"/><path d="M60 78 l6 -6 l6 8z" fill="#e8eef8" opacity=".9"/>',
    deco: palm(168) + palm(312),
  },
  { // İzmir: clock tower and hills
    wall: '#f8efe2', roof: '#2a7fa8', lit: '#ffe08a', roofShape: 0,
    landmark: '<path d="M0 138 q40 -30 116 -6z"/><rect x="50" y="70" width="14" height="60"/><rect x="47" y="62" width="20" height="10"/><circle cx="57" cy="82" r="4" fill="#ffe9b0"/><path d="M50 62 a7 7 0 0 1 14 0z"/>',
    deco: palm(168) + tree(312, '#4f8a3a'),
  },
  { // Bali: split temple gate
    wall: '#fbf1e1', roof: '#4a8f3a', lit: '#ffe08a', roofShape: 2,
    landmark: '<path d="M22 138 v-22 h6 v-14 h5 v-14 h4 v-16 h8 v76z M70 138 v-76 h8 v16 h4 v14 h5 v14 h6 v22z"/>',
    deco: palm(166) + palm(312),
  },
  { // Barselona: basilica spires
    wall: '#f8efe3', roof: '#c97b2a', lit: '#ffe08a', roofShape: 1,
    landmark: [0, 1, 2, 3].map((i) => `<path d="M${28 + i * 16} 138 v-${60 + (i % 2 ? 24 : 0)} q6 -${18 + (i % 2 ? 6 : 0)} 12 0 v${60 + (i % 2 ? 24 : 0)}z"/>`).join('') + '<rect x="20" y="112" width="80" height="26"/>',
    deco: palm(168) + palm(312),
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
