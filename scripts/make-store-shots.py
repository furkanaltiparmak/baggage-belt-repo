#!/usr/bin/env python3
"""App Store screenshots (6.9", 1320x2868): a caption over each raw simulator screenshot.
Raw shots: docs/magaza/ekran-goruntuleri/ham/*.png (taken on the iPhone 17 Pro Max simulator)."""
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / 'docs' / 'store-screenshots'
W, H = 1320, 2868
SHOTS = [
    ('raw-game.png', 'Sort the bags,', 'fill the carts!', (255, 199, 44)),
    ('raw-finale.png', 'Big Departures:', 'double rewards', (255, 120, 60)),
    ('raw-levels.png', 'No lives.', 'Just play.', (80, 140, 255)),
    ('raw-home.png', 'From Istanbul', 'to Rio', (60, 200, 140)),
    ('raw-cards.png', 'Earn stars,', 'collect postcards', (190, 110, 255)),
]

def font(size, bold=True):
    f = ImageFont.truetype('/System/Library/Fonts/SFNSRounded.ttf', size)
    try:
        f.set_variation_by_name('Heavy' if bold else 'Semibold')
    except Exception:
        pass
    return f

def background(accent):
    img = Image.new('RGB', (W, H), (13, 16, 24))
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(27 - 14 * t), int(34 - 18 * t), int(50 - 26 * t)))
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([-200, -300, W + 200, 900], fill=accent + (70,))
    img = img.convert('RGBA')
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(160)))
    return img

for i, (raw, line1, line2, accent) in enumerate(SHOTS, 1):
    img = background(accent)
    d = ImageDraw.Draw(img)
    f1, f2 = font(112), font(112)
    for text, y, f, fill in [(line1, 150, f1, (255, 255, 255)), (line2, 290, f2, (255, 199, 44))]:
        w = d.textlength(text, font=f)
        d.text(((W - w) / 2 + 4, y + 6), text, font=f, fill=(0, 0, 0, 90))
        d.text(((W - w) / 2, y), text, font=f, fill=fill)
    shot = Image.open(ROOT / 'raw' / raw).convert('RGBA')
    sh = 2330
    sw = round(shot.width * sh / shot.height)
    shot = shot.resize((sw, sh), Image.LANCZOS)
    mask = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, sw, sh], radius=90, fill=255)
    x, y = (W - sw) // 2, H - sh - 90
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([x, y + 30, x + sw, y + sh + 30], radius=90, fill=(0, 0, 0, 150))
    img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(40)))
    frame = Image.new('RGBA', (sw + 24, sh + 24), (0, 0, 0, 0))
    ImageDraw.Draw(frame).rounded_rectangle([0, 0, sw + 23, sh + 23], radius=100, fill=(255, 255, 255, 40))
    img.alpha_composite(frame, (x - 12, y - 12))
    img.paste(shot, (x, y), mask)
    img = img.convert('RGB')
    img.save(ROOT / f'{i}.png')
    # 6.3" set (1206x2622), scaled from the 6.9" one.
    (ROOT / '6.3').mkdir(exist_ok=True)
    img.resize((1206, 2622), Image.LANCZOS).save(ROOT / '6.3' / f'{i}.png')
print('written', len(SHOTS), 'screenshots to', ROOT)
