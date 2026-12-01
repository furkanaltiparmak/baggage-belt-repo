#!/usr/bin/env python3
"""Draws the app icon and splash (original art, made in code). Output: assets/*.png for @capacitor/assets."""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'assets'
S = 4  # supersampling

def grad(w, h, top, bottom):
    img = Image.new('RGB', (w, h), top)
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / (h - 1)
        d.line([(0, y), (w, y)], fill=tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img

def shade(c, f):
    return tuple(max(0, min(255, int(v * (1 + f) if f < 0 else v + (255 - v) * f))) for v in c)

def suitcase(d, cx, cy, w, h, color, sym, ink=(255, 255, 255)):
    r = int(w * 0.18)
    x0, y0, x1, y1 = cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2
    hw, hh = int(w * 0.36), int(h * 0.26)
    d.rounded_rectangle([cx - hw // 2, y0 - hh, cx + hw // 2, y0 + hh // 3], radius=int(hh * 0.45), outline=shade(color, -0.5), width=int(w * 0.07))
    d.rounded_rectangle([x0 + int(w * .03), y0 + int(h * .06), x1 + int(w * .03), y1 + int(h * .06)], radius=r, fill=(0, 0, 0, 60))
    d.rounded_rectangle([x0, y0, x1, y1], radius=r, fill=shade(color, -0.28))
    d.rounded_rectangle([x0, y0, x1, y1 - int(h * 0.1)], radius=r, fill=color)
    d.rounded_rectangle([x0 + int(w * .12), y0 + int(h * .07), x1 - int(w * .12), y0 + int(h * .15)], radius=int(h * .04), fill=shade(color, 0.4))
    sw = int(w * 0.075)
    for sx in (x0 + int(w * .22), x1 - int(w * .22) - sw):
        d.rectangle([sx, y0, sx + sw, y1 - int(h * 0.04)], fill=shade(color, -0.32))
    sr = int(w * 0.13)
    sy = cy - int(h * 0.04)
    white = ink
    if sym == 'triangle':
        d.polygon([(cx, sy - sr * 1.15), (cx + sr * 1.2, sy + sr * .95), (cx - sr * 1.2, sy + sr * .95)], fill=white)
    elif sym == 'circle':
        d.ellipse([cx - sr, sy - sr, cx + sr, sy + sr], fill=white)
    elif sym == 'star':
        import math
        pts = [(cx + math.cos(-math.pi / 2 + i * math.pi / 5) * (sr * 1.25 if i % 2 == 0 else sr * .55),
                sy + math.sin(-math.pi / 2 + i * math.pi / 5) * (sr * 1.25 if i % 2 == 0 else sr * .55)) for i in range(10)]
        d.polygon(pts, fill=white)
    else:
        d.rectangle([cx - sr, sy - sr, cx + sr, sy + sr], fill=white)

def belt(d, w, y, h):
    d.rounded_rectangle([-40, y, w + 40, y + h], radius=h // 2, fill=(44, 49, 61))
    d.rounded_rectangle([-40, y + h * 0.12, w + 40, y + h * 0.88], radius=h // 2, fill=(58, 64, 79))
    step = w // 11
    for x in range(-step, w + step, step):
        d.line([(x, y + h * 0.18), (x + h * 0.25, y + h * 0.82)], fill=(78, 85, 102), width=max(2, h // 14))

ASPHALT = (22, 27, 38)
RED, BLUE, YELLOW, INK = (229, 83, 60), (61, 139, 242), (244, 196, 48), (17, 19, 24)

def icon():
    n = 1024 * S
    # Night Apron: flat asphalt, the belt, and three bags in the game's colours with their symbols.
    img = Image.new('RGBA', (n, n), ASPHALT + (255,))
    d = ImageDraw.Draw(img, 'RGBA')
    belt(d, n, int(n * 0.70), int(n * 0.17))
    # Signage-yellow hazard stripe under the belt.
    sw = n // 16
    for i, x in enumerate(range(-sw, n + sw, sw)):
        if i % 2 == 0:
            d.polygon([(x, n * .9), (x + sw, n * .9), (x + sw * 1.4, n * .95), (x + sw * .4, n * .95)], fill=(255, 199, 44))
    suitcase(d, int(n * .25), int(n * .60), int(n * .26), int(n * .23), RED, 'circle')
    suitcase(d, int(n * .76), int(n * .61), int(n * .25), int(n * .22), BLUE, 'square')
    suitcase(d, int(n * .5), int(n * .52), int(n * .40), int(n * .36), YELLOW, 'triangle', INK)
    img = img.resize((1024, 1024), Image.LANCZOS).convert('RGB')  # App Store icon: no alpha
    img.save(OUT / 'icon-only.png')
    img.save(OUT / 'icon-foreground.png')
    Image.new('RGB', (1024, 1024), ASPHALT).save(OUT / 'icon-background.png')

def splash(dark=False):
    n = 2732
    # Same asphalt as the game's screens, for both light and dark mode.
    img = Image.new('RGB', (n, n), ASPHALT)
    big = Image.new('RGBA', (900 * S // 2, 600 * S // 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(big, 'RGBA')
    W, H = big.size
    suitcase(d, int(W * .22), int(H * .6), int(W * .22), int(H * .32), RED, 'circle')
    suitcase(d, int(W * .78), int(H * .6), int(W * .22), int(H * .32), BLUE, 'square')
    suitcase(d, int(W * .5), int(H * .5), int(W * .34), int(H * .5), YELLOW, 'triangle', INK)
    big = big.resize((900, 600), Image.LANCZOS)
    img.paste(big, ((n - 900) // 2, (n - 600) // 2), big)
    img.save(OUT / ('splash-dark.png' if dark else 'splash.png'))

icon()
splash()
splash(True)
print('art written to', OUT)
