// Win celebrations of the 1.2.0 cosmetics set (docs/tasarim/kozmetik-seti.md, "Kutlamalar"), from the
// design prototype: fireworks over a skyline, a boarding pass, a rain of luggage tags. Drawn in the win
// modal's `.cfall` box while the game loop sleeps; each stops by itself (the fireworks' canvas loop
// ends at 3.7 s, the CSS ones are cleared with the box). Buttons stay tappable throughout.
import './wins.css';

export type KzWinId = 'fireworks' | 'boarding' | 'tags';
export const isKzWin = (k: string): k is KzWinId => k === 'fireworks' || k === 'boarding' || k === 'tags';

/** What the boarding pass shows (the locale texts come from the caller). */
export interface PassInfo {
  dest: string; level: number; gate: string; stars: number;
  tx: { title: string; level: string; gate: string; seat: string; to: string; boarded: string; ok: string };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Layout position inside `box` (ignores the slide-in transforms of the panel and hero). */
function topIn(el: HTMLElement, box: HTMLElement) {
  let y = 0;
  for (let e: HTMLElement | null = el; e && e !== box.offsetParent; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
  return y - box.offsetTop;
}

/** Design px in CSS px (the app's --p: one design px at a 390 px wide screen). */
const unit = (box: HTMLElement) => {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;width:calc(100 * var(--p));visibility:hidden';
  box.appendChild(probe);
  const p = probe.offsetWidth / 100 || 1;
  probe.remove();
  return p;
};

function boarding(box: HTMLElement, info: PassInfo) {
  const p = unit(box);
  const modal = box.parentElement!;
  const panel = modal.querySelector<HTMLElement>('.panel');
  const hero = modal.querySelector<HTMLElement>('.hero p') ?? modal.querySelector<HTMLElement>('.hero');
  const pt = panel ? topIn(panel, box) : box.offsetHeight - 260 * p;
  const hb = hero ? topIn(hero, box) + hero.offsetHeight : 0;
  const top = Math.round(hb + (pt - hb - 148 * p) / 2);
  const { tx } = info;
  const dest = esc(info.dest), code = esc([...info.dest].slice(0, 3).join(''));
  const seat = '★'.repeat(Math.max(1, Math.min(3, info.stars)));
  const el = document.createElement('div');
  el.className = 'kzbp hit';
  el.style.top = `${top}px`;
  el.innerHTML = `<div class="main"><div class="band"><b>${esc(tx.title)}</b></div>
    <div class="dest"><em>→</em>${dest}</div>
    <div class="lbl" style="left:calc(14 * var(--p));top:calc(98 * var(--p))">${esc(tx.level)}</div><div class="val" style="left:calc(14 * var(--p));top:calc(108 * var(--p))">${info.level}</div>
    <div class="lbl" style="left:calc(70 * var(--p));top:calc(98 * var(--p))">${esc(tx.gate)}</div><div class="val" style="left:calc(70 * var(--p));top:calc(108 * var(--p))">${esc(info.gate)}</div>
    <div class="lbl" style="left:calc(124 * var(--p));top:calc(98 * var(--p))">${esc(tx.seat)}</div><div class="val" style="left:calc(124 * var(--p));top:calc(108 * var(--p));color:#c9962a">${seat}</div>
    <div class="stamp"><span>${esc(tx.boarded)}<small>${esc(tx.ok)}</small></span></div><div class="sheen"></div></div>
    <div class="stub"><div class="band"><b>${info.level}</b></div>
    <div class="lbl" style="left:calc(10 * var(--p));top:calc(40 * var(--p))">${esc(tx.to)}</div><div class="val" style="left:calc(10 * var(--p));top:calc(50 * var(--p));font-size:calc(17 * var(--p))">${code}</div>
    <div class="lbl" style="left:calc(10 * var(--p));top:calc(78 * var(--p))">${esc(tx.gate)}</div><div class="val" style="left:calc(10 * var(--p));top:calc(88 * var(--p));font-size:calc(17 * var(--p))">${esc(info.gate)}</div>
    <div class="bars" style="left:calc(10 * var(--p));right:calc(10 * var(--p));bottom:calc(10 * var(--p))"></div><div class="sheen"></div></div>`;
  box.appendChild(el);
  // The destination shrinks to fit the main part (long names, other scripts).
  const d = el.querySelector<HTMLElement>('.dest')!;
  const room = 220 * p;
  if (d.scrollWidth > room) d.style.fontSize = `${Math.max(16, (38 * p * room) / d.scrollWidth)}px`;
}

function tags(box: HTMLElement) {
  const CODES = ['IST', 'CDG', 'AMS', 'JFK', 'NRT', 'FCO', 'DXB', 'BER', 'LHR', 'BCN'];
  const PAPER = [['#fbf5e6', '#e9dbb6'], ['#f1e2b8', '#dcc48c'], ['#f7f3ea', '#e2dacb']];
  const BAND = ['#E5533C', '#3D8BF2', '#2FB37A', '#9B6BF0', '#FF8A1F', '#F27CB4', '#2CC5D6', '#FFC72C'];
  box.style.setProperty('--fall', `${box.offsetHeight + 140}px`);
  const r = Math.random;
  for (let i = 0; i < 26; i++) {
    const t = document.createElement('div');
    t.className = 'kztag';
    const [p0, p1] = PAPER[i % 3];
    t.style.cssText = `left:${(r() * 92).toFixed(1)}%;--d:${(2.4 + r() * 1.2).toFixed(2)}s;--dl:${(r() * 1.1).toFixed(2)}s;--sw:${(0.7 + r() * 0.5).toFixed(2)}s;--fl:${(1.1 + r() * 1.1).toFixed(2)}s;--sx:${Math.round((r() - 0.5) * 90)}px;--r0:${Math.round(r() * 60 - 30)}deg;--r1:${Math.round(r() * 300 - 150)}deg;--p0:${p0};--p1:${p1};--c:${BAND[i % BAND.length]};scale:${(0.85 + r() * 0.35).toFixed(2)}`;
    t.innerHTML = `<div><div><s></s><b>${CODES[i % CODES.length]}</b><u></u></div></div>`;
    box.appendChild(t);
  }
}

function fireworks(box: HTMLElement) {
  const p = unit(box);
  const panel = box.parentElement?.querySelector<HTMLElement>('.panel');
  const W = box.offsetWidth;
  const base = panel ? topIn(panel, box) : box.offsetHeight * 0.62;
  const H = Math.round(base + 4);
  if (W < 10 || H < 10) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  cv.width = W * dpr; cv.height = H * dpr;
  cv.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;z-index:1`;
  box.appendChild(cv);
  const c = cv.getContext('2d')!;
  c.scale(dpr, dpr);
  // The skyline, drawn once: towers with lit windows, a TV-tower spire and a dome, a thin rim light on top.
  const SH = 150 * p;
  const sk = document.createElement('canvas');
  sk.width = W * dpr; sk.height = SH * dpr;
  const s = sk.getContext('2d')!;
  s.scale(dpr * p, dpr * p);
  const Wd = W / p;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bld: [number, number, number][] = [];
  for (let x = -6; x < Wd;) { const w = 22 + rnd() * 34, h = 34 + rnd() * 66; bld.push([x, w, h]); x += w + 2 + rnd() * 3; }
  const grd = s.createLinearGradient(0, 0, 0, 150); grd.addColorStop(0, '#1a2236'); grd.addColorStop(1, '#0b0f19');
  s.fillStyle = grd;
  const tvx = Wd * 0.3;
  s.fillRect(tvx - 2.5, 14, 5, 136); s.beginPath(); s.arc(tvx, 56, 11, 0, Math.PI * 2); s.fill(); s.fillRect(tvx - 1, 0, 2, 16);
  const dx = Wd * 0.72;
  s.beginPath(); s.moveTo(dx - 34, 150); s.lineTo(dx - 34, 92); s.quadraticCurveTo(dx - 30, 58, dx, 54); s.quadraticCurveTo(dx + 30, 58, dx + 34, 92); s.lineTo(dx + 34, 150); s.fill();
  s.fillRect(dx - 2, 40, 4, 16);
  for (const [bx, bw, bh] of bld) {
    s.fillStyle = grd; s.fillRect(bx, 150 - bh, bw, bh);
    s.fillStyle = 'rgba(255,255,255,.06)'; s.fillRect(bx, 150 - bh, bw, 1.5);
    for (let wy = 150 - bh + 7; wy < 146; wy += 9) for (let wx = bx + 4; wx < bx + bw - 4; wx += 7) {
      if (rnd() < 0.26) { s.fillStyle = rnd() < 0.8 ? 'rgba(255,205,120,.85)' : 'rgba(190,220,255,.8)'; s.fillRect(wx, wy, 3, 4); }
    }
  }
  s.fillStyle = '#ff5a4a'; s.beginPath(); s.arc(tvx, 1, 2, 0, Math.PI * 2); s.fill();
  const COLS = [['#FFD36B', '#FFF4D2'], ['#FF7A66', '#FFD9CF'], ['#5FE0D6', '#E3FFFC'], ['#B89BFF', '#F0E8FF'], ['#FFFFFF', '#FFFFFF']];
  type Shell = { t: number; x: number; y: number; k: number; type: 'peony' | 'ring' | 'willow' | 'crackle' };
  const shells: Shell[] = [
    { t: 0.15, x: 0.26, y: 0.22, k: 0, type: 'peony' }, { t: 0.5, x: 0.72, y: 0.17, k: 2, type: 'ring' }, { t: 0.85, x: 0.5, y: 0.1, k: 0, type: 'willow' },
    { t: 1.2, x: 0.2, y: 0.34, k: 1, type: 'peony' }, { t: 1.5, x: 0.8, y: 0.32, k: 3, type: 'crackle' }, { t: 1.85, x: 0.45, y: 0.26, k: 4, type: 'peony' },
  ];
  type Part = { x: number; y: number; px: number; py: number; vx: number; vy: number; born: number; life: number; c1: string; c2: string; g: number; drag: number; crk: boolean };
  const parts: Part[] = [], rockets: (Shell & { sx: number; born: number; dur: number })[] = [], flashes: { x: number; y: number; c: string; t: number }[] = [];
  const t0 = performance.now();
  let fired = 0;
  const frame = (now: number) => {
    if (!cv.isConnected) return;
    const t = (now - t0) / 1000;
    while (fired < shells.length && t >= shells[fired].t) {
      const sh = shells[fired++];
      rockets.push({ ...sh, sx: sh.x * W + (rnd() - 0.5) * 30 * p, born: t, dur: 0.55 });
    }
    c.clearRect(0, 0, W, H);
    // Sky glow from the bursts.
    for (const f of flashes) {
      const a = Math.max(0, 1 - (t - f.t) / 0.6);
      if (a <= 0) continue;
      const R = 180 * p;
      const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, R); g.addColorStop(0, f.c + Math.round(a * 60).toString(16).padStart(2, '0')); g.addColorStop(1, `${f.c}00`);
      c.fillStyle = g; c.fillRect(f.x - R, f.y - R, R * 2, R * 2);
    }
    c.globalCompositeOperation = 'lighter';
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      const q = (t - r.born) / r.dur;
      const ex = r.x * W, ey = r.y * H;
      const e = 1 - (1 - Math.min(1, q)) ** 2.4;
      const rx = r.sx + (ex - r.sx) * e, ry = H - 40 * p + (ey - H + 40 * p) * e;
      c.strokeStyle = 'rgba(255,220,160,.8)'; c.lineWidth = 2 * p; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx, ry + 14 * p); c.stroke();
      if (q >= 1) {
        rockets.splice(i, 1);
        const [c1, c2] = COLS[r.k];
        flashes.push({ x: ex, y: ey, c: c1.slice(0, 7), t });
        const n = r.type === 'willow' ? 70 : r.type === 'ring' ? 56 : 84;
        for (let j = 0; j < n; j++) {
          const a = (j / n) * Math.PI * 2 + rnd() * 0.1;
          const sp = (r.type === 'ring' ? 190 : r.type === 'willow' ? 90 + rnd() * 80 : 80 + rnd() * 150) * p;
          parts.push({ x: ex, y: ey, px: ex, py: ey, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * (r.type === 'ring' ? 0.55 : 1), born: t,
            life: r.type === 'willow' ? 1.9 : 1.15 + rnd() * 0.3, c1, c2, g: (r.type === 'willow' ? 70 : 110) * p, drag: r.type === 'willow' ? 1.6 : 2.2, crk: r.type === 'crackle' });
        }
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i];
      const age = t - q.born;
      if (age > q.life) { parts.splice(i, 1); continue; }
      const dt = 1 / 60;
      q.px = q.x; q.py = q.y;
      q.vx *= 1 - q.drag * dt; q.vy = q.vy * (1 - q.drag * dt) + q.g * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
      const a = 1 - age / q.life;
      c.strokeStyle = age < 0.12 ? q.c2 : q.c1;
      c.globalAlpha = Math.min(1, a * 1.4) * (q.crk && age > 0.7 ? (rnd() < 0.5 ? 1 : 0.15) : 1);
      c.lineWidth = (q.crk && age > 0.7 ? 2.6 : 1.8) * p;
      c.beginPath(); c.moveTo(q.px - (q.x - q.px) * 2.5, q.py - (q.y - q.py) * 2.5); c.lineTo(q.x, q.y); c.stroke();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    // Skyline: rises in, lit by the last flash, fades at the end.
    const rise = Math.min(1, t / 0.45), out = t > 3.1 ? Math.max(0, 1 - (t - 3.1) / 0.5) : 1;
    c.globalAlpha = rise * out;
    c.drawImage(sk, 0, H - SH + (1 - rise) * 30 * p, W, SH);
    const last = flashes[flashes.length - 1];
    if (last) {
      const a = Math.max(0, 1 - (t - last.t) / 0.7) * rise * out;
      c.globalCompositeOperation = 'source-atop';
      const lg = c.createLinearGradient(0, H - SH, 0, H); lg.addColorStop(0, last.c); lg.addColorStop(0.6, `${last.c}00`);
      c.globalAlpha = a * 0.22; c.fillStyle = lg; c.fillRect(0, H - SH, W, SH);
      c.globalCompositeOperation = 'source-over';
    }
    c.globalAlpha = 1;
    if (t < 3.7) requestAnimationFrame(frame);
    else cv.remove();
  };
  requestAnimationFrame(frame);
}

/**
 * Plays a 1.2.0 celebration in `box`. Returns false when it cannot here (the boarding pass needs a
 * level: on the gift screen the caller falls back to confetti).
 */
export function kzCelebrate(box: HTMLElement, kind: KzWinId, pass: PassInfo | null): boolean {
  if (kind === 'boarding') {
    if (!pass) return false;
    boarding(box, pass);
  } else if (kind === 'tags') tags(box);
  else fireworks(box);
  return true;
}
