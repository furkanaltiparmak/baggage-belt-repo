// Postcard art for the stops (Tug & Tag 1.3.0). The game has 300 postcards: 40 drawn by hand
// (postcard/cities.ts, names in pages.js CITIES), then 260 described in postcard/specs.ts. Each stop
// of the city plan names the card it shows (city_plan.card, sent as the third item of a release's
// cities: [len, names, card]); without it the game falls back to card = stop number % 300, which
// matched the old fixed list but not the panel's own naming order.
import { cityCard as handDrawn, CARD_COUNT as HAND_DRAWN } from './postcard/cities.ts';
import { compose } from './postcard/kit.ts';
import { SPECS } from './postcard/specs.ts';
import { CITIES } from './pages.js';
import { esc } from './ui.js';

export const CARD_TOTAL = HAND_DRAWN + SPECS.length;
/** Turkish name of card i ("İstanbul 2" for the second İstanbul card). */
export const cardName = (i) => (i < HAND_DRAWN ? CITIES[i] : SPECS[i - HAND_DRAWN].n.split('|')[0]);
export const isCard = (v) => Number.isInteger(v) && v >= 0 && v < CARD_TOTAL;

/** The card's picture as an SVG string (no frame). */
export function cardSvg(i) {
  const c = i < HAND_DRAWN ? handDrawn(i) : compose(SPECS[i - HAND_DRAWN], i);
  return `<svg class="lvsvg" viewBox="0 0 320 200" role="img" aria-label="${esc(cardName(i))}"><defs><linearGradient id="k${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset="1" stop-color="${c.sky[1]}"/></linearGradient><clipPath id="q${i}"><rect width="320" height="200"/></clipPath></defs><g clip-path="url(#q${i})"><rect width="320" height="200" fill="url(#k${i})"/>${c.pieces.join('')}</g></svg>`;
}

const key = (s) => String(s ?? '').trim().toLocaleLowerCase('tr-TR');
// Built on first use (pages.js and this module import each other through citiespage.js).
let byName = null;
function names() {
  if (!byName) {
    byName = new Map();
    for (let i = 0; i < CARD_TOTAL; i++) if (!byName.has(key(cardName(i)))) byName.set(key(cardName(i)), i);
  }
  return byName;
}

/**
 * The card drawn for a stop name (Turkish), or null when no card has that city. "Londra 2" takes the
 * second Londra card when the game has one, else the first.
 */
export function cardForName(tr) {
  const name = String(tr ?? '').trim();
  const map = names();
  if (map.has(key(name))) return map.get(key(name));
  const m = / (\d+)$/.exec(name);
  return m ? map.get(key(name.slice(0, m.index))) ?? null : null;
}

/**
 * The card a plan stop shows: its own (city_plan.card), else the one drawn for its name, else the game's
 * old rule (stop number). Always a valid card, so every release names one for each stop.
 */
export function cardOf(c) {
  if (isCard(c.card)) return c.card;
  const byName = c.names ? cardForName(String(c.names).split('|')[0]) : null;
  return byName ?? c.idx % CARD_TOTAL;
}

/**
 * A name for a stop showing a card another stop already shows: " 2", " 3"… on every language, unless
 * the name already ends in a number. `others` = how many other stops show the same card.
 */
export function withRound(parts, others) {
  if (!others || / \d+$/.test(parts[0] ?? '')) return parts;
  return parts.map((x) => (x ? `${x} ${others + 1}` : x));
}
