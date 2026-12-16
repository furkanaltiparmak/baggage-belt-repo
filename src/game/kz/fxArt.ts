// Pictures of the 1.2.0 trails and tap effects, drawn on plain 2D canvases: the game makes its textures
// from them (game/kz/fx.ts) and the shop's previews draw the same ones (ui/kz/preview.ts). No Phaser here.

/** Same as game/textures.ts FONT (kept here so the shop does not load the game's texture code). */
export const KZ_FONT = '"Barlow Condensed", "Arial Narrow", system-ui, -apple-system, sans-serif';

export function rrect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/** Split-flap tile with one letter, 44×56. */
export function drawFlap(c: CanvasRenderingContext2D, w: number, h: number, ch: string) {
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 6; c.shadowOffsetY = 3;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2a2f3a'); g.addColorStop(0.5, '#1a1e26'); g.addColorStop(0.5, '#13161c'); g.addColorStop(1, '#0c0e12');
  rrect(c, 4, 3, w - 8, h - 9, 6); c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1; c.stroke();
  c.fillStyle = '#FFC72C'; c.font = `700 40px ${KZ_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(ch, w / 2, h / 2 - 1, w - 12);
  c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(4, h / 2 - 2, w - 8, 2);
  c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(4, h / 2, w - 8, 1);
  c.fillStyle = '#3a404c'; c.fillRect(2, h / 2 - 4, 3, 6); c.fillRect(w - 5, h / 2 - 4, 3, 6);
}

export const CODES = ['IST', 'CDG', 'AMS', 'JFK', 'NRT', 'FCO', 'DXB'];
const PAPER = [['#F3E7C9', '#E2CFA0'], ['#E9D7A8', '#D4BC82'], ['#F6F1E4', '#E3DACB']];
const BAND = ['#E5533C', '#3D8BF2', '#2FB37A', '#9B6BF0', '#FF8A1F', '#F27CB4', '#2CC5D6'];

/** Luggage tag number i (airport code CODES[i]), 92×44. */
export function drawTag(c: CanvasRenderingContext2D, w: number, h: number, i: number) {
  const code = CODES[i];
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 5; c.shadowOffsetY = 2;
  const [p0, p1] = PAPER[i % 3];
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, p0); g.addColorStop(1, p1);
  c.beginPath(); c.moveTo(22, 6); c.lineTo(w - 6, 6); c.lineTo(w - 6, h - 6); c.lineTo(22, h - 6); c.lineTo(8, h / 2 + 7); c.lineTo(8, h / 2 - 7); c.closePath();
  c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
  c.fillStyle = BAND[i]; c.fillRect(w - 20, 6, 8, h - 12);
  c.beginPath(); c.arc(17, h / 2, 4, 0, Math.PI * 2); c.fillStyle = '#8a7a5a'; c.fill();
  c.beginPath(); c.arc(17, h / 2, 2.4, 0, Math.PI * 2); c.fillStyle = '#1b1b1b'; c.fill();
  c.strokeStyle = '#6b5a3a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(17, h / 2); c.quadraticCurveTo(4, h / 2 - 18, 2, h / 2 - 2); c.stroke();
  c.fillStyle = '#1d222c'; c.font = `700 25px ${KZ_FONT}`; c.textBaseline = 'middle'; c.fillText(code, 28, h / 2 + 1);
  c.fillStyle = 'rgba(29,34,44,.35)'; for (let k = 0; k < 6; k++) c.fillRect(30 + k * 6, h - 11, 3, 3);
}

/** Soft light dot, 64×64 (runway lights, the focus effect's centre). */
export function drawGlow(c: CanvasRenderingContext2D) {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(220,236,255,.9)'); g.addColorStop(0.45, 'rgba(140,190,255,.25)'); g.addColorStop(1, 'rgba(120,170,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
}

/** Passport stamp, 150×150. */
export function drawStamp(c: CanvasRenderingContext2D, w: number, h: number) {
  const cx = 75, cy = 75, ink = '#FFC72C';
  c.strokeStyle = ink; c.fillStyle = ink;
  c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, 62, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 52, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(cx, cy, 33, 0, Math.PI * 2); c.stroke();
  c.font = `700 15px ${KZ_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const txt = 'BAGGAGE BELT ★ BİNİŞ ★ ';
  for (let i = 0; i < txt.length; i++) {
    const a = -Math.PI / 2 + (i / txt.length) * Math.PI * 2;
    c.save(); c.translate(cx + Math.cos(a) * 42.5, cy + Math.sin(a) * 42.5); c.rotate(a + Math.PI / 2); c.fillText(txt[i], 0, 0); c.restore();
  }
  c.lineWidth = 8; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(cx - 15, cy + 1); c.lineTo(cx - 4, cy + 12); c.lineTo(cx + 17, cy - 12); c.stroke();
  // Worn ink: knock out a few specks.
  c.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 140; k++) { c.globalAlpha = Math.random() * 0.7; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, Math.random() * 1.8, 0, Math.PI * 2); c.fill(); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}

/** The stamp's soft ring, 150×150. */
export function drawRing(c: CanvasRenderingContext2D) {
  const g = c.createRadialGradient(75, 75, 40, 75, 75, 74);
  g.addColorStop(0, 'rgba(255,199,44,0)'); g.addColorStop(0.7, 'rgba(255,199,44,.55)'); g.addColorStop(1, 'rgba(255,199,44,0)');
  c.fillStyle = g; c.fillRect(0, 0, 150, 150);
}

/** One focus corner, 40×40 (top-left; rotate for the others). */
export function drawCorner(c: CanvasRenderingContext2D) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 11; c.beginPath(); c.moveTo(8, 32); c.lineTo(8, 8); c.lineTo(32, 8); c.stroke();
  c.strokeStyle = '#FFC72C'; c.lineWidth = 6; c.beginPath(); c.moveTo(8, 32); c.lineTo(8, 8); c.lineTo(32, 8); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(7, 30); c.lineTo(7, 7); c.lineTo(30, 7); c.stroke();
}
