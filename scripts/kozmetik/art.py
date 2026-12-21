# Theme art for the 1.2.0 cosmetics set (docs/tasarim/kozmetik-seti.md), from the design prototype
# (kozmetik-2-kaynak/art2.py). Drawn in game pixels for level 49's layout, then cut into pieces the game
# places on any layout (src/game/kz/themes.ts): `ground` stays put, `upper` (inside the belt, the road)
# moves with the belt, `walls` with the garage, `band` sits on the booster bar, `pool` and `dock` go on
# each dock, `top` on the belt covers. Run: python3 scripts/kozmetik/art.py  ->  src/game/kz/art/<theme>.json
# Game pixels (780 x 1688). Level 49 geometry: garage 66..714 x 542..1293, bottom band 1293..1552.
import json, math, os, random, re

W, H = 780, 1688
DOCKS = [(78, 196), (204, 322), (330, 448), (456, 574)]
DTOP, DBOT = 220, 412
ROADY = 474
GX0, GY0, GX1, GY1 = 66, 542, 714, 1293
BAND0, BAND1 = 1293, 1552


def f(v):
    return ('%.1f' % v).rstrip('0').rstrip('.')


def svg(inner, w=W, h=H, defs=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<defs>{DEFS}{defs}</defs>{inner}</svg>')


DEFS = (
    '<linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA0"></stop><stop offset=".45" stop-color="#C9A25E"></stop><stop offset="1" stop-color="#7A5A2A"></stop></linearGradient>'
    '<linearGradient id="brassH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7A5A2A"></stop><stop offset=".5" stop-color="#F3D58F"></stop><stop offset="1" stop-color="#7A5A2A"></stop></linearGradient>'
    '<radialGradient id="glowW"><stop offset="0" stop-color="#FFE2A8" stop-opacity=".9"></stop><stop offset=".35" stop-color="#FFC56E" stop-opacity=".35"></stop><stop offset="1" stop-color="#FFB347" stop-opacity="0"></stop></radialGradient>'
    '<radialGradient id="glowS"><stop offset="0" stop-color="#FFD58A" stop-opacity=".55"></stop><stop offset="1" stop-color="#FFB347" stop-opacity="0"></stop></radialGradient>'
    '<radialGradient id="glowB"><stop offset="0" stop-color="#BFE3FF" stop-opacity=".9"></stop><stop offset="1" stop-color="#6FB4FF" stop-opacity="0"></stop></radialGradient>'
    '<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"></feGaussianBlur></filter>'
    '<filter id="blur8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"></feGaussianBlur></filter>'
    '<filter id="blur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.4"></feGaussianBlur></filter>'
)


def mirror(inner):
    return inner + f'<g transform="translate({W} 0) scale(-1 1)">{inner}</g>'


def light(x, y, r, core='#FFE6B0', grad='glowW', cr=2.2, op=1):
    return (f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="url(#{grad})" opacity="{op}"></circle>'
            f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(cr)}" fill="{core}" opacity="{op}"></circle>')


def rr(x, y, w, h, r, extra):
    return f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(r)}" {extra}></rect>'


def hexs(p):
    return {k: int(v, 16) for k, v in p.items()}


def anim(name, w, h, x, y, inner, tween, depth=0, where='bg', defs='', kind='image', extra=None):
    a = dict(name=name, w=w, h=h, x=x, y=y, svg=svg(inner, w, h, defs), tween=tween, depth=depth, where=where, kind=kind)
    if extra:
        a.update(extra)
    return a


