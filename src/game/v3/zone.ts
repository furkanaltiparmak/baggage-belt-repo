// Screen geometry handed to the designer's theme code (docs/design/temalar-v3.md, "Geometri").

/** Where everything is on this screen, in game units (the stage is 780 wide; the view may be wider). */
export interface Zone {
  /** The whole screen: left, right, top, bottom, width, height (top is 0, bottom the view's height). */
  L: number; R: number; T: number; B: number; W: number; H: number;
  /** The board with its frame (decorGeo().garage). */
  g: { x: number; y: number; w: number; h: number };
  gb: number;
  /** Cell size, grid origin (top-left of cell 0,0), columns and rows. */
  cs: number; gx0: number; gy0: number; cols: number; rows: number;
  /** Centres of the cells with a turntable. */
  spins: { x: number; y: number }[];
  barTop: number; roadY: number; beltTop: number; dockTop: number;
  gutL: number; gutR: number; room: number;
  cx: number; stageL: number; stageR: number;
  ground: number;
  /** Board frame padding (gy0 - g.y). */
  pad: number;
  /** Passes of the theme's draw (v3/svg.ts): the far layers only, or the theme's own pieces only. */
  farOnly?: boolean; nearOnly?: boolean;
  /** Landscape: the pieces are drawn in a focus frame round the board; S is the real screen, F the frame. */
  wide?: boolean; S?: Zone; F?: Zone;
}

/** Cell centres, inner junctions and turntables, for the theme's boardFn (prototype NT3_CELLS). */
export function cells(Z: Zone) {
  const { cs, cols, rows } = Z;
  const at = (x: number, y: number) => ({ x: Z.gx0 + (x + 0.5) * cs, y: Z.gy0 + (y + 0.5) * cs });
  const list: { x: number; y: number; c: number; r: number }[] = [];
  const junc: { x: number; y: number; c: number; r: number }[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const p = at(x, y); list.push({ x: p.x, y: p.y, c: x, r: y }); }
  for (let y = 1; y < rows; y++) for (let x = 1; x < cols; x++) { const p = at(x, y); junc.push({ x: p.x - cs / 2, y: p.y - cs / 2, c: x, r: y }); }
  let spin = '';
  for (const p of Z.spins) {
    const k = cs * 0.43, pt = (a: number) => `${p.x + k * Math.cos(a)} ${p.y + k * Math.sin(a)}`;
    spin += `<circle cx="${p.x}" cy="${p.y}" r="${cs * 0.47}" fill="#2b3446"/><path d="M${pt(-2.6)} A${k} ${k} 0 0 1 ${pt(-0.6)} M${pt(0.55)} A${k} ${k} 0 0 1 ${pt(2.55)}" stroke="#ffc72c" stroke-width="4" fill="none" opacity=".9"/>`;
  }
  return { cells: list, junc, spin, cols, rows, cs, ins: 3 };
}
