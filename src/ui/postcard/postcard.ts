import { CITIES, LANG, t } from '../i18n.ts';
import { cityCard as handDrawn, type CityCard, CARD_COUNT as HAND_DRAWN } from './cities.ts';
import { compose } from './kit.ts';
import { SPECS } from './specs.ts';

/** Every postcard in the game: 40 drawn by hand, then the ones described in specs.ts. */
export const CARD_TOTAL = HAND_DRAWN + SPECS.length;
const composed = new Map<number, CityCard>();
function cityCard(i: number): CityCard {
  const k = i % CARD_TOTAL;
  if (k < HAND_DRAWN) return handDrawn(k);
  let c = composed.get(k);
  if (!c) composed.set(k, (c = compose(SPECS[k - HAND_DRAWN], k)));
  return c;
}

/** Build track: five pieces per city, bought with stars earned by winning levels. */
export const PIECES = ['view', 'streets', 'landmark', 'local', 'finish'] as const;
export type Piece = (typeof PIECES)[number];
export const PIECES_PER_CITY = PIECES.length;
export const CITY_REWARD = 150;

export function pieceName(p: Piece) {
  return t(`pc_${p}` as 'pc_view');
}

/** Star cost of build step `b` (0-based across all cards): grows slowly card by card, then levels off. */
export function costOf(b: number) {
  const card = Math.floor(b / PIECES_PER_CITY);
  return [3, 4, 5, 6, 8][b % PIECES_PER_CITY] + Math.min(card, 12);
}

/** Name on postcard `i`, in the player's language (an empty slot in specs.ts means English). */
export function cityLabel(i: number) {
  const k = i % CARD_TOTAL;
  const round = i >= CARD_TOTAL ? ` ${Math.floor(i / CARD_TOTAL) + 1}` : '';
  if (k < HAND_DRAWN) return CITIES[k] + round;
  const names = SPECS[k - HAND_DRAWN].n.split('|');
  const order = ['tr', 'en', 'de', 'es', 'fr', 'it', 'pt', 'ru', 'ja', 'ko', 'zh'];
  return (names[order.indexOf(LANG)] || names[1] || names[0]) + round;
}

const escXml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

let uid = 0;

/**
 * A city's postcard. `built` pieces are drawn in full; the next one is a dashed yellow outline so
 * the player sees what the next stars buy; the others are faint outlines. With all five built, the
 * city's name is printed across the sky, like on a real postcard.
 */
export function postcardSvg(city: number, built: number, opts: { pop?: number; title?: boolean; label?: string; glow?: boolean } = {}): string {
  const card = cityCard(city);
  const id = `pc${city}-${uid++}`;
  const state = (i: number) => (i < built ? `built${i === opts.pop ? ' pop' : ''}` : i === built ? 'next' : 'ghost');
  // Locked pieces (and the sky until the first piece): about half the colour and a little darker, the
  // picture still readable; the next piece, while the stars cover it, lighter with a soft yellow glow.
  // SVG filters on the elements themselves: CSS filter functions on SVG groups are ignored by WebKit
  // (iOS) and drawn wrongly by Android's WebView.
  const lock = (i: number) => (i < built ? '' : i === built && opts.glow ? ` filter="url(#${id}g)"` : ` filter="url(#${id}l)"`);
  const fx = `<filter id="${id}l" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".42"/><feComponentTransfer><feFuncR type="linear" slope=".7"/><feFuncG type="linear" slope=".7"/><feFuncB type="linear" slope=".72"/></feComponentTransfer></filter>
    <filter id="${id}g" color-interpolation-filters="sRGB" x="-10%" y="-10%" width="120%" height="120%"><feColorMatrix type="saturate" values=".7"/><feComponentTransfer><feFuncR type="linear" slope=".9"/><feFuncG type="linear" slope=".9"/><feFuncB type="linear" slope=".9"/></feComponentTransfer><feDropShadow dx="0" dy="0" stdDeviation="2" flood-color="#FFC72C" flood-opacity=".95"/></filter>`;
  const name = cityLabel(city).toLocaleUpperCase(LANG);
  const title = opts.title !== false && built >= PIECES_PER_CITY
    ? `<g class="pc-title"><text x="14" y="34" font-size="${name.length > 10 ? 22 : 28}" font-family="'Barlow Condensed', 'Arial Narrow', sans-serif" font-weight="700" letter-spacing="1" fill="#FFFFFF" stroke="rgba(17,19,24,.55)" stroke-width="3" paint-order="stroke">${escXml(name)}</text></g>`
    : '';
  const label = opts.label ?? t('postcardOf', { city: cityLabel(city) });
  return `<svg class="postcard" viewBox="0 0 320 200" role="img" aria-label="${escXml(label)}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${card.sky[0]}"/><stop offset="1" stop-color="${card.sky[1]}"/></linearGradient>
    <clipPath id="${id}c"><rect width="320" height="200"/></clipPath>${built < PIECES_PER_CITY ? fx : ''}</defs>
    <g clip-path="url(#${id}c)"><rect class="pcsky" width="320" height="200" fill="url(#${id})"${built > 0 ? '' : ` filter="url(#${id}l)"`}/>
    ${card.pieces.map((p, i) => `<g class="pcp ${state(i)}"${lock(i)}>${p}</g>`).join('')}${title}</g>
  </svg>`;
}
