import { CAP, MAX_DOCKS, firstBlocker, type DockSlot, type Item, type LevelDef, type SimEvent } from './types.ts';

export type Status = 'play' | 'win' | 'fail';

/**
 * The rules of the game, with no rendering.
 *
 * A tap sends a cart from the garage to the first free loading dock. Then every suitcase on the
 * belt that matches a docked cart boards it, full carts leave, and the belt refills from the
 * queue, until nothing changes. The level is lost when every dock holds a cart and nothing on
 * the belt fits any of them.
 */
export class Sim {
  readonly lvl: LevelDef;
  grid: Int16Array;
  inGarage: Uint8Array;
  revealed: Uint8Array;
  unlocked: Uint8Array;
  docks: (DockSlot | null)[];
  dockCount: number;
  belt: (Item | null)[];
  queue: Item[];
  qi = 0;
  dockSeq = 0;
  departed = 0;
  boarded: Uint8Array;
  minUnboarded = 0;
  flightIdx = 0;
  status: Status = 'play';
  events: SimEvent[] | null;

  constructor(lvl: LevelDef, withEvents = true) {
    this.lvl = lvl;
    this.events = withEvents ? [] : null;
    this.grid = new Int16Array(lvl.cols * lvl.rows).fill(-1);
    this.inGarage = new Uint8Array(lvl.carts.length).fill(1);
    this.revealed = new Uint8Array(lvl.carts.length);
    this.unlocked = new Uint8Array(lvl.carts.length);
    for (const c of lvl.carts) {
      this.grid[c.y * lvl.cols + c.x] = c.id;
      if (!c.hidden) this.revealed[c.id] = 1;
      if (!c.lock) this.unlocked[c.id] = 1;
    }
    this.docks = new Array(MAX_DOCKS).fill(null);
    this.dockCount = lvl.docks;
    this.queue = lvl.queue.map((color, uid) => ({ uid, color }));
    this.boarded = new Uint8Array(lvl.queue.length);
    this.belt = new Array(lvl.beltCap).fill(null);
    for (let s = 0; s < lvl.beltCap && this.qi < this.queue.length; s++) this.belt[s] = this.queue[this.qi++];
    this.revealOpen();
    this.events = withEvents ? [] : null;
  }

  clone(): Sim {
    const s: Sim = Object.create(Sim.prototype);
    Object.assign(s, this);
    s.grid = this.grid.slice();
    s.inGarage = this.inGarage.slice();
    s.revealed = this.revealed.slice();
    s.unlocked = this.unlocked.slice();
    s.docks = this.docks.map((d) => (d ? { ...d } : null));
    s.belt = this.belt.slice();
    s.queue = this.queue.slice();
    s.boarded = this.boarded.slice();
    s.events = null;
    s.dockPicker = null;
    return s;
  }

  private emit(e: SimEvent) {
    this.events?.push(e);
  }

  /** Events produced since the last call, for the renderer to animate. */
  takeEvents(): SimEvent[] {
    const e = this.events ?? [];
    this.events = this.events ? [] : null;
    return e;
  }

  cartsLeft() {
    return this.lvl.carts.length - this.departed;
  }

  /** Can this cart (or the train it belongs to) be sent now? Trailers answer for their tug. */
  isOpen(id: number): boolean {
    const c = this.lvl.carts[id];
    if (c.role === 2) return this.isOpen(c.link);
    if (!this.inGarage[id]) return false;
    if (c.lock > this.departed) return false;
    return this.pathClear(id);
  }

  isLocked(id: number): boolean {
    const c = this.lvl.carts[id];
    const lead = c.role === 2 ? this.lvl.carts[c.link] : c;
    return lead.lock > this.departed;
  }

  /** Docks a tap on this cart needs: two for a baggage train. */
  need(id: number): number {
    return this.lvl.carts[id].role ? 2 : 1;
  }

  freeDocks(): number {
    let n = 0;
    for (let d = 0; d < this.dockCount; d++) if (!this.docks[d]) n++;
    return n;
  }

  canMove(): boolean {
    return this.movableCarts().length > 0;
  }

  /** Open carts that also fit in the free docks right now. */
  movableCarts(): number[] {
    const free = this.freeDocks();
    if (!free) return [];
    return this.openCarts().filter((id) => this.need(id) <= free);
  }

