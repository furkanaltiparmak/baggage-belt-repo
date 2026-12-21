import { BAG_DARK_HEX, BAG_HEX, symbolsOn } from '../game/palette.ts';
// Inline SVG icons (no icon font, no network).
const svg = (body: string, vb = '0 0 24 24', cls = '') => `<svg viewBox="${vb}" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${body}</svg>`;

export const icon = {
  coin: svg('<circle cx="12" cy="12" r="10" fill="#f8c33a"/><circle cx="12" cy="12" r="7.2" fill="#fbd35d" stroke="#e0a21b" stroke-width="1.4"/><path d="M10 8.5h3.2a2 2 0 0 1 0 4H10.6v3" fill="none" stroke="#c9860c" stroke-width="2" stroke-linecap="round"/>'),
  levels: svg('<rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor"/><path d="M17.25 13.6l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" fill="currentColor"/>'),
  // back, next and arrow point the way the page reads: mirrored in right-to-left languages (style.css svg.fl).
  back: svg('<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>', undefined, 'fl'),
  next: svg('<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>', undefined, 'fl'),
  gear: svg('<path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zm8.3 4.6-1.9.6a6.8 6.8 0 0 1-.6 1.5l.9 1.8-1.7 1.7-1.8-.9a6.8 6.8 0 0 1-1.5.6l-.6 1.9h-2.4l-.6-1.9a6.8 6.8 0 0 1-1.5-.6l-1.8.9-1.7-1.7.9-1.8a6.8 6.8 0 0 1-.6-1.5l-1.9-.6v-2.4l1.9-.6c.1-.5.3-1 .6-1.5l-.9-1.8 1.7-1.7 1.8.9c.5-.3 1-.5 1.5-.6l.6-1.9h2.4l.6 1.9c.5.1 1 .3 1.5.6l1.8-.9 1.7 1.7-.9 1.8c.3.5.5 1 .6 1.5l1.9.6z" fill="currentColor"/>'),
  home: svg('<path d="M3 11.2 12 4l9 7.2V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
  boost: svg('<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>'),
  plus: svg('<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>'),
  play: svg('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
  ad: svg('<path fill-rule="evenodd" fill="currentColor" d="M6 5h12a3.5 3.5 0 0 1 3.5 3.5v7A3.5 3.5 0 0 1 18 19H6a3.5 3.5 0 0 1-3.5-3.5v-7A3.5 3.5 0 0 1 6 5zm4 4v6l5-3z"/>'),
  lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>'),
  shop: svg('<path d="M4 9h16l-1.3 10.2a2 2 0 0 1-2 1.8H7.3a2 2 0 0 1-2-1.8z" fill="currentColor"/><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="currentColor" stroke-width="2.2"/>'),
  gift: svg('<rect x="3.5" y="9" width="17" height="11.5" rx="2" fill="currentColor"/><rect x="2.5" y="7" width="19" height="4" rx="1.5" fill="currentColor"/><path d="M12 7v13.5" stroke="#fff" stroke-width="2"/><path d="M12 7c-1.5-3.5-5.5-3.5-5-1 .3 1.3 2.5 1 5 1zm0 0c1.5-3.5 5.5-3.5 5-1-.3 1.3-2.5 1-5 1z" fill="none" stroke="currentColor" stroke-width="1.8"/>'),
  crane: svg('<path d="M4 21V4h11l5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M4 4l6 5M15 4v7" stroke="currentColor" stroke-width="2"/><path d="M12.5 13.5h5l-.8 3.5h-3.4z" fill="currentColor"/><path d="M2 21h8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'),
  sorter: svg('<rect x="2" y="15" width="20" height="5" rx="2.5" fill="currentColor"/><rect x="4" y="6" width="6" height="7" rx="1.6" fill="currentColor"/><rect x="14" y="6" width="6" height="7" rx="1.6" fill="currentColor" opacity=".6"/><path d="M10.5 4.5c1.4-1.4 3.6-1.4 5 0M16 3.5v1.6h-1.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  dock: svg('<rect x="3" y="5" width="18" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 8v6M9 11h6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M3 20h18" stroke="currentColor" stroke-width="2.4" stroke-dasharray="3 2.4"/>'),
  star: svg('<path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z" fill="#fbbf24" stroke="#d97706" stroke-width="1.2" stroke-linejoin="round"/>'),
  starEmpty: svg('<path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="1.2" stroke-linejoin="round"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  bag: svg('<rect x="4" y="7" width="16" height="13" rx="3" fill="currentColor"/><path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 7v13M16 7v13" stroke="#000" stroke-opacity=".18" stroke-width="2"/>'),
  noads: svg('<path fill-rule="evenodd" fill="currentColor" d="M6 5h12a3.5 3.5 0 0 1 3.5 3.5v7A3.5 3.5 0 0 1 18 19H6a3.5 3.5 0 0 1-3.5-3.5v-7A3.5 3.5 0 0 1 6 5zm4 4v6l5-3z"/><path d="M3 3l18 18" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/>'),
  warn: svg('<path d="M10.3 3.6 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 9v4.5M12 16.6v.4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  ltag: svg('<path d="M3.5 12V4.5a1 1 0 0 1 1-1H12l8.5 8.5-8 8z" fill="currentColor"/><circle cx="8" cy="8" r="1.8" fill="#fff"/><path d="M8 8 3 2.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'),
  plane: svg('<path d="M21 15.5v-2L13 9V4a1.5 1.5 0 0 0-3 0v5l-8 4.5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" fill="currentColor"/>'),
  card: svg('<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 9h5M13 12h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="6" y="9" width="4" height="5" fill="currentColor"/>'),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>', undefined, 'fl'),
  share: svg('<path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  /** 1.2.0: the streak's luggage tag, a calendar (daily puzzle), clock, trophy (records), start again, a green tick in a circle. */
  stag: svg('<path d="M6 7l4-4h4l4 4v13a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="7.5" r="1.6" fill="none" stroke="currentColor" stroke-width="1.8"/>'),
  cal: svg('<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></g>'),
  clock: svg('<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></g>'),
  trophy: svg('<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8M9 18h6"/></g>'),
  again: svg('<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v5h5"/></g>'),
  bagTab: svg('<path d="M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3.5" y="6" width="17" height="15" rx="3.5" fill="currentColor"/><path d="M8.5 6v15M15.5 6v15" stroke="rgba(0,0,0,.28)" stroke-width="1.6"/>'),
  flag: svg('<path d="M5 21V4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5 4h12l-2.5 4L17 12H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'),
  okc: svg('<circle cx="12" cy="12" r="11" fill="#2FB37A"/><path d="M7 12.5l3.2 3L17 9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
};

/** The 7th-day chest in its tier's colours (bronze, silver, gold). */
const CHEST_COL = { bronze: ['#D9A066', '#8A5A2B'], silver: ['#C9D0DC', '#6B778E'], gold: ['#FFC72C', '#B88A00'] } as const;
export function chestIcon(tier: keyof typeof CHEST_COL, lid = false) {
  const [a, b] = CHEST_COL[tier];
  return svg(`<rect x="3" y="11" width="18" height="10" rx="1.5" fill="${a}" stroke="${b}" stroke-width="1.5"/><g${lid ? ' class="lid"' : ''}><path d="M3 11V8.5A4.5 4.5 0 0 1 7.5 4h9A4.5 4.5 0 0 1 21 8.5V11z" fill="${a}" stroke="${b}" stroke-width="1.5"/></g><rect x="10.3" y="9.5" width="3.4" height="4.5" rx="1" fill="${b}"/><path d="M3 15h18" stroke="${b}" stroke-width="1.2"/>`);
}
export const CHEST_COLORS = CHEST_COL;

export const BAG_COLORS = BAG_HEX;
export const BAG_DARK = BAG_DARK_HEX;
const BAG_SYMFILL = ['#fff', '#fff', '#111318', '#fff', '#fff', '#111318', '#111318', '#111318'];
/** Symbol of each bag colour (same order as the game's COLORS): circle, square, triangle, plus, diamond, hexagon, heart, star. */
const BAG_SYMS = [
  'M12 5a7 7 0 1 0 .01 0z', 'M5.5 5.5h13v13h-13z', 'M12 4l8.5 15h-17z', 'M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z',
  'M12 3l9 9-9 9-9-9z', 'M12 3.5l7.6 4.4v8.2L12 20.5l-7.6-4.4V7.9z', 'M12 20.5s-8.5-5.2-8.5-11A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.5c0 5.8-8.5 11-8.5 11z',
  'M12 3.2l2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17.1l-5.5 3.1 1.2-6.2-4.6-4.3 6.2-.8z',
];
/**
 * A small suitcase in bag colour `i`, like the game's (game/textures.ts): soft shadow, a darker
 * bottom edge, a light top and two straps; its symbol only in colour-blind mode. Decoration only.
 */
export function bagIcon(i: number) {
  const k = i % 8;
  const sym = symbolsOn() ? `<g transform="translate(11.6 14.2) scale(.7)"><path d="${BAG_SYMS[k]}" fill="${BAG_SYMFILL[k]}"/></g>` : '';
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="36.6" rx="15" ry="2.6" fill="#000" opacity=".28"/><rect x="15" y="5" width="10" height="10" rx="3.5" fill="none" stroke="${BAG_DARK[k]}" stroke-width="2.6"/><rect x="5.5" y="10" width="29" height="25.5" rx="7" fill="${BAG_DARK[k]}"/><rect x="6.6" y="10.9" width="26.8" height="22.4" rx="6.2" fill="${BAG_COLORS[k]}"/><rect x="9" y="12.4" width="22" height="3.4" rx="1.7" fill="#fff" opacity=".32"/>${sym ? '' : `<rect x="12.6" y="13" width="2.3" height="19" rx="1.1" fill="${BAG_DARK[k]}" opacity=".45"/><rect x="25.1" y="13" width="2.3" height="19" rx="1.1" fill="${BAG_DARK[k]}" opacity=".45"/>`}${sym}</svg>`;
}
