// Decorations for the second set of apron themes (seasonal and evergreen). Same rules as decor.ts:
// nothing over the belt (bags stay in plain sight), nothing that hides what the player reads or
// blocks a tap. Things that hang or stand at the docks are drawn in the bays' background, under
// the carts that park there (dockDecor). Layouts are symmetric; motion is slow and light.
import Phaser from 'phaser';
import { isKzTheme, kzDock } from './kz/themes.ts';
import { bake } from './bake.ts';
import { blinkLights } from './blink.ts';
import type { DecorGeo } from './decor.ts';
import { DECOR_ART2 } from './decorArt2.ts';
import type { ThemeId } from './themes.ts';

export const NEW_THEMES: ThemeId[] = ['lunar', 'valentine', 'ramadan', 'sakura', 'spring', 'beach', 'autumn', 'halloween', 'aurora', 'space'];
export const isNewTheme = (t: ThemeId) => NEW_THEMES.includes(t);

/** An image of the art drawn at 2× (see preloadDecor), `scale` = size relative to the art. */
const img = (s: Phaser.Scene, key: string, x: number, y: number, scale: number, depth: number) =>
  s.add.image(x, y, key).setScale(scale / 2).setDepth(depth);

/** Faint wallpaper over the whole ground. */
function wallpaper(s: Phaser.Scene, geo: DecorGeo, key: string, alpha: number) {
  s.add.tileSprite(geo.L, 0, geo.W - geo.L, geo.H, key).setOrigin(0).setTileScale(0.5).setAlpha(alpha).setDepth(0);
}

/** A tiling row across the screen (road edges). */
function row(s: Phaser.Scene, geo: DecorGeo, key: string, y: number, height: number, depth = 0, alpha = 1) {
  const a = DECOR_ART2[key];
  const t = s.add.tileSprite(geo.L, y, geo.W - geo.L, height, key).setOrigin(0, 0.5).setDepth(depth).setAlpha(alpha);
  t.setTileScale(height / (a.h * 2));
  return t;
}

/** Bottom band, between the garage and the booster buttons. */
const bottom = (geo: DecorGeo) => Math.min(geo.garage.y + geo.garage.h + 52, geo.H - 130);

/** Pieces that fall from the top along both sides and through the bottom band (petals, leaves). */
function falling(s: Phaser.Scene, geo: DecorGeo, key: string, tints: number[], every: number, size: [number, number]) {
  const make = (x0: number, x1: number) =>
    s.add.particles(0, 0, key, {
      x: { min: x0, max: x1 }, y: -20, lifespan: 14000, speedY: { min: 40, max: 70 }, speedX: { min: -16, max: 16 },
      rotate: { start: 0, end: 360 }, scale: { min: size[0], max: size[1] }, alpha: { start: 0.95, end: 0.6 }, tint: tints,
      frequency: every, quantity: 1, advance: 12000,
    }).setDepth(40);
  make(geo.L - 10, geo.L + 70);
  make(geo.W - 70, geo.W + 10);
  make(geo.L + 80, geo.W - 80).frequency = every * 3;
}

/** Twinkling points at the given spots, in 3 groups lit in turn (blink.ts). */
function twinkles(s: Phaser.Scene, pts: [number, number][], tint: number, size = 0.9) {
  blinkLights(s, 'd2-twinkle', pts.map(([x, y]) => ({ x, y, tint })), { scale: size / 2, depth: 1, from: 0.3, to: 1, dur: 1200, ease: 'Sine.inOut' });
}

