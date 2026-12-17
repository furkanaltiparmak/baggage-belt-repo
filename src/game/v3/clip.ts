// Keeps the theme's front pieces (houses, trees, towers: what the designer draws after `if (Z.farOnly)
// return o;`) off the board: they are clipped at the board's rectangle, so nothing shows faintly through the
// translucent board. Groups the designer fades on purpose to sit behind the cells (`<g opacity="...">`
// at 0.6 or less: a bridge, a fountain, a string of lights) are left as drawn. No DOM here.

/** Groups at this opacity or less are meant to be seen behind the board. */
export const FADED = 0.6;

const TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|<!--[\s\S]*?-->/g;

/** The top-level elements (and the text between them) of an SVG fragment, in order. */
export function topLevel(svg: string): string[] {
  const out: string[] = [];
  let depth = 0, start = 0, at = 0;
  let m: RegExpExecArray | null;
  TAG.lastIndex = 0;
  while ((m = TAG.exec(svg))) {
    if (m[0].startsWith('<!--')) {
      if (depth === 0) {
        if (m.index > at) out.push(svg.slice(at, m.index));
        out.push(m[0]);
        at = m.index + m[0].length;
      }
      continue;
    }
    const [all, close, , , self] = m;
    if (close) {
      depth--;
      if (depth === 0) { out.push(svg.slice(start, m.index + all.length)); at = m.index + all.length; }
    } else if (self) {
      if (depth === 0) { if (m.index > at) out.push(svg.slice(at, m.index)); out.push(all); at = m.index + all.length; }
    } else {
      if (depth === 0) { if (m.index > at) out.push(svg.slice(at, m.index)); start = m.index; }
      depth++;
    }
  }
  if (at < svg.length) out.push(svg.slice(at));
  return out.filter((p) => p.trim());
}

/** Whether a top-level piece is one of the designer's faded behind-the-board groups. */
export function isFaded(el: string) {
  const m = el.match(/^<g\s[^>]*?\bopacity="([\d.]+)"/);
  return !!m && Number(m[1]) <= FADED;
}

/**
 * The front pieces clipped off the board rectangle `r` ([x, y, w, h]) over the screen `scr`: runs of
 * pieces share one clip group; faded groups stay outside it.
 */
export function clipOffBoard(svg: string, r: [number, number, number, number], scr: [number, number, number, number], id: string) {
  const [x, y, w, h] = r, [sx, sy, sw, sh] = scr;
  const clip = `<clipPath id="${id}"><path clip-rule="evenodd" d="M${sx} ${sy}h${sw}v${sh}h${-sw}Z M${x} ${y}h${w}v${h}h${-w}Z"/></clipPath>`;
  let out = '', run = '';
  const flush = () => { if (run) out += `<g clip-path="url(#${id})">${run}</g>`; run = ''; };
  for (const el of topLevel(svg)) {
    if (isFaded(el) || el.startsWith('<!--') || el.startsWith('<defs')) { flush(); out += el; }
    else run += el;
  }
  flush();
  return { svg: out, clip };
}
