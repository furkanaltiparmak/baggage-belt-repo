/**
 * Colours of the play screen ("Night Apron"): warm deep-navy surfaces, a dark belt and signage yellow.
 * Every level looks the same so the eye learns where things are, whatever its difficulty. Since 1.3.0
 * this is the only ground: the apron themes are gone (a belt cosmetic only recolours the belt, see
 * cosmetics.ts).
 */
export interface Palette {
  /** Ground around everything. */
  ground: number;
  /** Belt: outer edge, surface, inner track and slats. */
  beltEdge: number; belt: number; beltIn: number; slat: number;
  /** Covers at the belt ends. */
  hood: number;
  /** Dock bays. */
  bay: number; bayLocked: number;
  /** Service road between docks and garage. */
  road: number; roadLine: number;
  /** Parking bays and their edge. */
  cell: number; cellEdge: number;
}

export const BOARD: Palette = {
  ground: 0x181a2e,
  beltEdge: 0x0e1020, belt: 0x2b3047, beltIn: 0x21263a, slat: 0x353c55,
  hood: 0x0e1020,
  bay: 0xffc72c, bayLocked: 0x4b5270,
  road: 0x10121f, roadLine: 0x4b5270,
  cell: 0x212538, cellEdge: 0x343a52,
};
