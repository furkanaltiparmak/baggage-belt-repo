#!/usr/bin/env python3
"""1024x1024 App Store promotion images for the in-app purchases (no text, original art)."""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'docs' / 'magaza' / 'inceleme'
N, S = 1024, 2
n = N * S

def base(glow):
    img = Image.new('RGB', (n, n), (15, 18, 54))
    d = ImageDraw.Draw(img)
    for y in range(n):
        t = y / n
        d.line([(0, y), (n, y)], fill=(int(40 - 25 * t), int(46 - 28 * t), int(130 - 76 * t)))
    g = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    ImageDraw.Draw(g).ellipse([n * .15, n * .15, n * .85, n * .85], fill=glow + (150,))
    img = img.convert('RGBA')
    img.alpha_composite(g.filter(ImageFilter.GaussianBlur(n * .1)))
    return img

def coin(d, cx, cy, r):
    d.ellipse([cx - r, cy - r + r * .18, cx + r, cy + r + r * .18], fill=(201, 138, 11))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 205, 60))
    d.ellipse([cx - r * .74, cy - r * .74, cx + r * .74, cy + r * .74], fill=(255, 220, 110), outline=(224, 162, 27), width=max(2, int(r * .08)))
    d.rounded_rectangle([cx - r * .12, cy - r * .42, cx + r * .12, cy + r * .42], radius=int(r * .1), fill=(224, 162, 27))

def pile(img, count):
    d = ImageDraw.Draw(img)
    r = n * .11 * (1.7 if count == 1 else 1.25 if count == 3 else 1)
    rows = [(0, 0)] if count == 1 else [(-1, 0), (1, 0), (0, -1)] if count == 3 else [(-2, 0), (0, 0), (2, 0), (-1, -1), (1, -1), (0, -2)]
    for dx, dy in sorted(rows, key=lambda p: p[1]):
        coin(d, n / 2 + dx * r * .95, n * (.5 if count == 1 else .58) + dy * r * 1.1, r)
    return img

def save(img, name):
    img.convert('RGB').resize((N, N), Image.LANCZOS).save(OUT / name)

save(pile(base((255, 190, 60)), 1), 'tanitim-coins-small.png')
save(pile(base((255, 170, 50)), 3), 'tanitim-coins-medium.png')
save(pile(base((255, 150, 40)), 6), 'tanitim-coins-large.png')

# Rescue: a dock with a big plus and a coin
img = base((255, 120, 60)); d = ImageDraw.Draw(img)
x0, y0, x1, y1 = n * .26, n * .32, n * .74, n * .7
d.rounded_rectangle([x0 + 10, y0 + 24, x1 + 10, y1 + 24], radius=int(n * .05), fill=(0, 0, 0, 90))
d.rounded_rectangle([x0, y0, x1, y1], radius=int(n * .05), fill=(88, 103, 214))
d.rounded_rectangle([x0 + n * .03, y0 + n * .03, x1 - n * .03, y1 - n * .09], radius=int(n * .035), fill=(65, 80, 184))
for i in range(8):
    d.rectangle([x0 + n * .03 + i * (x1 - x0 - n * .06) / 8, y1 - n * .07, x0 + n * .03 + (i + 1) * (x1 - x0 - n * .06) / 8, y1 - n * .04], fill=(255, 210, 63) if i % 2 == 0 else (31, 36, 48))
cx, cy, a, b = n / 2, n * .48, n * .12, n * .035
d.rounded_rectangle([cx - a, cy - b, cx + a, cy + b], radius=int(b), fill=(255, 255, 255))
d.rounded_rectangle([cx - b, cy - a, cx + b, cy + a], radius=int(b), fill=(255, 255, 255))
coin(d, n * .72, n * .7, n * .09)
save(img, 'tanitim-rescue.png')

# Remove ads: a screen with a play mark, crossed out
img = base((155, 85, 255)); d = ImageDraw.Draw(img)
x0, y0, x1, y1 = n * .24, n * .32, n * .76, n * .68
d.rounded_rectangle([x0, y0, x1, y1], radius=int(n * .06), fill=(255, 255, 255))
d.rounded_rectangle([x0 + n * .03, y0 + n * .03, x1 - n * .03, y1 - n * .03], radius=int(n * .04), fill=(155, 85, 255))
d.polygon([(n * .45, n * .42), (n * .45, n * .58), (n * .59, n * .5)], fill=(255, 255, 255))
w = int(n * .055)
d.line([(n * .2, n * .24), (n * .8, n * .76)], fill=(15, 18, 54), width=w + int(n * .03))
d.line([(n * .2, n * .24), (n * .8, n * .76)], fill=(255, 77, 106), width=w)
save(img, 'tanitim-noads.png')
print('written to', OUT)
