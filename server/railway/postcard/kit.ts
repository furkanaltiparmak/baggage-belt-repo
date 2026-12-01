import {
  bicycle, bld, boat, bunting, bus, car, circ, cloud, ell, f1, flowers, g, gulls, lanterns, mountains, path, poly, rect, ridge,
  sea, sh, stroke, sun, tram, tree, tulips, type Tree, wheel, windows,
} from './art.ts';
import type { CityCard } from './cities.ts';

/**
 * Postcard kit: draws a city card from a short description (see specs.ts), in the same flat style
 * as the hand-drawn first 40 cards. A description names one choice per piece:
 *   view (land, water, mountains), streets (the kind of houses), landmark (from a library of
 *   simplified building shapes), local colour (a boat, tram, animal…) and finishing touch.
 * The layout varies a little per card (seeded), so cards with the same parts still differ.
 */

export interface Spec {
  /** Sky top and horizon colours. */
  sky: [string, string];
  /** view[:colour] */
  v: string;
  /** streets[:colour,colour,…] */
  s: string;
  /** landmark[:colour][@x] */
  l: string;
  /** local[:colour] */
  o: string;
  /** trees and extras, comma-separated: "palm,gulls" */
  f: string;
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type R = () => number;
const pick = <T,>(r: R, a: T[]) => a[Math.floor(r() * a.length)];
const between = (r: R, lo: number, hi: number) => lo + r() * (hi - lo);

// ---------------------------------------------------------------- views

interface View { svg: string; ground: number; water: boolean; groundColor: string }

function view(kind: string, c: string | undefined, r: R): View {
  const hillsFar = (col: string, y = 120) => ridge(Array.from({ length: 6 }, (_, i) => [i * 64, y - between(r, 0, 16)]), 150, col);
  const land = (y: number, col: string) => rect(0, y, 320, 200 - y, col) + rect(0, y, 320, 3, sh(col, -0.08));
  switch (kind) {
    case 'sea': return { svg: hillsFar(c ? sh(c, 0.35) : '#8FA88F') + sea(138, c ?? '#2E7DB5', 5, Math.floor(r() * 99)), ground: 146, water: true, groundColor: '#BFB29A' };
    case 'bay': return { svg: mountains([[0, 120], [50, between(r, 80, 100)], [100, 112], [160, between(r, 70, 95)], [220, 110], [270, between(r, 80, 100)], [320, 116]], 142, '#6E85A0', 100) + sea(138, c ?? '#2F7FA8', 5, Math.floor(r() * 99)), ground: 146, water: true, groundColor: '#BFB29A' };
    case 'coast': return { svg: sea(132, c ?? '#2E8FC0', 5, Math.floor(r() * 99)) + path('M0 128h70q24 0 34 30l-14 42h-90z', '#A8865E') + path('M0 140h60q20 0 28 24l-8 36h-80z', '#94744E'), ground: 146, water: true, groundColor: '#A8865E' };
    case 'river': return { svg: hillsFar(c ? sh(c, 0.4) : '#9FB08A', 128) + land(146, '#C9C0A8') + sea(164, c ?? '#5A8DB0', 3, Math.floor(r() * 99)) + rect(0, 162, 320, 2, '#A89F88'), ground: 154, water: true, groundColor: '#C9C0A8' };
    case 'lake': return { svg: hillsFar('#7FA07A', 122) + sea(140, c ?? '#4E9AB0', 4, Math.floor(r() * 99)) + path('M0 176q160 -12 320 0v24h-320z', '#8FAF6E'), ground: 146, water: true, groundColor: '#8FAF6E' };
    case 'fjord': return { svg: mountains([[0, 70], [70, 140]], 142, '#5E7590', 92) + mountains([[250, 140], [320, 66]], 142, '#5E7590', 92) + mountains([[40, 140], [160, 74], [280, 140]], 142, '#7A8EA8', 96) + sea(138, c ?? '#2F6F8A', 5, Math.floor(r() * 99)), ground: 146, water: true, groundColor: '#8E9A8A' };
    case 'karst': return { svg: [[30, 66], [80, 54], [240, 60], [290, 70]].map(([x, h]) => path(`M${x - 18} 138q-2 -${h * 0.7} 10 -${h}q14 -4 22 ${h * 0.4}q6 ${h * 0.3} 4 ${h * 0.6}z`, '#7E9A8A', ' opacity=".85"')).join('') + sea(134, c ?? '#4E9A92', 4, Math.floor(r() * 99)), ground: 146, water: true, groundColor: '#9AA88A' };
    case 'mountains': return { svg: mountains([[0, 116], [60, between(r, 70, 90)], [120, 112], [180, between(r, 60, 84)], [240, 108], [300, between(r, 74, 92)], [320, 100]], 148, '#6E85A0', 102) + land(146, c ?? '#A9B893'), ground: 160, water: false, groundColor: c ?? '#A9B893' };
    case 'hills': return { svg: ridge([[0, 118], [70, between(r, 100, 112)], [150, 122], [230, between(r, 100, 112)], [320, 116]], 150, '#8FAF6E') + ridge([[0, 136], [110, 126], [220, 134], [320, 128]], 150, '#7A9E5E') + land(146, c ?? '#C9C2A0'), ground: 160, water: false, groundColor: c ?? '#C9C2A0' };
    case 'desert': return { svg: sun(between(r, 230, 290), 46, 14, '#FFF3D0') + ridge([[0, 136], [80, 126], [170, 138], [250, 124], [320, 134]], 160, '#E3B66C') + land(148, c ?? '#E8BE78'), ground: 160, water: false, groundColor: c ?? '#E8BE78' };
    case 'plains': return { svg: ridge([[0, 128], [100, 120], [200, 130], [320, 122]], 148, '#B8A070') + land(144, c ?? '#D8B266'), ground: 160, water: false, groundColor: c ?? '#D8B266' };
    case 'jungle': return { svg: ridge([[0, 110], [60, 92], [140, 108], [220, 90], [320, 106]], 150, '#3E6B4A') + ridge([[0, 128], [90, 116], [190, 128], [320, 118]], 150, '#4E7E52') + land(146, c ?? '#7AA35A'), ground: 160, water: false, groundColor: c ?? '#7AA35A' };
    case 'volcano': return { svg: mountains([[60, 146], [160, between(r, 50, 62)], [260, 146]], 146, '#7E8A9A', 86) + rect(150, 46, 20, 6, '#C3CAD6', 3, ' opacity=".6"') + land(144, c ?? '#9FB08A'), ground: 160, water: false, groundColor: c ?? '#9FB08A' };
    case 'canyon': return { svg: [[0, 92, 90], [110, 106, 70], [220, 84, 100]].map(([x, y, w]) => path(`M${x} 146v${y - 146}h${w}v${146 - y}z`, '#C2643F') + rect(x, y, w, 6, '#D9845A')).join('') + land(144, c ?? '#D9A878'), ground: 160, water: false, groundColor: c ?? '#D9A878' };
    case 'snow': return { svg: mountains([[0, 110], [80, 76], [150, 104], [230, 70], [320, 100]], 148, '#9FB4CC', 130, '#FFFFFF') + land(144, c ?? '#EEF2F6'), ground: 160, water: false, groundColor: c ?? '#EEF2F6' };
    case 'terraces': return { svg: mountains([[90, 140], [180, 60], [270, 140]], 140, '#6E8A9A', 74) + [0, 1, 2, 3].map((i) => path(`M0 ${136 + i * 16}q160 ${-10 + i * 2} 320 ${-4 + i * 2}v16h-320z`, ['#7FBF5A', '#6FAF4E', '#8FCC66', '#5E9E44'][i]) + stroke(`M0 ${137 + i * 16}q160 ${-10 + i * 2} 320 ${-4 + i * 2}`, '#B9DE8A', 1)).join(''), ground: 150, water: false, groundColor: '#7FBF5A' };
    default: return view('hills', c, r);
  }
}

// ---------------------------------------------------------------- streets

const PALETTES: Record<string, string[]> = {
  row: ['#E9C46A', '#E76F51', '#F4F1E8', '#8AB6D6', '#D4A373', '#B5654A'],
  mansard: ['#EFE3C8', '#EADBC0', '#F2E8D4'],
  colorful: ['#E84A6F', '#3A9FB3', '#F2C230', '#5FAE6B', '#8E6CC8', '#F28C28'],
  white: ['#F7F5F0', '#F4F1E8', '#EFEDE6'],
  flat: ['#E3CFA6', '#D9BE8E', '#EAD8B5', '#D4B98A'],
  adobe: ['#C98A5A', '#D9A878', '#B9764A'],
  tower: ['#9FB3C8', '#B8C6D4', '#A3B5C7', '#C3CDD8', '#8FA8BE'],
  asian: ['#F2EEE6', '#E9E2D3'],
  wood: ['#C8423B', '#F2C230', '#3A9FB3', '#F4F1E8', '#5FAE6B'],
  brick: ['#A55A42', '#B5654A', '#9A4A34'],
  tile: ['#F2E2C2', '#E8C792', '#F4F1E8', '#E3B98A', '#D9A05B'],
  ottoman: ['#F4F1E8', '#E9C46A', '#D96C5A', '#8AB6D6'],
  stone: ['#C9BBA3', '#B9A88A', '#D6CBB4'],
};

function streets(kind: string, colors: string[] | undefined, lx: number, base: number, r: R): string {
  const pal = colors?.length ? colors : PALETTES[kind] ?? PALETTES.row;
  const spans: [number, number][] = lx < -300 ? [[0, 320]] : [[0, Math.max(0, lx - 62)], [Math.min(320, lx + 62), 320]];
  let out = '';
  for (const [x0, x1] of spans) {
    let x = x0;
    while (x < x1 - 12) {
      const w = Math.min(x1 - x, kind === 'tower' ? between(r, 16, 26) : between(r, 18, 26));
      const c = pick(r, pal);
      const h = kind === 'tower' ? between(r, 44, 96) : kind === 'flat' || kind === 'white' || kind === 'adobe' ? between(r, 16, 28) : between(r, 22, 40);
      switch (kind) {
        case 'mansard': out += bld(x, base, w, h + 8, c, { roof: 'mansard', rc: '#6A7B93', win: '#7D8A9C', cols: 3, rows: 4 }); break;
        case 'tower': out += bld(x, base, w, h, c, { win: '#E6EEF5', cols: 3, rows: Math.round(h / 8) }); break;
        case 'white': out += bld(x, base, w, h, c, { roof: r() < 0.3 ? 'dome' : 'flat', rc: '#2F6DB5', win: '#2F6DB5', cols: 2, rows: 1, door: '#2F6DB5', trim: '#DDD8CC' }); break;
        case 'flat': out += bld(x, base, w, h, c, { roof: 'flat', win: '#8A6A44', cols: 2, rows: 2, trim: sh(c, -0.2) }); break;
        case 'adobe': out += bld(x, base, w, h, c, { roof: 'flat', win: '#5A3A22', cols: 2, rows: 1, trim: sh(c, -0.2) }) + rect(x + 2, base - h - 4, 3, 4, sh(c, -0.2)) + rect(x + w - 5, base - h - 4, 3, 4, sh(c, -0.2)); break;
        case 'asian': out += bld(x, base, w, 16 + h * 0.2, c, { roof: 'curve', rc: '#3E4A5E', win: '#8A6A44', cols: 2, rows: 1 }); break;
        case 'wood': out += bld(x, base, w, h * 0.7, c, { roof: 'gable', rc: '#3E4A5E', win: '#FFF1B8', cols: 2, rows: 2, door: '#3E4A5E' }); break;
        case 'brick': out += bld(x, base, w, h, c, { roof: 'flat', win: '#F4F1E8', cols: 2, rows: 3, trim: '#E9E2D3' }) + rect(x + 3, base - h - 8, 3, 6, '#7A4A3A'); break;
        case 'tile': out += bld(x, base, w, h, c, { roof: 'tile', rc: '#B5533A', win: '#5A4A3A', cols: 2, rows: 3 }); break;
        case 'ottoman': out += bld(x, base, w, h, c, { roof: 'tile', rc: '#9E3A28', win: '#5A4A3A', cols: 2, rows: 2 }) + rect(x + 2, base - h * 0.62, w - 4, h * 0.3, sh(c, -0.12)); break;
        case 'stone': out += bld(x, base, w, h, c, { roof: r() < 0.5 ? 'gable' : 'tile', rc: '#6E5A48', win: '#4A3A2A', cols: 2, rows: 2 }); break;
        case 'colorful': out += bld(x, base, w, h * 0.8, c, { roof: 'flat', win: '#F4F1E8', cols: 2, rows: 2, trim: sh(c, 0.4) }); break;
        default: out += bld(x, base, w, h, c, { roof: pick(r, ['gable', 'tile', 'step']) as 'gable', rc: '#9E3A28', win: '#F4F1E8', cols: 2, rows: 3 });
      }
      x += w + (kind === 'tower' ? 2 : 1);
    }
  }
  return out + rect(0, base, 320, 3, '#7D7466', 0, ' opacity=".35"');
}

// ---------------------------------------------------------------- landmarks (centred on x = 0, standing on y = 0)

const win = (x: number, y: number, w: number, h: number, c = '#5A6470', cols = 2, rows = 3) => windows(x, y, w, h, c, cols, rows, 2.6, 4);
const L: Record<string, (c: string) => string> = {
  tower: (c) => rect(-12, -84, 24, 84, c) + rect(6, -84, 6, 84, sh(c, -0.15)) + win(-10, -78, 20, 70, '#4A4F5A', 2, 7) + path('M-15 -84l15 -26l15 26z', sh(c, -0.4)),
  clock: (c) => rect(-11, -100, 22, 100, c) + rect(5, -100, 6, 100, sh(c, -0.15)) + win(-9, -94, 18, 90, sh(c, -0.45), 3, 12) + rect(-14, -126, 28, 26, c) + circ(0, -113, 9, '#F4F1E8') + stroke('M0 -113v-6M0 -113l4 2', '#2B2B2B', 1.2) + path('M-14 -126l14 -24l14 24z', sh(c, -0.4)),
  dome: (c) => rect(-46, -34, 92, 34, c) + win(-42, -30, 84, 26, sh(c, -0.45), 10, 2) + rect(-22, -52, 44, 18, sh(c, 0.05)) + path('M-24 -52a24 26 0 0 1 48 0z', sh(c, -0.25)) + rect(-3, -88, 6, 10, sh(c, -0.25)) + circ(0, -90, 3, '#C9A43A'),
  mosque: (c) => rect(-56, -24, 112, 24, c) + win(-52, -18, 104, 12, '#6E7686', 14, 1) + path('M-44 -24a12 12 0 0 1 24 0zM20 -24a12 12 0 0 1 24 0z', '#8C9BB0') + rect(-26, -44, 52, 20, c) + path('M-26 -44a26 26 0 0 1 52 0z', '#8C9BB0') + rect(-1, -76, 2, 8, '#C9A43A')
    + [-54, 54].map((x) => rect(x - 2.4, -92, 4.8, 92, c) + rect(x - 3.4, -66, 6.8, 2, sh(c, -0.2)) + poly([[x - 2.4, -92], [x, -106], [x + 2.4, -92]], '#8C9BB0')).join(''),
  minaret: (c) => rect(-30, -22, 44, 22, c) + path('M-26 -22a14 14 0 0 1 28 0z', sh(c, -0.25)) + rect(18, -104, 8, 104, c) + rect(16, -78, 12, 3, sh(c, -0.2)) + rect(16, -50, 12, 3, sh(c, -0.2)) + poly([[18, -104], [22, -120], [26, -104]], sh(c, -0.35)),
  cathedral: (c) => rect(-34, -44, 60, 44, c) + win(-30, -38, 52, 30, sh(c, -0.45), 5, 1) + path('M-36 -44l30 -18l30 18z', sh(c, -0.3)) + rect(26, -84, 18, 84, c) + path('M26 -84l9 -60l9 60z', sh(c, -0.2)) + rect(32, -78, 6, 10, sh(c, -0.45), 3) + circ(-4, -30, 7, sh(c, -0.4)),
  twinspire: (c) => rect(-30, -40, 60, 40, c) + path('M-30 -40l30 -16l30 16z', sh(c, -0.3)) + [-20, 20].map((x) => rect(x - 8, -72, 16, 32, c) + path(`M${x - 8} -72l8 -48l8 48z`, sh(c, -0.45)) + rect(x - 3, -66, 6, 10, sh(c, -0.5), 3)).join('') + rect(-4, -18, 8, 18, sh(c, -0.5), 4),
  onion: (c) => rect(-40, -36, 80, 36, '#C8423B') + win(-36, -30, 72, 20, '#F4F1E8', 8, 1) + [[-26, 54, '#2F80D6'], [0, 78, '#F2C230'], [26, 58, '#2FB37A'], [-12, 44, '#E84A6F'], [14, 46, '#8E6CC8']].map(([x, h, col]) => rect((x as number) - 6, -36 - (h as number) + 18, 12, (h as number) - 18, '#E8D6B0') + path(`M${(x as number) - 10} ${-36 - (h as number) + 18}q0 -14 10 -20q10 6 10 20z`, col as string) + rect((x as number) - 0.6, -36 - (h as number) - 8, 1.2, 8, '#C9A43A')).join(''),
  pagoda: (c) => [0, 1, 2, 3, 4].map((i) => { const w = 34 - i * 5, y = -i * 19; return rect(-w / 2 + 3, y - 14, w - 6, 14, c) + rect(-3, y - 11, 6, 7, '#F2E3C6') + path(`M${-w / 2 - 6} ${y - 13}q6 -1 10 -7h${w - 8}q4 6 10 7z`, '#3B3F4A'); }).join('') + rect(-1, -122, 2, 26, '#C9A43A'),
  temple: (c) => rect(-44, -8, 88, 8, '#E9E2D3') + rect(-34, -34, 68, 26, c) + win(-30, -30, 60, 20, '#E8C07A', 7, 1) + path('M-50 -33q10 -2 16 -12h68q6 10 16 12z', '#3B3F4A') + rect(-20, -58, 40, 14, c) + path('M-34 -57q8 -2 12 -10h44q4 8 12 10z', '#3B3F4A') + circ(0, -70, 3, '#C9A43A'),
  stupa: (c) => rect(-40, -10, 80, 10, sh(c, -0.1)) + rect(-30, -20, 60, 10, c) + path('M-26 -20q0 -34 26 -40q26 6 26 40z', c) + rect(-6, -66, 12, 6, sh(c, -0.2)) + path('M-5 -66l5 -40l5 40z', '#C9A43A') + ell(-8, -40, 6, 10, '#FFFFFF', ' opacity=".25"'),
  pyramid: () => [[-60, 0, 42], [0, 0, 60], [52, 0, 30]].map(([x, b, h]) => poly([[x - h * 1.1, b], [x, b - h * 1.5], [x, b]], '#E9C17E') + poly([[x, b - h * 1.5], [x + h * 1.1, b], [x, b]], '#C2924B')).join(''),
  steppyr: (c) => [0, 1, 2, 3, 4].map((i) => { const w = 120 - i * 22; return rect(-w / 2, -14 - i * 14, w, 14, i % 2 ? c : sh(c, 0.08)) + rect(-w / 2, -14 - i * 14, w, 2, sh(c, -0.15)); }).join('') + rect(-10, -82, 20, 12, sh(c, -0.15)) + path('M-8 0l2 -70h12l2 70z', sh(c, 0.18)),
  bridge: (c) => rect(-160, -10, 320, 5, c) + [-64, 64].map((x) => rect(x - 4, -92, 8, 92, c) + rect(x - 6, -92, 12, 4, sh(c, -0.15)) + rect(x - 6, -62, 12, 3, sh(c, -0.15))).join('') + stroke('M-160 -56Q-112 -10 -64 -90Q0 -6 64 -90Q112 -10 160 -56', c, 2) + Array.from({ length: 20 }, (_, k) => { const x = -150 + k * 16; const top = Math.abs(x) < 64 ? -90 + 84 * (1 - (x / 64) ** 2) : -90 + 50 * Math.min(1, (Math.abs(x) - 64) / 90); return stroke(`M${x} ${f1(top)}V-10`, c, 0.7); }).join(''),
  archbridge: (c) => rect(-150, -34, 300, 8, c) + Array.from({ length: 5 }, (_, k) => path(`M${-150 + k * 60} 0v-26h60v26a26 20 0 0 0 -52 0z`, sh(c, -0.1))).join('') + [-120, -60, 0, 60, 120].map((x) => rect(x - 1.5, -46, 3, 12, '#3D4552') + circ(x, -47, 2, '#3D4552')).join(''),
  arch: (c) => path('M-40 0v-70h80v70h-24v-34a16 16 0 0 0 -32 0v34z', c) + rect(-44, -78, 88, 8, sh(c, -0.12)) + rect(-30, -88, 60, 10, c) + [-30, 22].map((x) => rect(x, -60, 8, 50, sh(c, -0.12))).join(''),
  castle: (c) => rect(-46, -40, 92, 40, c) + [-46, -16, 14, 38].map((x, i) => rect(x - 4, -60 - (i % 2) * 18, 16, 60 + (i % 2) * 18, sh(c, -0.06)) + path(`M${x - 6} ${-60 - (i % 2) * 18}l10 -18l10 18z`, '#4E5E8A')).join('') + Array.from({ length: 9 }, (_, k) => rect(-46 + k * 11, -44, 6, 4, c)).join('') + path('M-8 0v-16a8 8 0 0 1 16 0v16z', sh(c, -0.5)),
  fort: (c) => rect(-70, -34, 140, 34, c) + Array.from({ length: 14 }, (_, k) => rect(-70 + k * 10, -40, 6, 6, c)).join('') + [-70, -20, 30, 70].map((x) => rect(x - 9, -56, 18, 56, sh(c, -0.08)) + Array.from({ length: 3 }, (_, k) => rect(x - 9 + k * 7, -62, 4, 6, sh(c, -0.08))).join('')).join('') + path('M-10 0v-20a10 10 0 0 1 20 0v20z', sh(c, -0.5)),
  lighthouse: (c) => path('M-30 0q8 -16 30 -18q22 2 30 18z', '#7A6A5A') + path('M-10 -18l3 -70h14l3 70z', '#F4F1E8') + [0, 1, 2].map((k) => path(`M${-10 + k * 0.8} ${-18 - k * 22 - 10}h${20 - k * 1.6}l-1 -10h${-18 + k * 1.6}z`, c)).join('') + rect(-9, -100, 18, 12, '#2B3442') + rect(-6, -98, 12, 8, '#FFF3C4') + path('M-10 -100l10 -8l10 8z', c) + path('M10 -94l60 -12v20z', '#FFF3C4', ' opacity=".35"'),
  needle: (c) => path('M-5 0l3 -140h4l3 140z', '#D9DDE2') + rect(-14, -110, 28, 10, c, 5) + rect(-14, -106, 28, 2, sh(c, -0.4)) + circ(0, -84, 9, c) + rect(-0.8, -172, 1.6, 32, '#B0B6BE') + path('M-14 0l14 -36l14 36z', '#C4C9D0', ' opacity=".6"'),
  skyscraper: (c) => rect(-20, -110, 40, 110, c) + rect(10, -110, 10, 110, sh(c, -0.15)) + win(-18, -106, 36, 100, sh(c, 0.4), 5, 20) + rect(-14, -130, 28, 20, sh(c, 0.06)) + rect(-8, -146, 16, 16, sh(c, 0.1)) + rect(-1, -176, 2, 30, '#8A939E'),
  twintowers: (c) => [-22, 22].map((x) => path(`M${x - 13} 0v-120l13 -26l13 26v120z`, c) + win(x - 11, -116, 22, 110, sh(c, 0.4), 3, 20) + rect(x - 0.8, -168, 1.6, 22, '#8A939E')).join('') + rect(-14, -76, 28, 6, sh(c, -0.25)),
  sails: (c) => rect(-74, 0, 150, 10, '#D9B98C') + [[-54, 46, 40], [-18, 62, 56], [22, 54, 46], [50, 38, 34]].map(([x, h, w]) => path(`M${x - w / 2} 0q${w * 0.3} ${-h * 0.4} ${w * 0.62} ${-h}q${-w * 0.02} ${h * 0.6} ${w * 0.38} ${h}z`, c === '#D6C7A4' ? '#F7F5F0' : c) + path(`M${x + w * 0.12} 0q${w * 0.03} ${-h * 0.55} 0 ${-h}q${w * 0.12} ${h * 0.6} ${w * 0.38} ${h}z`, sh(c === '#D6C7A4' ? '#F7F5F0' : c, -0.08))).join(''),
  statue: (c) => rect(-16, -30, 32, 30, '#B7A68A') + rect(-20, -34, 40, 4, '#A08E70') + path('M-6 -34l2 -34h8l2 34z', c) + circ(0, -72, 5, c) + path('M3 -66l10 -30l3 1l-8 30z', c) + path('M12 -98l3 -6l3 6z', '#F2B33A'),
  windmill: () => path('M-14 0l5 -52h18l5 52z', '#6E5A48') + rect(-3, -10, 6, 10, '#3E3228') + path('M-10 -52l10 -10l10 10z', '#3E3228') + g([0, 90, 180, 270].map((a) => `<g transform="rotate(${a + 20})">${rect(-1.4, -46, 2.8, 46, '#5A4838')}${rect(1.4, -44, 9, 32, '#F4F1E8')}</g>`).join('') + circ(0, 0, 3, '#3E3228'), 0, -54),
  wheel: (c) => circ(0, -60, 50, 'none', ` stroke="${c}" stroke-width="3"`) + Array.from({ length: 10 }, (_, k) => { const a = (k * Math.PI) / 5; return stroke(`M0 -60l${f1(Math.cos(a) * 50)} ${f1(Math.sin(a) * 50)}`, c, 1) + rect(Math.cos(a) * 50 - 4, -60 + Math.sin(a) * 50, 8, 7, '#F2C230', 1.5); }).join('') + stroke('M-22 0l22 -60l22 60', sh(c, -0.3), 3),
  obelisk: () => path('M-7 0l2 -120l5 -10l5 10l2 120z', '#F4F1E8') + path('M0 -130l5 10l2 120h-7z', '#DDD8CC') + rect(-24, -4, 48, 4, '#C9C2B2'),
  colonnade: (c) => rect(-58, -6, 116, 6, c) + rect(-54, -10, 108, 4, sh(c, -0.08)) + Array.from({ length: 9 }, (_, k) => rect(-50 + k * 12.4, -42, 6, 32, sh(c, 0.06)) + rect(-50 + k * 12.4 + 4, -42, 2, 32, sh(c, -0.1))).join('') + rect(-56, -48, 112, 6, sh(c, -0.08)) + path('M-58 -48l58 -16l58 16z', c),
  palace: (c) => rect(-70, -36, 140, 36, c) + win(-66, -32, 132, 28, sh(c, -0.45), 16, 2) + rect(-70, -38, 140, 3, sh(c, -0.2)) + rect(-18, -54, 36, 18, c) + path('M-18 -54a18 20 0 0 1 36 0z', '#4E7D6A') + [-60, 60].map((x) => path(`M${x - 10} -36a10 12 0 0 1 20 0z`, '#4E7D6A')).join('') + rect(-1, -82, 2, 8, '#C9A43A'),
  gate: (c) => rect(-56, -46, 112, 46, c) + Array.from({ length: 5 }, (_, k) => rect(-48 + k * 20, -42, 10, 42, sh(c, -0.25))).join('') + rect(-60, -54, 120, 8, sh(c, 0.06)) + path('M-14 -54l3 -10h22l3 10z', '#4E7D6A'),
  ruins: (c) => rect(-60, -6, 120, 6, c) + [-48, -30, -12, 6, 24, 42].map((x, i) => rect(x, -6 - [40, 28, 46, 18, 40, 34][i], 8, [40, 28, 46, 18, 40, 34][i], sh(c, 0.06))).join('') + rect(-52, -52, 40, 6, sh(c, -0.08)) + rect(20, -46, 32, 6, sh(c, -0.08)),
  campanile: (c) => g(rect(-10, -96, 20, 96, c) + Array.from({ length: 7 }, (_, k) => rect(-10, -96 + k * 14, 20, 2, sh(c, -0.15)) + rect(-7, -92 + k * 14, 3, 8, sh(c, -0.35)) + rect(4, -92 + k * 14, 3, 8, sh(c, -0.35))).join('') + rect(-7, -108, 14, 12, c), 0, 0) + rect(-40, -26, 26, 26, c) + path('M-40 -26a13 13 0 0 1 26 0z', sh(c, -0.2)),
  chimneys: (c) => [[-60, 60], [-30, 84], [0, 64], [28, 92], [58, 56]].map(([x, h]) => path(`M${x - 12} 0q2 -${h * 0.7} 8 -${h}q4 -4 8 0q6 ${h * 0.3} 8 ${h}z`, c) + ell(x, -h - 2, 10, 6, sh(c, -0.35))).join('') + [[-60, -30], [28, -46]].map(([x, y]) => rect(x - 2, y, 4, 6, '#5A3A22')).join(''),
  torii: (c) => rect(-30, -70, 6, 70, c) + rect(24, -70, 6, 70, c) + path('M-44 -72q44 -10 88 0l-2 -8q-42 -8 -84 0z', c) + rect(-36, -60, 72, 5, c) + rect(-2, -66, 4, 8, c),
  kasbah: (c) => rect(-50, -40, 100, 40, c) + [-50, 34].map((x) => path(`M${x} 0v-60h16v60z`, sh(c, -0.08)) + Array.from({ length: 3 }, (_, k) => rect(x + k * 6, -64, 4, 4, sh(c, -0.08))).join('')).join('') + Array.from({ length: 8 }, (_, k) => rect(-34 + k * 9, -44, 5, 4, c)).join('') + win(-28, -32, 56, 20, sh(c, -0.5), 5, 2),
  stave: (c) => rect(-22, -22, 44, 22, c) + rect(-26, -24, 52, 3, '#2B2420') + path('M-28 -24l28 -22l28 22z', '#3E3228') + rect(-12, -50, 24, 8, c) + path('M-16 -48l16 -18l16 18z', '#3E3228') + rect(-5, -70, 10, 6, c) + path('M-6 -68l6 -26l6 26z', '#3E3228') + rect(-3, -14, 6, 14, '#2B2420', 3) + [[-28, -24], [28, -24], [-16, -48], [16, -48]].map(([x, y]) => path(`M${x} ${y}q${x > 0 ? 4 : -4} -6 ${x > 0 ? 2 : -2} -10`, 'none', ' stroke="#3E3228" stroke-width="2"')).join('') + rect(-0.6, -100, 1.2, 8, '#C9A43A') + rect(-3, -97, 6, 1.2, '#C9A43A'),
  rock: (c) => path('M-80 0q4 -30 24 -40q30 -12 60 -8q30 4 44 20q12 14 16 28z', c) + path('M-50 -34q30 -10 70 -4', 'none', ` stroke="${sh(c, -0.25)}" stroke-width="2"`) + path('M-20 -18q30 -6 60 0', 'none', ` stroke="${sh(c, -0.25)}" stroke-width="2"`),
  taj: () => rect(-54, -6, 108, 6, '#E9E2D3') + rect(-32, -46, 64, 40, '#F7F5F0') + path('M-12 -6v-24a12 14 0 0 1 24 0v24z', '#C9C2B2') + path('M-22 -46q0 -30 22 -40q22 10 22 40z', '#F7F5F0') + path('M0 -86l0 -10', 'none', ' stroke="#C9A43A" stroke-width="2"') + [-50, 50].map((x) => rect(x - 3, -64, 6, 58, '#F4F1E8') + path(`M${x - 4} -64a4 5 0 0 1 8 0z`, '#F4F1E8')).join('') + [-26, 26].map((x) => path(`M${x - 7} -46a7 8 0 0 1 14 0z`, '#EFEBE3')).join(''),
  cross: (c) => ridge([[-70, 0], [-30, -48], [0, -66], [30, -50], [70, 0]], 0, '#2F5D44') + g(rect(-1.6, -18, 3.2, 18, c) + rect(-10, -14, 20, 2.6, c) + circ(0, -20, 2, c), 0, -66),
  wall: (c) => stroke('M-160 -20L-110 -40L-60 -24L-10 -52L40 -30L90 -56L160 -28', c, 5) + [[-110, -40], [-10, -52], [90, -56]].map(([x, y]) => rect(x - 6, y - 12, 12, 12, c) + rect(x - 7, y - 14, 14, 2, sh(c, -0.15))).join(''),
  sphere: (c) => rect(-30, -8, 60, 8, '#C9C2B2') + circ(0, -38, 30, c) + circ(6, -44, 22, '#FFFFFF', ' opacity=".25"') + stroke('M-28 -38h56M-20 -58h40M-20 -18h40M0 -68v60', sh(c, -0.25), 0.8),
  maiden: (c) => path('M-34 0q4 -10 34 -12q30 2 34 12z', '#8A7A6A') + rect(-22, -24, 44, 14, '#F4F1E8') + rect(-6, -62, 12, 40, '#F4F1E8') + rect(4, -62, 2, 40, '#DDD8CC') + rect(-9, -66, 18, 4, c) + path('M-6 -66l6 -14l6 14z', c) + rect(-0.6, -86, 1.2, 6, '#C9A43A') + windows(-4, -56, 8, 26, '#5A6470', 1, 3, 2.6, 4),
  galata: (c) => rect(-14, -86, 28, 86, c) + rect(6, -86, 8, 86, sh(c, -0.15)) + windows(-12, -78, 24, 60, '#4B4F5A', 3, 5, 2.6, 5) + rect(-17, -90, 34, 4, sh(c, -0.2)) + rect(-15, -100, 30, 10, sh(c, 0.08)) + windows(-13, -98, 26, 6, '#4B4F5A', 6, 1, 2, 4) + path('M-16 -100l16 -30l16 30z', '#5D6A7E'),
  mevlana: (c) => rect(-44, -26, 88, 26, '#E8E1D3') + path('M-40 -26a10 10 0 0 1 20 0zM20 -26a10 10 0 0 1 20 0z', '#8C9BB0') + rect(-9, -60, 18, 34, c) + Array.from({ length: 4 }, (_, k) => rect(-7 + k * 4, -58, 1.4, 30, sh(c, -0.25))).join('') + path('M-9 -60l9 -30l9 30z', c) + rect(-0.6, -98, 1.2, 8, '#C9A43A'),
  sumela: (c) => path('M-80 0v-110q30 -8 60 4q20 -10 50 2l50 4v100z', '#6E6A5E') + rect(-40, -70, 80, 26, c) + windows(-36, -66, 72, 18, '#5A4A3A', 9, 2, 3, 5) + rect(-34, -88, 30, 18, c) + rect(6, -84, 26, 14, c) + path('M-36 -88l17 -8l17 8zM4 -84l15 -7l15 7z', '#8A4A3A') + tree(-60, -6, 0.9, 'pine') + tree(60, -4, 0.9, 'pine'),
  pisa: (c) => g(rect(-11, -96, 22, 96, c) + Array.from({ length: 7 }, (_, k) => rect(-11, -96 + k * 14, 22, 2, sh(c, -0.12)) + rect(-8, -92 + k * 14, 3, 8, sh(c, -0.3)) + rect(5, -92 + k * 14, 3, 8, sh(c, -0.3))).join('') + rect(-8, -106, 16, 10, c), 0, 0).replace('<g transform="translate(0 0)">', '<g transform="rotate(5)">') + rect(-60, -22, 36, 22, c) + path('M-60 -22a18 12 0 0 1 36 0z', sh(c, -0.15)),
  sacrecoeur: (c) => rect(-40, -30, 80, 30, c) + path('M-16 -30a16 22 0 0 1 32 0z', c) + rect(-3, -60, 6, 8, c) + [-30, 30].map((x) => path(`M${x - 8} -30a8 12 0 0 1 16 0z`, c)).join('') + windows(-36, -24, 72, 16, sh(c, -0.4), 8, 1, 3, 8) + ridge([[-90, 0], [-40, -6], [40, -6], [90, 0]], 4, '#7FA06A'),
  towerbridge: (c) => rect(-130, -16, 260, 5, '#4E7FA8') + [-42, 42].map((x) => rect(x - 14, -86, 28, 86, c) + windows(x - 11, -80, 22, 60, sh(c, -0.45), 2, 5, 3, 6) + [-14, 10].map((d) => path(`M${x + d} -86l2 -10l2 10z`, '#5D6A6E')).join('') + path(`M${x - 14} -86l14 -16l14 16z`, '#5D6A6E')).join('') + rect(-28, -76, 56, 6, '#4E7FA8') + stroke('M-130 -40q50 -6 74 -38M130 -40q-50 -6 -74 -38', '#4E7FA8', 2),
  atomium: (c) => [[0, -96], [-34, -62], [34, -62], [0, -28], [-24, -44], [24, -80]].map(([x, y]) => stroke(`M0 -62L${x} ${y}`, '#9AA1AD', 4)).join('') + [[0, -96], [-34, -62], [34, -62], [0, -28], [-24, -44], [24, -80], [0, -62]].map(([x, y]) => circ(x, y, 10, c) + circ(x - 3, y - 3, 3, '#FFFFFF', ' opacity=".6"')).join('') + stroke('M-14 0l14 -28l14 28', '#9AA1AD', 3),
  petra: (c) => path('M-90 0v-120h180v120z', sh(c, -0.1)) + rect(-44, -96, 88, 96, c) + Array.from({ length: 6 }, (_, k) => rect(-40 + k * 15.6, -50, 6, 50, sh(c, 0.12))).join('') + rect(-46, -54, 92, 4, sh(c, -0.2)) + path('M-44 -54l44 -14l44 14z', sh(c, 0.06)) + rect(-12, -92, 24, 30, sh(c, 0.12)) + path('M-14 -92a14 10 0 0 1 28 0z', sh(c, 0.06)) + path('M-8 0v-28h16v28z', '#3A2A22'),
  angkor: (c) => rect(-80, -10, 160, 10, sh(c, -0.1)) + rect(-70, -26, 140, 16, c) + [[-50, 48], [-25, 62], [0, 80], [25, 62], [50, 48]].map(([x, h]) => path(`M${x - 10} -26c0 -${h * 0.5} 4 -${h * 0.8} 10 -${h}c6 ${h * 0.2} 10 ${h * 0.5} 10 ${h}z`, sh(c, 0.06)) + [0.3, 0.55, 0.8].map((t) => rect(x - 9 + t * 4, -26 - h * t, 18 - t * 8, 2, sh(c, -0.2))).join('')).join(''),
  moai: (c) => [-40, 0, 40].map((x, i) => g(path('M-10 0v-44q0 -10 10 -12q12 2 12 12l-2 44z', c) + rect(-12, -50, 24, 6, sh(c, -0.2)) + rect(-6, -38, 4, 3, sh(c, -0.4)) + rect(4, -38, 4, 3, sh(c, -0.4)) + path('M0 -34l2 10h-4z', sh(c, -0.25)), x, 0, [1, 1.15, 0.95][i])).join('') + rect(-60, -2, 120, 4, '#6E6A5E'),
  liberty: (c) => rect(-18, -40, 36, 40, '#B7A68A') + rect(-22, -44, 44, 4, '#A08E70') + path('M-7 -44l2 -40h10l2 40z', c) + circ(0, -88, 5, c) + path('M-6 -92l6 -8l6 8z', c) + path('M4 -82l8 -26l3 1l-6 26z', c) + path('M10 -110c1 -4 4 -5 4 -8c2 3 2 6 -1 8z', '#F2B33A') + rect(-12, -70, 4, 12, sh(c, -0.15)),
  spaceneedle: (c) => stroke('M-10 0L-2 -120M10 0L2 -120M-6 -60L6 -60', '#C4C9D0', 3) + ell(0, -126, 26, 7, c) + ell(0, -130, 18, 5, sh(c, 0.3)) + rect(-0.8, -160, 1.6, 30, '#B0B6BE'),
  gatewayarch: (c) => path('M-70 0Q-60 -170 0 -170Q60 -170 70 0h-10Q50 -150 0 -150Q-50 -150 -60 0z', c) + path('M0 -170Q60 -170 70 0h-5Q55 -160 0 -162z', sh(c, -0.15)),
  burj: (c) => path('M-20 0q0 -110 30 -150q-6 60 -6 150z', '#F4F1E8') + stroke('M-14 0q0 -100 24 -140', '#C9D6E0', 2) + rect(10, -150, 2, 150, sh(c, -0.2)) + path('M10 -40h22l-2 6h-20z', c) + rect(-30, -2, 70, 4, '#C9C2B2'),
  parliament: (c) => rect(-90, -34, 180, 34, c) + windows(-86, -30, 172, 24, sh(c, -0.4), 22, 2, 3, 6) + path('M-16 -34q0 -30 16 -40q16 10 16 40z', '#B5452F') + rect(-1, -90, 2, 16, sh(c, -0.4)) + Array.from({ length: 10 }, (_, k) => path(`M${-86 + k * 19} -34l3 -14l3 14z`, sh(c, -0.1))).join(''),
  buddha: (c) => path('M-40 0q0 -30 20 -36q-4 -10 0 -18q20 -6 40 0q4 8 0 18q20 6 20 36z', c) + circ(0, -66, 12, c) + path('M-6 -78q6 -8 12 0z', sh(c, -0.2)) + path('M-14 -18q14 6 28 0', 'none', ` stroke="${sh(c, -0.3)}" stroke-width="2"`) + rect(-50, -2, 100, 4, sh(c, -0.3)),
  louvre: (c) => rect(-90, -26, 50, 26, '#E8DCC4') + rect(40, -26, 50, 26, '#E8DCC4') + windows(-88, -22, 46, 16, '#7D8A9C', 5, 1, 3, 8) + windows(42, -22, 46, 16, '#7D8A9C', 5, 1, 3, 8) + poly([[-30, 0], [0, -40], [30, 0]], c, ' opacity=".85"') + stroke('M-20 0L0 -40L20 0M-10 0L0 -40L10 0M-24 -8h48M-16 -20h32', '#FFFFFF', 0.6),
  windmills: (c) => [-50, 0, 50].map((x, i) => g(path('M-10 0l4 -40h12l4 40z', '#F4F1E8') + path('M-8 -40a8 6 0 0 1 16 0z', c) + g([0, 90, 180, 270].map((a) => `<g transform="rotate(${a + 15 + i * 20})">${rect(-1, -30, 2, 30, '#5A4838')}${rect(1, -28, 6, 20, '#F4F1E8')}</g>`).join(''), 0, -42), x, 0, [0.9, 1.1, 0.9][i])).join(''),
  cablebridge: (c) => rect(-160, -12, 320, 5, c) + rect(-4, -110, 8, 110, c) + Array.from({ length: 9 }, (_, k) => stroke(`M0 ${-104 + k * 8}L${-150 + k * 16} -12M0 ${-104 + k * 8}L${150 - k * 16} -12`, sh(c, 0.2), 0.8)).join(''),
  mausoleum: (c) => rect(-40, -10, 80, 10, sh(c, -0.1)) + rect(-30, -50, 60, 40, c) + Array.from({ length: 5 }, (_, k) => rect(-26 + k * 12, -46, 5, 36, sh(c, 0.1))).join('') + rect(-34, -56, 68, 6, sh(c, -0.1)) + path('M-34 -56l34 -12l34 12z', sh(c, 0.05)),
  spire: (c) => path('M-16 0v-40h4v-30h4v-30h4v-30h2v-24h2v24h2v30h4v30h4v30h4v40z', c) + path('M0 -154v154h16v-40h-4v-30h-4v-30h-4v-30h-2v-24z', sh(c, -0.15)) + rect(-0.6, -176, 1.2, 22, sh(c, -0.15)),
};

// ---------------------------------------------------------------- local colour (standing on y = 0)

const O: Record<string, (c: string) => string> = {
  ferry: (c) => boat(c, '#F4F1E8', 'ferry'),
  steam: (c) => boat(c, '#F4F1E8', 'steam'),
  sail: (c) => boat(c, '#F4F1E8', 'sail'),
  boat: (c) => boat(c, '#F4F1E8', 'small'),
  dhow: (c) => boat(c, '#F4F1E8', 'dhow'),
  gulet: (c) => boat(c, '#F4F1E8', 'gulet'),
  canal: (c) => boat(c, '#E9E2D3', 'canal'),
  long: (c) => boat(c, '#F4F1E8', 'long'),
  gondola: (c) => path('M-34 -4q34 6 66 -2q4 -2 6 -8l2 4q-2 8 -8 10h-60q-8 -1 -10 -6z', c) + rect(-6, -10, 12, 4, '#8A2A2A') + g(rect(-1, -26, 2, 18, '#2B3442') + circ(0, -28, 2.6, '#2B3442'), 22, -6),
  tram: (c) => tram(c, '#F4F1E8'),
  bus: (c) => bus(c),
  bus2: (c) => bus(c, 2, '#F4F1E8'),
  taxi: (c) => car(c, 'taxi'),
  car: (c) => car(c),
  convertible: (c) => car(c, 'convertible'),
  jeep: (c) => car(c, 'jeep'),
  bike: (c) => bicycle(c),
  tuktuk: (c) => path('M-20 -6v-18q0 -4 4 -4h22l6 10h6q4 0 4 4v8z', c) + rect(-18, -30, 26, 4, '#F2C230', 1) + rect(-16, -24, 10, 9, '#CFE3F2', 1) + wheel(-12, -3, 4) + wheel(14, -3, 4),
  camel: () => path('M-18 -18c2 -6 8 -8 12 -6c2 -6 10 -6 14 0c4 -1 6 0 6 4v6h-30zM14 -20c4 -4 6 -10 10 -12c3 -1 5 1 4 3c-3 1 -5 4 -6 9z', '#B07A43') + [-14, -8, 6, 12].map((x) => rect(x, -12, 2.4, 12, '#9A6835')).join(''),
  llama: () => path('M-12 -10c0 -6 4 -8 12 -8c4 0 6 -2 7 -8l1 -8c0 -2 4 -2 5 0l1 2c2 0 2 3 0 3l-2 1v14c0 4 -2 6 -6 6h-12c-4 0 -6 -1 -6 -2z', '#F4F1E8') + [-10, -5, 4, 8].map((x) => rect(x, -8, 2.4, 8, '#E0DACB')).join(''),
  elephant: () => path('M-22 -10c0 -14 8 -20 20 -20h10c10 0 16 6 16 14c4 2 6 8 4 14l-4 -2c0 -4 -2 -6 -4 -6v10h-6v-8h-16v8h-6v-8c-6 0 -10 -2 -14 -2z', '#8A93A6') + circ(14, -20, 1.2, '#2B2B2B') + path('M6 -26c-4 0 -6 4 -4 8', 'none', ' stroke="#6E7686" stroke-width="2"'),
  horse: (c) => path('M-30 -10h26v-14h-26z', c) + wheel(-24, -4, 5) + wheel(-10, -4, 5) + path('M0 -14c2 -6 8 -8 14 -8l4 -8l4 2l-2 8c2 2 2 6 0 8v6h-4v-6h-10v6h-4z', '#8A5A34'),
  balloon: (c) => g(ell(0, -30, 18, 22, c) + path('M-18 -30q18 30 36 0', sh(c, -0.2)) + stroke('M-8 -10l4 14M8 -10l-4 14', '#5A4630', 0.8) + rect(-5, 4, 10, 7, '#8A5A34', 1.5) + path('M-6 -50q6 -6 12 0', 'none', ' stroke="#FFFFFF" stroke-width="2" opacity=".4"'), 0, -60),
  cablecar: (c) => stroke('M-120 -90L120 -40', '#3A3A3A', 1) + g(rect(-12, -14, 24, 18, c, 3) + rect(-9, -11, 18, 7, '#CFE3F2', 1) + stroke('M0 -14v-8', '#3A3A3A', 1.2), 0, -56),
  train: (c) => rect(-90, -26, 180, 20, c, 6) + rect(-90, -14, 180, 3, '#F4F1E8') + windows(-84, -24, 168, 8, '#CFE3F2', 14, 1, 7, 6) + [-74, -50, 50, 74].map((x) => wheel(x, -4, 3.5)).join('') + rect(-130, -2, 260, 3, '#6E6A5A'),
  kayak: (c) => path('M-18 -2q18 -4 36 0q-18 4 -36 0z', c) + circ(0, -6, 2.4, '#2B3442') + rect(-2, -4, 4, 4, '#2B3442') + stroke('M-12 -12l24 12', '#5A4630', 1),
  penguin: () => [0, 18, 34].map((x) => g(path('M0 -20c-5 0 -7 6 -7 12c0 6 3 8 7 8s7 -2 7 -8c0 -6 -2 -12 -7 -12z', '#2B2B2B') + path('M0 -14c-3 0 -4 4 -4 8c0 4 2 5 4 5s4 -1 4 -5c0 -4 -1 -8 -4 -8z', '#F4F1E8') + path('M2 -18l4 1l-4 1z', '#F2884A'), x - 17, 0)).join(''),
  flamingo: () => [0, 26].map((x, i) => g(stroke('M0 0v-14M4 0v-14', '#E8708A', 1.2) + ell(2, -18, 7, 5, '#F27CB4') + stroke('M6 -20q4 -6 0 -14q-2 -4 2 -6', '#F27CB4', 2.4) + path('M8 -40l4 2l-3 2z', '#2B2B2B'), x - 13, 0, 1, i === 1)).join(''),
  deer: (c) => path('M-14 -12c0 -6 4 -8 10 -8h12c2 -6 4 -10 8 -12l2 2c-2 2 -2 4 -2 6l4 2l-2 3c-2 0 -4 0 -6 2v5c0 2 -2 2 -2 2h-22z', c) + [-12, -6, 6, 10].map((x) => rect(x, -12, 2, 12, sh(c, -0.2))).join('') + stroke('M12 -32l-4 -8M12 -32l2 -9M8 -36l-4 -2', sh(c, -0.4), 1.2),
  whale: () => path('M-30 4c6 -14 24 -20 40 -12c6 3 10 8 12 14c-6 -2 -10 -2 -14 0c-12 4 -26 4 -38 -2zM18 4l10 -8l-2 10z', '#3E5A7A') + stroke('M0 -10q-4 -12 -10 -14M0 -10q4 -12 8 -14', '#CFE6F2', 1.4),
  sheep: () => [0, 22].map((x) => g(ell(0, -10, 10, 7, '#F4F1E8') + circ(10, -12, 4, '#3A3A3A') + rect(-6, -4, 2, 4, '#3A3A3A') + rect(4, -4, 2, 4, '#3A3A3A'), x - 11, 0)).join(''),
  kangaroo: () => path('M-6 0c-4 -4 -4 -12 0 -18c2 -4 6 -8 8 -14l2 -6l3 1l-1 5c2 2 2 4 0 6c-2 6 -2 10 0 14l4 10h-4l-4 -6c-2 4 -6 6 -12 6zM-8 -6c-8 2 -14 4 -18 8', '#B07A43'),
  bear: () => path('M-20 0v-14c0 -8 8 -12 18 -12c8 0 14 2 18 8c4 0 6 2 6 6c0 4 -4 6 -6 6v6h-6v-6h-18v6z', '#6B4A2E') + circ(18, -20, 1.2, '#1A1A1A'),
  scooter: (c) => path('M-12 -8c0 -6 4 -10 10 -10h8l4 4h4c4 0 6 3 6 6h-32z', c) + wheel(-10, -3, 4.2) + wheel(14, -3, 4.2),
};

// ---------------------------------------------------------------- finishing touch

const TREES = new Set(['round', 'cypress', 'palm', 'pine', 'cherry', 'umbrella', 'acacia', 'maple', 'orange', 'jacaranda', 'cactus', 'willow', 'olive']);
function finish(list: string[], base: number, water: boolean, r: R, noSun = false): string {
  let out = '';
  const fb = water ? 200 : base + 38;
  for (const k of list) {
    if (TREES.has(k)) {
      const s = k === 'palm' ? 1.5 : k === 'pine' || k === 'cypress' ? 1.2 : 1.15;
      out += tree(between(r, 8, 22), fb, s, k as Tree) + tree(between(r, 296, 312), fb, s * between(r, 0.9, 1.1), k as Tree);
      if (r() < 0.5) out += tree(between(r, 270, 290), fb, s * 0.8, k as Tree);
    } else if (k === 'gulls') out += gulls([[between(r, 100, 140), 44], [between(r, 150, 180), 54, 0.8], [between(r, 200, 260), 36, 0.9]]);
    else if (k === 'lanterns') out += lanterns([between(r, 200, 220), between(r, 230, 250), between(r, 260, 290)], 20, pick(r, ['#D9342B', '#E8A33A']));
    else if (k === 'bunting') out += bunting(0, 14, 320, 18, ['#E84A6F', '#F2C230', '#3A9FB3', '#5FAE6B', '#F28C28'], 14);
    else if (k === 'aurora') out += stroke('M0 40q60 30 120 4t200 14', '#7CF5C0', 10, ' opacity=".35"') + stroke('M0 56q80 20 160 -6t160 10', '#B39CFF', 6, ' opacity=".3"');
    else if (k === 'snow') out += Array.from({ length: 24 }, () => circ(between(r, 0, 320), between(r, 40, 190), between(r, 0.8, 1.6), '#FFFFFF', ' opacity=".85"')).join('');
    else if (k === 'flowers') out += flowers(between(r, 6, 30), fb, 8, ['#E84A6F', '#F2C230', '#FFFFFF']) + flowers(between(r, 230, 260), fb, 8, ['#9B6BF0', '#F2C230', '#E84A6F']);
    else if (k === 'tulips') out += tulips(6, fb, 6) + tulips(276, fb, 6, '#C2185B');
    else if (k === 'kites') out += [[90, 40, '#E84A6F'], [210, 30, '#2F80D6']].map(([x, y, c]) => g(poly([[0, -6], [5, 0], [0, 6], [-5, 0]], c as string) + stroke('M0 6q2 8 -2 14', '#3A3A3A', 0.6), x as number, y as number)).join('');
    else if (k === 'stars') out += Array.from({ length: 14 }, () => circ(between(r, 0, 320), between(r, 8, 70), between(r, 0.6, 1.2), '#FFFFFF')).join('');
    else if (k === 'clouds') out += cloud(between(r, 20, 90), between(r, 20, 40), 1.1) + cloud(between(r, 200, 260), between(r, 14, 34), 0.9);
    else if (k === 'sun' && !noSun) out += sun(between(r, 240, 290), 40, 12);
    else if (k === 'birds') out += gulls([[between(r, 60, 120), 50, 0.7], [between(r, 70, 130), 60, 0.6]], '#2B3442');
  }
  return out;
}

// ---------------------------------------------------------------- compose

const splitKind = (s: string) => {
  const [head, at] = s.split('@');
  const [kind, cols] = head.split(':');
  return { kind, colors: cols ? cols.split(',') : undefined, at: at ? Number(at) : undefined };
};

/** Draws the five pieces of a card from its description; `seed` varies the layout. */
export function compose(spec: Spec, seed: number): CityCard {
  const r = rng(seed * 2654435761);
  const v = splitKind(spec.v), s = splitKind(spec.s), l = splitKind(spec.l), o = splitKind(spec.o);
  const vw = view(v.kind, v.colors?.[0], r);
  const lx = l.at ?? Math.round(between(r, 150, 200));
  const lmFn = L[l.kind] ?? L.tower;
  const lc = l.colors?.[0] ?? '#D6C7A4';
  const scale = ['bridge', 'archbridge', 'wall'].includes(l.kind) ? 1 : 1;
  const quay = vw.water ? rect(0, vw.ground - 2, 320, 6, vw.groundColor) : '';
  // Behind a bridge or a wall the houses stand on the far side, a little higher and smaller.
  const wide = ['bridge', 'archbridge', 'wall', 'cablebridge', 'towerbridge'].includes(l.kind);
  const st = quay + (wide ? g(streets(s.kind, s.colors, -400, 0, r), 0, vw.ground - 30, 0.8).replace('scale(0.8 0.8)', 'scale(1 0.8)') : streets(s.kind, s.colors, lx, vw.ground, r));
  const landmark = g(lmFn(lc), wide ? 160 : lx, vw.ground, scale);
  const oc = o.colors?.[0] ?? pick(r, ['#D9342B', '#2F80D6', '#F2C230', '#2E7D4F']);
  const fly = ['balloon', 'cablecar'].includes(o.kind);
  const onWater = ['ferry', 'steam', 'sail', 'boat', 'dhow', 'gulet', 'canal', 'long', 'gondola', 'kayak', 'whale'].includes(o.kind);
  const oy = fly ? 120 : onWater ? 184 : vw.water ? vw.ground + 2 : 196;
  const ox = o.at ?? (fly ? between(r, 70, 110) : between(r, 90, 130));
  const road = !onWater && !fly && !vw.water ? rect(0, 196, 320, 4, '#8C8C8C') : '';
  const local = road + g((O[o.kind] ?? O.boat)(oc), ox, oy);
  return {
    sky: spec.sky,
    pieces: [vw.svg, st, landmark, local, finish(spec.f.split(','), vw.ground, vw.water, r, v.kind === 'desert')],
  };
}