/** Under the belt, garage and carts: wallpaper, road edges, corner pieces. */
export function decorBelow2(s: Phaser.Scene, theme: ThemeId, geo: DecorGeo) {
  // Things placed from the left edge are at L + x (the screen's edge; L < 0 on a wide screen), and
  // from the right edge at W - x.
  const { L, W, roadY } = geo;
  const gr = geo.garage;
  const by = bottom(geo);
  const mirror = (key: string, x: number, y: number, scale: number, depth = 0) => {
    img(s, key, L + x, y, scale, depth);
    img(s, key, W - x, y, scale, depth).setFlipX(true);
  };
  if (theme === 'lunar') {
    wallpaper(s, geo, 'd2-tile-coins', 0.12);
    for (const x of [34, 86]) { img(s, 'd2-coin', L + x, roadY - 34, 1.2, 0); img(s, 'd2-coin', W - x, roadY - 34, 1.2, 0); }
    const br = (x: number, y: number, flip: boolean, sc: number) => img(s, 'd2-plum', x, y, sc, 0).setOrigin(0, 0.67).setFlipX(flip);
    br(L - 6, gr.y + 120, false, 0.9); br(W + 6, gr.y + 120, true, 0.9).setOrigin(1, 0.67);
    br(L - 6, by + 30, false, 1.0); br(W + 6, by + 30, true, 1.0).setOrigin(1, 0.67);
  } else if (theme === 'valentine') {
    wallpaper(s, geo, 'd2-tile-hearts', 0.1);
    mirror('d2-rose', 34, gr.y + 34, 1.4);
    mirror('d2-rose', 40, by + 6, 1.7);
    mirror('d2-rose', 92, by + 30, 1.3);
    for (const x of [60, 180, 300]) { img(s, 'd2-petal', L + x, roadY - 30, 1.3, 0).setTint(0xe8336e).setAngle(x); img(s, 'd2-petal', W - x, roadY + 30, 1.3, 0).setTint(0xe8336e).setAngle(-x); }
  } else if (theme === 'ramadan') {
    wallpaper(s, geo, 'd2-tile-star8', 0.28);
    row(s, geo, 'd2-lights', roadY + 34, 24, 0);
    img(s, 'd2-crescent', W - 70, by + 10, 1.3, 0);
  } else if (theme === 'sakura') {
    const br = (x: number, y: number, flip: boolean) => img(s, 'd2-sakura', x, y, 1.1, 0).setOrigin(flip ? 1 : 0, 0.67).setFlipX(flip);
    br(L - 4, gr.y + 70, false); br(W + 4, gr.y + 70, true);
    br(L - 4, by + 40, false); br(W + 4, by + 40, true);
  } else if (theme === 'spring') {
    row(s, geo, 'd2-flowerrow', roadY - 30, 24, 0);
    row(s, geo, 'd2-flowerrow', roadY + 30, 24, 0).tilePositionX = 42;
    mirror('d2-nest', 92, by + 14, 1.5);
    const cols = ['d2-tulip-a', 'd2-tulip-b', 'd2-tulip-c'];
    cols.forEach((k, j) => { img(s, k, L + 200 + j * 46, by, 1.4, 0); img(s, k, W - 200 - j * 46, by, 1.4, 0); });
  } else if (theme === 'beach') {
    row(s, geo, 'd2-sand', roadY - 24, 18, 0);
    row(s, geo, 'd2-sand', roadY + 24, 18, 0).setFlipY(true);
    mirror('d2-starfish', 36, gr.y + gr.h * 0.38, 1.3);
    img(s, 'd2-ball', L + 150, by + 6, 1.4, 0);
    img(s, 'd2-ball', W - 150, by + 6, 1.4, 0);
    mirror('d2-umbrella-a', 60, by - 6, 1.3);
    const w = s.add.tileSprite(L, by + 46, W - L, 50, 'dc-waves').setOrigin(0, 0.5).setDepth(0);
    w.setTileScale(50 / (34 * 2));
    s.tweens.add({ targets: w, tilePositionX: 160 * 2, duration: 9000, repeat: -1 });
  } else if (theme === 'autumn') {
    row(s, geo, 'd2-leafrow', roadY + 32, 26, 0);
    const pile = (cx: number, flip: number) => {
      const cols = [0xe5533c, 0xff8a1f, 0xf4c430, 0xc2421f];
      [[-34, 0, 20], [-16, -10, 80], [4, -2, 150], [22, -12, 220], [38, 2, 300], [-24, -22, 40], [8, -24, 260], [-6, -14, 330]].forEach(([dx, dy, r], k) =>
        img(s, 'd2-maple', cx + dx * flip, by + 10 + dy, 1.7, 0).setTint(cols[k % 4]).setAngle(r));
    };
    pile(L + 70, 1);
    pile(W - 70, -1);
  } else if (theme === 'halloween') {
    // Cobwebs on the garage's outer corners (under the garage, so they never cross a cart).
    img(s, 'd2-cobweb', gr.x + 14, gr.y + 14, 1.0, 0).setOrigin(0, 0).setFlip(true, true).setPosition(gr.x + 14 - 120, gr.y + 14 - 120);
    img(s, 'd2-cobweb', gr.x + gr.w - 14, gr.y + 14, 1.0, 0).setOrigin(0, 0).setFlipY(true).setPosition(gr.x + gr.w - 14, gr.y + 14 - 120);
    img(s, 'd2-moon', W - 76, by, 1.2, 0);
    img(s, 'd2-pumpkin', L + 52, by + 8, 1.9, 0);
    img(s, 'd2-pumpkin', L + 116, by + 22, 1.3, 0);
  } else if (theme === 'aurora') {
    wallpaper(s, geo, 'd2-tile-stars', 0.7);
    const band = s.add.tileSprite(L - 20, by - 10, W - L + 40, 150, 'd2-aurora').setOrigin(0, 0.5).setDepth(0).setTileScale(0.75);
    s.tweens.add({ targets: band, tilePositionX: 800, duration: 30000, repeat: -1 });
    s.tweens.add({ targets: band, alpha: 0.5, duration: 4000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const top = s.add.tileSprite(L - 20, roadY, W - L + 40, 110, 'd2-aurora').setOrigin(0, 0.5).setDepth(0).setTileScale(0.55).setAlpha(0.45);
    s.tweens.add({ targets: top, tilePositionX: -800, duration: 40000, repeat: -1 });
    [[L + 14, 1.6], [L + 50, 1.2], [W - 14, 1.7], [W - 52, 1.3], [L + 96, 0.9], [W - 98, 1.0]].forEach(([x, sc]) => img(s, 'd2-pine', x, by + 40, sc, 0).setOrigin(0.5, 1));
  } else if (theme === 'space') {
    wallpaper(s, geo, 'd2-tile-stars', 1);
    img(s, 'd2-planet', W - 110, by + 4, 1.3, 0);
    s.add.circle(L + 96, by + 10, 22, 0x7fa8ff).setDepth(0);
    s.add.circle(L + 88, by + 2, 7, 0xb8d0ff).setDepth(0);
    img(s, 'd2-rocket', L + 30, gr.y + gr.h * 0.3, 1.1, 0).setAngle(-40);
    const g = s.add.graphics().setDepth(0);
    g.lineStyle(1, 0x2a3150, 1);
    for (let x = -Math.max(0, Math.ceil(-L / 26)) * 26; x < W; x += 26) g.strokeRect(x, roadY - 20, 26, 40);
    bake(s, g);
  }
}

/** Above the garage and carts: things in the air (petals, hearts, bats), corner trims, twinkles. */
export function decorAbove2(s: Phaser.Scene, theme: ThemeId, geo: DecorGeo) {
  const { L, W, roadY } = geo;
  const gr = geo.garage;
  const by = bottom(geo);
  if (theme === 'lunar') {
    falling(s, geo, 'd2-petal', [0xff9bb3, 0xffb3c6], 1600, [0.5, 0.8]);
    twinkles(s, [[L + 150, by + 20], [390, by + 40], [W - 150, by + 20], [390, roadY - 34]], 0xffe08a);
  } else if (theme === 'valentine') {
    img(s, 'd2-bow', gr.x + 10, gr.y + 4, 1.3, 1);
    img(s, 'd2-bow', gr.x + gr.w - 10, gr.y + 4, 1.3, 1);
    const up = (x0: number, x1: number, every: number) =>
      s.add.particles(0, 0, 'd2-heart-s', {
        x: { min: x0, max: x1 }, y: by + 60, lifespan: 6000, speedY: { min: -60, max: -36 }, speedX: { min: -8, max: 8 },
        scale: { start: 0.5, end: 0.9 }, alpha: { start: 0.95, end: 0 }, tint: [0xff5e9c, 0xff8ac2, 0xffd1e6], frequency: every, advance: 5000,
      }).setDepth(40);
    up(L, L + 70, 1100);
    up(W - 70, W, 1100);
    up(L + 140, W - 140, 2600);
  } else if (theme === 'ramadan') {
    const pts: [number, number][] = [];
    for (let x = 30 - Math.max(0, Math.ceil((30 - L) / 60)) * 60; x < W; x += 60) pts.push([x, roadY + 40]);
    twinkles(s, pts, 0xffd36b, 0.7);
    twinkles(s, [[80, by], [220, by + 30], [360, by - 4], [500, by + 34]], 0xffffff, 0.6);
  } else if (theme === 'sakura') {
    falling(s, geo, 'd2-petal', [0xffb7d0, 0xffd6e4, 0xff9ec0], 900, [0.6, 0.95]);
  } else if (theme === 'spring') {
    const flagRow = (y: number) => {
      const cols = [0xf27cb4, 0xffc72c, 0x7fd4ff, 0xbfe3a8, 0xc9b6ff];
      const g = s.add.graphics().setDepth(1);
      g.lineStyle(2, 0xe8e2d0, 1).beginPath();
      const n = 14;
      for (let k = 0; k <= n; k++) {
        const x = gr.x + 10 + ((gr.w - 20) * k) / n, sag = Math.sin((k / n) * Math.PI) * 20;
        if (k) g.lineTo(x, y + sag); else g.moveTo(x, y + sag);
        if (k < n) {
          const xm = gr.x + 10 + ((gr.w - 20) * (k + 0.5)) / n, sm = Math.sin(((k + 0.5) / n) * Math.PI) * 20;
          img(s, 'd2-flag', xm, y + sm + 10, 1, 1).setTint(cols[k % cols.length]);
        }
      }
      g.strokePath();
      bake(s, g);
    };
    flagRow(gr.y - 6);
    [[L + 24, gr.y + gr.h * 0.3], [W - 24, gr.y + gr.h * 0.6], [510, by]].forEach(([x, y], k) => {
      const b = img(s, 'd2-butterfly', x, y, 1.2, 40);
      s.tweens.add({ targets: b, scaleX: 0.15, duration: 160, yoyo: true, repeat: -1 });
      s.tweens.add({ targets: b, x: x + (k % 2 ? -50 : 50), y: y - 60, duration: 4200 + k * 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
  } else if (theme === 'beach') {
    // Nothing in the air: the waves move (decorBelow2).
  } else if (theme === 'autumn') {
    falling(s, geo, 'd2-maple', [0xe5533c, 0xff8a1f, 0xf4c430], 1500, [0.45, 0.7]);
  } else if (theme === 'halloween') {
    [[by - 20, 0], [by + 20, 5200], [gr.y + gr.h * 0.5, 9800]].forEach(([y, delay], k) => {
      const ltr = k % 2 === 0;
      const b = img(s, 'd2-bat', ltr ? L - 50 : W + 50, y, 1.3, 40).setFlipX(!ltr);
      s.tweens.add({ targets: b, scaleY: 0.25, duration: 140, yoyo: true, repeat: -1 });
      s.tweens.add({ targets: b, x: ltr ? W + 50 : L - 50, y: y - 40, duration: 6500, delay, repeat: -1, repeatDelay: 8000 });
    });
  } else if (theme === 'aurora') {
    twinkles(s, [[60, by - 30], [180, by - 10], [300, by - 34], [480, by - 6], [620, by - 28], [L + 24, gr.y + gr.h * 0.4], [W - 24, gr.y + gr.h * 0.7]], 0xffffff, 0.7);
  } else if (theme === 'space') {
    twinkles(s, [[L + 50, by - 20], [200, by + 30], [340, by - 10], [470, by + 20], [L + 20, gr.y + 120], [W - 20, gr.y + gr.h * 0.6]], 0xffffff, 0.7);
    const sat = img(s, 'd2-satellite', L - 40, by + 30, 1.2, 1).setAngle(-20);
    s.tweens.add({ targets: sat, x: W + 40, y: by - 10, duration: 22000, repeat: -1, repeatDelay: 3000 });
  }
}

/**
 * Background of one open dock (under the carts that park there): a lantern, a heart, a flower…
 * Returns what it made so the scene can remove it when the docks are drawn again.
 */
export function dockDecor(s: Phaser.Scene, theme: ThemeId, x: number, top: number, w: number, h: number, i: number): Phaser.GameObjects.GameObject[] {
  if (isKzTheme(theme)) return kzDock(s, theme, x, top, w, i);
  const cx = x + w / 2;
  const out: Phaser.GameObjects.GameObject[] = [];
  const D = 0.2;
  const sway = (o: Phaser.GameObjects.Image, k: number) =>
    s.tweens.add({ targets: o, angle: { from: -7, to: 7 }, duration: 2400 + k * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: k * 400 });
  if (theme === 'lunar') {
    const l = img(s, 'd2-lantern', cx, top + 6, 1.15, D).setOrigin(0.5, 0);
    sway(l, i);
    out.push(l, s.add.text(cx, top + h * 0.66, '福', { fontFamily: 'serif', fontSize: '40px', color: '#E8B23A' }).setOrigin(0.5).setAlpha(0.3).setDepth(D));
  } else if (theme === 'valentine') {
    const hrt = img(s, 'd2-heart', cx, top + h * 0.42, 1.4, D).setAlpha(0.42);
    s.tweens.add({ targets: hrt, scale: 1.52 / 2, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: i * 200 });
    out.push(hrt);
  } else if (theme === 'ramadan') {
    const g = s.add.graphics().setDepth(D);
    g.lineStyle(3, 0xc9a13a, 0.45).beginPath();
    g.moveTo(x + 10, top + h - 4).lineTo(x + 10, top + 70);
    g.arc(cx, top + 70, w / 2 - 10, Math.PI, 0);
    g.lineTo(x + w - 10, top + h - 4).strokePath();
    const f = img(s, 'd2-fanous', cx, top + 10, 1.1, D).setOrigin(0.5, 0);
    sway(f, i);
    out.push(bake(s, g), f);
  } else if (theme === 'sakura') {
    const b = img(s, 'd2-blossom', cx, top + h * 0.42, 2.4, D).setAlpha(0.55);
    s.tweens.add({ targets: b, angle: 360, duration: 40000, repeat: -1 });
    out.push(b);
  } else if (theme === 'spring') {
    out.push(img(s, ['d2-tulip-a', 'd2-tulip-b', 'd2-tulip-c', 'd2-tulip-d'][i % 4], cx, top + h * 0.4, 1.9, D).setAlpha(0.7));
  } else if (theme === 'beach') {
    const sandRect = s.add.rectangle(cx, top + h - 30, w - 10, 56, 0xd9be86, 0.45).setDepth(D);
    out.push(sandRect, img(s, ['d2-umbrella-a', 'd2-umbrella-b', 'd2-umbrella-c', 'd2-umbrella-d'][i % 4], cx, top + h * 0.48, 1.5, D).setAlpha(0.62));
  } else if (theme === 'autumn') {
    out.push(img(s, 'd2-maple', cx, top + h * 0.42, 3.0, D).setTint([0xe5533c, 0xff8a1f, 0xf4c430, 0xc2421f][i % 4]).setAlpha(0.4).setAngle(15));
  } else if (theme === 'halloween') {
    // Glows with the other docks' pumpkins: one tween for all of them (dockDecorDone).
    out.push(img(s, 'd2-pumpkin', cx, top + h * 0.45, 2.0, D).setAlpha(0.5).setName('d2-glow'));
  }
  return out;
}

/**
 * After all docks have their ornaments: the pumpkins that glow (Halloween) share one tween, a third of a
 * cycle apart from dock to dock, instead of one tween each.
 */
export function dockDecorDone(s: Phaser.Scene, objs: Phaser.GameObjects.GameObject[]) {
  const glow = objs.filter((o) => o.name === 'd2-glow');
  if (glow.length) s.tweens.add({ targets: glow, alpha: 0.32, duration: 1300, yoyo: true, repeat: -1, delay: (_t: unknown, _k: string, _v: unknown, i: number) => (i % 3) * 867, ease: 'Sine.inOut' });
}
