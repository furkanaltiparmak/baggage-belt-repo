// Core data types. Pure TypeScript: no engine imports, so the rules can be tested in Node.

/** 0 = up, 1 = right, 2 = down, 3 = left; diagonals 4 = up-right, 5 = down-right, 6 = down-left, 7 = up-left. */
export type Dir = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const DX = [0, 1, 0, -1, 1, 1, -1, -1] as const;
export const DY = [-1, 0, 1, 0, -1, 1, 1, -1] as const;
/** Heading of each direction in degrees, clockwise from up. */
export const DIR_DEG = [0, 90, 180, 270, 45, 135, 225, 315] as const;
export const isDiagonal = (d: Dir) => d >= 4;

/**
 * The first cart in the way of a cart at (x, y) heading `dir`, or -1 if the way out is clear.
 * `grid` holds a cart id per cell (-1 = empty). A diagonal cart cannot slip between two corners:
 * each diagonal step also needs both cells beside it empty (for up-right: the one above and the
 * one to the right), so it can only go once those carts have left.
 */
export function firstBlocker(grid: ArrayLike<number>, cols: number, rows: number, x: number, y: number, dir: Dir): number {
  const dx = DX[dir], dy = DY[dir];
  const at = (a: number, b: number) => (a >= 0 && b >= 0 && a < cols && b < rows ? grid[b * cols + a] : -1);
  let cx = x, cy = y;
  for (;;) {
    const nx = cx + dx, ny = cy + dy;
    if (dx && dy) {
      const side = at(nx, cy) !== -1 ? at(nx, cy) : at(cx, ny);
      if (side !== -1) return side;
    }
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) return -1;
    const g = grid[ny * cols + nx];
    if (g !== -1) return g;
    cx = nx;
    cy = ny;
  }
}

/** Seats per luggage cart (a long cart has twice as many). */
export const CAP = 3;
export const LONG_CAP = 6;
/** Grid codes for obstacles: a barrier is BARRIER + index, a closed gate is GATE + index. */
export const BARRIER = 10000;
export const GATE = 20000;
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
  /**
   * 0 = single cart, 1 = tug (front of a baggage train), 2 = trailer (behind its tug),
   * 3 = long cart: one vehicle over two cells (this one and the one behind it), 6 seats, one dock.
   */
  role: 0 | 1 | 2 | 3;
  /** For a tug: its trailer's id. For a trailer: its tug's id. Otherwise -1. */
  link: number;
  /** On a turntable: turns a quarter clockwise every time a cart (or train) leaves the garage. */
  spin?: boolean;
  /** In the fog: direction and colour stay hidden until the cart has a clear way out. */
  fog?: boolean;
  /** Single carts only: a mini cart has 2 seats, a van 4 (default 3). */
  seats?: 2 | 4;
}

/** A coloured barrier on an empty cell: it lifts once a cart of its colour flies off. */
export interface BarrierDef { x: number; y: number; color: number }
/** A gate on an empty cell: it opens and closes every time a cart (or train) leaves the garage. */
export interface GateDef { x: number; y: number; open: boolean }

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
  barriers?: BarrierDef[];
  gates?: GateDef[];
}

/** Cells a cart stands on: two for a long cart (head, then the cell behind it). */
export function cellsOf(c: { x: number; y: number; dir: Dir; role: number }): [number, number][] {
  return c.role === 3 ? [[c.x, c.y], [c.x - DX[c.dir], c.y - DY[c.dir]]] : [[c.x, c.y]];
}
export const capOf = (c: { role: number; seats?: number }) => (c.role === 3 ? LONG_CAP : c.role === 0 && c.seats ? c.seats : CAP);

export interface Item {
  uid: number;
  color: number;
}

export interface DockSlot {
  cartId: number;
  color: number;
  filled: number;
  cap: number;
  /** Arrival order: bags board the cart that docked first, whichever dock it is on. */
  seq: number;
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
  | { t: 'turn'; ids: number[] }
  | { t: 'gates'; open: boolean[] }
  | { t: 'barrier'; idx: number[] }
  /** Gates and turntables moved on their own because nothing could leave the garage. */
  | { t: 'unstick' }
  | { t: 'win' }
  | { t: 'fail' };
