import type { Box } from '../game/GameScene.ts';

/**
 * Guidance drawn over the game without stopping it: a soft dim with holes, rings around what
 * matters, small labels ("TAP", "NEW") and a tip box next to its target. Positions are game units
 * (the stage is 780 × 1688), turned into percentages so they follow the stage's size.
 */
const W = 780, H = 1688;

const layer = () => {
  let el = document.getElementById('guide');
  if (!el) {
    el = document.createElement('div');
    el.id = 'guide';
    el.className = 'spot-layer';
    document.getElementById('stage')!.insertBefore(el, document.getElementById('modal'));
  }
  return el;
};

const place = (el: HTMLElement, b: Box) => {
  el.style.left = `${(b.x / W) * 100}%`;
  el.style.top = `${(b.y / H) * 100}%`;
  el.style.width = `${(b.w / W) * 100}%`;
  el.style.height = `${(b.h / H) * 100}%`;
};

export const grow = (b: Box, d: number): Box => ({ x: b.x - d, y: b.y - d, w: b.w + 2 * d, h: b.h + 2 * d });

/** A named set of guidance marks; `clear` removes it all. */
export class Guide {
  readonly el: HTMLElement;
  private raf = 0;
  constructor(readonly name: string) {
    Guide.clear(name);
    this.el = document.createElement('div');
    this.el.className = 'spot';
    this.el.dataset.g = name;
    layer().appendChild(this.el);
  }

  static clear(name?: string) {
    layer().querySelectorAll<HTMLElement>(name ? `[data-g="${name}"]` : '[data-g]').forEach((e) => {
      (e as HTMLElement & { _guide?: Guide })._guide?.stop();
      e.remove();
    });
  }

  static has(name: string) {
    return !!layer().querySelector(`[data-g="${name}"]`);
  }

