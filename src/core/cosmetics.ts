// 1.3.0 cosmetics (Tug & Tag): vehicle looks, bag patterns, belt-and-dock styles and sets of the three.
// Only the look changes: colours, headlights and the rules stay the same. Every item is bought with
// coins; its price comes from the panel's shop catalog (`shop.items[id].price`), with the defaults
// below when the panel has not answered. No Phaser here: the panel contract, the save and the tests
// read the same lists.

/** The ids the panel uses (keep in step with server/railway's catalog). */
export const CARS = ['car-old', 'car-toy', 'car-van', 'car-vip', 'car-cargo', 'car-race', 'car-offroad'] as const;
export const BAGS = ['bag-leather', 'bag-plaid', 'bag-sticker', 'bag-metal', 'bag-straw', 'bag-dots'] as const;
export const BELTS = ['belt-rubber', 'belt-wood', 'belt-roller', 'belt-rail', 'belt-neon'] as const;
export const SETS = ['set-retro', 'set-cargo', 'set-toy', 'set-night'] as const;

export type CarId = (typeof CARS)[number];
export type BagId = (typeof BAGS)[number];
export type BeltId = (typeof BELTS)[number];
export type SetId = (typeof SETS)[number];
/** The three slots a player dresses; '' is the standard look (nothing picked). */
export type Slot = 'car' | 'bag' | 'belt';
export type LookKind = Slot | 'set';

/** What each set puts on (vehicle, bag, belt). */
export const SET_PARTS: Record<SetId, [CarId, BagId, BeltId]> = {
  'set-retro': ['car-old', 'bag-leather', 'belt-wood'],
  'set-cargo': ['car-cargo', 'bag-metal', 'belt-roller'],
  'set-toy': ['car-toy', 'bag-dots', 'belt-rubber'],
  'set-night': ['car-race', 'bag-sticker', 'belt-neon'],
};

/**
 * Built-in prices in coins (the panel's defaults). A set's entry here is only its full price for the
 * catalog's defaults: what a player pays comes from setPrice (its missing parts less the set discount).
 */
export const LOOK_PRICES: Record<string, number> = {
  'car-old': 2000, 'car-toy': 2000, 'car-van': 2500, 'car-vip': 4000, 'car-cargo': 2500, 'car-race': 3000, 'car-offroad': 3000,
  'bag-leather': 1500, 'bag-plaid': 1500, 'bag-sticker': 1800, 'bag-metal': 1800, 'bag-straw': 1200, 'bag-dots': 1200,
  'belt-rubber': 1000, 'belt-wood': 1200, 'belt-roller': 1500, 'belt-rail': 2000, 'belt-neon': 2000,
  'set-retro': 4200, 'set-cargo': 5200, 'set-toy': 3700, 'set-night': 6100,
};

/** Set discount in percent when the panel does not say (`setDiscount`). */
export const SET_DISCOUNT_DEFAULT = 10;

/**
 * A set price rounded down (the panel uses the same rule): from 1000 up to a hundred (2750 → 2700,
 * 4230 → 4200), under 1000 to ten (945 → 940, 270 → 270).
 */
export function roundSetPrice(raw: number): number {
  const step = raw >= 1000 ? 100 : 10;
  return Math.floor(raw / step + 1e-9) * step;
}

/**
 * What a set costs a player: the prices of the parts they do not own yet, less `discount` percent,
 * rounded down by roundSetPrice. `full` is those parts bought one by one, `missing` how many there are.
 * With every part owned the set is owned: price 0, missing 0. A total that rounds to 0 keeps its price
 * undiscounted, so a set is never free by rounding.
 */
export function setPrice(id: SetId, priceOf: (part: string) => number, owned: readonly string[], discount = SET_DISCOUNT_DEFAULT) {
  const left = SET_PARTS[id].filter((p) => !owned.includes(p));
  const full = left.reduce((a, p) => a + priceOf(p), 0);
  const d = Math.min(90, Math.max(0, Math.round(discount)));
  const cut = roundSetPrice((full * (100 - d)) / 100);
  return { price: cut > 0 ? cut : full, full, missing: left.length };
}

export const LOOKS: string[] = [...SETS, ...CARS, ...BAGS, ...BELTS];

/** The kind of a look id ("car-old" → car), or null for anything else (a theme, an effect). */
export function lookKind(id: string): LookKind | null {
  const k = id.split('-')[0];
  return k === 'car' || k === 'bag' || k === 'belt' || k === 'set' ? (LOOKS.includes(id) ? k : null) : null;
}

export const isCar = (id: string): id is CarId => (CARS as readonly string[]).includes(id);
export const isBag = (id: string): id is BagId => (BAGS as readonly string[]).includes(id);
export const isBelt = (id: string): id is BeltId => (BELTS as readonly string[]).includes(id);
export const isSet = (id: string): id is SetId => (SETS as readonly string[]).includes(id);

/** The looks in use, after checking they are owned (anything else falls back to the standard look). */
export interface Outfit { car: CarId | ''; bag: BagId | ''; belt: BeltId | '' }
export function outfitOf(worn: { car: string; bag: string; belt: string }, owns: (id: string) => boolean): Outfit {
  return {
    car: isCar(worn.car) && owns(worn.car) ? worn.car : '',
    bag: isBag(worn.bag) && owns(worn.bag) ? worn.bag : '',
    belt: isBelt(worn.belt) && owns(worn.belt) ? worn.belt : '',
  };
}

/** Owning a set means owning its parts: buying one adds the set and the three parts. */
export function grantLook(owned: readonly string[], id: string): string[] {
  const add = isSet(id) ? [id, ...SET_PARTS[id]] : [id];
  return [...owned, ...add.filter((x) => !owned.includes(x))];
}

/** A set counts as owned once all three of its parts are (bought one by one, say). */
export function ownsLook(owned: readonly string[], id: string): boolean {
  if (isSet(id)) return owned.includes(id) || SET_PARTS[id].every((p) => owned.includes(p));
  return owned.includes(id);
}

/**
 * The save before 1.3.0 kept apron themes (`theme:snow` in owned, `theme` in use). Themes are gone:
 * their ids leave every list (owned, seen, tried) and the field in use. Coins for bought themes are
 * given back by hand from the panel, never here. Returns true when anything changed.
 */
export function dropThemes(s: { owned: string[]; seenNew: Record<string, number>; tried: string[] } & Record<string, unknown>): boolean {
  const isTheme = (id: string) => id.startsWith('theme:');
  let changed = false;
  if (s.owned.some(isTheme)) {
    s.owned = s.owned.filter((id) => !isTheme(id));
    changed = true;
  }
  if (s.tried.some(isTheme)) {
    s.tried = s.tried.filter((id) => !isTheme(id));
    changed = true;
  }
  for (const id of Object.keys(s.seenNew)) {
    if (isTheme(id)) {
      const { [id]: _drop, ...rest } = s.seenNew;
      void _drop;
      s.seenNew = rest;
      changed = true;
    }
  }
  if ('theme' in s) {
    delete s.theme;
    changed = true;
  }
  if ('giftDone' in s) {
    delete s.giftDone;
    changed = true;
  }
  return changed;
}