# ======================================================================= VIP
def vip():
    pal = dict(ground='15110e', beltEdge='0b0806', belt='2b231d', beltIn='221b16', slat='3a2f26', hood='0b0806',
               bay='e3c07a', bayLocked='5a4a3a', road='0e0b09', roadLine='8a7350', garage='1a1410', cell='1f1813',
               cellEdge='3a2d21', accent='c9a25e')
    rnd = random.Random(4)
    d = ('<pattern id="hb" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
         '<rect width="28" height="28" fill="#21170f"></rect><rect x="0" y="0" width="14" height="28" fill="#271b12"></rect>'
         '<rect x="0" y="0" width="28" height="1" fill="#120c08"></rect><rect x="0" y="0" width="1" height="28" fill="#120c08"></rect>'
         '<rect x="14" y="0" width="1" height="28" fill="#140e09" opacity=".8"></rect></pattern>'
         '<linearGradient id="slatG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3b2a1c"></stop><stop offset=".5" stop-color="#4a3523"></stop><stop offset="1" stop-color="#2e2116"></stop></linearGradient>'
         '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070b14"></stop><stop offset=".7" stop-color="#121a2c"></stop><stop offset="1" stop-color="#26283a"></stop></linearGradient>'
         '<linearGradient id="emer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b3a30"></stop><stop offset="1" stop-color="#0c1c17"></stop></linearGradient>'
         '<linearGradient id="shelf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2410"></stop><stop offset="1" stop-color="#1a0f07"></stop></linearGradient>'
         '<radialGradient id="pool" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#FFCF86" stop-opacity=".34"></stop><stop offset=".6" stop-color="#FFB45A" stop-opacity=".08"></stop><stop offset="1" stop-color="#FFB45A" stop-opacity="0"></stop></radialGradient>'
         '<clipPath id="inner"><rect x="64" y="198" width="652" height="236" rx="8"></rect></clipPath>'
         '<clipPath id="win"><rect x="0" y="1314" width="780" height="166"></rect></clipPath>')
    G, U, Wl, BD = [], [], [], []
    b = G
    # Marble ground: dark stone with a few long, faint veins.
    for k in range(9):
        x0 = rnd.uniform(-100, 880); y0 = rnd.uniform(400, 1650)
        pts = [(x0, y0)]
        for _ in range(5):
            x0 += rnd.uniform(60, 140) * (1 if k % 2 else -1); y0 += rnd.uniform(-90, 90)
            pts.append((x0, y0))
        dd = 'M' + ' L'.join(f'{f(px)} {f(py)}' for px, py in pts)
        b.append(f'<path d="{dd}" fill="none" stroke="#e9d6b0" stroke-width="{f(rnd.uniform(.8, 1.8))}" opacity="{f(rnd.uniform(.05, .09))}" stroke-linejoin="round"></path>')
    # Inside the belt: herringbone walnut with warm pools of light from pendant lamps over each dock.
    U.append('<g clip-path="url(#inner)"><rect x="64" y="198" width="652" height="236" fill="url(#hb)"></rect>'
             '<rect x="64" y="198" width="652" height="236" fill="#0c0806" opacity=".35"></rect></g>')
    pool = '<ellipse cx="0" cy="214" rx="96" ry="200" fill="url(#pool)"></ellipse>'
    b = U
    # Road: black marble, brass inlays, recessed floor lights on both verges.
    for y in (451, 497):
        b.append(f'<rect x="0" y="{y - 1.5}" width="780" height="3" fill="url(#brass)"></rect>')
    for y in (440, 510):
        for k in range(10):
            b.append(light(39 + k * 78, y, 13, cr=2, grad='glowS'))
    # Side walls: walnut slats washed by warm light, brass sconces.
    wall = ['<rect x="0" y="520" width="58" height="772" fill="#1a120c"></rect>']
    for k in range(7):
        wall.append(f'<rect x="{2 + k * 8}" y="520" width="5" height="772" fill="url(#slatG)"></rect>')
    wall.append('<rect x="0" y="520" width="58" height="772" fill="#000" opacity=".25"></rect>')
    for y in (700, 1000):
        wall.append(f'<ellipse cx="29" cy="{y}" rx="34" ry="120" fill="url(#glowS)" opacity=".9"></ellipse>')
        wall.append(rr(21, y - 18, 16, 36, 3, 'fill="url(#brass)"'))
        wall.append(rr(24, y - 12, 10, 24, 2, 'fill="#FFE3AE"'))
    Wl.append(mirror(''.join(wall)))
    # Bottom band: the long bar under a night window onto the apron.
    band = [f'<rect x="0" y="{BAND0}" width="780" height="{BAND1 - BAND0}" fill="#120d0a"></rect>',
            ''.join(light(65 + k * 130, 1306, 16, '#FFE6B0', 'glowS', 1.8, .8) for k in range(6)),
            '<g clip-path="url(#win)"><rect x="0" y="1314" width="780" height="166" fill="url(#sky)"></rect>',
            '<rect x="0" y="1428" width="780" height="52" fill="#0d1119"></rect>']
    # Apron outside: runway edge lights receding, taxiway blues, two parked widebodies (mirrored).
    for k in range(26):
        x = 20 + k * 30
        band.append(light(x, 1436, 5, '#FFFFFF', 'glowB', 1.2, .9))
    for k in range(13):
        band.append(light(40 + k * 60, 1452, 6, '#7FB8FF', 'glowB', 1.4, .8))
    plane = ('<path d="M-30 1426 L170 1426 Q196 1426 204 1416 Q196 1404 170 1404 L-30 1404 Z" fill="#283246"></path>'
             '<path d="M-30 1404 L170 1404 Q190 1404 200 1411" fill="none" stroke="#8fa6c8" stroke-width="1.2" opacity=".55"></path>'
             '<path d="M6 1405 L-20 1346 L4 1346 L46 1405 Z" fill="#252e41"></path>'
             '<path d="M-20 1346 L4 1346" stroke="#8fa6c8" stroke-width="1.2" opacity=".5"></path>'
             + ''.join(f'<rect x="{40 + k * 9}" y="1410" width="4" height="3" rx="1" fill="#FFD9A0" opacity=".85"></rect>' for k in range(13))
             + '<path d="M70 1424 L128 1444 L146 1444 L104 1424 Z" fill="#1d2536"></path>'
             '<rect x="176" y="1407" width="10" height="5" rx="2" fill="#0d121c"></rect>')
    band.append(mirror(f'<g transform="translate(26 0)">{plane}</g>'))
    band.append('</g>')
    # Brass window frame.
    band.append('<rect x="0" y="1312" width="780" height="3" fill="url(#brass)"></rect>')
    band.append('<path d="M0 1480 L120 1314 L170 1314 L50 1480 Z M600 1480 L720 1314 L745 1314 L625 1480 Z" fill="#ffffff" opacity=".025"></path>')
    for x in (130, 260, 520, 650):
        band.append(f'<rect x="{x - 1.5}" y="1314" width="3" height="156" fill="url(#brassH)" opacity=".9"></rect>')
    band.append('<rect x="0" y="1380" width="780" height="2" fill="url(#brass)" opacity=".7"></rect>')
    # Backlit bottle shelves in the middle bay.
    band.append(rr(270, 1314, 240, 156, 2, 'fill="url(#shelf)"'))
    band.append('<rect x="270" y="1314" width="240" height="156" fill="url(#glowS)" opacity=".7"></rect>')
    for sy in (1356, 1407, 1458):
        band.append(f'<rect x="276" y="{sy}" width="228" height="3" fill="#FFD48A" opacity=".85"></rect>')
        band.append(f'<rect x="276" y="{sy + 3}" width="228" height="10" fill="#FFB45A" opacity=".12"></rect>')
        bx = 282
        while bx < 496:
            bw = rnd.choice([10, 12, 14]); bh = rnd.uniform(24, 38)
            c = rnd.choice(['#6b3a16', '#8a5a1e', '#3f5a2a', '#5a1e1e', '#c9a25e', '#2d3f4f'])
            band.append(f'<path d="M{bx} {sy} L{bx} {f(sy - bh + 8)} Q{bx} {f(sy - bh + 2)} {f(bx + bw * .35)} {f(sy - bh)} L{f(bx + bw * .35)} {f(sy - bh - 8)} L{f(bx + bw * .65)} {f(sy - bh - 8)} L{f(bx + bw * .65)} {f(sy - bh)} Q{bx + bw} {f(sy - bh + 2)} {bx + bw} {f(sy - bh + 8)} L{bx + bw} {sy} Z" fill="{c}" opacity=".95"></path>')
            band.append(f'<rect x="{bx + 2}" y="{f(sy - bh + 8)}" width="2" height="{f(bh - 12)}" fill="#FFE3AE" opacity=".35"></rect>')
            bx += bw + rnd.choice([3, 4, 6])
    # Pendant lamp cords and shades (the glows animate separately).
    for x in (65, 195, 325, 455, 585, 715):
        if 270 < x < 510:
            continue
        band.append(f'<rect x="{x - .6}" y="1315" width="1.2" height="51" fill="#8c7650"></rect>')
        band.append(f'<path d="M{x - 13} 1380 Q{x} 1358 {x + 13} 1380 Z" fill="url(#brass)"></path>')
        band.append(f'<ellipse cx="{x}" cy="1381" rx="13" ry="3" fill="#FFF0CF"></ellipse>')
    # The bar: brass-edged emerald marble with a brass foot rail.
    band.append('<rect x="0" y="1470" width="780" height="82" fill="url(#emer)"></rect>')
    for k in range(7):
        x0 = rnd.uniform(0, 780)
        band.append(f'<path d="M{f(x0)} 1474 q{f(rnd.uniform(-40, 40))} 30 {f(rnd.uniform(-60, 60))} 78" fill="none" stroke="#d9c38f" stroke-width="1" opacity=".22"></path>')
    for x in (130, 260, 520, 650):
        band.append(f'<rect x="{x - 1}" y="1484" width="2" height="48" fill="url(#brass)" opacity=".55"></rect>')
    band.append(rr(278, 1488, 224, 40, 4, 'fill="none" stroke="#C9A25E" stroke-width="1.2" opacity=".55"'))
    band.append('<rect x="0" y="1464" width="780" height="8" fill="url(#brass)"></rect>')
    band.append('<ellipse cx="390" cy="1468" rx="160" ry="10" fill="url(#glowW)" opacity=".55"></ellipse>')
    band.append('<rect x="0" y="1472" width="780" height="6" fill="#000" opacity=".35"></rect>')
    band.append('<rect x="0" y="1536" width="780" height="5" rx="2.5" fill="url(#brass)"></rect>')
    for x in range(30, 780, 120):
        band.append(f'<rect x="{x}" y="1541" width="3" height="11" fill="#8c6a32"></rect>')
    BD.append(''.join(band))

    # Docks: pendant light pool on the floor, brass hairline and a deco sunburst over the label.
    dk = []
    dkb = []
    for x0, x1 in DOCKS:
        dkb.append(len(dk))
        cx = (x0 + x1) / 2
        dk.append(rr(x0 + 9, DTOP + 4, x1 - x0 - 18, DBOT - DTOP - 20, 9, 'fill="none" stroke="url(#brassH)" stroke-width="1.2" opacity=".55"'))
        rays = ''.join(f'<line x1="{f(cx)}" y1="378" x2="{f(cx + math.cos(math.pi + a) * 26)}" y2="{f(378 + math.sin(math.pi + a) * 26)}" stroke="#E3C07A" stroke-width="1.3"></line>'
                       for a in [i * math.pi / 8 for i in range(1, 8)])
        dk.append(f'<g opacity=".55">{rays}<path d="M{f(cx - 30)} 378 A30 30 0 0 1 {f(cx + 30)} 378" fill="none" stroke="#E3C07A" stroke-width="1.6"></path>'
                  f'<path d="M{f(cx - 12)} 378 A12 12 0 0 1 {f(cx + 12)} 378 Z" fill="#E3C07A"></path></g>')
    dock = [''.join(dk[a:b]) for a, b in zip(dkb, dkb[1:] + [len(dk)])]

    # Garage: double brass frame with stepped deco corners.
    m = []
    m.append(rr(GX0 - 7, GY0 - 7, GX1 - GX0 + 14, GY1 - GY0 + 14, 18, 'fill="none" stroke="url(#brass)" stroke-width="2.4"'))
    m.append(rr(GX0 - 12, GY0 - 12, GX1 - GX0 + 24, GY1 - GY0 + 24, 22, 'fill="none" stroke="#C9A25E" stroke-width="1" opacity=".55"'))
    corner = ''.join(f'<rect x="{GX0 - 14 + k * 5}" y="{GY0 - 14 + k * 5}" width="{16 - k * 5}" height="{16 - k * 5}" fill="none" stroke="#E3C07A" stroke-width="1.2" opacity="{f(.9 - k * .25)}"></rect>' for k in range(3))
    cornerB = f'<g>{corner}</g><g transform="translate(0 {GY0 + GY1}) scale(1 -1)">{corner}</g>'
    m.append(mirror(cornerB))
    m.append(rr(GX0 + 5, GY0 + 5, GX1 - GX0 - 10, GY1 - GY0 - 10, 12, 'fill="none" stroke="#7a5c3c" stroke-width="1.2" stroke-dasharray="6 5" opacity=".7"'))
    mid = ''.join(m)

    # Belt-cover caps: brass bands.
    top = mirror('<rect x="2" y="406" width="72" height="6" rx="3" fill="url(#brass)"></rect><rect x="2" y="446" width="72" height="3" rx="1.5" fill="#8c6a32"></rect>')

    an = []
    # Pendant glows breathing softly (one sprite holds all five).
    glows = ''
    xs = [65, 195, 585, 715]
    for x in xs:
        glows += f'<ellipse cx="{x}" cy="60" rx="58" ry="46" fill="url(#glowW)"></ellipse><ellipse cx="{x}" cy="104" rx="40" ry="16" fill="url(#glowS)" opacity=".6"></ellipse>'
    an.append(anim('vip-pendants', 780, 140, 390, 1380, glows, dict(alpha=dict(start=.78, to=1), duration=2600, yoyo=True, repeat=-1, ease='Sine.inOut')))
    # Beacons on both tails.
    bea = light(12, 12, 12, '#FF5A4A', 'glowS', 2.4)
    for x in (18, 762):
        an.append(anim(f'vip-beacon-{x}', 24, 24, x, 1346, bea, dict(alpha=dict(start=.08, to=1), duration=160, yoyo=True, hold=80, repeat=-1, repeatDelay=1500, delay=0 if x < 100 else 700)))
    # A taxiing aircraft's lights crossing behind the bar, slowly.
    tl = light(16, 8, 10, '#FFFFFF', 'glowB', 1.8) + '<circle cx="4" cy="8" r="1.6" fill="#7CFF9A"></circle><circle cx="28" cy="8" r="1.6" fill="#FF6A5A"></circle>'
    an.append(anim('vip-taxi', 32, 16, -20, 1444, tl, dict(x=dict(start=-20, to=800), duration=16000, repeat=-1, repeatDelay=3000)))
    return dict(palette=pal, defs=d, ground=G, upper=U, walls=Wl, band=BD, pool=pool, dock=dock, frame=mid, top=top, anims=an)


# ======================================================================= shared pieces
def stars(rnd, n, y0, y1, op=.7):
    return ''.join(f'<circle cx="{f(rnd.uniform(0, 780))}" cy="{f(rnd.uniform(y0, y1))}" r="{f(rnd.uniform(.6, 1.5))}" fill="#fff" opacity="{f(rnd.uniform(.25, op))}"></circle>' for _ in range(n))


def inner_clip(id_):
    return f'<clipPath id="{id_}"><rect x="64" y="198" width="652" height="236" rx="8"></rect></clipPath>'


def water_tile(c1, c2, w=260, h=60, seed=3):
    rnd = random.Random(seed)
    s = f'<rect width="{w}" height="{h}" fill="none"></rect>'
    for _ in range(14):
        x = rnd.uniform(0, w); y = rnd.uniform(0, h); L = rnd.uniform(10, 40)
        s += f'<rect x="{f(x)}" y="{f(y)}" width="{f(L)}" height="1.4" rx=".7" fill="{rnd.choice([c1, c2])}" opacity="{f(rnd.uniform(.08, .26))}"></rect>'
        if x + L > w:
            s += f'<rect x="{f(x - w)}" y="{f(y)}" width="{f(L)}" height="1.4" rx=".7" fill="{c1}" opacity=".25"></rect>'
    return s