  /** Dims `area` (or the whole screen) except for the holes; optional dotted path on top. */
  dim(holes: Box[], area: Box = { x: 0, y: 0, w: W, h: H }, opacity = 0.6, path = '') {
    const id = `m${Math.random().toString(36).slice(2, 8)}`;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<defs><mask id="${id}"><rect x="${area.x}" y="${area.y}" width="${area.w}" height="${area.h}" rx="24" fill="#fff"/>${holes.map((h) => `<rect x="${h.x}" y="${h.y}" width="${h.w}" height="${h.h}" rx="18" fill="#000"/>`).join('')}</mask></defs>
      <rect width="${W}" height="${H}" fill="rgba(8,10,15,${opacity})" mask="url(#${id})"/>${path}`;
    this.el.appendChild(svg);
    return svg;
  }

  ring(b: Box, cls = '') {
    const r = document.createElement('i');
    r.className = `ring ${cls}`;
    place(r, b);
    this.el.appendChild(r);
    return r;
  }

  chip(text: string, x: number, y: number, cls = '') {
    const c = document.createElement('span');
    c.className = `chip ${cls}`;
    c.textContent = text;
    c.style.left = `${(x / W) * 100}%`;
    c.style.top = `${(y / H) * 100}%`;
    this.el.appendChild(c);
    return c;
  }

  hand(x: number, y: number) {
    const h = document.createElement('i');
    h.className = 'hand';
    h.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M17 22V9.5a3 3 0 0 1 6 0V20l1-.6V17a3 3 0 0 1 6 0v3l.6-.3a3 3 0 0 1 5.4 1.8v9.5c0 6.3-5 11-11.2 11h-1.6c-3.5 0-6.6-1.8-8.4-4.8L9.6 29.6a2.9 2.9 0 0 1 4.6-3.4L17 29z" fill="#F4F1E8" stroke="#111318" stroke-width="2" stroke-linejoin="round"/></svg>';
    h.style.left = `${(x / W) * 100}%`;
    h.style.top = `${(y / H) * 100}%`;
    this.el.appendChild(h);
    return h;
  }

  /**
   * A tip box next to `b` with its pointer on the target's centre: beside it when there is room on
   * that side, otherwise under it (target in the top half) or over it. The small × closes it, and
   * so does a tap anywhere on the tip.
   */
  tip(b: Box, title: string, body: string, onClose?: () => void, tag = '') {
    const tip = document.createElement('div');
    tip.setAttribute('role', 'note');
    tip.innerHTML = `<button class="tipx" aria-label="×">×</button>${tag ? '<em class="tiptag"></em>' : ''}<b></b><span></span>`;
    if (tag) (tip.querySelector('.tiptag') as HTMLElement).textContent = tag;
    (tip.querySelector('b') as HTMLElement).textContent = title;
    (tip.querySelector('span') as HTMLElement).textContent = body;
    const tw = 380, gap = 26, edge = 16, top = 200, bottom = H - 260;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    tip.style.width = `${(tw / W) * 100}%`;
    tip.className = 'tip';
    this.el.appendChild(tip);
    const hh = (tip.offsetHeight / this.el.clientHeight) * H || 160;
    const roomRight = b.x + b.w + gap + tw <= W - edge;
    const roomLeft = b.x - gap - tw >= edge;
    const fitsBeside = cy - 40 >= top && cy + 40 <= bottom;
    let x: number, y: number;
    if (fitsBeside && (roomRight || roomLeft)) {
      // Beside: prefer the side with more room. The pointer sits at the target's height.
      const right = roomRight && (!roomLeft || W - (b.x + b.w) >= b.x);
      x = right ? b.x + b.w + gap : b.x - gap - tw;
      y = Math.max(top, Math.min(bottom - hh, cy - hh / 2));
      tip.classList.add(right ? 'right' : 'left');
      tip.style.setProperty('--ay', `${(Math.max(16, Math.min(hh - 16, cy - y)) / hh) * 100}%`);
    } else {
      // Under or over: centred on the target as far as the screen allows; the pointer at its centre.
      const below = cy < H / 2;
      x = Math.max(edge, Math.min(W - edge - tw, cx - tw / 2));
      y = below ? b.y + b.h + gap : b.y - gap - hh;
      tip.classList.add(below ? 'up' : 'down');
      tip.style.setProperty('--ax', `${(Math.max(22, Math.min(tw - 22, cx - x)) / tw) * 100}%`);
    }
    tip.style.left = `${(x / W) * 100}%`;
    tip.style.top = `${(y / H) * 100}%`;
    tip.addEventListener('click', () => {
      this.remove();
      onClose?.();
    });
    return tip;
  }

  /** Calls `fn` every frame until the guide is removed (for marks that follow moving bags). */
  follow(fn: () => void) {
    (this.el as HTMLElement & { _guide?: Guide })._guide = this;
    const step = () => {
      if (!this.el.isConnected) return;
      fn();
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  stop() {
    cancelAnimationFrame(this.raf);
  }

  remove() {
    this.stop();
    this.el.remove();
  }
}

/** A box in game units for a DOM element on the stage (booster buttons, for example). */
export function boxOf(el: Element): Box {
  const st = document.getElementById('stage')!.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const k = W / st.width;
  return { x: (r.left - st.left) * k, y: (r.top - st.top) * k, w: r.width * k, h: r.height * k };
}

/** A dotted curve from a to b with an arrow head, for `Guide.dim(..., path)`. */
export function dottedPath(ax: number, ay: number, bx: number, by: number, color = '#FFC72C') {
  const mx = (ax + bx) / 2, my = Math.min(ay, by) - 60;
  const ang = Math.atan2(by - my, bx - mx);
  const hx = (a: number) => bx - Math.cos(ang + a) * 22, hy = (a: number) => by - Math.sin(ang + a) * 22;
  return `<path d="M${ax} ${ay}Q${mx} ${my} ${bx} ${by}" fill="none" stroke="${color}" stroke-width="6" stroke-dasharray="4 16" stroke-linecap="round"/>
    <path d="M${hx(0.5)} ${hy(0.5)}L${bx} ${by}L${hx(-0.5)} ${hy(-0.5)}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
}
