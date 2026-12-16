// Colours of the 1.2.0 cosmetic themes (docs/design/kozmetik-seti.md, "Paletler"). Their artwork is in
// kz/art/<id>.json (scripts/kozmetik/art.py) and goes on screen through kz/themes.ts.
import type { Palette } from '../themes.ts';

export type KzThemeId = 'vip' | 'istanbul' | 'cappadocia' | 'paris' | 'amsterdam';
export const KZ_THEME_IDS: KzThemeId[] = ['vip', 'istanbul', 'cappadocia', 'paris', 'amsterdam'];

const pal = (name: KzThemeId, h: string): Palette => {
  const [ground, beltEdge, belt, beltIn, slat, hood, bay, bayLocked, road, roadLine, garage, cell, cellEdge, accent] = h.split(' ').map((v) => parseInt(v, 16));
  return { ground, beltEdge, belt, beltIn, slat, hood, bay, bayLocked, road, roadLine, garage, cell, cellEdge, accent, name };
};

export const KZ_PALETTES: Record<KzThemeId, Palette> = {
  vip: pal('vip', '15110e 0b0806 2b231d 221b16 3a2f26 0b0806 e3c07a 5a4a3a 0e0b09 8a7350 1a1410 1f1813 3a2d21 c9a25e'),
  istanbul: pal('istanbul', '0b2233 061521 1c3a50 163246 274a63 061521 f2c14e 3f6280 081b29 6f93b0 0d2b3f 103247 214b66 3fa7b8'),
  paris: pal('paris', '1f2238 121424 363a54 2c2f47 454a66 121424 f3d9a4 5f6480 171a2b 9a917c 262a42 2b2f4a 42476a 3b6b55'),
  amsterdam: pal('amsterdam', '0f2a27 071a18 22443f 1b3a36 2c544d 071a18 f4e6c8 44665f 0b221f 79a39b 12322e 153934 29524b 9a5436'),
  cappadocia: pal('cappadocia', '2a2040 181026 40355a 362c4e 4e426a 181026 ffc78a 685c80 1e1730 9d8bb6 30254a 352850 4b3d6c e39b6b'),
};