# ======================================================================= İSTANBUL
def _cable():
    pts = []
    def q(p0, p1, p2, n):
        for i in range(n + 1):
            t = i / n
            pts.append(((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]))
    q((-40, 1380), (115, 1446), (230, 1352), 14)
    q((230, 1352), (390, 1470), (550, 1352), 24)
    q((550, 1352), (665, 1446), (820, 1380), 14)
    return [(x, y) for x, y in pts if -5 < x < 785]


IST_CABLE = _cable()

def ist():
    pal = dict(ground='0b2233', beltEdge='061521', belt='1c3a50', beltIn='163246', slat='274a63', hood='061521',
               bay='f2c14e', bayLocked='3f6280', road='081b29', roadLine='6f93b0', garage='0d2b3f', cell='103247',
               cellEdge='214b66', accent='3fa7b8')
    rnd = random.Random(11)
    d = ('<pattern id="iz" width="44" height="44" patternUnits="userSpaceOnUse">'
         '<path d="M22 4 L27 17 L40 22 L27 27 L22 40 L17 27 L4 22 L17 17 Z" fill="none" stroke="#5FD0C8" stroke-width="1"></path>'
         '<circle cx="22" cy="22" r="3" fill="none" stroke="#F2C14E" stroke-width=".8"></circle>'
         '<path d="M0 0 L6 0 L0 6 Z M44 0 L38 0 L44 6 Z M0 44 L6 44 L0 38 Z M44 44 L38 44 L44 38 Z" fill="#5FD0C8"></path></pattern>'
         + inner_clip('innerI') +
         '<linearGradient id="skyI" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06121f"></stop><stop offset=".65" stop-color="#14284a"></stop><stop offset="1" stop-color="#3a3560"></stop></linearGradient>'
         '<linearGradient id="seaI" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2338"></stop><stop offset="1" stop-color="#061522"></stop></linearGradient>'
         '<radialGradient id="moonG"><stop offset="0" stop-color="#FFF4D6" stop-opacity=".5"></stop><stop offset="1" stop-color="#FFF4D6" stop-opacity="0"></stop></radialGradient>'
         '<linearGradient id="reflG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE7A8" stop-opacity=".45"></stop><stop offset="1" stop-color="#FFE7A8" stop-opacity="0"></stop></linearGradient>'
         '<linearGradient id="towerG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFD59A" stop-opacity=".35"></stop><stop offset="1" stop-color="#FFD59A" stop-opacity="0"></stop></linearGradient>'
         '<radialGradient id="poolT" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#7FE3DA" stop-opacity=".18"></stop><stop offset="1" stop-color="#7FE3DA" stop-opacity="0"></stop></radialGradient>')
    G, U, Wl, BD = [], [], [], []
    b = U
    b.append('<g clip-path="url(#innerI)"><rect x="64" y="198" width="652" height="236" fill="url(#iz)" opacity=".09"></rect></g>')
    pool = '<ellipse cx="0" cy="214" rx="90" ry="190" fill="url(#poolT)"></ellipse>'
    Wl.append(mirror('<rect x="0" y="520" width="58" height="772" fill="url(#iz)" opacity=".06"></rect>'))
    # Bridge-light necklaces on both road verges.
    for y in (441, 509):
        pts = [(k * 39 + 19.5, y + 3 * math.sin(k * math.pi / 2)) for k in range(20)]
        b.append('<path d="M' + ' L'.join(f'{f(x)} {f(yy)}' for x, yy in pts) + '" fill="none" stroke="#F2C14E" stroke-width=".8" opacity=".25"></path>')
        for k, (x, yy) in enumerate(pts):
            b.append(light(x, yy, 9, '#FFE7A8' if k % 2 else '#9FF0E6', 'glowS', 1.6, .9))
    # Bottom band: night over the Bosphorus.
    band = [f'<rect x="0" y="{BAND0}" width="780" height="{BAND1 - BAND0}" fill="url(#skyI)"></rect>', stars(rnd, 40, 1300, 1400)]
    band.append('<circle cx="660" cy="1336" r="40" fill="url(#moonG)"></circle><path d="M652 1322 a14 14 0 1 0 14 22 a11 11 0 1 1 -14 -22 Z" fill="#FFF1CC"></path>')
    # Asian shore: soft hills, scattered lights.
    band.append('<path d="M0 1448 Q120 1424 240 1440 T480 1436 T780 1430 L780 1470 L0 1470 Z" fill="#132845"></path>')
    for _ in range(50):
        band.append(f'<circle cx="{f(rnd.uniform(0, 780))}" cy="{f(rnd.uniform(1438, 1466))}" r="1" fill="#FFD59A" opacity="{f(rnd.uniform(.3, .8))}"></circle>')
    # The bridge: towers at 170 / 610, main cable, deck; lights along cable and deck.
    deck = 1452
    band.append(f'<rect x="0" y="{deck}" width="780" height="5" fill="#0a1626"></rect>')
    for tx in (230, 550):
        band.append(f'<path d="M{tx - 7} {deck + 5} L{tx - 5} 1350 L{tx + 5} 1350 L{tx + 7} {deck + 5} Z" fill="#1b3150"></path>'
                    f'<path d="M{tx - 7} {deck + 5} L{tx - 5} 1350 L{tx + 5} 1350 L{tx + 7} {deck + 5} Z" fill="url(#towerG)"></path>'
                    f'<rect x="{tx - 8}" y="1384" width="16" height="4" fill="#1b3150"></rect><rect x="{tx - 8}" y="1418" width="16" height="4" fill="#1b3150"></rect>' + light(tx, 1349, 8, '#FF6A5A', 'glowS', 1.6))
    cab = 'M-40 1380 Q115 1446 230 1352 Q390 1470 550 1352 Q665 1446 820 1380'
    band.append(f'<path d="{cab}" fill="none" stroke="#2a4468" stroke-width="2"></path>')
    for (x, y) in IST_CABLE:
        band.append(light(x, y, 5, '#FFE7A8', 'glowS', 1, .9))
    for k in range(1, 16):
        x = 230 + k * 20
        t = (x - 230) / 320
        y = (1 - t) ** 2 * 1352 + 2 * (1 - t) * t * 1470 + t * t * 1352
        band.append(f'<line x1="{f(x)}" y1="{f(y)}" x2="{f(x)}" y2="{deck}" stroke="#2a4468" stroke-width=".7" opacity=".8"></line>')
    for k in range(40):
        band.append(light(10 + k * 19.5, deck + 1, 6, '#FFE7A8', 'glowS', 1.1, .85))
    # Historic peninsula (left): a floodlit mosque; Galata Tower; Maiden's Tower (right).
    band.append('<ellipse cx="100" cy="1420" rx="120" ry="70" fill="url(#glowS)" opacity=".7"></ellipse>')
    ms = '#2b2a3f'
    mosque = (f'<path d="M14 1470 L14 1440 L40 1440 Q44 1424 58 1420 Q62 1398 98 1386 Q134 1398 138 1420 Q152 1424 156 1440 L182 1440 L182 1470 Z" fill="{ms}"></path>'
              f'<path d="M58 1420 Q62 1398 98 1386 Q134 1398 138 1420" fill="none" stroke="#FFD59A" stroke-width="1.2" opacity=".6"></path>'
              f'<rect x="96.5" y="1374" width="3" height="12" fill="{ms}"></rect><circle cx="98" cy="1372" r="2" fill="#FFD59A"></circle>')
    for mx, mh in ((26, 1350), (48, 1362), (148, 1362), (170, 1350)):
        mosque += (f'<rect x="{mx - 2.5}" y="{mh}" width="5" height="{1440 - mh}" fill="{ms}"></rect>'
                   f'<path d="M{mx - 2.5} {mh} L{mx} {mh - 14} L{mx + 2.5} {mh} Z" fill="{ms}"></path>'
                   f'<rect x="{mx - 3.5}" y="{mh + 22}" width="7" height="2" fill="#FFD59A" opacity=".7"></rect>')
    for k in range(9):
        mosque += f'<rect x="{30 + k * 16}" y="1448" width="5" height="7" rx="2.5" fill="#FFD59A" opacity=".7"></rect>'
    band.append(mosque)
    band.append(f'<path d="M632 1470 L632 1404 L626 1404 L640 1370 L654 1404 L648 1404 L648 1470 Z" fill="{ms}"></path>'
                f'<rect x="634" y="1408" width="12" height="3" fill="#FFD59A" opacity=".8"></rect><circle cx="640" cy="1388" r="1.6" fill="#FFD59A"></circle>')
    band.append(f'<path d="M700 1470 L700 1446 L688 1446 L688 1440 L708 1440 L708 1414 L704 1414 L714 1394 L724 1414 L720 1414 L720 1440 L748 1440 L748 1470 Z" fill="{ms}"></path>'
                f'<circle cx="714" cy="1424" r="1.8" fill="#FFD59A"></circle><rect x="726" y="1448" width="14" height="3" fill="#FFD59A" opacity=".6"></rect>')
    # Sea and reflections.
    band.append(f'<rect x="0" y="1470" width="780" height="{BAND1 - 1470}" fill="url(#seaI)"></rect>')
    d_ = 'refl'
    for k in range(40):
        if k % 2:
            continue
        x = 10 + k * 19.5
        L = rnd.uniform(14, 40)
        band.append(f'<rect x="{f(x - 1.5)}" y="1472" width="3" height="{f(L)}" rx="1.5" fill="url(#reflG)"></rect>')
    band.append('<ellipse cx="98" cy="1490" rx="70" ry="10" fill="url(#glowS)" opacity=".5"></ellipse>')
    BD.append(''.join(band))

    # Docks: an İznik panel: cobalt and turquoise frame, rosettes, a tulip over the label.
    dk = []
    dkb = []
    for x0, x1 in DOCKS:
        dkb.append(len(dk))
        cx = (x0 + x1) / 2
        dk.append(rr(x0 + 9, DTOP + 6, x1 - x0 - 18, DBOT - DTOP - 22, 8, 'fill="none" stroke="#2F6FB5" stroke-width="2" opacity=".55"'))
        dk.append(rr(x0 + 14, DTOP + 11, x1 - x0 - 28, DBOT - DTOP - 32, 6, 'fill="none" stroke="#5FD0C8" stroke-width="1" opacity=".5"'))
        for (px, py) in ((x0 + 14, DTOP + 11), (x1 - 14, DTOP + 11)):
            dk.append(f'<circle cx="{px}" cy="{py}" r="5" fill="#0b2233" stroke="#F2C14E" stroke-width="1.2" opacity=".8"></circle>')
        tul = (f'<path d="M{cx} 384 C{cx} 372 {cx} 362 {cx} 352" stroke="#5FD0C8" stroke-width="2" fill="none"></path>'
               f'<path d="M{cx} 368 C{cx - 14} 364 {cx - 20} 356 {cx - 22} 346 C{cx - 12} 350 {cx - 4} 356 {cx} 366 Z" fill="#3FA7B8"></path>'
               f'<path d="M{cx} 368 C{cx + 14} 364 {cx + 20} 356 {cx + 22} 346 C{cx + 12} 350 {cx + 4} 356 {cx} 366 Z" fill="#3FA7B8"></path>'
               f'<path d="M{cx - 10} 352 C{cx - 12} 340 {cx - 8} 332 {cx - 6} 326 L{cx - 2} 336 L{cx} 324 L{cx + 2} 336 L{cx + 6} 326 C{cx + 8} 332 {cx + 12} 340 {cx + 10} 352 Q{cx} 356 {cx - 10} 352 Z" fill="#E5735C"></path>'
               f'<path d="M{cx - 4} 350 Q{cx} 338 {cx + 4} 350" fill="none" stroke="#F2C14E" stroke-width="1"></path>')
        dk.append(f'<g opacity=".7">{tul}</g>')
    dock = [''.join(dk[a:b]) for a, b in zip(dkb, dkb[1:] + [len(dk)])]

    m = [rr(GX0 - 7, GY0 - 7, GX1 - GX0 + 14, GY1 - GY0 + 14, 18, 'fill="none" stroke="#F2C14E" stroke-width="1.4" opacity=".7"'),
         rr(GX0 - 11, GY0 - 11, GX1 - GX0 + 22, GY1 - GY0 + 22, 21, 'fill="none" stroke="#3FA7B8" stroke-width="1" opacity=".45"')]
    star8 = lambda x, y: (f'<g transform="translate({x} {y})"><rect x="-6" y="-6" width="12" height="12" fill="#0b2233" stroke="#F2C14E" stroke-width="1.2"></rect>'
                          f'<rect x="-6" y="-6" width="12" height="12" transform="rotate(45)" fill="#0b2233" stroke="#F2C14E" stroke-width="1.2"></rect><circle r="2.4" fill="#5FD0C8"></circle></g>')
    m.append(mirror(star8(GX0 - 9, GY0 - 9) + star8(GX0 - 9, GY1 + 9)))
    mid = ''.join(m)
    top = mirror('<rect x="2" y="404" width="72" height="9" rx="3" fill="#2a8f9c"></rect>'
                 + ''.join(f'<path d="M{8 + k * 12} 408.5 l4 -3 l4 3 l-4 3 Z" fill="#F2C14E" opacity=".9"></path>' for k in range(6))
                 + '<rect x="2" y="404" width="72" height="1.4" fill="#F2C14E"></rect>')

    an = []
    # Hanging mosaic lamps in both margins: chains, coloured glass, breathing glow.
    def lamp(c1, c2):
        return (f'<ellipse cx="30" cy="62" rx="30" ry="40" fill="url(#glowS)"></ellipse>'
                f'<path d="M30 0 L30 34" stroke="#C9A25E" stroke-width="1"></path>'
                f'<path d="M22 34 L38 34 L44 52 Q30 80 16 52 Z" fill="{c1}"></path>'
                f'<path d="M22 34 L30 34 L30 74 Q22 66 16 52 Z" fill="{c2}" opacity=".85"></path>'
                f'<path d="M16 52 L44 52" stroke="#F2C14E" stroke-width="1"></path>'
                f'<circle cx="25" cy="44" r="2" fill="#fff" opacity=".7"></circle><circle cx="35" cy="60" r="2" fill="#FFE7A8" opacity=".8"></circle>'
                f'<path d="M28 74 L30 84 L32 74 Z" fill="#C9A25E"></path>')
    defsG = '<radialGradient id="glowS"><stop offset="0" stop-color="#FFD58A" stop-opacity=".55"></stop><stop offset="1" stop-color="#FFB347" stop-opacity="0"></stop></radialGradient>'
    for k, (x, y, c1, c2) in enumerate([(30, 640, '#2FA7A0', '#E5735C'), (30, 940, '#E0A03A', '#2F6FB5'),
                                        (750, 640, '#2FA7A0', '#E5735C'), (750, 940, '#E0A03A', '#2F6FB5')]):
        an.append(anim(f'ist-lamp{k}', 60, 90, x, y, lamp(c1, c2), dict(alpha=dict(start=.8, to=1), duration=2200 + (k % 2) * 500, yoyo=True, repeat=-1, ease='Sine.inOut', delay=k * 300), defs=defsG))
    # Bridge necklace colour wash: a turquoise copy fades in and out over the gold lights.
    neck = ''.join(light(x, y - 1330, 7, '#C9B6FF' if i % 2 else '#9FF0E6', 'glowB', 1.3, 1) for i, (x, y) in enumerate(IST_CABLE))
    an.append(anim('ist-neck', 780, 140, 390, 1400, neck, dict(alpha=dict(start=0, to=.9), duration=4000, yoyo=True, repeat=-1, ease='Sine.inOut', hold=1500)))
    # Sea shimmer (tiling streaks that drift) and a ferry crossing.
    an.append(anim('ist-sea', 260, 60, 0, 1482, water_tile('#FFE7A8', '#9FF0E6'), dict(tilePositionX=dict(start=0, to=-260), duration=9000, repeat=-1), kind='tile', extra=dict(tw=780, th=60)))
    ferry = ('<path d="M2 18 L66 18 L60 26 L8 26 Z" fill="#E9E4D6"></path><rect x="14" y="10" width="40" height="8" fill="#F4F1EA"></rect>'
             '<rect x="26" y="3" width="6" height="7" fill="#C9473A"></rect>'
             + ''.join(f'<rect x="{17 + k * 6}" y="12" width="3" height="3" fill="#FFD59A"></rect>' for k in range(6))
             + '<rect x="6" y="27" width="56" height="2" fill="#FFE7A8" opacity=".3"></rect>')
    an.append(anim('ist-ferry', 68, 30, -60, 1486, ferry, dict(x=dict(start=-60, to=840), duration=38000, repeat=-1, repeatDelay=4000)))
    return dict(palette=pal, defs=d, ground=G, upper=U, walls=Wl, band=BD, pool=pool, dock=dock, frame=mid, top=top, anims=an)


