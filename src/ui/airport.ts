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

// Dusk skies (Night Terminal design system): deep top, warm horizon, one pair per city.
const SKIES = [
  ['#2b3a8f', '#ff9e7a'], ['#3b2466', '#ffb36b'], ['#26205e', '#e58bff'], ['#123f5c', '#7fe0c0'],
  ['#3a2a6b', '#ffd36b'], ['#3d1d4f', '#ff8a7a'], ['#1e2a78', '#9ab8ff'], ['#1f3a4a', '#c6f08a'],
];

/**
 * Flat illustration of a city's airport. `built` pieces are drawn solid, the next one pulses as a
 * dashed outline, the rest are faint outlines, so the player always sees what comes next.
 */
export function airportSvg(city: number, built: number, popIndex = -1): string {
  const [skyTop, skyBottom] = SKIES[city % SKIES.length];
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
      <path d="M18 98 L90 80 L162 98 Z" class="f2"/>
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
  return `<svg class="airport" viewBox="0 0 320 200" aria-hidden="true">
    <defs><linearGradient id="sky${city}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${skyTop}"/><stop offset="1" stop-color="${skyBottom}"/></linearGradient></defs>
    <rect width="320" height="200" fill="url(#sky${city})"/>
    <circle cx="262" cy="40" r="16" fill="#fff6d8" opacity=".9"/><circle cx="262" cy="40" r="28" fill="#fff6d8" opacity=".15"/>
    <g fill="#0b0d2e" opacity=".35">${skyline}</g>
    <rect x="0" y="138" width="320" height="62" fill="#2f5d47"/>
    <rect x="0" y="138" width="320" height="6" fill="#3f7a5c"/>
    ${piece.runway}${piece.terminal}${piece.tower}${piece.hangar}${piece.plane}
  </svg>`;
}
