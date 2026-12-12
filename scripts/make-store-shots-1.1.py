#!/usr/bin/env python3
"""App Store screenshots for 1.1 in every store language: a caption over each raw game shot.

Raw shots: 1320x2868 (the game at 440x956, 3x, in a browser: no status bar), named <lang>-<n>.png
in the folder given as the first argument. Output: <out>/<lang folder>/ekran-goruntuleri/{6.9-inc,6.3-inc}/<n>.jpg
Same look as scripts/make-store-shots.py (1.0)."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RAW, OUT = Path(sys.argv[1]), Path(sys.argv[2])
W, H = 1320, 2868
ACCENTS = [(255, 199, 44), (255, 120, 60), (190, 110, 255), (55, 224, 255), (80, 140, 255), (255, 79, 216), (60, 200, 140), (255, 160, 60)]
# Per screen: line 1 (white), line 2 (yellow). Screens: 1 play, 2 big departure, 3 shop themes,
# 4 a theme in play, 5 a trail, 6 challenge, 7 home, 8 postcards.
CAPS = {
    'en': [('Sort the bags,', 'fill the carts!'), ('Big Departures:', 'double rewards'), ('Dress up', 'your airport'), ('Themes for', 'every mood'), ('Leave a trail', 'as you depart'), ('Limited-time', 'challenges'), ('No lives.', 'Just play.'), ('Earn stars,', 'collect postcards')],
    'tr': [('Valizleri sırala,', 'arabaları doldur!'), ('Büyük Kalkış:', 'iki kat ödül'), ('Havalimanını', 'süsle'), ('Her havaya', 'bir tema'), ('Kalkışta', 'iz bırak'), ('Sınırlı süreli', 'meydan okumalar'), ('Can yok.', 'Sadece oyna.'), ('Yıldız topla,', 'kartpostal biriktir')],
    'de': [('Koffer sortieren,', 'Wagen füllen!'), ('Großer Abflug:', 'doppelte Belohnung'), ('Gestalte', 'deinen Flughafen'), ('Themen für', 'jede Stimmung'), ('Hinterlass eine Spur', 'beim Abflug'), ('Zeitlich begrenzte', 'Herausforderungen'), ('Keine Leben.', 'Einfach spielen.'), ('Sterne verdienen,', 'Postkarten sammeln')],
    'fr': [('Trie les valises,', 'remplis les chariots !'), ('Grands Départs :', 'récompenses doublées'), ('Décore', 'ton aéroport'), ('Un thème', 'pour chaque humeur'), ('Laisse une traînée', 'au départ'), ('Défis', 'à durée limitée'), ('Pas de vies.', 'Joue, c’est tout.'), ('Gagne des étoiles,', 'collectionne des cartes')],
    'es': [('Ordena las maletas,', '¡llena los carros!'), ('Gran Despegue:', 'premios dobles'), ('Decora', 'tu aeropuerto'), ('Temas para', 'cada momento'), ('Deja una estela', 'al despegar'), ('Desafíos por', 'tiempo limitado'), ('Sin vidas.', 'Solo juega.'), ('Gana estrellas,', 'colecciona postales')],
    'pt': [('Separe as malas,', 'encha os carrinhos!'), ('Grande Partida:', 'prêmios em dobro'), ('Decore', 'seu aeroporto'), ('Temas para', 'cada momento'), ('Deixe um rastro', 'na partida'), ('Desafios por', 'tempo limitado'), ('Sem vidas.', 'É só jogar.'), ('Ganhe estrelas,', 'colecione postais')],
    'it': [('Smista le valigie,', 'riempi i carrelli!'), ('Grande Partenza:', 'premi doppi'), ('Decora', 'il tuo aeroporto'), ('Temi per', 'ogni umore'), ('Lascia una scia', 'alla partenza'), ('Sfide', 'a tempo limitato'), ('Niente vite.', 'Gioca e basta.'), ('Guadagna stelle,', 'colleziona cartoline')],
    'ru': [('Сортируй багаж,', 'заполняй тележки!'), ('Большой вылет:', 'двойная награда'), ('Укрась', 'свой аэропорт'), ('Темы', 'на любой вкус'), ('Оставляй след', 'при отъезде'), ('Испытания', 'на время'), ('Без жизней.', 'Просто играй.'), ('Собирай звёзды', 'и открытки')],
    'ja': [('荷物を仕分けて、', 'カートをいっぱいに！'), ('ビッグフライトで', '報酬2倍'), ('空港を', '自分好みに'), ('気分に合わせて', 'テーマを選ぼう'), ('出発に', '軌跡を残そう'), ('期間限定', 'チャレンジ'), ('ライフなし。', '好きなだけ遊べる'), ('星を集めて', 'ポストカードを集めよう')],
    'ko': [('가방을 분류하고', '카트를 채우세요!'), ('빅 출발:', '보상 2배'), ('공항을', '꾸며 보세요'), ('기분에 맞는', '테마'), ('출발할 때', '흔적을 남기세요'), ('기간 한정', '챌린지'), ('하트 없음.', '마음껏 플레이'), ('별을 모아', '엽서를 수집하세요')],
    'zh': [('分拣行李，', '装满推车！'), ('盛大起飞：', '双倍奖励'), ('装扮', '你的机场'), ('百变主题，', '随心切换'), ('出发时', '留下尾迹'), ('限时', '挑战'), ('没有体力限制，', '尽情玩'), ('收集星星，', '集齐明信片')],
}
FOLDERS = {
    'tr': '02-Turkce (Turkish)', 'en': '03-English (U.S.) - birincil dil', 'de': '04-Deutsch (German)',
    'fr': '05-Francais (French + French Canada)', 'es': '06-Espanol (Spanish Spain + Mexico)',
    'pt': '07-Portugues (Portuguese Brazil + Portugal)', 'it': '08-Italiano (Italian)', 'ru': '09-Russkiy (Russian)',
    'ja': '10-Nihongo (Japanese)', 'ko': '11-Hangugeo (Korean)', 'zh': '12-Zhongwen (Chinese Simplified)',
}


def font(lang, size):
    if lang == 'ja':
        return ImageFont.truetype('/System/Library/Fonts/ヒラギノ角ゴシック W8.ttc', size)
    if lang == 'ko':
        return ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', size, index=6)
    if lang == 'zh':
        return ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc', size, index=2)
    f = ImageFont.truetype('/System/Library/Fonts/SFNSRounded.ttf', size)
    try:
        f.set_variation_by_name('Heavy')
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


def fitted(d, lang, lines, size=112, maxw=1200):
    """Largest size up to `size` at which both lines fit in maxw."""
    while size > 60:
        f = font(lang, size)
        if all(d.textlength(t, font=f) <= maxw for t in lines):
            return f, size
        size -= 4
    return font(lang, size), size


def make(lang, n, raw):
    line1, line2 = CAPS[lang][n - 1]
    img = background(ACCENTS[n - 1])
    d = ImageDraw.Draw(img)
    f, size = fitted(d, lang, [line1, line2])
    gap = round(size * 1.25)
    for text, y, fill in [(line1, 150 + (112 - size) // 2, (255, 255, 255)), (line2, 150 + gap + (112 - size) // 2, (255, 199, 44))]:
        w = d.textlength(text, font=f)
        d.text(((W - w) / 2 + 4, y + 6), text, font=f, fill=(0, 0, 0, 90))
        d.text(((W - w) / 2, y), text, font=f, fill=fill)
    shot = Image.open(raw).convert('RGBA')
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
    return img.convert('RGB')


count = 0
for lang, folder in FOLDERS.items():
    for n in range(1, 9):
        raw = RAW / f'{lang}-{n}.png'
        if not raw.exists():
            continue
        img = make(lang, n, raw)
        for sub, size in [('6.9-inc (1320x2868)', (W, H)), ('6.3-inc (1206x2622)', (1206, 2622))]:
            out = OUT / folder / 'ekran-goruntuleri' / sub
            out.mkdir(parents=True, exist_ok=True)
            (img if size == (W, H) else img.resize(size, Image.LANCZOS)).save(out / f'{n}.jpg', quality=93, subsampling=0)
        count += 1
print('written', count, 'screenshots (x2 sizes) to', OUT)