# ======================================================================= PARIS
def paris():
    pal = dict(ground='1f2238', beltEdge='121424', belt='363a54', beltIn='2c2f47', slat='454a66', hood='121424',
               bay='f3d9a4', bayLocked='5f6480', road='171a2b', roadLine='9a917c', garage='262a42', cell='2b2f4a',
               cellEdge='42476a', accent='3b6b55')
    rnd = random.Random(21)
    d = ('<pattern id="pave" width="36" height="20" patternUnits="userSpaceOnUse">'
         '<path d="M0 20 Q18 4 36 20" fill="none" stroke="#c9c2ad" stroke-width="1"></path><path d="M-18 10 Q0 -6 18 10 M18 10 Q36 -6 54 10" fill="none" stroke="#c9c2ad" stroke-width="1"></path></pattern>'
         + inner_clip('innerP') +
         '<linearGradient id="skyP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0f22"></stop><stop offset=".7" stop-color="#1f2346"></stop><stop offset="1" stop-color="#3b3358"></stop></linearGradient>'
         '<linearGradient id="seine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151a33"></stop><stop offset="1" stop-color="#0a0c1a"></stop></linearGradient>'
         '<linearGradient id="eif" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A0"></stop><stop offset="1" stop-color="#D89B3C"></stop></linearGradient>'
         '<linearGradient id="stone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a3a4c"></stop><stop offset="1" stop-color="#2c2c3c"></stop></linearGradient>'
         '<radialGradient id="poolP" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#FFD48A" stop-opacity=".3"></stop><stop offset="1" stop-color="#FFD48A" stop-opacity="0"></stop></radialGradient>')
    G, U, Wl, BD = [], [], [], []
    b = U
    b.append('<g clip-path="url(#innerP)"><rect x="64" y="198" width="652" height="236" fill="url(#pave)" opacity=".07"></rect></g>')
    pool = '<ellipse cx="0" cy="214" rx="90" ry="200" fill="url(#poolP)"></ellipse>'
    # Haussmann facades in both margins: stone, tall lit windows, wrought-iron balconies.
    fac = ['<rect x="0" y="520" width="58" height="772" fill="url(#stone)"></rect>']
    for k, y in enumerate(range(560, 1270, 120)):
        lit = k % 3 != 1
        fac.append(rr(14, y, 30, 64, 2, f'fill="{"#FFCF86" if lit else "#1a1c2c"}" opacity="{".85" if lit else "1"}"'))
        if lit:
            fac.append(f'<rect x="14" y="{y}" width="30" height="64" fill="url(#glowS)" opacity=".6"></rect>')
        fac.append(f'<rect x="28.5" y="{y}" width="1.2" height="64" fill="#3a3a4c"></rect><rect x="14" y="{y + 26}" width="30" height="1.2" fill="#3a3a4c"></rect>')
        fac.append(f'<rect x="8" y="{y + 50}" width="42" height="2" fill="#0f1020"></rect>'
                   + ''.join(f'<path d="M{10 + j * 6} {y + 64} L{10 + j * 6} {y + 52} M{10 + j * 6} {y + 58} q3 -4 6 0" fill="none" stroke="#0f1020" stroke-width="1.2"></path>' for j in range(7))
                   + f'<rect x="8" y="{y + 64}" width="42" height="3" fill="#0f1020"></rect>')
        fac.append(f'<rect x="4" y="{y - 14}" width="50" height="4" fill="#4a4a5e"></rect>')
    Wl.append(mirror(''.join(fac)))
    # Café awning above the garage, with a string of warm bulbs.
    aw = ['<rect x="58" y="500" width="664" height="20" fill="#2F6A50"></rect>']
    for k in range(0, 664, 32):
        aw.append(f'<rect x="{58 + k}" y="500" width="16" height="20" fill="#EFE3C8"></rect>')
    sc = ''.join(f'<path d="M{58 + k} 520 q8 12 16 0" fill="{"#EFE3C8" if (k // 16) % 2 else "#2F6A50"}"></path>' for k in range(0, 664, 16))
    aw.append(sc)
    aw.append('<rect x="58" y="500" width="664" height="20" fill="url(#awnShade)"></rect>')
    aw.append('<rect x="58" y="498" width="664" height="3" fill="#0f1020"></rect>')
    b.append(''.join(aw))
    d += '<linearGradient id="awnShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"></stop><stop offset="1" stop-color="#000" stop-opacity="0"></stop></linearGradient>'
    # Bottom band: rooftops, the Eiffel Tower in gold, the Seine and its lamp posts.
    band = [f'<rect x="0" y="{BAND0}" width="780" height="{BAND1 - BAND0}" fill="url(#skyP)"></rect>', stars(rnd, 30, 1300, 1380, .5)]
    roof = []
    x = -10
    while x < 300:
        w = rnd.choice([54, 62, 70]); h = rnd.uniform(56, 84)
        yt = 1480 - h
        roof.append(f'<path d="M{f(x)} 1480 L{f(x)} {f(yt + 18)} L{f(x + 10)} {f(yt)} L{f(x + w - 10)} {f(yt)} L{f(x + w)} {f(yt + 18)} L{f(x + w)} 1480 Z" fill="#141730"></path>')
        roof.append(f'<path d="M{f(x)} {f(yt + 18)} L{f(x + 10)} {f(yt)} L{f(x + w - 10)} {f(yt)} L{f(x + w)} {f(yt + 18)}" fill="none" stroke="#5a5f80" stroke-width="1" opacity=".6"></path>')
        for j in range(2):
            roof.append(f'<rect x="{f(x + 14 + j * (w - 36))}" y="{f(yt - 10)}" width="7" height="12" fill="#141730"></rect>')
        for j in range(3):
            if rnd.random() < .7:
                roof.append(f'<rect x="{f(x + 10 + j * (w - 24) / 2)}" y="{f(yt + 26)}" width="6" height="12" fill="#FFCF86" opacity=".85"></rect>')
        for j in range(3):
            if rnd.random() < .6:
                roof.append(f'<rect x="{f(x + 10 + j * (w - 24) / 2)}" y="{f(yt + 48)}" width="6" height="12" fill="#FFCF86" opacity=".7"></rect>')
        x += w + 2
    band.append(mirror(''.join(roof)))
    # Tower.
    tx, tb, tt = 390, 1480, 1306
    tw = []
    tw.append(f'<ellipse cx="{tx}" cy="1400" rx="120" ry="110" fill="url(#glowS)" opacity=".55"></ellipse>')
    gold = 'url(#eif)'
    # Legs with the great arch between them, first and second platforms, the slim top.
    tw.append(f'<path d="M{tx - 64} {tb} Q{tx - 44} 1452 {tx - 30} 1440 L{tx + 30} 1440 Q{tx + 44} 1452 {tx + 64} {tb} L{tx + 46} {tb} Q{tx + 30} 1458 {tx} 1456 Q{tx - 30} 1458 {tx - 46} {tb} Z" fill="{gold}"></path>')
    tw.append(f'<rect x="{tx - 38}" y="1434" width="76" height="7" fill="#C8862E"></rect>')
    tw.append(f'<path d="M{tx - 30} 1434 Q{tx - 20} 1410 {tx - 16} 1398 L{tx + 16} 1398 Q{tx + 20} 1410 {tx + 30} 1434 L{tx + 18} 1434 Q{tx} 1416 {tx - 18} 1434 Z" fill="{gold}"></path>')
    tw.append(f'<rect x="{tx - 20}" y="1393" width="40" height="5" fill="#C8862E"></rect>')
    tw.append(f'<path d="M{tx - 15} 1393 Q{tx - 7} 1360 {tx - 4} {tt + 24} L{tx + 4} {tt + 24} Q{tx + 7} 1360 {tx + 15} 1393 Z" fill="{gold}"></path>')
    tw.append(f'<rect x="{tx - 6}" y="{tt + 20}" width="12" height="5" fill="#C8862E"></rect>')
    for k in range(9):
        yy = 1390 - k * 7
        w_ = 14 - k * 1.1
        tw.append(f'<path d="M{f(tx - w_)} {yy} L{f(tx + w_)} {yy - 6} M{f(tx + w_)} {yy} L{f(tx - w_)} {yy - 6}" stroke="#8a5a1e" stroke-width=".6" opacity=".55"></path>')
    for k in range(5):
        yy = 1430 - k * 7
        w_ = 26 - k * 2
        tw.append(f'<path d="M{f(tx - w_)} {yy} L{f(tx + w_)} {yy - 6} M{f(tx + w_)} {yy} L{f(tx - w_)} {yy - 6}" stroke="#8a5a1e" stroke-width=".6" opacity=".45"></path>')
    tw.append(f'<rect x="{tx - 1}" y="{tt}" width="2" height="22" fill="#FFE3A0"></rect>')
    band.append(''.join(tw))
    # Embankment and Seine.
    band.append('<rect x="0" y="1480" width="780" height="8" fill="#2a2c44"></rect>')
    band.append(f'<rect x="0" y="1488" width="780" height="{BAND1 - 1488}" fill="url(#seine)"></rect>')
    band.append(f'<rect x="{tx - 8}" y="1490" width="16" height="50" fill="#FFD48A" opacity=".12"></rect>')
    post = ('<rect x="58" y="1448" width="3" height="34" fill="#0f1020"></rect><path d="M52 1448 L66 1448 L63 1440 L55 1440 Z" fill="#0f1020"></path>'
            + light(59.5, 1444, 16, '#FFE6B0', 'glowW', 2.2) + '<rect x="56" y="1494" width="7" height="30" fill="#FFD48A" opacity=".14"></rect>')
    band.append(mirror(post + post.replace('58', '178').replace('52 ', '172 ').replace('66 ', '186 ').replace('63 ', '183 ').replace('55 ', '175 ').replace('59.5', '179.5').replace('56', '176')))
    BD.append(''.join(band))

    dk = []
    dkb = []
    for x0, x1 in DOCKS:
        dkb.append(len(dk))
        cx = (x0 + x1) / 2
        dk.append(f'<g opacity=".55" fill="none" stroke="#F3D9A4" stroke-width="1.4">'
                  f'<path d="M{cx} 388 C{cx} 372 {cx - 8} 362 {cx - 20} 362 C{cx - 32} 362 {cx - 34} 374 {cx - 26} 378 C{cx - 20} 380 {cx - 16} 374 {cx - 20} 370"></path>'
                  f'<path d="M{cx} 388 C{cx} 372 {cx + 8} 362 {cx + 20} 362 C{cx + 32} 362 {cx + 34} 374 {cx + 26} 378 C{cx + 20} 380 {cx + 16} 374 {cx + 20} 370"></path>'
                  f'<path d="M{cx} 388 L{cx} 346"></path><circle cx="{cx}" cy="342" r="4"></circle></g>')
        dk.append(rr(x0 + 9, DTOP + 6, x1 - x0 - 18, DBOT - DTOP - 22, 8, 'fill="none" stroke="#F3D9A4" stroke-width="1" opacity=".35"'))
    dock = [''.join(dk[a:b]) for a, b in zip(dkb, dkb[1:] + [len(dk)])]
    m = [rr(GX0 - 7, GY0 - 7, GX1 - GX0 + 14, GY1 - GY0 + 14, 18, 'fill="none" stroke="#F3D9A4" stroke-width="1.2" opacity=".45"')]
    mid = ''.join(m)
    top = mirror('<rect x="2" y="404" width="72" height="8" rx="3" fill="#2F6A50"></rect>' + ''.join(f'<rect x="{2 + k * 12}" y="404" width="6" height="8" fill="#EFE3C8"></rect>' for k in range(6)))

    an = []
    # Searchlight from the top of the tower, sweeping slowly (additive, low alpha).
    beam = ('<defs><linearGradient id="bm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF4D6" stop-opacity=".45"></stop><stop offset="1" stop-color="#FFF4D6" stop-opacity="0"></stop></linearGradient></defs>'
            '<path d="M0 10 L420 0 L420 20 Z" fill="url(#bm)"></path>')
    an.append(anim('par-beam', 420, 20, 390, 1308, beam, dict(angle=dict(start=-170, to=-10), duration=9000, yoyo=True, repeat=-1, ease='Sine.inOut'), extra=dict(origin=[0, .5])))
    # Hourly sparkle: glitter over the tower for two seconds every ten.
    rs = random.Random(5)
    gl = ''.join(f'<circle cx="{f(60 + rs.gauss(0, 1) * (8 + (1 - yy / 180) * 30))}" cy="{f(yy)}" r="{f(rs.uniform(.8, 1.8))}" fill="#fff"></circle>'
                 for yy in [rs.uniform(10, 176) for _ in range(70)])
    an.append(anim('par-sparkle', 120, 180, 390, 1394, gl, dict(alpha=dict(start=0, to=1), duration=180, yoyo=True, repeat=10, repeatDelay=60, loopDelay=8000, loop=-1)))
    an.append(anim('par-seine', 260, 60, 0, 1492, water_tile('#FFD48A', '#9aa4d8', seed=8), dict(tilePositionX=dict(start=0, to=-260), duration=11000, repeat=-1), kind='tile', extra=dict(tw=780, th=56)))
    return dict(palette=pal, defs=d, ground=G, upper=U, walls=Wl, band=BD, pool=pool, dock=dock, frame=mid, top=top, anims=an)


