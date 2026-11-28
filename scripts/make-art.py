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

def suitcase(d, cx, cy, w, h, color, sym):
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
    white = (255, 255, 255)
    if sym == 'circle':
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

def icon():
    n = 1024 * S
    # Night Terminal: deep indigo with a warm sunset glow and a few stars.
    img = grad(n, n, (40, 46, 130), (15, 18, 54)).convert('RGBA')
    glow = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([n * .1, n * .2, n * .9, n * .95], fill=(255, 143, 31, 70))
    gd.ellipse([n * .55, n * .05, n * .95, n * .45], fill=(255, 210, 63, 90))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(n * .07)))
    d = ImageDraw.Draw(img, 'RGBA')
    for sx, sy, r in [(.16, .14, .008), (.3, .08, .005), (.44, .2, .006), (.86, .56, .005), (.1, .4, .005)]:
        d.ellipse([n * (sx - r), n * (sy - r), n * (sx + r), n * (sy + r)], fill=(255, 255, 255, 220))
    d = ImageDraw.Draw(img, 'RGBA')
    belt(d, n, int(n * 0.70), int(n * 0.17))
    suitcase(d, int(n * .25), int(n * .60), int(n * .26), int(n * .23), (250, 204, 21), 'circle')
    suitcase(d, int(n * .76), int(n * .61), int(n * .25), int(n * .22), (59, 130, 246), 'star')
    suitcase(d, int(n * .5), int(n * .52), int(n * .40), int(n * .36), (239, 68, 68), 'square')
    img = img.resize((1024, 1024), Image.LANCZOS).convert('RGB')  # App Store icon: no alpha
    img.save(OUT / 'icon-only.png')
    img.save(OUT / 'icon-foreground.png')
    Image.new('RGB', (1024, 1024), (15, 18, 54)).save(OUT / 'icon-background.png')

def splash(dark=False):
    n = 2732
    # Night Terminal background (same as the game's menus), for both light and dark mode.
    img = Image.new('RGB', (n, n), (15, 18, 54))
    glow = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([n * .2, n * .25, n * .8, n * .75], fill=(58, 66, 168, 200))
    img = img.convert('RGBA')
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(n * .08)))
    img = img.convert('RGB')
    big = Image.new('RGBA', (900 * S // 2, 600 * S // 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(big, 'RGBA')
    W, H = big.size
    suitcase(d, int(W * .22), int(H * .6), int(W * .22), int(H * .32), (250, 204, 21), 'circle')
    suitcase(d, int(W * .78), int(H * .6), int(W * .22), int(H * .32), (59, 130, 246), 'star')
    suitcase(d, int(W * .5), int(H * .5), int(W * .34), int(H * .5), (239, 68, 68), 'square')
    big = big.resize((900, 600), Image.LANCZOS)
    img.paste(big, ((n - 900) // 2, (n - 600) // 2), big)
    img.save(OUT / ('splash-dark.png' if dark else 'splash.png'))

icon()
splash()
splash(True)
print('art written to', OUT)
