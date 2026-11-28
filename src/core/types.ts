// Core data types. Pure TypeScript: no engine imports, so the rules can be tested in Node.

/** 0 = up, 1 = right, 2 = down, 3 = left */
export type Dir = 0 | 1 | 2 | 3;
export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;

/** Seats per luggage cart. */
export const CAP = 3;
/** Most loading docks a level can ever have (base + extras). */
export const MAX_DOCKS = 7;

export type Tier = 'easy' | 'normal' | 'hard' | 'super';

export interface CartDef {
  id: number;
  color: number;
  x: number;
  y: number;
  dir: Dir;
  /** Colour is shown as "?" until the cart has a clear way out. */
  hidden: boolean;
  /** Customs lock: the cart cannot leave until this many carts have departed (0 = none). */
  lock: number;
  /** Baggage train: 0 = single cart, 1 = tug (front), 2 = trailer (behind its tug). */
  role: 0 | 1 | 2;
  /** For a tug: its trailer's id. For a trailer: its tug's id. Otherwise -1. */
  link: number;
}

export interface LevelDef {
  id: number;
  tier: Tier;
  cols: number;
  rows: number;
  colors: number;
  carts: CartDef[];
  /** Colours of the suitcases, in the order they drop onto the belt. */
  queue: number[];
  beltCap: number;
  docks: number;
  /** End index (exclusive) in `queue` of each flight (wave). */
  flights: number[];
}

export interface Item {
  uid: number;
  color: number;
}

export interface DockSlot {
  cartId: number;
  color: number;
  filled: number;
}

export type SimEvent =
  | { t: 'exit'; cartId: number; dock: number; crane: boolean }
  | { t: 'unlock'; cartId: number }
  | { t: 'board'; uid: number; slot: number; dock: number; seat: number }
  | { t: 'depart'; dock: number; cartId: number }
  | { t: 'spawn'; uid: number; color: number; slot: number }
  | { t: 'reveal'; cartId: number }
  | { t: 'flight'; index: number }
  | { t: 'sort'; moves: { slot: number; from: number; to: number }[] }
  | { t: 'dockAdded'; dock: number }
  | { t: 'win' }
  | { t: 'fail' };