# ======================================================================= AMSTERDAM
AMS_BAY = os.environ.get('AMS_BAY', 'f4e6c8')


def ams():
    pal = dict(ground='0f2a27', beltEdge='071a18', belt='22443f', beltIn='1b3a36', slat='2c544d', hood='071a18',
               bay=AMS_BAY, bayLocked='44665f', road='0b221f', roadLine='79a39b', garage='12322e', cell='153934',
               cellEdge='29524b', accent='9a5436')
    rnd = random.Random(31)
    d = ('<pattern id="brick" width="24" height="12" patternUnits="userSpaceOnUse">'
         '<rect width="24" height="12" fill="#5a2c20"></rect><rect x="0" y="0" width="24" height="1" fill="#2a140e"></rect>'
         '<rect x="0" y="6" width="24" height="1" fill="#2a140e"></rect><rect x="11" y="0" width="1" height="6" fill="#2a140e"></rect>'
         '<rect x="23" y="6" width="1" height="6" fill="#2a140e"></rect></pattern>'
         '<pattern id="klinker" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
         '<rect width="20" height="20" fill="none"></rect><rect x="0" y="0" width="10" height="20" fill="#c97a5a" opacity=".5"></rect>'
         '<rect x="0" y="0" width="20" height="1" fill="#000" opacity=".5"></rect></pattern>'
         + inner_clip('innerA') +
         '<linearGradient id="skyA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071816"></stop><stop offset="1" stop-color="#173a46"></stop></linearGradient>'
         '<linearGradient id="canal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10302f"></stop><stop offset="1" stop-color="#061614"></stop></linearGradient>'
         '<linearGradient id="reflA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC877" stop-opacity=".4"></stop><stop offset="1" stop-color="#FFC877" stop-opacity="0"></stop></linearGradient>'
         '<radialGradient id="poolA" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#FFC877" stop-opacity=".22"></stop><stop offset="1" stop-color="#FFC877" stop-opacity="0"></stop></radialGradient>')
    G, U, Wl, BD = [], [], [], []
    b = U
    b.append('<g clip-path="url(#innerA)"><rect x="64" y="198" width="652" height="236" fill="url(#klinker)" opacity=".18"></rect></g>')
    pool = '<ellipse cx="0" cy="214" rx="90" ry="200" fill="url(#poolA)"></ellipse>'
    # Amsterdammertjes along the upper verge, a red bike lane on the lower one.
    for k in range(10):
        x = 39 + k * 78
        b.append(f'<rect x="{x - 4}" y="430" width="8" height="18" rx="2" fill="#6b1d16"></rect><rect x="{x - 4}" y="430" width="8" height="3" rx="1.5" fill="#8a2a20"></rect>'
                 + ''.join(f'<path d="M{x - 2} {436 + j * 4} l4 3 m0 -3 l-4 3" stroke="#F4E6C8" stroke-width="1"></path>' for j in range(3)))
    b.append('<rect x="0" y="500" width="780" height="22" fill="#7a2a22" opacity=".75"></rect>')
    b.append('<rect x="0" y="499" width="780" height="1.5" fill="#F4E6C8" opacity=".6"></rect><rect x="0" y="522" width="780" height="1.5" fill="#F4E6C8" opacity=".6"></rect>')
    bike = lambda x, y, c='#F4E6C8', o=.7: (f'<g opacity="{o}" fill="none" stroke="{c}" stroke-width="1.4"><circle cx="{x - 9}" cy="{y}" r="5"></circle><circle cx="{x + 9}" cy="{y}" r="5"></circle>'
                                           f'<path d="M{x - 9} {y} L{x - 2} {y - 8} L{x + 6} {y - 8} L{x + 9} {y} M{x - 2} {y - 8} L{x} {y} L{x - 9} {y} M{x + 6} {y - 8} L{x + 5} {y - 12} M{x - 3} {y - 11} L{x} {y - 11}"></path></g>')
    for k in range(5):
        b.append(bike(78 + k * 156, 513))
    # Margins: brick with tall lit windows (white frames), symmetric.
    wall = ['<rect x="0" y="524" width="58" height="768" fill="url(#brick)" opacity=".55"></rect>']
    for k, y in enumerate(range(560, 1270, 112)):
        lit = k % 3 != 2
        lit = k % 3 == 0
        wall.append(rr(14, y, 30, 60, 2, f'fill="{"#FFC877" if lit else "#12201e"}" opacity="{".85" if lit else "1"}"'))
        if lit:
            wall.append(f'<rect x="6" y="{y - 8}" width="46" height="76" fill="url(#glowS)" opacity=".5"></rect>')
        wall.append(f'<path d="M14 {y} h30 v60 h-30 Z M29 {y} v60 M14 {y + 30} h30" fill="none" stroke="#E9DCC0" stroke-width="1.6" opacity="{".85" if lit else ".35"}"></path>')
    Wl.append(mirror(''.join(wall)))
    # Bottom band: canal houses with their gables, a lit arched bridge, the canal.
    band = [f'<rect x="0" y="{BAND0}" width="780" height="{BAND1 - BAND0}" fill="url(#skyA)"></rect>', stars(rnd, 20, 1300, 1360, .5)]
    cols = ['#24180f', '#3a2418', '#13292a', '#2e1e19', '#1d2a33', '#3b2a1e']
    gables = ['step', 'neck', 'bell', 'spout', 'step', 'neck']
    def house(x, w, h, kind, col, i):
        y0 = 1470 - h
        out = f'<rect x="{x}" y="{y0}" width="{w}" height="{h}" fill="{col}"></rect>'
        cx = x + w / 2
        if kind == 'step':
            for j in range(3):
                out += f'<rect x="{f(x + j * w / 6)}" y="{f(y0 - (j + 1) * 9)}" width="{f(w - j * w / 3)}" height="9.5" fill="{col}"></rect>'
            top = y0 - 27
        elif kind == 'neck':
            out += f'<path d="M{x} {y0} Q{x + 4} {y0 - 10} {f(cx - 9)} {y0 - 12} L{f(cx - 9)} {y0 - 30} L{f(cx + 9)} {y0 - 30} L{f(cx + 9)} {y0 - 12} Q{x + w - 4} {y0 - 10} {x + w} {y0} Z" fill="{col}"></path>'
            out += f'<path d="M{f(cx - 11)} {y0 - 30} Q{cx} {y0 - 40} {f(cx + 11)} {y0 - 30} Z" fill="{col}"></path>'
            top = y0 - 38
        elif kind == 'bell':
            out += f'<path d="M{x} {y0} C{x} {y0 - 14} {f(cx - 14)} {y0 - 18} {f(cx - 10)} {y0 - 32} Q{cx} {y0 - 40} {f(cx + 10)} {y0 - 32} C{f(cx + 14)} {y0 - 18} {x + w} {y0 - 14} {x + w} {y0} Z" fill="{col}"></path>'
            top = y0 - 38
        else:
            out += f'<path d="M{x} {y0} L{cx} {y0 - 26} L{x + w} {y0} Z" fill="{col}"></path>'
            top = y0 - 26
        out += f'<path d="M{f(cx)} {f(top + 6)} l0 -6" stroke="#F4E6C8" stroke-width="1.2"></path>'
        out += f'<rect x="{f(cx - 1)}" y="{f(top + 10)}" width="2" height="8" fill="#F4E6C8" opacity=".8"></rect>'
        rows = int((h - 12) / 22)
        for r in range(rows):
            for c in range(2 if w < 52 else 3):
                n = 2 if w < 52 else 3
                wx = x + (c + .5) * w / n - 5
                wy = y0 + 8 + r * 22
                lit = rnd.random() < .34
                out += f'<rect x="{f(wx)}" y="{f(wy)}" width="9" height="13" fill="{"#FFC877" if lit else "#0d1716"}" opacity="{".92" if lit else "1"}"></rect>'
                out += f'<rect x="{f(wx - 1)}" y="{f(wy - 1)}" width="11" height="15" fill="none" stroke="#E9DCC0" stroke-width=".8" opacity="{".7" if lit else ".22"}"></rect>'
                if lit:
                    out += f'<rect x="{f(wx - 4)}" y="{f(wy - 3)}" width="17" height="19" fill="url(#glowS)" opacity=".45"></rect>'
        return out
    hs = ''
    x = -6
    i = 0
    while x < 270:
        w = rnd.choice([44, 50, 56, 62])
        h = rnd.choice([96, 112, 128, 144, 156])
        hs += house(x, w, h, gables[i % 6], cols[i % 6], i)
        x += w + 1
        i += 1
    band.append(mirror(hs))
    band.append(f'<rect x="0" y="1470" width="780" height="{BAND1 - 1470}" fill="url(#canal)"></rect>')
    band.append('<rect x="0" y="1470" width="780" height="3" fill="#2a1a12"></rect>')
    # The bridge: a brick arch over the canal, outlined in warm bulbs (as Amsterdam's bridges are at night).
    band.append('<path d="M262 1466 L262 1520 L300 1520 Q390 1404 480 1520 L518 1520 L518 1466 Z" fill="#3a2016"></path>')
    band.append('<path d="M300 1520 Q390 1404 480 1520" fill="none" stroke="#5a3424" stroke-width="5"></path>')
    band.append('<rect x="254" y="1452" width="272" height="20" fill="#3a2016"></rect><rect x="254" y="1450" width="272" height="3" fill="#6b3a26"></rect>')
    for k in range(13):
        band.append(f'<rect x="{262 + k * 21}" y="1432" width="2.4" height="20" fill="#1a0f0a"></rect>')
    band.append('<rect x="258" y="1430" width="264" height="3" fill="#1a0f0a"></rect>')
    for k in range(23):
        t = k / 22
        xx = 300 + 180 * t
        yy = (1 - t) ** 2 * 1520 + 2 * (1 - t) * t * 1404 + t * t * 1520
        band.append(light(xx, yy, 8, '#FFE6B0', 'glowS', 1.6, 1))
    for k in range(15):
        band.append(light(258 + k * 19, 1452, 7, '#FFE6B0', 'glowS', 1.3, .95))
    band.append(bike(330, 1440, '#F4E6C8', .9) + bike(452, 1440, '#F4E6C8', .9))
    for lx in (268, 512):
        band.append(f'<rect x="{lx - 1.5}" y="1404" width="3" height="28" fill="#1a0f0a"></rect>' + light(lx, 1402, 16, '#FFE6B0', 'glowW', 2.4))
    for k in range(26):
        xx = 10 + k * 30
        if 250 < xx < 530:
            continue
        band.append(f'<rect x="{xx}" y="1475" width="8" height="{f(rnd.uniform(12, 34))}" rx="3" fill="url(#reflA)"></rect>')
    band.append('<path d="M300 1520 Q390 1636 480 1520" fill="none" stroke="#FFE6B0" stroke-width="3" stroke-dasharray="2 7" opacity=".3"></path>')
    BD.append(''.join(band))

    dk = []
    dkb = []
    for i, (x0, x1) in enumerate(DOCKS):
        dkb.append(len(dk))
        cx = (x0 + x1) / 2
        dk.append(rr(x0 + 9, DTOP + 6, x1 - x0 - 18, DBOT - DTOP - 22, 8, 'fill="none" stroke="#F4E6C8" stroke-width="1" opacity=".3"'))
        tul = ['#E5533C', '#F4C430', '#F27CB4', '#FF8A1F'][i]
        dk.append(f'<g opacity=".75" transform="translate({cx} 370) scale(1.6) translate({-cx} -370)">{bike(cx, 374, "#F4E6C8", 1)}'
                  f'<rect x="{cx + 2}" y="356" width="14" height="8" fill="#8a5a2c"></rect>'
                  + ''.join(f'<path d="M{cx + 4 + j * 4} 356 q-1 -5 0 -7 q2 2 2 7 Z" fill="{tul}"></path>' for j in range(3)) + '</g>')
    dock = [''.join(dk[a:b]) for a, b in zip(dkb, dkb[1:] + [len(dk)])]
    mid = rr(GX0 - 7, GY0 - 7, GX1 - GX0 + 14, GY1 - GY0 + 14, 18, 'fill="none" stroke="#F4E6C8" stroke-width="1.2" opacity=".4"')
    top = mirror('<rect x="2" y="404" width="72" height="8" rx="3" fill="#7a2a22"></rect><rect x="2" y="404" width="72" height="1.4" fill="#F4E6C8"></rect>')
    an = []
    an.append(anim('ams-canal', 260, 60, 0, 1476, water_tile('#FFC877', '#79a39b', seed=12), dict(tilePositionX=dict(start=0, to=-260), duration=12000, repeat=-1), kind='tile', extra=dict(tw=780, th=74)))
    boat = ('<path d="M0 12 L92 12 L86 22 L8 22 Z" fill="#1e2b2a"></path><rect x="14" y="4" width="62" height="8" rx="3" fill="#2c3f3d"></rect>'
            + ''.join(f'<rect x="{18 + k * 10}" y="6" width="6" height="4" fill="#FFC877" opacity=".85"></rect>' for k in range(6))
            + '<rect x="6" y="23" width="80" height="2" fill="#FFC877" opacity=".25"></rect>')
    an.append(anim('ams-boat', 94, 26, 860, 1490, boat, dict(x=dict(start=860, to=-80), duration=30000, repeat=-1, repeatDelay=5000), depth=0))
    winG = ''.join(light(10 + k * 9, 8, 6, '#FFE6B0', 'glowS', 1.2, 1) for k in range(1))
    return dict(palette=pal, defs=d, ground=G, upper=U, walls=Wl, band=BD, pool=pool, dock=dock, frame=mid, top=top, anims=an)