  private pathClear(id: number): boolean {
    const c = this.lvl.carts[id];
    return firstBlocker(this.grid, this.lvl.cols, this.lvl.rows, c.x, c.y, c.dir) === -1;
  }

  /** The cart standing first in the way of `id`, or -1. */
  blockerOf(id: number): number {
    if (this.lvl.carts[id].role === 2) return this.blockerOf(this.lvl.carts[id].link);
    const c = this.lvl.carts[id];
    return firstBlocker(this.grid, this.lvl.cols, this.lvl.rows, c.x, c.y, c.dir);
  }

  /**
   * Which free dock a sent cart takes. Docks are interchangeable for the rules, so the renderer
   * may pick one (for example the one whose last cart has already driven off on screen).
   * Without a picker: the first free dock.
   */
  dockPicker: ((free: number[]) => number) | null = null;

  freeDock(): number {
    const free: number[] = [];
    for (let d = 0; d < this.dockCount; d++) if (!this.docks[d]) free.push(d);
    if (!free.length) return -1;
    if (this.dockPicker) {
      const d = this.dockPicker(free);
      if (free.includes(d)) return d;
    }
    return free[0];
  }

  openCarts(): number[] {
    const out: number[] = [];
    for (let i = 0; i < this.inGarage.length; i++)
      if (this.inGarage[i] && this.lvl.carts[i].role !== 2 && this.isOpen(i)) out.push(i);
    return out;
  }

  /** Send a cart to a dock. `crane` ignores carts in the way. Returns false if not allowed. */
  send(id: number, crane = false): boolean {
    if (this.lvl.carts[id].role === 2) id = this.lvl.carts[id].link;
    if (this.status !== 'play' || !this.inGarage[id]) return false;
    if (!crane && !this.isOpen(id)) return false;
    const lead = this.lvl.carts[id];
    const ids = lead.role === 1 ? [id, lead.link] : [id];
    if (this.freeDocks() < ids.length) return false;
    for (const cid of ids) {
      const c = this.lvl.carts[cid];
      const d = this.freeDock();
      this.grid[c.y * this.lvl.cols + c.x] = -1;
      this.inGarage[cid] = 0;
      if (!this.revealed[cid]) {
        this.revealed[cid] = 1;
        this.emit({ t: 'reveal', cartId: cid });
      }
      this.docks[d] = { cartId: cid, color: c.color, filled: 0, seq: this.dockSeq++ };
      this.emit({ t: 'exit', cartId: cid, dock: d, crane });
    }
    this.settle();
    this.revealOpen();
    this.checkEnd();
    return true;
  }

  addDock(): boolean {
    if (this.dockCount >= MAX_DOCKS) return false;
    this.dockCount++;
    this.emit({ t: 'dockAdded', dock: this.dockCount - 1 });
    if (this.status === 'fail' && this.canMove()) this.status = 'play';
    return true;
  }

  /** Continue after a fail: an extra dock if that unblocks play, otherwise sort the belt. */
  rescue(): boolean {
    if (this.dockCount < MAX_DOCKS) {
      const probe = this.clone();
      probe.addDock();
      if (probe.canMove()) return this.addDock();
    }
    if (this.sortBelt()) return true;
    return this.addDock();
  }

