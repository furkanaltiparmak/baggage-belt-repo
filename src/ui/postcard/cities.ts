import {
  bicycle, bld, boat, bunting, bus, car, circ, cloud, ell, flowers, g, gulls, lanterns, mountains, path, person, poly, rect, ridge,
  sea, sh, stroke, sun, tram, tree, tulips, windows, wheel,
} from './art.ts';

/**
 * One postcard per city, in CITIES order (index = city % 40). Five pieces, built in this order:
 * 0 view (land, water, mountains), 1 streets (the city's own houses), 2 landmark,
 * 3 local colour (a boat, a tram, an animal…), 4 finishing touch (plants, birds, small details).
 * Shapes are simplified and inspired by each place, not drawings of exact buildings.
 */
export interface CityCard { sky: [string, string]; pieces: [string, string, string, string, string] }

const STONE = '#E8E1D3';

const cards: CityCard[] = [
  // 0 İstanbul
  {
    sky: ['#7FC1EC', '#FFE3BD'],
    pieces: [
      sun(276, 38, 12) + ridge([[0, 118], [50, 112], [110, 121], [170, 110], [240, 118], [320, 108]], 142, '#8FA88F') + sea(138, '#2E7DB5', 5, 1),
      ridge([[0, 104], [40, 100], [90, 112], [140, 132]], 150, '#6F8F5C')
        + bld(4, 120, 14, 16, '#E9C46A', { roof: 'tile', rc: '#B5452F', win: '#7A5A3A', cols: 2, rows: 1 })
        + bld(20, 118, 12, 18, '#F4F1E8', { roof: 'tile', rc: '#B5452F', win: '#7A5A3A', cols: 2, rows: 2 })
        + bld(56, 126, 14, 14, '#E76F51', { roof: 'tile', rc: '#9E3A28', win: '#F4F1E8', cols: 2, rows: 1 })
        + rect(36, 82, 14, 38, '#C9BBA3') + rect(46, 82, 4, 38, '#B3A48B') + path('M34 82l9 -18l9 18z', '#5D6A7E') + windows(37, 88, 12, 22, '#4B4F5A', 2, 2, 2.4, 4)
        + bld(0, 150, 16, 26, '#8AB6D6', { roof: 'tile', rc: '#B5452F', win: '#F4F1E8', cols: 2, rows: 3 })
        + bld(18, 150, 18, 30, '#F2D7A6', { roof: 'tile', rc: '#9E3A28', win: '#7A5A3A', cols: 2, rows: 3 })
        + bld(38, 150, 16, 22, '#D96C5A', { roof: 'tile', rc: '#8C2F22', win: '#F4F1E8', cols: 2, rows: 2 })
        + bld(56, 150, 18, 28, '#F4F1E8', { roof: 'tile', rc: '#B5452F', win: '#5A6B7A', cols: 2, rows: 3 })
        + bld(76, 150, 14, 20, '#E9C46A', { roof: 'tile', rc: '#B5452F', win: '#7A5A3A', cols: 2, rows: 2 })
        + rect(0, 150, 100, 4, '#9A8F7E'),
      // A mosque: stepped half-domes up to one big dome, four pencil minarets.
      g(rect(-58, -24, 116, 24, STONE) + rect(-58, -24, 116, 3, sh(STONE, -0.12)) + windows(-54, -18, 108, 12, '#6E7686', 14, 1, 3, 6)
        + path('M-46 -24a12 12 0 0 1 24 0zM22 -24a12 12 0 0 1 24 0z', '#8C9BB0')
        + rect(-32, -40, 64, 16, STONE) + windows(-28, -36, 56, 10, '#6E7686', 8, 1, 3, 6)
        + path('M-30 -40a14 12 0 0 1 22 0zM8 -40a14 12 0 0 1 22 0z', '#8C9BB0')
        + rect(-22, -50, 44, 10, STONE) + path('M-24 -50a24 24 0 0 1 48 0z', '#8C9BB0') + path('M-24 -50a24 24 0 0 1 24 -24v24z', sh('#8C9BB0', 0.15))
        + rect(-1, -82, 2, 8, '#C9A43A') + circ(0, -83, 1.6, '#C9A43A')
        + [-56, -40, 40, 56].map((x) => rect(x - 2.2, -86 + Math.abs(x) / 4, 4.4, 86 - Math.abs(x) / 4, STONE) + rect(x - 3.2, -62 + Math.abs(x) / 8, 6.4, 2, sh(STONE, -0.2)) + poly([[x - 2.2, -86 + Math.abs(x) / 4], [x, -100 + Math.abs(x) / 4], [x + 2.2, -86 + Math.abs(x) / 4]], '#8C9BB0')).join(''), 232, 140),
      g(boat('#2F3A48', '#F4F1E8', 'ferry'), 120, 172) + stroke('M80 175q10 -3 20 0t20 0', '#FFFFFF', 1.2, ' opacity=".7"'),
      gulls([[140, 50, 1.2], [160, 62], [118, 70, 0.9], [196, 40, 0.8]]) + tulips(6, 200, 7) + tulips(276, 200, 7, '#C2185B'),
    ],
  },
  // 1 Paris
  {
    sky: ['#9CC7F2', '#F8E6D3'],
    pieces: [
      ridge([[0, 128], [80, 124], [160, 130], [240, 122], [320, 128]], 150, '#B9C6D4') + rect(0, 148, 320, 14, '#D8C7A3') + rect(0, 148, 320, 2, '#BFAE89') + sea(162, '#5A8DB0', 4, 2),
      [0, 22, 44, 66, 88].map((x, i) => bld(x, 150, 21, 38 + (i % 2) * 6, '#EFE3C8', { roof: 'mansard', rc: '#6A7B93', win: '#7D8A9C', cols: 3, rows: 4 })).join('')
        + [236, 258, 280, 302].map((x, i) => bld(x, 150, 21, 40 - (i % 2) * 6, '#EADBC0', { roof: 'mansard', rc: '#6A7B93', win: '#7D8A9C', cols: 3, rows: 4 })).join('')
        + stroke('M0 128h108M236 128h84', '#3E3E3E', 0.8, ' opacity=".5"'),
      // A lattice tower: four legs that meet, two platforms, a spire.
      g(path('M-30 0c8 -20 16 -44 22 -78h16c6 34 14 58 22 78h-10c-4 -10 -10 -16 -20 -16s-16 6 -20 16z', '#7A5C45')
        + path('M-8 -78l2 -34h12l2 34z', '#7A5C45') + path('M-4 -112l2 -18h4l2 18z', '#7A5C45') + rect(-0.6, -142, 1.2, 12, '#7A5C45')
        + rect(-24, -38, 48, 4, '#5E4634') + rect(-12, -80, 24, 3, '#5E4634') + rect(-7, -112, 14, 2.5, '#5E4634')
        + stroke('M-20 -34l14 -40M20 -34l-14 -40M-16 -34l26 -40M16 -34l-26 -40M-5 -80l9 -30M5 -80l-9 -30', sh('#7A5C45', 0.3), 0.8, ' opacity=".8"')
        + path('M-10 0a10 12 0 0 1 20 0z', '#EADBC0', ' opacity=".0"'), 170, 150),
      g(boat('#2B3A4F', '#DDE8F0', 'canal') + rect(-20, -18, 40, 3, '#9FB7C9', 1), 150, 182),
      tree(118, 150, 1.1, 'round') + tree(226, 150, 1.1, 'round') + tree(212, 150, 0.9, 'round')
        + g(rect(-0.8, -26, 1.6, 26, '#2B2B2B') + path('M-3 -26h6l-1 -5h-4z', '#2B2B2B') + circ(0, -24, 1.4, '#FFE08A'), 130, 150)
        + flowers(4, 200, 10, ['#E84A6F', '#F2C230', '#FFFFFF']),
    ],
  },
  // 2 Tokyo
  {
    sky: ['#A6D2F1', '#FCE7EC'],
    pieces: [
      mountains([[10, 150], [140, 58], [270, 150]], 150, '#5C7FA8', 92) + rect(0, 148, 320, 52, '#A9B893') + rect(0, 148, 320, 3, '#93A27D'),
      bld(196, 148, 18, 70, '#9FB3C8', { win: '#DCE8F2', cols: 3, rows: 9 }) + bld(216, 148, 22, 54, '#B8C6D4', { win: '#E6EEF5', cols: 3, rows: 7 }) + bld(296, 148, 24, 62, '#A3B5C7', { win: '#DCE8F2', cols: 3, rows: 8 })
        + [0, 26, 52, 78, 104].map((x, i) => bld(x, 162, 24, 16 + (i % 2) * 4, '#F2EEE6', { roof: 'curve', rc: '#3E4A5E', win: '#8A6A44', cols: 3, rows: 1 })).join('')
        + rect(0, 160, 140, 3, '#7D7466'),
      // A five-storey pagoda.
      g([0, 1, 2, 3, 4].map((i) => {
        const w = 34 - i * 5, y = -i * 20;
        return rect(-w / 2 + 3, y - 14, w - 6, 14, '#C8423B') + rect(-w / 2 + 3, y - 14, 4, 14, sh('#C8423B', -0.2)) + rect(-3, y - 11, 6, 7, '#F2E3C6')
          + path(`M${-w / 2 - 6} ${y - 13}q6 -1 10 -7h${w - 8}q4 6 10 7z`, '#3B3F4A');
      }).join('') + rect(-1, -128, 2, 28, '#C9A43A') + [0, 1, 2, 3, 4].map((k) => rect(-3, -124 + k * 5, 6, 1.4, '#C9A43A')).join(''), 262, 164),
      rect(0, 182, 320, 4, '#8C8C8C') + [20, 80, 140, 200, 260].map((x) => rect(x, 186, 4, 14, '#9C9C9C')).join('')
        + g(path('M-110 -4h130c16 0 26 -6 34 -12c-6 -4 -16 -6 -30 -6h-134z', '#F7F7F4') + rect(-110, -12, 156, 3, '#2F6FD6') + windows(-104, -20, 134, 6, '#4E5B6E', 16, 1, 4, 3.5) + path('M30 -20c8 0 16 2 20 5h-20z', '#2A3442'), 140, 182),
      // Cherry branches in the top corners, with petals drifting.
      stroke('M0 22q30 6 52 -4M18 25q6 10 20 12', '#6B4A2E', 2.4) + [[10, 22], [24, 18], [36, 24], [48, 14], [30, 34], [40, 38], [16, 30]].map(([x, y]) => circ(x, y, 4.2, '#F6B3C8') + circ(x, y, 1.4, '#E2709A')).join('')
        + stroke('M320 40q-30 0 -48 -14', '#6B4A2E', 2.4) + [[312, 38], [298, 34], [286, 28], [276, 24], [300, 44]].map(([x, y]) => circ(x, y, 4.2, '#F6B3C8') + circ(x, y, 1.4, '#E2709A')).join('')
        + [[80, 60], [120, 44], [224, 70], [180, 90]].map(([x, y]) => ell(x, y, 2, 1.2, '#F6B3C8')).join('') + lanterns([150, 174], 132),
    ],
  },
  // 3 New York
  {
    sky: ['#8DC4EF', '#FDE9C9'],
    pieces: [
      rect(0, 140, 320, 4, '#6E7E8C') + sea(144, '#3D7CA8', 4, 3) + rect(0, 178, 320, 22, '#7D8796') + rect(0, 178, 320, 2, '#9AA3B0'),
      [[0, 30, 40], [32, 22, 70], [56, 26, 52], [84, 18, 84], [104, 28, 60], [236, 26, 66], [264, 20, 90], [286, 34, 56]].map(([x, w, h], i) =>
        bld(x, 142, w, h, ['#A9B4C2', '#C4BCAE', '#8FA0B5', '#B7C1CC'][i % 4], { win: '#E8EEF4', cols: Math.round(w / 6), rows: Math.round(h / 8) })).join(''),
      // An art deco spire tower with setbacks.
      g(rect(-22, -60, 44, 60, '#CFC6B2') + rect(-16, -92, 32, 32, '#D6CDB9') + rect(-11, -116, 22, 24, '#DDD5C2') + rect(-7, -132, 14, 16, '#E3DBC9')
        + path('M-5 -132l5 -12l5 12z', '#B8C2CC') + rect(-0.8, -166, 1.6, 24, '#8A939E')
        + rect(12, -60, 10, 60, '#B9AF9A') + rect(8, -92, 8, 32, '#C2B8A3') + windows(-20, -56, 30, 54, '#6E7E92', 6, 10, 2.4, 3) + windows(-14, -88, 24, 26, '#6E7E92', 5, 5, 2.4, 3) + windows(-9, -112, 18, 18, '#6E7E92', 4, 3, 2.4, 3), 176, 142),
      g(car('#F5C518', 'taxi'), 120, 197) + g(car('#3D7CA8'), 230, 197),
      // A torch statue on its island, gulls, a tree on the quay.
      g(ell(0, 2, 16, 4, '#5E7F5E') + rect(-6, -14, 12, 14, '#B7A68A') + path('M-4 -14l1 -16h6l1 16z', '#6FB29C') + circ(0, -33, 3, '#6FB29C') + path('M-3 -36l3 -4l3 4z', '#6FB29C') + rect(2, -46, 1.6, 14, '#6FB29C') + path('M1 -46c1 -3 3 -4 3 -6c1 2 1 4 -1 6z', '#F2B33A'), 40, 160)
        + gulls([[120, 40], [138, 52, 0.8], [270, 30]]) + tree(304, 196, 0.9, 'round') + tree(16, 196, 0.8, 'round'),
    ],
  },
  // 4 Rio
  {
    sky: ['#7CC6F1', '#FFF0C8'],
    pieces: [
      ridge([[200, 140], [226, 92], [252, 84], [270, 108], [290, 76], [310, 70], [320, 80]], 142, '#3F6B4F') + sea(138, '#2E9CC8', 4, 4) + rect(0, 172, 320, 28, '#F0D9A0')
        + rect(0, 188, 320, 12, '#F4F1E8') + Array.from({ length: 16 }, (_, i) => stroke(`M${i * 20} 194q5 -5 10 0t10 0`, '#2B2B2B', 2)).join(''),
      ridge([[0, 110], [30, 104], [70, 116], [96, 140]], 142, '#5E8B4E')
        + [[2, 116, 10, 9, '#E76F51'], [14, 114, 9, 10, '#F2C230'], [26, 112, 10, 8, '#4FA3D9'], [38, 116, 9, 9, '#F4F1E8'], [50, 118, 10, 9, '#E84A6F'], [62, 122, 9, 8, '#7BC67E'],
          [4, 128, 10, 9, '#F4A259'], [16, 126, 11, 10, '#5FB3B3'], [30, 124, 10, 9, '#E9C46A'], [44, 128, 9, 9, '#D96C5A'], [56, 132, 10, 8, '#8AB6D6'], [70, 134, 10, 8, '#F2C230'], [82, 138, 9, 6, '#E76F51']]
          .map(([x, y, w, h, c]) => bld(x as number, (y as number) + (h as number), w as number, h as number, c as string, { win: '#3B3B3B', cols: 1, rows: 1 })).join(''),
      // A peak with an open-armed statue on top.
      ridge([[80, 140], [104, 96], [124, 62], [140, 66], [160, 104], [190, 140]], 142, '#2F5D44') + ridge([[110, 120], [124, 78], [134, 80], [150, 120]], 142, '#3A6B50', ' opacity=".6"')
        + g(rect(-1.6, -18, 3.2, 18, '#F4F1E8') + rect(-10, -14, 20, 2.6, '#F4F1E8') + circ(0, -20, 2, '#F4F1E8') + rect(-3, 0, 6, 3, '#D6D0C4'), 131, 60),
      g(boat('#F4F1E8', '#F4F1E8', 'sail'), 172, 160) + [[40, 182, '#E84A6F'], [70, 184, '#F2C230'], [250, 182, '#2E9CC8'], [284, 184, '#E76F51']].map(([x, y, c]) => rect((x as number) - 0.6, (y as number) - 12, 1.2, 12, '#5A4630') + path(`M${(x as number) - 9} ${(y as number) - 11}q9 -8 18 0z`, c as string)).join(''),
      tree(10, 188, 1.2, 'palm') + tree(306, 188, 1.3, 'palm') + tree(290, 188, 1, 'palm') + gulls([[150, 40], [170, 32, 0.8]]) + sun(52, 40, 12),
    ],
  },
  // 5 Kahire
  {
    sky: ['#F3C46E', '#FCEBC6'],
    pieces: [
      sun(266, 44, 15, '#FFF6D8') + ridge([[0, 136], [80, 128], [170, 138], [250, 126], [320, 134]], 160, '#E3B66C') + rect(0, 158, 320, 42, '#E8BE78')
        + rect(0, 176, 320, 10, '#4F8FB0') + rect(0, 174, 320, 2, '#6FA35A') + rect(0, 186, 320, 2, '#6FA35A'),
      [[200, 30, 22], [232, 24, 18], [258, 34, 26], [294, 26, 20]].map(([x, w, h], i) => bld(x, 160, w, h, ['#E3CFA6', '#D9BE8E', '#EAD8B5', '#D4B98A'][i], { win: '#8A6A44', cols: Math.round(w / 8), rows: 2, trim: '#BFA273' })).join('')
        + rect(250, 112, 4, 30, '#E3CFA6') + path('M249 112l3 -10l3 10z', '#BFA273') + rect(286, 118, 4, 22, '#E3CFA6') + path('M285 118l3 -8l3 8z', '#BFA273'),
      [[60, 158, 46], [124, 158, 62], [178, 158, 34]].map(([x, b, h]) => poly([[x - h * 1.1, b], [x, b - h * 1.5], [x, b]], '#E9C17E') + poly([[x, b - h * 1.5], [x + h * 1.1, b], [x, b]], '#C2924B')).join(''),
      g(path('M-18 -18c2 -6 8 -8 12 -6c2 -6 10 -6 14 0c4 -1 6 0 6 4v6h-30zM14 -20c4 -4 6 -10 10 -12c3 -1 5 1 4 3c-3 1 -5 4 -6 9z', '#B07A43')
        + [-14, -8, 6, 12].map((x) => rect(x, -12, 2.4, 12, '#9A6835')).join('') + path('M-6 -24c0 -6 2 -10 6 -10s5 4 4 10z', '#2E5F8A') + circ(0, -36, 2.6, '#7A5232') + rect(-2, -27, 6, 2, '#D9342B'), 86, 172),
      tree(12, 174, 1.2, 'palm') + tree(30, 174, 1, 'palm') + tree(306, 174, 1.1, 'palm') + g(boat('#8A6A44', '#F4F1E8', 'dhow'), 250, 184, 0.6) + gulls([[150, 60, 0.8], [166, 54, 0.7]], '#6A5A4A'),
    ],
  },
  // 6 Sidney
  {
    sky: ['#8DD0F3', '#FFF2D6'],
    pieces: [
      ridge([[0, 130], [90, 126], [200, 132], [320, 126]], 146, '#7FA07A') + sea(142, '#2D86C4', 5, 6),
      [[198, 22, 54], [222, 18, 72], [242, 26, 48], [270, 20, 62], [292, 26, 44]].map(([x, w, h], i) => bld(x, 140, w, h, ['#9FB3C8', '#B8C6D4', '#A3B5C7', '#C3CDD8', '#93A8BE'][i], { win: '#E6EEF5', cols: 3, rows: Math.round(h / 8) })).join('')
        + stroke('M8 140q62 -56 124 0', '#6B7684', 5) + stroke('M8 140q62 -46 124 0', '#6B7684', 2) + [20, 36, 52, 68, 84, 100, 116].map((x) => stroke(`M${x} ${140 - 34 * (1 - ((x - 70) / 62) ** 2)}v${34 * (1 - ((x - 70) / 62) ** 2) - 2}`, '#6B7684', 1)).join('')
        + rect(0, 128, 140, 3, '#5A6470') + rect(0, 126, 16, 16, '#C9B89A') + rect(124, 126, 16, 16, '#C9B89A'),
      // Sail-shell roofs on a podium.
      rect(140, 150, 150, 10, '#D9B98C') + rect(140, 158, 150, 3, '#BFA073')
        + [[160, 46, 40], [196, 62, 56], [236, 54, 46], [264, 38, 34]].map(([x, h, w]) => path(`M${x - w / 2} 150q${w * 0.3} ${-h * 0.4} ${w * 0.62} ${-h}q${-w * 0.02} ${h * 0.6} ${w * 0.38} ${h}z`, '#F7F5F0') + path(`M${x + w * 0.12} 150q${w * 0.03} ${-h * 0.55} ${w * 0.0} ${-h}q${w * 0.12} ${h * 0.6} ${w * 0.38} ${h}z`, '#E3E0D8')).join(''),
      g(boat('#2E7D4F', '#F2C230', 'ferry'), 96, 182, 0.9),
      gulls([[60, 54], [80, 46, 0.8], [250, 48, 0.9]]) + tree(306, 200, 1.1, 'palm') + tree(14, 200, 1.1, 'jacaranda'),
    ],
  },
  // 7 Reykjavik (dusk, northern lights)
  {
    sky: ['#2D4777', '#9CC0D8'],
    pieces: [
      mountains([[0, 120], [40, 96], [76, 110], [120, 82], [170, 106], [210, 92], [260, 112], [320, 96]], 142, '#5E7590', 108) + sea(140, '#3B6E8F', 4, 7),
      [[0, '#C8423B'], [24, '#F2C230'], [48, '#3A9FB3'], [72, '#F4F1E8'], [96, '#5FAE6B'], [120, '#E76F51']].map(([x, c]) => bld(x as number, 146, 22, 22, c as string, { roof: 'gable', rc: '#3E4A5E', win: '#FFF1B8', cols: 2, rows: 2, door: '#3E4A5E' })).join(''),
      // A stepped concrete church tower.
      g(path('M-46 0v-22h8v-8h8v-10h8v-14h8v-30l14 -22l14 22v30h8v14h8v10h8v8h8v22z', '#D9DDE2') + path('M0 -106l14 22v84h-14z', '#C4C9D0')
        + rect(-3, -76, 6, 10, '#6E7A8A') + circ(0, -60, 4, '#F2EDE0') + rect(-4, -14, 8, 14, '#6E7A8A') + rect(-36, -2, 72, 2, '#B0B6BE'), 246, 146),
      g(boat('#C8423B', '#F4F1E8', 'small') + rect(4, -26, 1.2, 20, '#3A3A3A') + stroke('M5 -26l10 14', '#3A3A3A', 0.6), 160, 174, 1.2),
      // Northern lights.
      stroke('M0 40q60 30 120 4t200 14', '#7CF5C0', 10, ' opacity=".35"') + stroke('M0 56q80 20 160 -6t160 10', '#B39CFF', 6, ' opacity=".3"') + stroke('M20 30q60 20 140 0', '#7CF5C0', 4, ' opacity=".5"')
        + [[30, 20], [90, 14], [210, 22], [290, 12], [170, 8]].map(([x, y]) => circ(x, y, 0.9, '#FFFFFF')).join('') + g(path('M-4 0c0 -6 2 -9 4 -9s4 3 4 9zM-2 -9a2.6 2.6 0 1 1 4 0z', '#2B2B2B') + path('M2 -11l4 1l-4 1z', '#F2884A'), 300, 196),
    ],
  },
  // 8 Dubai
  {
    sky: ['#F4B678', '#FBE4C4'],
    pieces: [
      sun(60, 50, 14, '#FFF3D0') + ridge([[0, 140], [100, 134], [200, 140], [320, 132]], 150, '#E6C08A') + sea(148, '#3E8FB0', 4, 8),
      [[0, 22, 64], [24, 18, 88], [44, 26, 56], [214, 20, 76], [236, 24, 96], [262, 18, 70], [282, 30, 58]].map(([x, w, h], i) =>
        path(`M${x} 146v${-h}q${w / 2} -${i % 2 ? 10 : 2} ${w} 0v${h}z`, ['#6FA8C9', '#8FBBD4', '#5E97BA', '#7FB2CF'][i % 4]) + windows(x + 2, 146 - h + 4, w - 4, h - 8, '#D6E8F2', 3, Math.round(h / 7), 2, 2.4)).join(''),
      // A stepped needle tower.
      g(path('M-14 0v-40h4v-30h4v-30h4v-30h2v-24h2v24h2v30h4v30h4v30h4v40z', '#C9D6E0') + path('M0 -154v154h14v-40h-4v-30h-4v-30h-4v-30h-2v-24z', '#AFC0CD') + rect(-0.6, -176, 1.2, 22, '#AFC0CD')
        + windows(-12, -38, 24, 36, '#7FA3BC', 4, 8, 2, 2), 150, 146),
      g(boat('#8A5A34', '#F4F1E8', 'dhow'), 214, 178),
      tree(12, 200, 1.4, 'palm') + tree(34, 200, 1.1, 'palm') + tree(304, 200, 1.3, 'palm') + gulls([[100, 40, 0.8], [116, 32, 0.7]], '#6A4A3A'),
    ],
  },
  // 9 Roma
  {
    sky: ['#99CAEE', '#FBE3B6'],
    pieces: [
      ridge([[0, 124], [60, 116], [130, 126], [200, 114], [270, 122], [320, 116]], 150, '#A8B57A') + rect(0, 148, 320, 52, '#D9C9A3') + rect(0, 148, 320, 3, '#C2AF86')
        + [30, 50, 230, 262].map((x) => tree(x, 126, 0.5, 'cypress')).join(''),
      path('M262 102a22 22 0 0 1 44 0z', '#9DAAB4') + rect(262, 102, 44, 8, '#E3D3B3') + rect(282, 72, 4, 10, '#9DAAB4')
        + [[230, 24, 40, '#D9A05B'], [256, 22, 34, '#C2603F'], [280, 20, 44, '#E8C07A'], [302, 18, 30, '#D17C4A'], [0, 22, 36, '#E8C07A'], [24, 20, 30, '#C2603F']].map(([x, w, h, c]) =>
          bld(x as number, 150, w as number, h as number, c as string, { roof: 'tile', rc: '#A8442E', win: '#5A3A2A', cols: 2, rows: 3 })).join(''),
      // An arena with three rows of arches, its top broken on one side.
      g(path('M-80 0v-60q80 -16 160 0v34q-10 -4 -14 -14l-6 4l-4 -10v46z', '#D8B98A') + path('M60 -60q10 2 20 6v54h-20z', '#C4A273')
        + [0, 1, 2].map((r) => Array.from({ length: 11 }, (_, k) => path(`M${-74 + k * 13} ${-6 - r * 18}v-8a3.5 3.5 0 0 1 7 0v8z`, '#8A6A44', ' opacity=".75"')).join('')).join('')
        + rect(-80, -40, 160, 2, '#BFA073') + rect(-80, -22, 160, 2, '#BFA073'), 138, 150),
      g(path('M-12 -8c0 -6 4 -10 10 -10h8l4 4h4c4 0 6 3 6 6h-32z', '#D9342B') + path('M-14 -16h6l2 6', '#2B2B2B', ' fill="none" stroke="#2B2B2B" stroke-width="1.4"') + wheel(-10, -3, 4.2) + wheel(14, -3, 4.2) + rect(-2, -22, 8, 3, '#2B2B2B', 1.5), 160, 196),
      tree(14, 172, 1.2, 'umbrella') + tree(300, 172, 1.3, 'umbrella') + tree(268, 172, 0.9, 'cypress') + gulls([[110, 40, 0.8], [124, 48, 0.7]]),
    ],
  },
  // 10 Seul
  {
    sky: ['#9ECFEF', '#F7EBDA'],
    pieces: [
      mountains([[0, 116], [50, 84], [100, 106], [150, 78], [210, 100], [260, 86], [320, 108]], 140, '#6F9A73') + ridge([[0, 124], [120, 118], [220, 126], [320, 118]], 142, '#5C8862') + rect(0, 140, 320, 60, '#C9C2B0'),
      [[150, 24, 62], [176, 20, 76], [198, 26, 54], [228, 22, 68]].map(([x, w, h], i) => bld(x, 140, w, h, ['#D9DDE4', '#C8CFD9', '#E1E5EA', '#CBD3DD'][i], { win: '#8EA3B8', cols: 3, rows: Math.round(h / 7) })).join('')
        + [[0, 46], [50, 44], [96, 46]].map(([x, w]) => rect(x + 4, 140, w - 8, 18, '#F4F1E8') + rect(x + 4, 140, w - 8, 3, '#B9A57D') + windows(x + 8, 144, w - 16, 12, '#8A6A44', 4, 1, 4, 7) + path(`M${x - 4} 141q8 -2 12 -10h${w - 16}q4 8 12 10z`, '#3E4A5E')).join(''),
      // A slim tower on a green hill.
      ridge([[240, 140], [272, 108], [300, 104], [320, 116]], 142, '#5E8B5E') + g(rect(-3, -64, 6, 64, '#E8EBEF') + rect(-9, -76, 18, 12, '#F4F1E8', 3) + rect(-9, -72, 18, 3, '#4E8BD6') + rect(-6, -82, 12, 6, '#E8EBEF', 2) + rect(-0.8, -104, 1.6, 22, '#B0B6BE'), 286, 106),
      g(bus('#2F80D6'), 120, 196) + rect(0, 196, 320, 4, '#8C8C8C'),
      tree(14, 196, 1.2, 'cherry') + tree(304, 196, 1.2, 'maple') + lanterns([150, 166, 182], 22, '#3A7BD5') + lanterns([228, 244], 22, '#D9342B'),
    ],
  },
  // 11 Lima (soft grey sky by the Pacific)
  {
    sky: ['#C6D7E3', '#F2E9D8'],
    pieces: [
      sea(148, '#4B86A8', 4, 11) + path('M0 140h120q20 0 30 20l-10 40h-140z', '#A8865E') + path('M0 150h110q16 0 24 18l-6 32h-128z', '#94744E'),
      [[150, '#F2C230'], [184, '#F4F1E8'], [218, '#E8A35A'], [252, '#F2C230'], [286, '#D9DDE2']].map(([x, c]) =>
        bld(x as number, 150, 32, 26, c as string, { win: '#5A3A2A', cols: 3, rows: 2, trim: '#B89A6A' }) + rect((x as number) + 6, 130, 20, 8, '#5A3A22') + windows((x as number) + 7, 131, 18, 6, '#8A6A44', 5, 1, 2, 5)).join(''),
      // A cathedral front with two towers.
      g(rect(-30, -40, 60, 40, '#E7D3A8') + path('M-10 -40a10 10 0 0 1 20 0z', '#E7D3A8') + rect(-6, -18, 12, 18, '#6E4A2E', 6)
        + [-26, 26].map((x) => rect(x - 9, -78, 18, 78, '#EBDAB4') + rect(x - 7, -70, 14, 10, '#8A6A44', 6) + path(`M${x - 9} -78l9 -14l9 14z`, '#C9A97A') + rect(x - 0.6, -98, 1.2, 8, '#6E4A2E')).join(''), 232, 128),
      g(path('M-24 0q24 -16 48 0q-24 -6 -48 0z', '#E84A6F') + path('M-24 0q12 -10 24 -11v5q-12 1 -24 6z', '#F2C230') + stroke('M-20 0l18 22M20 0l-18 22', '#3A3A3A', 0.6) + circ(-1, 24, 2.4, '#2B3442') + rect(-2.5, 26, 3, 6, '#2B3442'), 82, 52),
      // A llama by the flowers.
      g(path('M-12 -10c0 -6 4 -8 12 -8c4 0 6 -2 7 -8l1 -8c0 -2 4 -2 5 0l1 2c2 0 2 3 0 3l-2 1v14c0 4 -2 6 -6 6h-12c-4 0 -6 -1 -6 -2z', '#F4F1E8') + [-10, -5, 4, 8].map((x) => rect(x, -8, 2.4, 8, '#E0DACB')).join('') + circ(9, -30, 0.9, '#2B2B2B') + rect(-6, -16, 10, 3, '#E84A6F'), 290, 200)
        + flowers(8, 200, 12, ['#E84A6F', '#F2C230', '#9B6BF0']) + gulls([[200, 40, 0.8], [216, 48, 0.7]]),
    ],
  },
  // 12 Londra
  {
    sky: ['#A8C5DD', '#EEF0EC'],
    pieces: [
      ridge([[0, 130], [100, 126], [220, 132], [320, 126]], 150, '#B7C2C8') + rect(0, 148, 320, 8, '#BCB29A') + sea(156, '#5D7F92', 4, 12),
      [0, 22, 44, 66, 88].map((x, i) => bld(x, 150, 20, 34, i % 2 ? '#B5654A' : '#A55A42', { roof: 'flat', win: '#F4F1E8', cols: 2, rows: 3, door: '#2B3442', trim: '#E9E2D3' }) + rect(x + 3, 112, 3, 6, '#7A4A3A') + rect(x + 13, 112, 3, 6, '#7A4A3A')).join('')
        + bld(272, 150, 48, 30, '#D6BE84', { roof: 'flat', win: '#7A6A4A', cols: 6, rows: 3 }),
      // A gothic clock tower.
      g(rect(-11, -110, 22, 110, '#D6BE84') + rect(5, -110, 6, 110, '#C2A86C') + windows(-9, -104, 18, 100, '#8A7550', 3, 14, 2, 4)
        + rect(-14, -136, 28, 26, '#D6BE84') + circ(0, -123, 9, '#F4F1E8') + circ(0, -123, 9, 'none', ' stroke="#3A3A3A" stroke-width="1.4"') + stroke('M0 -123v-6M0 -123l4 2', '#2B2B2B', 1.2)
        + path('M-14 -136l14 -26l14 26z', '#5D6A6E') + rect(-0.8, -172, 1.6, 12, '#C9A43A') + [-14, 14].map((x) => rect(x - 1.5, -142, 3, 8, '#C2A86C')).join(''), 236, 150),
      g(bus('#D62C2C', 2, '#F4F1E8'), 150, 196) + rect(0, 196, 320, 4, '#8C8C8C'),
      g(rect(-7, -30, 14, 30, '#D62C2C', 2) + windows(-5, -24, 10, 20, '#F4E9C9', 2, 4, 3.4, 3.4) + rect(-7, -30, 14, 4, '#B62222', 2), 296, 196) + tree(16, 196, 1.1, 'round') + gulls([[120, 40], [136, 52, 0.8]]) + cloud(40, 30, 1.2) + cloud(180, 18, 0.9),
    ],
  },
  // 13 Berlin
  {
    sky: ['#A5CCEA', '#F2EEE3'],
    pieces: [
      ridge([[0, 134], [120, 130], [320, 136]], 150, '#8BB07A') + rect(0, 148, 320, 52, '#BFB8A8') + sea(164, '#5C88A8', 3, 13) + rect(0, 162, 320, 3, '#9A9282'),
      [0, 34, 68, 230, 264, 292].map((x, i) => bld(x, 150, 30, 30 + (i % 3) * 6, ['#E6D9C3', '#D9C7A8', '#EFE5D3'][i % 3], { roof: 'flat', win: '#6E7A8A', cols: 4, rows: 4 })).join('')
        + g(rect(-28, -26, 56, 26, '#E3D6B8') + [-24, -14, -4, 6, 16].map((x) => rect(x, -24, 6, 24, '#BFAE89')).join('') + rect(-30, -32, 60, 6, '#E3D6B8') + path('M-6 -32l2 -6h8l2 6z', '#4E7D6A'), 120, 150),
      // A TV tower: thin shaft, a sphere, an antenna.
      g(rect(-3.5, -120, 7, 120, '#D9DDE2') + rect(1, -120, 2.5, 120, '#C4C9D0') + circ(0, -110, 14, '#C4CAD2') + rect(-14, -112, 28, 4, '#8E99A8') + circ(-4, -114, 5, '#DDE2E8', ' opacity=".7"')
        + rect(-1.4, -160, 2.8, 36, '#E8EBEF') + [0, 1, 2, 3].map((k) => rect(-1.4, -156 + k * 8, 2.8, 3, '#D9342B')).join('') + path('M-12 0l12 -18l12 18z', '#D9DDE2'), 196, 150),
      g(tram('#F2C230', '#2B2B2B'), 150, 160),
      tree(16, 150, 1.1, 'round') + tree(300, 150, 1.2, 'round') + tree(216, 150, 0.9, 'round') + gulls([[60, 40, 0.8], [76, 50, 0.7]]) + cloud(250, 26, 1.1),
    ],
  },
  // 14 Madrid
  {
    sky: ['#8BC7F1', '#FCEAD0'],
    pieces: [
      mountains([[0, 120], [60, 104], [120, 118], [190, 100], [250, 114], [320, 104]], 140, '#8FA2BC', 108) + rect(0, 138, 320, 62, '#E0CBA0'),
      [[0, 26, 40, '#F4F1E8'], [28, 22, 34, '#EAD6B0'], [52, 24, 44, '#F2E2C2'], [226, 24, 38, '#EAD6B0'], [252, 22, 44, '#F4F1E8'], [276, 24, 36, '#E8C792'], [302, 18, 40, '#F2E2C2']].map(([x, w, h, c]) =>
        bld(x as number, 160, w as number, h as number, c as string, { roof: 'tile', rc: '#B5533A', win: '#4A5560', cols: 3, rows: 4 }) + stroke(`M${(x as number) + 2} ${160 - (h as number) * 0.5}h${(w as number) - 4}`, '#2B2B2B', 0.8)).join(''),
      // A rounded corner building under a black-and-gold dome with a winged statue.
      g(rect(-36, -60, 72, 60, '#F4EEE2') + rect(-22, -76, 44, 16, '#EDE4D2') + windows(-32, -56, 64, 52, '#5A6470', 8, 6, 3, 5) + rect(-36, -62, 72, 3, '#C9B28A')
        + path('M-18 -76a18 22 0 0 1 36 0z', '#2B2D33') + stroke('M-16 -84h32M-12 -92h24', '#C9A43A', 1.4) + rect(-2, -104, 4, 6, '#C9A43A') + path('M0 -104l-8 -8l6 2zM0 -104l8 -8l-6 2z', '#C9A43A'), 150, 160),
      // A fountain with jets.
      g(ell(0, 0, 34, 6, '#B9C6D0') + ell(0, -2, 30, 4, '#7FB2CF') + rect(-6, -18, 12, 16, '#E8E1D3') + ell(0, -18, 12, 3, '#B9C6D0')
        + stroke('M0 -18q-8 -16 -18 -2M0 -18q8 -16 18 -2M0 -18v-14', '#CFE6F2', 1.6), 80, 188),
      tree(300, 196, 1.1, 'orange') + tree(16, 196, 1, 'orange') + flowers(210, 196, 8, ['#D9342B', '#F2C230']) + gulls([[120, 36, 0.8]]),
    ],
  },
  // 15 Amsterdam
  {
    sky: ['#A4CAE9', '#F2EFE4'],
    pieces: [
      ridge([[0, 136], [160, 132], [320, 138]], 150, '#9DB88A') + rect(0, 146, 320, 8, '#8A4A32') + sea(154, '#4E7896', 4, 15),
      [[0, '#7A4A32', 'step'], [20, '#2B2D33', 'bell'], [40, '#B5654A', 'gable'], [60, '#F4F1E8', 'step'], [80, '#6A4A3A', 'bell'], [100, '#3E5A6E', 'step'], [120, '#9A5A3A', 'gable']].map(([x, c, r], i) =>
        bld(x as number, 146, 19, 40 + (i % 3) * 6, c as string, { roof: r as 'step', rc: c as string, win: '#F4F1E8', cols: 2, rows: 4 })).join(''),
      // A windmill.
      g(path('M-14 0l5 -52h18l5 52z', '#6E5A48') + path('M2 0l7 -52h0l5 52z', '#5A4838', ' opacity=".6"') + rect(-12, -14, 24, 3, '#3E3228') + rect(-3, -10, 6, 10, '#3E3228') + path('M-10 -52l10 -10l10 10z', '#3E3228')
        + g([0, 90, 180, 270].map((a) => `<g transform="rotate(${a + 20})">${rect(-1.4, -48, 2.8, 48, '#5A4838')}${rect(1.4, -46, 9, 34, '#F4F1E8')}${[0, 1, 2, 3].map((k) => rect(1.4, -46 + k * 8.5, 9, 1, '#C9C2B2')).join('')}</g>`).join('') + circ(0, 0, 3, '#3E3228'), 0, -54), 236, 146),
      g(boat('#2B5A3E', '#E9E2D3', 'canal'), 150, 178),
      [[22, '#D93A3A'], [54, '#2B3442']].map(([x, c]) => g(bicycle(c as string), x as number, 154)).join('') + tulips(196, 200, 9) + tulips(258, 200, 9, '#F28C28') + gulls([[290, 40], [276, 50, 0.8]]),
    ],
  },
  // 16 Bangkok
  {
    sky: ['#8ECFF1', '#FBE8BE'],
    pieces: [
      rect(0, 138, 320, 10, '#8FA06A') + sea(146, '#7A9C8C', 4, 16),
      [[218, 22, 70], [242, 18, 52], [262, 26, 84], [290, 22, 60]].map(([x, w, h], i) => bld(x, 140, w, h, ['#C3CDD8', '#B0BECC', '#D0D8E0', '#B8C4D0'][i], { win: '#EEF2F6', cols: 3, rows: Math.round(h / 8) })).join('')
        + [[0, '#E8A35A'], [30, '#D96C5A'], [60, '#F2C230']].map(([x, c]) => rect((x as number) + 2, 132, 26, 8, '#6B4A2E') + rect((x as number) + 4, 116, 22, 16, c as string) + path(`M${(x as number) - 2} 117l17 -14l17 14z`, '#B5452F') + [4, 12, 20].map((k) => rect((x as number) + k + 2, 134, 1.4, 12, '#5A3A22')).join('')).join(''),
      // A temple with a tall, ribbed central spire.
      g(path('M-16 0c0 -30 6 -50 10 -70c2 -14 4 -26 6 -40c2 14 4 26 6 40c4 20 10 40 10 70z', '#EFE6D6') + path('M0 -110c2 14 4 26 6 40c4 20 10 40 10 70h-16z', '#DDD2BF')
        + [0, 1, 2, 3, 4, 5, 6].map((k) => stroke(`M${-14 + k * 0.9} ${-8 - k * 14}h${28 - k * 1.8}`, ['#E84A6F', '#3A9FB3', '#F2C230'][k % 3], 1.6)).join('')
        + [-34, 34].map((x) => g(path('M-8 0c0 -14 3 -24 5 -32l3 -14l3 14c2 8 5 18 5 32z', '#EFE6D6') + stroke('M-6 -10h12M-4 -20h8', '#E84A6F', 1.2), x, 0)).join('') + rect(-44, -2, 88, 4, '#C9B89A'), 140, 140),
      // A tuk-tuk.
      g(path('M-20 -6v-18q0 -4 4 -4h22l6 10h6q4 0 4 4v8z', '#2F80D6') + rect(-18, -30, 26, 4, '#F2C230', 1) + rect(-16, -24, 10, 9, '#CFE3F2', 1) + rect(-2, -24, 8, 9, '#CFE3F2', 1) + wheel(-12, -3, 4) + wheel(14, -3, 4), 220, 196) + rect(0, 196, 320, 4, '#9C9C9C'),
      tree(14, 196, 1.2, 'palm') + tree(304, 196, 1.2, 'palm') + bunting(0, 14, 120, 20, ['#F2C230', '#E84A6F', '#3A9FB3', '#F28C28']) + bunting(200, 22, 320, 12, ['#F2C230', '#E84A6F', '#3A9FB3', '#F28C28']),
    ],
  },
  // 17 Singapur
  {
    sky: ['#8ED2EF', '#FBE6D4'],
    pieces: [
      ridge([[0, 136], [60, 132], [130, 138]], 142, '#8FB59A') + sea(140, '#3A8FB0', 5, 17),
      [[0, 20, 70], [22, 24, 92], [48, 18, 60], [212, 22, 80], [236, 18, 100], [256, 26, 74], [284, 20, 88], [306, 14, 56]].map(([x, w, h], i) =>
        bld(x, 140, w, h, ['#9FB8C8', '#C3D1DC', '#8AA6BA', '#B6C7D4'][i % 4], { win: '#E8F0F5', cols: 3, rows: Math.round(h / 7) })).join(''),
      // Three towers holding a long deck on top.
      g([-30, 0, 30].map((x) => path(`M${x - 8} 0l2 -70h12l2 70z`, '#D9E2E8') + path(`M${x + 2} 0l2 -70h2l2 70z`, '#BFCBD4') + windows(x - 6, -66, 12, 62, '#8EA6B8', 2, 14, 2.4, 2)).join('')
        + path('M-50 -74h96q8 0 12 4h-112z', '#E8EEF2') + rect(-50, -76, 104, 3, '#9FB2C0') + [-40, -24, -8, 8, 24, 40].map((x) => tree(x, -76, 0.25, 'palm')).join(''), 128, 140),
      // Garden "supertrees".
      [[56, 64], [80, 48], [100, 56]].map(([x, h]) => path(`M${x - 2} 200l1 -${h}h2l1 ${h}z`, '#6E5A8A') + path(`M${x - 14} ${200 - h}q14 -8 28 0l-12 6h-4z`, '#8E6CC8') + stroke(`M${x - 10} ${200 - h + 2}l9 ${h - 4}M${x + 10} ${200 - h + 2}l-9 ${h - 4}`, '#5E9E5E', 1, ' opacity=".7"')).join('') + rect(40, 196, 80, 4, '#7FA36A'),
      flowers(180, 200, 14, ['#C55AC5', '#F2C230', '#FFFFFF'], 5, 1.2) + gulls([[170, 40, 0.8], [186, 32, 0.7]]) + tree(304, 200, 1.1, 'palm'),
    ],
  },
  // 18 Mumbai
  {
    sky: ['#F5C17A', '#FDE6C6'],
    pieces: [
      sun(276, 50, 14, '#FFF0C8') + sea(140, '#3F8FA8', 5, 18) + path('M0 186q160 -20 320 -6v20h-320z', '#C9B89A') + [20, 60, 100, 140, 180, 220, 260, 300].map((x) => circ(x, 182 - (x / 320) * 6 + ((x - 160) / 160) ** 2 * 6, 1.6, '#FFE08A')).join(''),
      [[0, 30, 34, '#E8D6B0'], [32, 26, 42, '#F2E2C2'], [60, 28, 30, '#E0C79A'], [228, 26, 38, '#E8D6B0'], [256, 30, 30, '#F4E6CA'], [288, 32, 44, '#E0C79A']].map(([x, w, h, c]) =>
        bld(x as number, 140, w as number, h as number, c as string, { roof: 'flat', win: '#6E5A4A', cols: 3, rows: 3 })).join('') + path('M38 98a10 10 0 0 1 20 0z', '#B5853A'),
      // A big gateway arch with four turrets.
      g(path('M-46 0v-58h92v58h-26v-34a20 20 0 0 0 -40 0v34z', '#D9B680') + rect(-46, -64, 92, 6, '#C9A46A')
        + [-40, -14, 14, 40].map((x) => rect(x - 5, -78, 10, 14, '#D9B680') + path(`M${x - 5} -78a5 6 0 0 1 10 0z`, '#C9A46A')).join('') + path('M-12 -64a12 14 0 0 1 24 0z', '#C9A46A')
        + [-36, 30].map((x) => rect(x, -48, 6, 10, '#8A6A44', 3)).join(''), 150, 140),
      g(car('#2B2B2B', 'taxi') + path('M-14 -17h20v-1h-20z', '#F2C230') + rect(-22, -10, 46, 3, '#F2C230'), 230, 196),
      tree(14, 196, 1.2, 'palm') + tree(306, 196, 1.1, 'palm') + [[70, 40, '#E84A6F'], [110, 26, '#2F80D6'], [210, 32, '#F2C230']].map(([x, y, c]) => g(poly([[0, -6], [5, 0], [0, 6], [-5, 0]], c as string) + stroke('M0 6q2 8 -2 14', '#3A3A3A', 0.6), x as number, y as number)).join(''),
    ],
  },
  // 19 Pekin
  {
    sky: ['#A6CAE4', '#F5E8D2'],
    pieces: [
      mountains([[0, 112], [50, 92], [100, 110], [160, 86], [220, 104], [270, 90], [320, 106]], 142, '#7E9A7C')
        // A wall with watchtowers running along the ridge.
        + stroke('M0 112L50 92L100 110L160 86L220 104L270 90L320 106', '#B9A88A', 4) + [[50, 92], [160, 86], [270, 90]].map(([x, y]) => rect(x - 5, y - 10, 10, 10, '#B9A88A') + rect(x - 6, y - 12, 12, 2, '#9A8A6E')).join('')
        + rect(0, 140, 320, 60, '#CFC4AE'),
      [[0, 40], [44, 38], [222, 46], [272, 48]].map(([x, w]) => rect(x, 140, w, 20, '#8E8E8E') + path(`M${x - 4} 141q6 -2 9 -8h${w - 10}q3 6 9 8z`, '#5A5E66') + rect(x + w / 2 - 4, 146, 8, 14, '#C0392B')).join(''),
      // A round hall with three blue roofs on marble terraces.
      g(rect(-52, -8, 104, 8, '#F2EEE6') + rect(-44, -16, 88, 8, '#F2EEE6') + rect(-52, -9, 104, 1.4, '#C9C2B2') + rect(-44, -17, 88, 1.4, '#C9C2B2')
        + [0, 1, 2].map((i) => {
          const y = -16 - i * 22, w = 64 - i * 14;
          return rect(-w / 2 + 6, y - 14, w - 12, 14, '#B7372B') + windows(-w / 2 + 8, y - 12, w - 16, 10, '#E8C07A', Math.round(w / 8), 1, 2.4, 8) + path(`M${-w / 2 - 4} ${y - 13}q${w / 2 + 4} -14 ${w + 8} 0z`, '#2F5FA8');
        }).join('') + path('M-3 -80l3 -10l3 10z', '#C9A43A') + circ(0, -91, 2.4, '#C9A43A'), 150, 160),
      // A bicycle rickshaw.
      g(bicycle('#2B3442') + path('M8 -8h22v-12q0 -8 -8 -8h-8l-6 8z', '#C0392B') + wheel(24, -4, 4.5) + g(person('#2F5FA8'), -2, -2, 0.8), 236, 196),
      lanterns([24, 40, 56, 264, 280, 296], 22) + tree(14, 196, 1.1, 'willow') + tree(306, 196, 1.1, 'willow'),
    ],
  },
  // 20 Toronto
  {
    sky: ['#92C6ED', '#F2ECE2'],
    pieces: [
      rect(0, 136, 320, 8, '#8FA07A') + sea(144, '#3E7FA8', 5, 20) + ridge([[200, 160], [240, 154], [290, 158], [320, 156]], 166, '#7FA06A'),
      [[0, 22, 60], [24, 26, 80], [52, 20, 50], [74, 24, 92], [100, 18, 66], [200, 24, 74], [226, 20, 96], [248, 28, 60], [278, 22, 84], [302, 18, 52]].map(([x, w, h], i) =>
        bld(x, 140, w, h, ['#9FB3C8', '#C5CED8', '#7F98B0', '#B0C0CF', '#D8C9A8'][i % 5], { win: '#E6EEF5', cols: 3, rows: Math.round(h / 8) })).join(''),
      // A needle tower with a pod.
      g(path('M-5 0l3 -150h4l3 150z', '#D9DDE2') + path('M0 -150h2l3 150h-5z', '#C4C9D0') + rect(-14, -114, 28, 10, '#C4CAD2', 5) + rect(-14, -110, 28, 2, '#5E7A90') + rect(-8, -132, 16, 6, '#C4CAD2', 3) + rect(-0.8, -186, 1.6, 36, '#E8EBEF')
        + path('M-14 0l14 -40l14 40z', '#C4C9D0', ' opacity=".5"'), 166, 140),
      g(tram('#D62C2C', '#F4F1E8', 64), 120, 196) + rect(0, 196, 320, 4, '#8C8C8C'),
      tree(14, 196, 1.2, 'maple') + tree(300, 196, 1.2, 'maple') + tree(282, 196, 0.9, 'maple') + [[200, 40], [220, 60], [104, 84]].map(([x, y]) => g(path('M0 -5l1.5 3l3 -1l-1 3l2.5 1l-3 2l1 2.5h-8l1 -2.5l-3 -2l2.5 -1l-1 -3l3 1z', '#D9542B'), x, y)).join(''),
    ],
  },
  // 21 Meksiko
  {
    sky: ['#8BCAEE', '#FCE4C4'],
    pieces: [
      mountains([[0, 132], [50, 116], [96, 70], [140, 116], [180, 120], [228, 82], [270, 118], [320, 128]], 142, '#8A8FA8', 96) + rect(0, 140, 320, 60, '#D8C298'),
      [[0, '#E84A6F'], [26, '#3A9FB3'], [52, '#F2C230'], [236, '#F28C28'], [262, '#8E6CC8'], [288, '#5FAE6B']].map(([x, c]) => bld(x as number, 160, 24, 26, c as string, { roof: 'flat', win: '#3A2A1A', cols: 2, rows: 2, door: '#5A3A22' })).join(''),
      // A stepped pyramid with a stair up its face.
      g([0, 1, 2, 3, 4].map((i) => { const w = 120 - i * 22; return rect(-w / 2, -14 - i * 14, w, 14, i % 2 ? '#B99872' : '#C7A882') + rect(-w / 2, -14 - i * 14, w, 2, '#A3845E'); }).join('')
        + rect(-10, -82, 20, 12, '#A3845E') + path('M-8 0l2 -70h12l2 70z', '#D9BE96') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => rect(-7, -6 - k * 7, 14, 1, '#A3845E')).join(''), 150, 160),
      // A painted canal boat with an arch.
      g(path('M-40 -6h80l-6 6h-68z', '#3A9FB3') + rect(-34, -36, 68, 4, '#E84A6F') + rect(-34, -32, 68, 8, '#F2C230') + rect(-34, -36, 3, 30, '#5FAE6B') + rect(31, -36, 3, 30, '#5FAE6B') + rect(-30, -14, 60, 8, '#F4F1E8'), 160, 190) + sea(186, '#4F9F8A', 1, 21),
      tree(14, 186, 1.3, 'cactus') + tree(302, 186, 1.4, 'cactus') + bunting(0, 12, 320, 16, ['#E84A6F', '#F2C230', '#3A9FB3', '#5FAE6B', '#8E6CC8', '#F28C28'], 16),
    ],
  },
  // 22 Buenos Aires
  {
    sky: ['#9BCCEF', '#F7EBDA'],
    pieces: [
      rect(0, 136, 320, 8, '#9FAF7E') + sea(144, '#9C8A6A', 4, 22) + rect(0, 176, 320, 24, '#B8AE9C') + Array.from({ length: 30 }, (_, i) => rect((i * 23) % 320, 180 + (i % 4) * 5, 8, 3, '#A59B88', 1)).join(''),
      [[0, '#D93A3A'], [22, '#2F80D6'], [44, '#F2C230'], [66, '#5FAE6B'], [234, '#F28C28'], [256, '#3A9FB3'], [278, '#E84A6F'], [300, '#F2C230']].map(([x, c], i) =>
        bld(x as number, 150, 20, 26 + (i % 2) * 8, c as string, { roof: 'gable', rc: '#6E7A86', win: '#F4F1E8', cols: 2, rows: 2 }) + rect((x as number) + 2, 136, 16, 1.4, '#2B2B2B')).join(''),
      // A tall white obelisk on a wide avenue.
      g(path('M-7 0l2 -120l5 -10l5 10l2 120z', '#F4F1E8') + path('M0 -130l5 10l2 120h-7z', '#DDD8CC') + rect(-1.4, -112, 2.8, 4, '#5A6470') + rect(-30, -2, 60, 4, '#C9C2B2'), 166, 150),
      // A dancing couple.
      g(circ(-3, -38, 3.6, '#2B2B2B') + path('M-6 -34h7l2 14l-5 20h-3l1 -18l-4 -4z', '#2B2B2B') + circ(7, -36, 3.2, '#2B2B2B') + path('M4 -32h6l8 30h-18z', '#C0392B') + stroke('M1 -30l6 2', '#2B2B2B', 1.6), 112, 196),
      tree(14, 196, 1.2, 'jacaranda') + tree(306, 196, 1.2, 'jacaranda') + tree(230, 196, 0.9, 'jacaranda') + gulls([[90, 40, 0.8], [106, 48, 0.7]]),
    ],
  },
  // 23 Cape Town
  {
    sky: ['#8CCAF0', '#FBEFD9'],
    pieces: [
      sea(140, '#2D86B0', 5, 23) + path('M0 176q80 -10 160 0t160 0v24h-320z', '#EED9A8'),
      [[0, '#E84A6F'], [24, '#5FAE6B'], [48, '#F2C230'], [72, '#3A9FB3'], [96, '#8E6CC8'], [120, '#F28C28']].map(([x, c]) => bld(x as number, 170, 22, 26, c as string, { roof: 'flat', win: '#F4F1E8', cols: 2, rows: 2, door: '#3A3A3A', trim: sh(c as string, 0.4) })).join(''),
      // A flat-topped mountain with its cloud "tablecloth", and a pointed peak beside it.
      path('M120 144l30 -60h120l34 60z', '#6B7F8E') + path('M270 84l34 60h-30z', '#5A6C7A') + stroke('M156 96l8 30M200 92l-4 34M240 96l6 30', '#5A6C7A', 2)
        + path('M146 86q20 -8 40 -2q20 -8 40 0q20 -8 48 2l-4 6h-120z', '#FFFFFF', ' opacity=".9"') + path('M84 144q14 -40 30 -44q10 6 18 44z', '#7A8C78'),
      [[210, 194], [228, 196], [244, 194]].map(([x, y]) => g(path('M0 -20c-5 0 -7 6 -7 12c0 6 3 8 7 8s7 -2 7 -8c0 -6 -2 -12 -7 -12z', '#2B2B2B') + path('M0 -14c-3 0 -4 4 -4 8c0 4 2 5 4 5s4 -1 4 -5c0 -4 -1 -8 -4 -8z', '#F4F1E8') + circ(-2, -17, 0.8, '#FFFFFF') + path('M2 -18l4 1l-4 1z', '#F2884A'), x, y)).join(''),
      [[20, 196], [40, 198], [292, 196]].map(([x, y]) => g(rect(-0.6, -14, 1.2, 14, '#4A7D3B') + path('M-6 -14c0 -6 3 -9 6 -9s6 3 6 9c-2 2 -10 2 -12 0z', '#E86A92') + path('M-3 -15c0 -4 1 -6 3 -6s3 2 3 6z', '#F4B7CB'), x, y)).join('') + gulls([[60, 40], [80, 52, 0.8], [300, 34, 0.8]]),
    ],
  },
  // 24 Nairobi
  {
    sky: ['#F2C07C', '#FBE8C6'],
    pieces: [
      sun(60, 54, 16, '#FFF3D0') + ridge([[0, 126], [70, 118], [160, 128], [240, 116], [320, 124]], 144, '#B8A070') + rect(0, 142, 320, 58, '#D8B266') + rect(0, 142, 320, 3, '#C49E58'),
      [[196, 14, 34], [212, 18, 44], [232, 12, 28], [246, 16, 38], [264, 20, 30], [286, 14, 40]].map(([x, w, h]) => bld(x, 140, w, h, '#B9BDC4', { win: '#E6EAEF', cols: 2, rows: Math.round(h / 8) })).join(''),
      // A ribbed round tower with a pointed roof, and a low dome beside it.
      g(rect(-12, -86, 24, 86, '#C9A47A') + [-9, -4, 1, 6].map((x) => rect(x, -84, 2.4, 82, '#B08A60')).join('') + path('M-16 -86l16 -14l16 14z', '#8A6A44') + rect(-16, -88, 32, 3, '#B08A60')
        + path('M14 0a22 16 0 0 1 44 0z', '#C2A07A'), 146, 142),
      g(car('#5E6B3A', 'jeep'), 90, 192),
      tree(250, 192, 1.4, 'acacia') + tree(24, 192, 1.1, 'acacia')
        // A giraffe.
        + g(path('M-10 -30c0 -4 2 -6 6 -6h14c4 0 6 2 6 6v4h-26zM12 -34l8 -30c1 -2 4 -2 5 0l-1 3l3 1l-1 3l-4 -1l-6 26z', '#E3B04B') + [-8, -3, 8, 12].map((x) => rect(x, -26, 2.4, 26, '#C9952F')).join('')
          + [[-6, -32], [0, -34], [6, -31], [16, -46], [19, -56]].map(([x, y]) => circ(x, y, 1.6, '#8A5A24')).join(''), 290, 196),
    ],
  },
  // 25 Marakeş
  {
    sky: ['#8FCAED', '#FBE2C2'],
    pieces: [
      mountains([[0, 116], [60, 96], [110, 112], [170, 88], [230, 106], [280, 92], [320, 110]], 140, '#A89BA8', 104) + rect(0, 138, 320, 62, '#D9A878'),
      path('M0 154v-28h6v-4h6v4h6v-4h6v4h6v-4h6v4h6v-4h6v4h6v-4h6v4h6v-4h6v4h6v28z', '#C2704A') + path('M30 154v-14a8 8 0 0 1 16 0v14z', '#8A4A2E')
        + path('M224 154v-26h6v-4h6v4h6v-4h6v4h6v-4h6v4h6v-4h6v4h6v-4h6v4h6v-4h6v4h6v-4h6v4h6v26z', '#C2704A') + path('M270 154v-14a8 8 0 0 1 16 0v14z', '#8A4A2E'),
      // A square minaret with carved panels and a small lantern on top.
      g(rect(-14, -110, 28, 110, '#C98A5A') + rect(6, -110, 8, 110, '#B5764A') + [[-8, -96], [-8, -70], [-8, -44]].map(([x, y]) => rect(x, y, 16, 18, '#B5764A') + path(`M${x + 3} ${y + 18}v-10a5 6 0 0 1 10 0v10z`, '#8A5A3A')).join('')
        + rect(-16, -114, 32, 6, '#3A8F7A') + rect(-8, -128, 16, 14, '#C98A5A') + path('M-8 -128a8 6 0 0 1 16 0z', '#3A8F7A') + [0, 1, 2].map((k) => circ(0, -138 + k * 4, 1.8, '#C9A43A')).join(''), 150, 154),
      // A spice stall.
      g(rect(-34, -36, 68, 4, '#5A3A22') + [0, 1, 2, 3, 4, 5].map((k) => path(`M${-34 + k * 11.3} -32h11.3l-2 8h-7.3z`, k % 2 ? '#F4F1E8' : '#D9342B')).join('') + rect(-32, -32, 2, 32, '#5A3A22') + rect(30, -32, 2, 32, '#5A3A22') + rect(-30, -10, 60, 10, '#8A5A3A')
        + [[-22, '#E2702A'], [-8, '#F2C230'], [6, '#B5452F'], [20, '#5FAE6B']].map(([x, c]) => path(`M${(x as number) - 6} -10q6 -12 12 0z`, c as string)).join(''), 236, 196),
      tree(14, 196, 1.3, 'palm') + tree(304, 196, 1.2, 'palm') + lanterns([70, 90, 110], 30, '#C9A43A'),
    ],
  },
  // 26 Atina
  {
    sky: ['#8DCBF1', '#F8F0DE'],
    pieces: [
      sea(124, '#3E8FC0', 3, 26) + ridge([[0, 160], [60, 112], [110, 98], [200, 96], [250, 110], [320, 150]], 200, '#BDA886') + ridge([[60, 140], [120, 120], [200, 122], [260, 140]], 200, '#A8936F', ' opacity=".6"'),
      [[0, 156], [24, 160], [46, 164], [246, 162], [270, 158], [296, 162]].map(([x, b]) => bld(x, b + 30, 22, 22, '#F4F1E8', { roof: 'flat', win: '#2F6DB5', cols: 2, rows: 2, door: '#2F6DB5', trim: '#DDD8CC' })).join(''),
      // A columned temple on the hilltop.
      g(rect(-58, -6, 116, 6, '#EDE6D3') + rect(-54, -10, 108, 4, '#E0D8C2') + Array.from({ length: 9 }, (_, k) => rect(-50 + k * 12.4, -40, 6, 30, '#F2ECDD') + rect(-50 + k * 12.4 + 4, -40, 2, 30, '#D8CFB8')).join('')
        + rect(-56, -46, 112, 6, '#E0D8C2') + path('M-58 -46l58 -16l58 16z', '#EDE6D3') + path('M-46 -48l46 -12l46 12z', '#DCD3BE'), 154, 102),
      // A small white chapel with a blue dome.
      g(rect(-14, -20, 28, 20, '#F7F5F0') + path('M-10 -20a10 10 0 0 1 20 0z', '#2F6DB5') + rect(-1, -36, 2, 8, '#F7F5F0') + rect(-3, -33, 6, 1.4, '#F7F5F0') + rect(-3, -12, 6, 12, '#2F6DB5', 3), 270, 156),
      tree(20, 200, 1.3, 'olive') + tree(304, 200, 1.1, 'olive')
        + g(path('M-6 0c-4 -6 -4 -16 0 -20c-2 -2 -2 -4 0 -6h12c2 2 2 4 0 6c4 4 4 14 0 20z', '#C8693A') + stroke('M-6 -12h12', '#2B2B2B', 1.4) + path('M-3 -16l3 4l3 -4', '#2B2B2B', ' fill="none" stroke="#2B2B2B" stroke-width="1"'), 50, 198) + gulls([[230, 40], [246, 50, 0.8]]),
    ],
  },
  // 27 Viyana
  {
    sky: ['#9FCBED', '#F5EEDD'],
    pieces: [
      ridge([[0, 120], [70, 110], [140, 122], [210, 108], [320, 118]], 148, '#7FA05A') + Array.from({ length: 12 }, (_, i) => stroke(`M${i * 28 - 10} 146l20 -26`, '#5E8442', 1.4, ' opacity=".6"')).join('') + rect(0, 146, 320, 54, '#C9C0A8') + sea(178, '#5C88A8', 2, 27),
      [[0, 34, 34], [36, 30, 40], [68, 36, 30], [232, 30, 38], [264, 26, 32], [292, 28, 36]].map(([x, w, h]) => bld(x, 160, w, h, '#F2C94C', { roof: 'tile', rc: '#4E7D6A', win: '#F4F1E8', cols: 4, rows: 3 })).join('') + path('M46 118a8 8 0 0 1 16 0z', '#4E7D6A'),
      // A cathedral: steep patterned roof and a tall pointed spire.
      g(rect(-40, -40, 70, 40, '#D6C7A4') + windows(-36, -34, 62, 26, '#6E6A5A', 6, 1, 4, 14)
        + path('M-42 -40l14 -30h44l16 30z', '#2F6A5A') + Array.from({ length: 5 }, (_, k) => stroke(`M${-36 + k * 12} -42l6 -8l6 8`, '#F2C230', 1.2)).join('')
        + rect(28, -80, 18, 80, '#D6C7A4') + path('M28 -80l9 -64l9 64z', '#C4B48E') + windows(31, -74, 12, 66, '#6E6A5A', 1, 4, 4, 10) + rect(36.4, -150, 1.2, 8, '#8A7A5A'), 150, 160),
      // A big Ferris wheel.
      g(circ(0, -44, 34, 'none', ' stroke="#8A3A3A" stroke-width="2"') + Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4; return stroke(`M0 -44l${(Math.cos(a) * 34).toFixed(1)} ${(Math.sin(a) * 34).toFixed(1)}`, '#8A3A3A', 0.8) + rect(Math.cos(a) * 34 - 3.5, -44 + Math.sin(a) * 34, 7, 6, '#D9342B', 1); }).join('')
        + stroke('M-16 0l16 -44l16 44', '#5A3A3A', 2), 270, 200),
      tree(14, 200, 1.1, 'round') + tree(200, 200, 0.9, 'round') + g(path('M0 0v-12l8 -2v12', '#2B3442', ' fill="none" stroke="#2B3442" stroke-width="1.2"') + ell(-1.5, 0, 2.4, 1.8, '#2B3442') + ell(6.5, -2, 2.4, 1.8, '#2B3442'), 96, 82) + g(stroke('M0 0v-10', '#2B3442', 1.2) + ell(-1.5, 0, 2.4, 1.8, '#2B3442'), 118, 72),
    ],
  },
  // 28 Prag
  {
    sky: ['#A2C8E7', '#F7EBD9'],
    pieces: [
      ridge([[0, 122], [80, 110], [160, 118], [240, 108], [320, 116]], 150, '#8FA77A') + rect(250, 96, 40, 12, '#D6CBB4') + path('M262 96l6 -14l6 14z', '#4E5560') + rect(0, 146, 320, 20, '#C2B59A') + sea(166, '#5E8AA2', 3, 28),
      [0, 24, 48, 72, 200, 224, 248, 272, 296].map((x, i) => bld(x, 150, 22, 24 + (i % 3) * 6, ['#F2E2C2', '#E8C792', '#F4F1E8', '#E3B98A'][i % 4], { roof: 'gable', rc: '#C2503A', win: '#5A4A3A', cols: 2, rows: 2 }) + rect(x + 14, 150 - 24 - (i % 3) * 6 - 12, 3, 6, '#8A4A3A')).join(''),
      // A church with two dark spires full of little pinnacles.
      g(rect(-30, -40, 60, 40, '#E6DCC6') + path('M-30 -40l30 -16l30 16z', '#C2503A') + [-20, 20].map((x) => rect(x - 8, -70, 16, 30, '#E6DCC6') + path(`M${x - 8} -70l8 -46l8 46z`, '#3D4552')
        + [-8, 8].map((d) => path(`M${x + d - 2} -70l2 -14l2 14z`, '#3D4552')).join('') + circ(x, -118, 1.8, '#C9A43A')).join('') + rect(-4, -20, 8, 20, '#6E5A4A', 4), 150, 150),
      // A stone bridge with arches and statues.
      rect(0, 162, 320, 7, '#9A8E78') + Array.from({ length: 6 }, (_, k) => path(`M${k * 56 - 4} 200v-31h56v31a24 18 0 0 0 -48 0z`, '#8A7E68')).join('') + [30, 90, 150, 210, 270].map((x) => rect(x - 1.5, 152, 3, 10, '#3D4552') + circ(x, 151, 2, '#3D4552')).join(''),
      tree(14, 146, 1, 'round') + tree(306, 146, 1, 'round') + gulls([[100, 40], [120, 30, 0.8], [210, 44, 0.8]]) + cloud(50, 24, 1),
    ],
  },
  // 29 Stockholm
  {
    sky: ['#A6CFED', '#EEF2EE'],
    pieces: [
      sea(132, '#3E7090', 5, 29) + ridge([[180, 132], [210, 122], [250, 124], [280, 132]], 134, '#7A8C7A') + [196, 214, 236, 258].map((x) => tree(x, 126, 0.45, 'pine')).join(''),
      [[0, '#E3A42A'], [22, '#C2503A'], [44, '#F2D27A'], [66, '#E8C792'], [88, '#B5452F'], [110, '#F4E3B8']].map(([x, c], i) => bld(x as number, 160, 20, 34 + (i % 2) * 6, c as string, { roof: 'gable', rc: '#4E5560', win: '#F4F1E8', cols: 2, rows: 3 })).join('') + rect(0, 160, 136, 4, '#8A7E68'),
      // A brick city hall tower with three golden crowns.
      g(rect(-46, -30, 66, 30, '#A8553C') + windows(-42, -26, 58, 20, '#5A3A2A', 8, 2, 3, 5) + rect(10, -108, 24, 108, '#B25E43') + rect(28, -108, 6, 108, '#9A4A34') + windows(14, -96, 14, 80, '#5A3A2A', 2, 8, 3, 5)
        + rect(8, -112, 28, 4, '#9A4A34') + path('M14 -112l8 -16l8 16z', '#4E7D6A') + [16, 22, 28].map((x) => path(`M${x - 3} -130l1 -4l2 2l2 -2l1 4z`, '#E8B930')).join(''), 236, 160),
      g(boat('#F4F1E8', '#F4F1E8', 'steam') + rect(-36, -9, 74, 2, '#2B3442'), 170, 182),
      tree(304, 200, 1.3, 'pine') + tree(286, 200, 1, 'pine') + tree(14, 200, 1.2, 'pine') + gulls([[60, 40], [80, 32, 0.8]]),
    ],
  },
  // 30 Los Angeles
  {
    sky: ['#FFC189', '#FFE8C8'],
    pieces: [
      sun(60, 60, 16, '#FFF0C8') + ridge([[0, 110], [60, 88], [120, 100], [190, 80], [260, 98], [320, 92]], 150, '#A89A70') + ridge([[0, 130], [100, 120], [200, 130], [320, 122]], 150, '#8E8A5E') + rect(0, 148, 320, 52, '#D9C8A6'),
      [[200, 18, 56], [220, 22, 70], [244, 16, 48], [262, 20, 62]].map(([x, w, h]) => bld(x, 148, w, h, '#B9C4CE', { win: '#E8EEF2', cols: 3, rows: Math.round(h / 8) })).join('')
        + [[0, '#F4E6CA'], [30, '#E8D6B0'], [60, '#F2E2C2'], [290, '#F4E6CA']].map(([x, c]) => bld(x as number, 162, 28, 14, c as string, { roof: 'tile', rc: '#C2603F', win: '#5A6470', cols: 3, rows: 1 })).join(''),
      // An observatory with three domes on the hill.
      g(rect(-40, -16, 80, 16, '#F4F1E8') + rect(-40, -18, 80, 2, '#DDD8CC') + rect(-12, -28, 24, 12, '#F4F1E8') + path('M-12 -28a12 12 0 0 1 24 0z', '#5A6470') + path('M-40 -16a8 8 0 0 1 16 0zM24 -16a8 8 0 0 1 16 0z', '#5A6470'), 150, 102),
      g(car('#3AB8B3', 'convertible'), 140, 196) + rect(0, 196, 320, 4, '#8C8C8C'),
      tree(20, 196, 1.9, 'palm') + tree(40, 196, 1.5, 'palm') + tree(300, 196, 1.8, 'palm') + tree(280, 196, 1.4, 'palm'),
    ],
  },
  // 31 San Francisco
  {
    sky: ['#B4D2E9', '#F1EEE8'],
    pieces: [
      ridge([[0, 116], [70, 104], [150, 118], [230, 100], [320, 112]], 146, '#8FA27E') + sea(140, '#4E7F9E', 5, 31) + path('M0 84q40 -10 90 0t100 -4', '#FFFFFF', ' fill="none" stroke="#FFFFFF" stroke-width="10" opacity=".55"'),
      // Painted wooden houses on a slope.
      path('M0 200v-40l130 -20v60z', '#A8A090') + [[0, 160, '#F2B5C4'], [24, 156, '#BFE0D0'], [48, 152, '#F7E0A3'], [72, 148, '#C9C2E8'], [96, 145, '#F4F1E8']].map(([x, b, c]) =>
        bld(x as number, b as number, 22, 30, c as string, { roof: 'gable', rc: sh(c as string, -0.35), win: '#5A6470', cols: 2, rows: 2 }) + rect((x as number) + 2, (b as number) - 20, 8, 10, sh(c as string, -0.15))).join(''),
      // A big red suspension bridge.
      g(rect(-160, -10, 340, 5, '#C8553D') + [-70, 70].map((x) => rect(x - 4, -100, 8, 100, '#C8553D') + rect(x - 6, -100, 12, 4, '#B5452F') + rect(x - 6, -70, 12, 3, '#B5452F') + rect(x - 6, -40, 12, 3, '#B5452F')).join('')
        + stroke('M-160 -60Q-115 -10 -70 -98Q0 -4 70 -98Q115 -10 180 -58', '#C8553D', 2) + Array.from({ length: 22 }, (_, k) => { const x = -150 + k * 15; const top = Math.abs(x) < 70 ? -98 + 94 * (1 - (x / 70) ** 2) : -98 + 60 * Math.min(1, (Math.abs(x) - 70) / 90); return stroke(`M${x} ${top.toFixed(1)}V-10`, '#C8553D', 0.7); }).join(''), 200, 142),
      // A cable car climbing the hill.
      g(rect(-24, -26, 48, 20, '#C8553D', 3) + rect(-24, -16, 48, 10, '#F2E3C6') + windows(-20, -24, 40, 7, '#CFE3F2', 5, 1, 5, 5) + rect(-26, -28, 52, 3, '#5A3A2A') + rect(-1, -36, 2, 8, '#2B2B2B') + wheel(-14, -4, 3) + wheel(14, -4, 3), 60, 182, 1, false).replace('translate(60 182)', 'translate(60 182) rotate(-9)'),
      gulls([[220, 40], [240, 30, 0.8], [130, 60, 0.8]]) + tree(304, 200, 1.1, 'pine') + path('M140 70q30 -8 60 0', '#FFFFFF', ' fill="none" stroke="#FFFFFF" stroke-width="8" opacity=".5"'),
    ],
  },
  // 32 Miami
  {
    sky: ['#7ECFF1', '#FFE6D5'],
    pieces: [
      sea(126, '#2CB5C9', 5, 32) + path('M0 166q160 -14 320 -4v38h-320z', '#F3DCAA'),
      [[0, 34, 44, '#F7B6C8'], [36, 30, 36, '#BFE7D9'], [68, 34, 50, '#FBE7A1'], [236, 32, 40, '#C9D9F2'], [270, 48, 46, '#F7B6C8']].map(([x, w, h, c]) =>
        bld(x as number, 140, w as number, h as number, c as string, { roof: 'flat', win: '#4A6A7A', cols: 3, rows: 3, trim: sh(c as string, -0.2) }) + rect((x as number) + (w as number) / 2 - 2, 140 - (h as number) - 10, 4, 10, sh(c as string, -0.2))).join(''),
      // A colourful lifeguard hut on stilts.
      g([-14, 14].map((x) => rect(x - 1.5, -22, 3, 22, '#E8E1D3')).join('') + stroke('M-14 -2L14 -20M14 -2L-14 -20', '#E8E1D3', 1.4) + rect(-24, -48, 48, 26, '#F27CB4') + rect(-24, -40, 48, 6, '#2CC5D6') + rect(-24, -30, 48, 4, '#F4C430')
        + rect(-16, -46, 12, 8, '#2B4A5A') + path('M-28 -48l28 -12l28 12z', '#9B6BF0') + rect(-1, -72, 2, 14, '#5A4630') + path('M1 -72h10l-3 3l3 3h-10z', '#E5533C') + path('M24 -22l14 22h-6l-12 -18z', '#E8E1D3'), 160, 180),
      // Two flamingos.
      [[70, 192, false], [96, 194, true]].map(([x, y, fl]) => g(stroke('M0 0v-14M4 0v-14', '#E8708A', 1.2) + ell(2, -18, 7, 5, '#F27CB4') + stroke('M6 -20q4 -6 0 -14q-2 -4 2 -6', '#F27CB4', 2.4) + path('M8 -40l4 2l-3 2z', '#2B2B2B'), x as number, y as number, 1, fl as boolean)).join(''),
      tree(22, 196, 1.8, 'palm') + tree(292, 196, 1.7, 'palm') + tree(274, 196, 1.3, 'palm') + gulls([[130, 40], [150, 50, 0.8]]),
    ],
  },
  // 33 Vancouver
  {
    sky: ['#99CAEA', '#EEF2EC'],
    pieces: [
      mountains([[0, 106], [50, 72], [100, 96], [160, 66], [220, 92], [270, 74], [320, 98]], 136, '#5E7590', 98) + ridge([[0, 120], [120, 114], [240, 122], [320, 116]], 136, '#3F6A58') + sea(134, '#2F6F8A', 5, 33),
      [[0, 18, 60], [20, 22, 84], [44, 16, 50], [64, 20, 72], [236, 20, 66], [258, 24, 88], [284, 18, 56], [304, 16, 70]].map(([x, w, h], i) =>
        bld(x, 136, w, h, ['#7FB5C2', '#9FC7D2', '#6AA3B3', '#B5D4DC'][i % 4], { win: '#E3F1F5', cols: 3, rows: Math.round(h / 7) })).join(''),
      // A geodesic sphere on the waterfront.
      g(rect(-30, -8, 60, 8, '#C9C2B2') + circ(0, -38, 30, '#C9D2DA') + circ(6, -44, 22, '#DCE3E9', ' opacity=".6"')
        + Array.from({ length: 5 }, (_, r) => Array.from({ length: 6 }, (_, k) => { const x = -24 + k * 9.6 + (r % 2) * 4.8, y = -60 + r * 10; return (x - 0) ** 2 + (y + 38) ** 2 < 26 * 26 ? poly([[x, y - 4], [x + 4.4, y + 4], [x - 4.4, y + 4]], 'none', ' stroke="#9AA8B5" stroke-width=".7"') : ''; }).join('')).join(''), 160, 150),
      [[110, 182, '#E5533C'], [214, 186, '#F4C430']].map(([x, y, c]) => g(path('M-18 -2q18 -4 36 0q-18 4 -36 0z', c as string) + circ(0, -6, 2.4, '#2B3442') + rect(-2, -4, 4, 4, '#2B3442') + stroke('M-12 -12l24 12', '#5A4630', 1), x as number, y as number)).join(''),
      tree(14, 200, 1.4, 'pine') + tree(304, 200, 1.5, 'pine') + tree(288, 200, 1.1, 'pine')
        // An orca jumping.
        + g(path('M-22 6c8 -16 26 -20 38 -12c4 3 6 6 6 10c-6 -2 -10 -2 -14 0c-10 4 -20 6 -30 2zM4 -8l4 -10l4 8zM20 6l6 4l-2 -6z', '#1F2430') + ell(10, 0, 4, 2, '#F4F1E8') + ell(-4, 4, 6, 1.6, '#F4F1E8'), 60, 158),
    ],
  },
  // 34 Hanoi
  {
    sky: ['#B7D7E1', '#F4EBD6'],
    pieces: [
      [[40, 70], [80, 60], [250, 66], [290, 72]].map(([x, h]) => path(`M${x - 18} 136q-2 -${h * 0.7} 10 -${h}q14 -4 22 ${h * 0.4}q6 ${h * 0.3} 4 ${h * 0.6}z`, '#8FA69A', ' opacity=".85"')).join('') + sea(132, '#5E9A92', 4, 34),
      [[0, '#F2C230'], [20, '#E8A35A'], [40, '#F4E6CA'], [60, '#D9C08A'], [248, '#F2C230'], [268, '#F4E6CA'], [288, '#E8A35A']].map(([x, c], i) =>
        bld(x as number, 132, 18, 40 + (i % 3) * 8, c as string, { roof: 'tile', rc: '#9E3A28', win: '#4E6A5A', cols: 2, rows: 4 }) + flowers((x as number) + 4, 110 - (i % 2) * 8, 3, ['#E84A6F', '#5FAE6B'], 4)).join(''),
      // A red arched footbridge to a small tower on an islet.
      stroke('M60 160q50 -34 100 0', '#C8342B', 5) + [72, 86, 100, 114, 128, 142].map((x) => stroke(`M${x} ${160 - 34 * (1 - ((x - 110) / 50) ** 2) + 2}v6`, '#C8342B', 1.6)).join('')
        + ell(222, 160, 30, 5, '#6E8A5A') + g([0, 1, 2].map((i) => rect(-10 + i * 2, -14 - i * 12, 20 - i * 4, 12, '#D9C7A3') + rect(-12 + i * 2, -16 - i * 12, 24 - i * 4, 2, '#8A6A44')).join('') + rect(-3, -10, 6, 10, '#6E4A2E', 3) + path('M-6 -50l6 -6l6 6z', '#8A6A44'), 222, 160),
      // A cyclist with a conical hat and a basket of flowers.
      g(bicycle('#2B3442') + g(person('#F4F1E8', '#C98E64', path('M-6 -29l6 -6l6 6z', '#E8D29A')), 2, -6, 0.8) + rect(10, -18, 10, 6, '#8A6A44') + flowers(11, -18, 3, ['#E84A6F', '#F2C230'], 4), 160, 196) + rect(0, 196, 320, 4, '#9C9C9C'),
      lanterns([30, 46, 62, 258, 274, 290], 16, '#E8A33A') + [[110, 178], [130, 182], [280, 180]].map(([x, y]) => g(ell(0, 0, 8, 2, '#4E8B3E') + path('M-3 -2q3 -8 6 0z', '#F4A7C0'), x, y)).join(''),
    ],
  },
  // 35 Doha
  {
    sky: ['#F1C189', '#FBEAD2'],
    pieces: [
      sun(268, 46, 14, '#FFF2D6') + rect(0, 136, 320, 8, '#E2C89A') + sea(142, '#3A8FB0', 5, 35),
      [[190, 20, 60, 6], [212, 24, 86, 2], [238, 18, 70, 10], [258, 26, 96, 4], [286, 22, 64, 8]].map(([x, w, h, r], i) =>
        path(`M${x} 140v${-h}q${w / 2} -${r + 10} ${w} 0v${h}z`, ['#8FB5CC', '#B9CFDC', '#7FA6BE', '#A8C4D6', '#C9D8E2'][i]) + windows(x + 2, 140 - h + 6, w - 4, h - 10, '#E8F0F5', 3, Math.round(h / 7), 2, 2.4)).join(''),
      // A stacked, geometric museum with a small dome.
      g(rect(-50, -8, 100, 8, '#D9C8A6') + rect(-34, -34, 68, 26, '#EFE6D3') + rect(-26, -52, 52, 18, '#F4ECDC') + rect(-16, -66, 32, 14, '#EFE6D3') + path('M-8 -66a8 8 0 0 1 16 0z', '#E0D4BC')
        + rect(-8, -30, 16, 22, '#6E7A86') + path('M-8 -30a8 8 0 0 1 16 0z', '#6E7A86') + rect(-34, -36, 68, 2, '#D9C8A6') + rect(-26, -54, 52, 2, '#D9C8A6'), 100, 140),
      g(boat('#8A5A34', '#F4F1E8', 'dhow'), 200, 184, 1.1),
      tree(14, 200, 1.3, 'palm') + tree(306, 200, 1.2, 'palm')
        // A falcon.
        + g(path('M0 0c-8 -2 -16 2 -22 8c6 -2 12 -2 16 0c-4 2 -6 6 -6 10c4 -6 10 -10 16 -10c6 0 10 4 12 8c0 -6 -4 -12 -10 -14c4 -2 8 -2 12 0c-4 -4 -10 -4 -18 -2z', '#6E4A2E'), 150, 58),
    ],
  },
  // 36 Antalya
  {
    sky: ['#85CBF1', '#FBEFD9'],
    pieces: [
      mountains([[0, 112], [60, 80], [110, 100], [170, 70], [230, 96], [280, 78], [320, 98]], 132, '#7E8EA0', 92) + sea(130, '#22A6C2', 5, 36),
      path('M0 200v-60q20 -6 40 0l10 60z', '#B59A78') + path('M0 150q20 -6 46 0', '#9A7E5E', ' fill="none" stroke="#9A7E5E" stroke-width="2"')
        + [[0, '#F4E6CA'], [22, '#F2E2C2'], [200, '#F4F1E8'], [224, '#E8D6B0'], [248, '#F4E6CA'], [272, '#F2E2C2'], [296, '#E8D6B0']].map(([x, c], i) =>
          bld(x as number, (x as number) < 100 ? 140 : 160, 22, 24 + (i % 2) * 6, c as string, { roof: 'tile', rc: '#C2503A', win: '#5A4A3A', cols: 2, rows: 2 }) + ((x as number) >= 100 ? rect((x as number) + 2, 146, 18, 4, '#8A5A3A') : '')).join(''),
      // A fluted brick minaret.
      g(rect(-20, -16, 40, 16, '#C98A5A') + rect(-9, -96, 18, 80, '#B5553A') + [-7, -3, 1, 5].map((x) => rect(x, -94, 2, 76, '#9A4432')).join('') + rect(-11, -98, 22, 4, '#8A3A2A') + rect(-6, -108, 12, 10, '#B5553A') + path('M-6 -108l6 -14l6 14z', '#5E6A7A') + rect(-0.6, -126, 1.2, 4, '#C9A43A'), 166, 160),
      g(boat('#A0602E', '#F4F1E8', 'gulet'), 90, 174, 1.1),
      tree(14, 200, 1.1, 'orange') + tree(306, 200, 1.2, 'orange') + tree(288, 200, 0.9, 'orange') + gulls([[220, 40], [236, 48, 0.8]]),
    ],
  },
  // 37 İzmir
  {
    sky: ['#8DCCEF', '#FAEEDA'],
    pieces: [
      ridge([[0, 112], [60, 96], [120, 108], [200, 90], [260, 104], [320, 96]], 140, '#9FA97A') + [[40, 104], [60, 100], [210, 96], [228, 98]].map(([x, y]) => rect(x, y, 6, 4, '#F4F1E8')).join('') + sea(136, '#2E86B0', 5, 37),
      [[0, 34, 44], [36, 30, 52], [68, 34, 40], [230, 32, 48], [264, 28, 42], [294, 26, 50]].map(([x, w, h], i) => bld(x, 170, w, h, ['#F4F1E8', '#E8DCC4', '#F2E8D4'][i % 3], { roof: 'flat', win: '#5A6470', cols: 4, rows: 4 }) + rect(x + 2, 170 - h * 0.6, w - 4, 2, '#8A8A8A')).join('') + rect(0, 168, 320, 4, '#BFB8A8'),
      // An ornate clock tower in four tiers.
      g(rect(-16, -10, 32, 10, '#E8E1D3') + rect(-12, -40, 24, 30, '#EFE8DA') + [-12, 8].map((x) => rect(x, -40, 4, 30, '#D8CFB8')).join('') + rect(-6, -36, 12, 18, '#8A9AAA', 6)
        + rect(-14, -44, 28, 4, '#D8CFB8') + rect(-10, -70, 20, 26, '#EFE8DA') + circ(0, -58, 6, '#F4F1E8') + circ(0, -58, 6, 'none', ' stroke="#3A3A3A" stroke-width="1"') + stroke('M0 -58v-4M0 -58l3 1', '#2B2B2B', 0.9)
        + rect(-12, -74, 24, 4, '#D8CFB8') + rect(-7, -90, 14, 16, '#EFE8DA') + path('M-7 -90a7 8 0 0 1 14 0z', '#B9A57D') + rect(-0.6, -104, 1.2, 8, '#C9A43A'), 150, 170),
      g(tram('#2CB5C9', '#F4F1E8', 72), 150, 196) + rect(0, 196, 320, 4, '#8C8C8C'),
      tree(14, 196, 1.6, 'palm') + tree(306, 196, 1.6, 'palm') + gulls([[100, 40], [118, 48, 0.8], [220, 34, 0.9]]),
    ],
  },
  // 38 Bali
  {
    sky: ['#8ED5ED', '#FCEAC7'],
    pieces: [
      mountains([[90, 140], [176, 54], [270, 140]], 140, '#6E8A9A', 70) + [0, 1, 2, 3].map((i) => path(`M0 ${136 + i * 16}q160 ${-10 + i * 2} 320 ${-4 + i * 2}v16h-320z`, ['#7FBF5A', '#6FAF4E', '#8FCC66', '#5E9E44'][i]) + stroke(`M0 ${137 + i * 16}q160 ${-10 + i * 2} 320 ${-4 + i * 2}`, '#B9DE8A', 1)).join(''),
      [[10, 148], [50, 152], [250, 150], [290, 146]].map(([x, b]) => rect(x - 10, b - 14, 20, 14, '#C9A47A') + [-8, 7].map((d) => rect(x + d, b - 14, 1.6, 14, '#6E4A2E')).join('') + path(`M${x - 16} ${b - 13}l16 -18l16 18z`, '#8A6A44') + path(`M${x - 16} ${b - 13}l16 -18l16 18`, '#5A3A22', ' fill="none" stroke="#5A3A22" stroke-width="1"')).join(''),
      // A split stone gate.
      g([-1, 1].map((s) => path(`M${s * 6} 0v-70h${s * 6}v8h${s * 6}v14h${s * 6}v14h${s * 6}v16h${s * 6}v18z`, '#6B5A4A') + path(`M${s * 6} -70h${s * 6}v8h${s * 6}v14h${s * 6}`, '#8A7A6A', ' fill="none" stroke="#8A7A6A" stroke-width="1.4"')).join('') + rect(-50, -2, 100, 4, '#5A4A3A') + path('M-6 -12h12v12h-12z', '#5A4A3A', ' opacity=".0"'), 160, 168),
      g(path('M-30 -6q30 8 60 0l-4 6h-52z', '#2F80D6') + rect(-30, -8, 60, 2, '#F2C230') + stroke('M-20 -4l-10 10h60l-10 -10', '#5A4630', 1) + rect(-1, -40, 1.6, 34, '#5A4630') + path('M1 -40l18 30h-18z', '#E84A6F'), 160, 194) + sea(190, '#2CB5C9', 1, 38),
      tree(14, 190, 1.5, 'palm') + tree(304, 190, 1.6, 'palm') + [[40, 186], [60, 190], [276, 188]].map(([x, y]) => g([0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a})">${ell(0, -3, 2, 3.2, '#F4F1E8')}</g>`).join('') + circ(0, 0, 1.4, '#F2C230'), x, y)).join(''),
    ],
  },
  // 39 Barselona
  {
    sky: ['#8ECEF0', '#FCE9CF'],
    pieces: [
      ridge([[200, 140], [240, 118], [290, 112], [320, 120]], 142, '#8FA77A') + sea(140, '#2E8FC0', 5, 39) + path('M0 178q160 -10 320 0v22h-320z', '#EED9A8'),
      [[0, 34, 40], [36, 32, 34], [70, 34, 44], [226, 30, 38], [258, 30, 34], [290, 30, 42]].map(([x, w, h]) =>
        path(`M${x + 4} 160v${-h}l-4 -4h${w}l-4 4v${h}z`, '#F2E2C2') + windows(x + 3, 160 - h + 3, w - 6, h - 6, '#5A6470', 4, 4, 3, 4) + stroke(`M${x + 4} ${160 - h * 0.5}h${w - 8}M${x + 4} ${160 - h * 0.75}h${w - 8}`, '#3A3A3A', 0.6)).join(''),
      // A basilica of tall, perforated spires with coloured tops.
      g([[-36, 70], [-22, 96], [-8, 110], [8, 112], [22, 98], [36, 74]].map(([x, h]) => path(`M${x - 6} 0v${-h * 0.6}q0 -${h * 0.3} 6 -${h * 0.4}q6 ${h * 0.1} 6 ${h * 0.4}v${h * 0.6}z`, '#C8A27A')
        + Array.from({ length: Math.floor(h / 14) }, (_, k) => rect(x - 1.4, -10 - k * 12, 2.8, 4, '#8A6A44')).join('') + circ(x, -h - 2, 2.6, ['#E84A6F', '#F2C230', '#5FAE6B', '#2F80D6'][(h / 2) % 4 | 0])).join('')
        + rect(-48, -24, 96, 24, '#B8936A') + path('M-12 0v-18a12 12 0 0 1 24 0v18z', '#8A6A44'), 150, 160),
      // A mosaic lizard.
      g(path('M-30 0c6 -8 16 -10 26 -8c8 -6 18 -6 24 0c6 -2 12 0 14 4c-4 0 -8 2 -10 4c-6 2 -12 2 -18 0c-10 4 -24 4 -36 0zM-30 0l-8 -6l2 6z', '#5FAE6B')
        + [[-20, -4, '#F2C230'], [-10, -6, '#2F80D6'], [0, -6, '#E84A6F'], [10, -4, '#F28C28'], [18, -2, '#F4F1E8'], [-4, -2, '#8E6CC8'], [6, -2, '#3A9FB3']].map(([x, y, c]) => poly([[x as number, (y as number) - 2], [(x as number) + 3, y as number], [x as number, (y as number) + 2], [(x as number) - 3, y as number]], c as string)).join('') + circ(24, -4, 1, '#2B2B2B'), 150, 192),
      tree(16, 190, 1.6, 'palm') + tree(304, 190, 1.5, 'palm') + gulls([[100, 40], [120, 50, 0.8]]) + sun(270, 40, 11),
    ],
  },
];

export function cityCard(city: number): CityCard {
  return cards[city % cards.length];
}
export const CARD_COUNT = cards.length;