# ======================================================================= KAPADOKYA
def kap():
    pal = dict(ground='2a2040', beltEdge='181026', belt='40355a', beltIn='362c4e', slat='4e426a', hood='181026',
               bay='ffc78a', bayLocked='685c80', road='1e1730', roadLine='9d8bb6', garage='30254a', cell='352850',
               cellEdge='4b3d6c', accent='e39b6b')
    rnd = random.Random(41)
    d = ('<pattern id="kil" width="40" height="40" patternUnits="userSpaceOnUse">'
         '<path d="M20 4 L36 20 L20 36 L4 20 Z" fill="none" stroke="#E39B6B" stroke-width="1"></path><path d="M20 12 L28 20 L20 28 L12 20 Z" fill="#E39B6B" opacity=".6"></path></pattern>'
         + inner_clip('innerK') +
         '<linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1838"></stop><stop offset=".45" stop-color="#4a3566"></stop><stop offset=".8" stop-color="#c9707a"></stop><stop offset="1" stop-color="#ffb37a"></stop></linearGradient>'
         '<radialGradient id="sun" cx=".5" cy="1" r=".7"><stop offset="0" stop-color="#FFE0A0" stop-opacity=".95"></stop><stop offset=".3" stop-color="#FFB37A" stop-opacity=".5"></stop><stop offset="1" stop-color="#FFB37A" stop-opacity="0"></stop></radialGradient>'
         '<linearGradient id="rock1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a86f78"></stop><stop offset="1" stop-color="#6a4560"></stop></linearGradient>'
         '<linearGradient id="rock2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4866"></stop><stop offset="1" stop-color="#3a2a4a"></stop></linearGradient>'
         '<linearGradient id="rock3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a4a"></stop><stop offset="1" stop-color="#1e1630"></stop></linearGradient>'
         '<radialGradient id="poolK" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#FFC78A" stop-opacity=".22"></stop><stop offset="1" stop-color="#FFC78A" stop-opacity="0"></stop></radialGradient>')
    G, U, Wl, BD = [], [], [], []
    b = U
    b.append('<g clip-path="url(#innerK)"><rect x="64" y="198" width="652" height="236" fill="url(#kil)" opacity=".08"></rect></g>')
    pool = '<ellipse cx="0" cy="214" rx="90" ry="200" fill="url(#poolK)"></ellipse>'
    def border(y):
        out = f'<rect x="0" y="{y - 6}" width="780" height="12" fill="#5a2a3a" opacity=".55"></rect>'
        for k in range(0, 780, 26):
            out += f'<path d="M{k} {y} l13 -6 l13 6 l-13 6 Z" fill="none" stroke="#E39B6B" stroke-width="1.2" opacity=".75"></path><circle cx="{k + 13}" cy="{y}" r="1.8" fill="#FFC78A"></circle>'
        return out
    b.append(border(442) + border(510))
    Wl.append(stars(rnd, 30, 520, 1290, .4))
    # Bottom band: dawn over the valley; three layers of fairy chimneys with lit cave windows.
    band = [f'<rect x="0" y="{BAND0}" width="780" height="{BAND1 - BAND0}" fill="url(#dawn)"></rect>',
            '<ellipse cx="390" cy="1470" rx="300" ry="120" fill="url(#sun)"></ellipse>', stars(rnd, 16, 1298, 1340, .5)]
    def chim(x, h, w, fill, cap='#2a1e36', windows=0, rim=.3):
        y0 = 1552 - h
        cone = (f'M{f(x - w / 2)} 1552 C{f(x - w * .42)} {f(y0 + h * .45)} {f(x - w * .2)} {f(y0 + w * .55)} {f(x - w * .14)} {f(y0 + w * .3)} '
                f'L{f(x + w * .14)} {f(y0 + w * .3)} C{f(x + w * .2)} {f(y0 + w * .55)} {f(x + w * .42)} {f(y0 + h * .45)} {f(x + w / 2)} 1552 Z')
        o = f'<path d="{cone}" fill="{fill}"></path>'
        o += (f'<path d="M{f(x + w * .14)} {f(y0 + w * .3)} C{f(x + w * .2)} {f(y0 + w * .55)} {f(x + w * .42)} {f(y0 + h * .45)} {f(x + w / 2)} 1552" '
              f'fill="none" stroke="#FFB37A" stroke-width="1.4" opacity="{rim}"></path>')
        for j in range(3):
            yy = y0 + w * .6 + j * h * .2
            o += f'<path d="M{f(x - w * .3)} {f(yy)} q{f(w * .3)} 4 {f(w * .6)} 0" fill="none" stroke="#000" stroke-width="1" opacity=".12"></path>'
        o += (f'<path d="M{f(x - w * .3)} {f(y0 + w * .34)} Q{f(x - w * .2)} {f(y0 - w * .02)} {x} {f(y0 - w * .04)} Q{f(x + w * .2)} {f(y0 - w * .02)} {f(x + w * .3)} {f(y0 + w * .34)} '
              f'Q{x} {f(y0 + w * .24)} {f(x - w * .3)} {f(y0 + w * .34)} Z" fill="{cap}"></path>')
        for j in range(windows):
            wy = y0 + w * .8 + j * 24
            o += f'<path d="M{f(x - 4)} {f(wy + 10)} L{f(x - 4)} {f(wy + 3)} Q{x} {f(wy - 2)} {f(x + 4)} {f(wy + 3)} L{f(x + 4)} {f(wy + 10)} Z" fill="#FFC27A" opacity=".9"></path>'
            o += f'<circle cx="{x}" cy="{f(wy + 6)}" r="9" fill="url(#glowS)" opacity=".5"></circle>'
        return o
    far = ''.join(chim(x, h, w, 'url(#rock1)', '#7a4e62', 0, .4) for x, h, w in [(40, 156, 44), (118, 176, 48), (196, 146, 40), (268, 168, 44), (340, 136, 36)])
    mid_ = ''.join(chim(x, h, w, 'url(#rock2)', '#3e2c4c', 1, .35) for x, h, w in [(22, 124, 56), (110, 142, 62), (194, 118, 52), (276, 108, 48)])
    near = ''.join(chim(x, h, w, 'url(#rock3)', '#2e2140', 2, .25) for x, h, w in [(54, 96, 70), (160, 108, 74)])
    band.append(f'<g opacity=".75">{mirror(far)}</g>')
    band.append(mirror(mid_))
    band.append(mirror(near))
    band.append('<path d="M0 1552 L0 1528 Q120 1512 260 1530 Q390 1544 520 1530 Q660 1512 780 1528 L780 1552 Z" fill="#1e1630"></path>')
    band.append('<ellipse cx="390" cy="1500" rx="340" ry="22" fill="#FFD9B0" opacity=".08"></ellipse>')
    BD.append(''.join(band))
    dk = []
    dkb = []
    for x0, x1 in DOCKS:
        dkb.append(len(dk))
        cx = (x0 + x1) / 2
        dk.append(rr(x0 + 9, DTOP + 6, x1 - x0 - 18, DBOT - DTOP - 22, 8, 'fill="none" stroke="#E39B6B" stroke-width="1.2" opacity=".45"'))
        for yy in range(236, 396, 16):
            dk.append(f'<path d="M{x0 + 15} {yy} l4 4 l-4 4 l-4 -4 Z M{x1 - 15} {yy} l4 4 l-4 4 l-4 -4 Z" fill="#E39B6B" opacity=".5"></path>')
        mot = (f'<path d="M{cx} 340 L{cx + 18} 358 L{cx} 376 L{cx - 18} 358 Z" fill="none" stroke="#FFC78A" stroke-width="1.6"></path>'
               f'<path d="M{cx} 348 L{cx + 10} 358 L{cx} 368 L{cx - 10} 358 Z" fill="#C9473A"></path>'
               f'<path d="M{cx - 18} 358 l-8 -8 m8 8 l-8 8 M{cx + 18} 358 l8 -8 m-8 8 l8 8 M{cx} 340 l0 -10 M{cx} 376 l0 8" stroke="#FFC78A" stroke-width="1.6" fill="none"></path>'
               f'<circle cx="{cx}" cy="358" r="2.4" fill="#FFC78A"></circle>')
        dk.append(f'<g opacity=".7">{mot}</g>')
    dock = [''.join(dk[a:b]) for a, b in zip(dkb, dkb[1:] + [len(dk)])]
    mid = rr(GX0 - 7, GY0 - 7, GX1 - GX0 + 14, GY1 - GY0 + 14, 18, 'fill="none" stroke="#E39B6B" stroke-width="1.2" opacity=".45"')
    top = mirror('<rect x="2" y="404" width="72" height="8" rx="3" fill="#5a2a3a"></rect>' + ''.join(f'<path d="M{6 + k * 12} 408 l6 -4 l6 4 l-6 4 Z" fill="#E39B6B"></path>' for k in range(6)))

    an = []
    def balloon(c1, c2, s=1.0):
        w, h = 60 * s, 96 * s
        stripes = ''
        for k in range(-3, 4):
            stripes += f'<path d="M{f(30 * s)} {f(4 * s)} Q{f(30 * s + k * 9 * s)} {f(40 * s)} {f(30 * s + k * 3 * s)} {f(66 * s)}" fill="none" stroke="{c2}" stroke-width="{f(4 * s)}" opacity=".9"></path>'
        env = f'<path d="M{f(30 * s)} {f(2 * s)} C{f(58 * s)} {f(2 * s)} {f(60 * s)} {f(40 * s)} {f(38 * s)} {f(64 * s)} L{f(22 * s)} {f(64 * s)} C{f(0)} {f(40 * s)} {f(2 * s)} {f(2 * s)} {f(30 * s)} {f(2 * s)} Z" fill="{c1}"></path>'
        shade = f'<path d="M{f(30 * s)} {f(2 * s)} C{f(58 * s)} {f(2 * s)} {f(60 * s)} {f(40 * s)} {f(38 * s)} {f(64 * s)} L{f(30 * s)} {f(64 * s)} Z" fill="#000" opacity=".18"></path>'
        glow = f'<ellipse cx="{f(30 * s)}" cy="{f(58 * s)}" rx="{f(10 * s)}" ry="{f(8 * s)}" fill="#FFD27A" opacity=".55"></ellipse>'
        ropes = f'<path d="M{f(23 * s)} {f(64 * s)} L{f(25 * s)} {f(80 * s)} M{f(37 * s)} {f(64 * s)} L{f(35 * s)} {f(80 * s)}" stroke="#2a1e36" stroke-width="{f(1 * s)}"></path>'
        basket = f'<rect x="{f(24 * s)}" y="{f(80 * s)}" width="{f(12 * s)}" height="{f(9 * s)}" rx="{f(1.5 * s)}" fill="#7a4a2a"></rect>'
        clip = f'<clipPath id="bc{c1[1:]}"><path d="M{f(30 * s)} {f(2 * s)} C{f(58 * s)} {f(2 * s)} {f(60 * s)} {f(40 * s)} {f(38 * s)} {f(64 * s)} L{f(22 * s)} {f(64 * s)} C0 {f(40 * s)} {f(2 * s)} {f(2 * s)} {f(30 * s)} {f(2 * s)} Z"></path></clipPath>'
        return f'<defs>{clip}</defs>{env}<g clip-path="url(#bc{c1[1:]})">{stripes}</g>{shade}{glow}{ropes}{basket}', w, h
    for k, (x, y, c1, c2, sc) in enumerate([(30, 680, '#E5533C', '#F4C430', 1.0), (32, 1060, '#3D8BF2', '#F4E6C8', .85),
                                            (750, 680, '#2FB37A', '#F4C430', 1.0), (748, 1060, '#9B6BF0', '#FFC78A', .85)]):
        svg_, w, h = balloon(c1, c2, sc)
        an.append(anim(f'kap-bal{k}', int(w) + 2, int(h) + 2, x, y, svg_, dict(y=dict(start=y, to=y - 10), duration=3600 + k * 400, yoyo=True, repeat=-1, ease='Sine.inOut', delay=k * 500)))
    # Far balloons in the dawn sky rising very slowly.
    far_b = ''
    for (x, y, c) in [(120, 60, '#E5533C'), (250, 30, '#F4C430'), (530, 36, '#3D8BF2'), (660, 64, '#2FB37A'), (330, 80, '#F27CB4'), (450, 74, '#FF8A1F')]:
        far_b += (f'<path d="M{x} {y - 9} C{x + 9} {y - 9} {x + 10} {y + 2} {x + 3} {y + 8} L{x - 3} {y + 8} C{x - 10} {y + 2} {x - 9} {y - 9} {x} {y - 9} Z" fill="{c}" opacity=".9"></path>'
                  f'<path d="M{x} {y - 9} C{x + 9} {y - 9} {x + 10} {y + 2} {x + 3} {y + 8} L{x} {y + 8} Z" fill="#000" opacity=".2"></path>'
                  f'<rect x="{x - 2}" y="{y + 11}" width="4" height="3" fill="#3a2a2a"></rect>')
    an.append(anim('kap-far', 780, 100, 390, 1360, far_b, dict(y=dict(start=1366, to=1350), duration=9000, yoyo=True, repeat=-1, ease='Sine.inOut')))
    return dict(palette=pal, defs=d, ground=G, upper=U, walls=Wl, band=BD, pool=pool, dock=dock, frame=mid, top=top, anims=an)