  /**
   * Belt sorter booster: for every seat still empty in a docked cart, bring the matching
   * suitcase forward from the queue, swapping out suitcases no docked cart wants.
   */
  sortBelt(): boolean {
    if (this.status === 'win') return false;
    const need = new Map<number, number>();
    for (let d = 0; d < this.dockCount; d++) {
      const ds = this.docks[d];
      if (ds) need.set(ds.color, (need.get(ds.color) ?? 0) + CAP - ds.filled);
    }
    if (!need.size) return false;
    const onBelt = new Map<number, number>();
    for (const it of this.belt) if (it) onBelt.set(it.color, (onBelt.get(it.color) ?? 0) + 1);
    // Slots whose suitcase nobody docked wants (or wants more of than needed).
    const spare: number[] = [];
    const kept = new Map<number, number>();
    for (let s = 0; s < this.belt.length; s++) {
      const it = this.belt[s];
      if (!it) continue;
      const k = kept.get(it.color) ?? 0;
      if (k < (need.get(it.color) ?? 0)) kept.set(it.color, k + 1);
      else spare.push(s);
    }
    const moves: { slot: number; from: number; to: number }[] = [];
    for (const [color, n] of need) {
      let missing = n - (onBelt.get(color) ?? 0);
      for (let j = this.qi; j < this.queue.length && missing > 0 && spare.length; j++) {
        if (this.queue[j].color !== color) continue;
        const s = spare.shift()!;
        const out = this.belt[s]!;
        this.belt[s] = this.queue[j];
        this.queue[j] = out;
        moves.push({ slot: s, from: out.uid, to: this.belt[s]!.uid });
        missing--;
      }
    }
    if (!moves.length) return false;
    this.emit({ t: 'sort', moves });
    if (this.status === 'fail') this.status = 'play';
    this.settle();
    this.revealOpen();
    this.checkEnd();
    return true;
  }

  /** Occupied docks, earliest arrival first. */
  private dockOrder(): number[] {
    const out: number[] = [];
    for (let d = 0; d < this.dockCount; d++) if (this.docks[d]) out.push(d);
    return out.sort((a, b) => this.docks[a]!.seq - this.docks[b]!.seq);
  }

  private settle() {
    const cap = this.belt.length;
    let changed = true;
    while (changed) {
      changed = false;
      for (const d of this.dockOrder()) {
        const ds = this.docks[d]!;
        for (let s = 0; s < cap && ds.filled < CAP; s++) {
          const it = this.belt[s];
          if (it && it.color === ds.color) {
            this.belt[s] = null;
            this.emit({ t: 'board', uid: it.uid, slot: s, dock: d, seat: ds.filled });
            ds.filled++;
            this.boarded[it.uid] = 1;
            changed = true;
          }
        }
      }
      for (let d = 0; d < this.dockCount; d++) {
        const ds = this.docks[d];
        if (ds && ds.filled === CAP) {
          this.docks[d] = null;
          this.departed++;
          this.emit({ t: 'depart', dock: d, cartId: ds.cartId });
          changed = true;
        }
      }
      this.checkFlights();
      for (let s = 0; s < cap && this.qi < this.queue.length; s++) {
        if (!this.belt[s]) {
          const it = this.queue[this.qi++];
          this.belt[s] = it;
          this.emit({ t: 'spawn', uid: it.uid, color: it.color, slot: s });
          changed = true;
        }
      }
    }
  }

  private checkFlights() {
    while (this.minUnboarded < this.boarded.length && this.boarded[this.minUnboarded]) this.minUnboarded++;
    const f = this.lvl.flights;
    while (this.flightIdx < f.length && this.minUnboarded >= f[this.flightIdx]) {
      this.emit({ t: 'flight', index: this.flightIdx });
      this.flightIdx++;
    }
  }

  private emitUnlocks() {
    for (const c of this.lvl.carts) {
      if (!this.unlocked[c.id] && c.lock <= this.departed) {
        this.unlocked[c.id] = 1;
        if (this.inGarage[c.id]) this.emit({ t: 'unlock', cartId: c.id });
      }
    }
  }

  private revealOpen() {
    this.emitUnlocks();
    for (const c of this.lvl.carts) {
      if (!this.revealed[c.id] && this.inGarage[c.id] && this.isOpen(c.id)) {
        this.revealed[c.id] = 1;
        this.emit({ t: 'reveal', cartId: c.id });
      }
    }
  }

  private checkEnd() {
    if (this.departed === this.lvl.carts.length) {
      this.status = 'win';
      this.emit({ t: 'win' });
    } else if (!this.canMove()) {
      this.status = 'fail';
      this.emit({ t: 'fail' });
    }
  }

  /** Compact state key for the solver (boosters not used there). */
  key(): string {
    const ds: string[] = [];
    for (let d = 0; d < this.dockCount; d++) {
      const x = this.docks[d];
      if (x) ds.push(x.color * 4 + x.filled + '');
    }
    ds.sort();
    return String.fromCharCode(...this.inGarage) + '|' + ds.join(',');
  }
}