THEMES = {'vip': vip, 'ist': ist, 'paris': paris, 'ams': ams, 'kap': kap}


IDS = {'vip': 'vip', 'ist': 'istanbul', 'paris': 'paris', 'ams': 'amsterdam', 'kap': 'cappadocia'}
CLIP = {'vip': 'inner', 'ist': 'innerI', 'paris': 'innerP', 'ams': 'innerA', 'kap': 'innerK'}

# The garage frame follows the garage, whatever its size: drawn once with stand-in edges far from any
# other number, each stand-in then becomes a token the game fills in ("{x0|-7}" = left edge - 7).
TOKENS = [(1000, 'x0'), (2000, 'w'), (3000, 'x1'), (4000, 'h'), (5000, 'y0'), (9000, 'y1'), (14000, 'yy')]


def tokenize(svg_):
    def sub(m):
        if m.group(0).startswith('#'):
            return m.group(0)
        v = float(m.group(0))
        for base, name in TOKENS:
            if abs(v - base) <= 60:
                return '{%s|%s}' % (name, f(v - base))
        assert abs(v) < 800, v
        return m.group(0)
    return re.sub(r'#[0-9A-Fa-f]{3,8}\b|-?\d+(?:\.\d+)?', sub, svg_)


def frame_of(fn):
    global GX0, GY0, GX1, GY1
    keep = (GX0, GY0, GX1, GY1)
    GX0, GY0, GX1, GY1 = 1000, 5000, 3000, 9000
    try:
        return tokenize(fn()['frame'])
    finally:
        GX0, GY0, GX1, GY1 = keep


def anchor(a):
    """Which part of the layout a moving piece belongs to (level 49 y)."""
    return 'band' if a['y'] >= BAND0 else 'wall' if a['y'] >= 520 else 'upper'


def build():
    out = {}
    for k, fn in THEMES.items():
        t = fn()
        anims = []
        for a in t['anims']:
            a = {key: v for key, v in a.items() if key not in ('where',)}
            a['anchor'] = anchor(a)
            anims.append(a)
        out[IDS[k]] = dict(
            palette=t['palette'], defs=DEFS + t['defs'], clip=CLIP[k],
            ground=''.join(t['ground']), upper=''.join(t['upper']), walls=''.join(t['walls']), band=''.join(t['band']),
            pool=t['pool'], dock=t['dock'], frame=frame_of(fn), top=t['top'], anims=anims,
        )
    # Level 49's layout, which the pieces were drawn for.
    out['_geo'] = dict(docks=DOCKS, dtop=DTOP, dbot=DBOT, roadY=ROADY, band=[BAND0, BAND1], wallTop=520, inner=[64, 198, 716, 434])
    return out


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    d = os.path.join(here, '..', '..', 'src', 'game', 'kz', 'art')
    os.makedirs(d, exist_ok=True)
    all_ = build()
    geo = all_.pop('_geo')
    for k, v in all_.items():
        v['geo'] = geo
        p = os.path.join(d, k + '.json')
        with open(p, 'w') as fh:
            json.dump(v, fh, separators=(',', ':'), ensure_ascii=False)
        print(k, os.path.getsize(p))
