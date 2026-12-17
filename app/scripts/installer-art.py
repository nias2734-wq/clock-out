# 설치 프로그램 그림을 만든다: python scripts/installer-art.py (app 폴더에서, Pillow 필요)
# 결과는 화면에 보일 크기의 3배 원본이다. build/installer.nsh 가 설치 창의 실제 칸 크기에 맞춰 잘라 부드럽게 줄인다.
#   build/installerSidebar.bmp 600x960 (완료 화면 왼쪽 칸, 영어 창 164x314 · 한국어 창 191x290)
#   build/installerHeader.bmp  600x180 (나머지 화면 오른쪽 위 칸, 영어 창 150x57 · 한국어 창 175x53)
# 칸 비율이 언어마다 달라 가장자리가 잘리므로, 아이콘과 글자는 가운데 안쪽(SAFE)에만 둔다.
import os
import random
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
OUT = os.path.join(APP, 'build')
ICON = os.path.join(APP, 'resources', 'icon-256.png')
FONT_BOLD = r'C:\Windows\Fonts\segoeuib.ttf'
FONT_TEXT = r'C:\Windows\Fonts\segoeui.ttf'
K = 3   # 원본 배율: 화면 배율 300% 까지 줄이기만 하고 늘리지 않음
SS = 2  # 원본의 2배로 그린 뒤 줄여서 가장자리를 매끄럽게 함
S = K * SS

TOP = (30, 24, 72)       # 아이콘 위쪽 남색
BOTTOM = (104, 58, 214)  # 아이콘 아래쪽 보라


def gradient(w, h):
    # 세로 줄 하나를 계산해 옆으로 늘림 + 왼쪽→오른쪽 약간 밝게
    img = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / (h - 1)
        d.line([(0, y), (w, y)], fill=tuple(round(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3)))
    light = Image.linear_gradient('L').rotate(90).resize((w, h)).point(lambda v: int((255 - v) * 0.12))
    img.paste((255, 255, 255), (0, 0), light.transpose(Image.FLIP_LEFT_RIGHT))
    return img


def stars(img, count, seed, area, avoid=()):
    rnd = random.Random(seed)
    d = ImageDraw.Draw(img, 'RGBA')
    x0, y0, x1, y1 = area
    placed = 0
    while placed < count:
        x = rnd.uniform(x0, x1)
        y = rnd.uniform(y0, y1)
        # 아이콘·글자 둘레(avoid 의 사각형)에는 찍지 않음
        if any(a[0] <= x <= a[2] and a[1] <= y <= a[3] for a in avoid):
            continue
        placed += 1
        r = rnd.choice([0.9, 1.2, 1.6]) * S
        a = rnd.randint(120, 230)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, a))


def icon_with_shadow(size):
    icon = Image.open(ICON).convert('RGBA').resize((size, size), Image.LANCZOS)
    pad = size // 3
    out = Image.new('RGBA', (size + pad * 2, size + pad * 2), (0, 0, 0, 0))
    mask = icon.split()[3].point(lambda v: int(v * 0.5))
    out.paste(Image.new('RGBA', icon.size, (8, 4, 28, 255)), (pad, pad + size // 14), mask)
    out = out.filter(ImageFilter.GaussianBlur(size // 14))
    out.alpha_composite(icon, (pad, pad))
    return out, pad


def centered(d, cx, y, text, font, fill):
    w = d.textlength(text, font=font)
    d.text((cx - w / 2, y), text, font=font, fill=fill)


def sidebar():
    # 논리 크기 200x320. 영어 창은 좌우 약 17, 한국어 창은 위아래 약 8 이 잘림 → 내용은 x 25~175 안
    w, h = 200 * S, 320 * S
    cx = w / 2
    img = gradient(w, h).convert('RGBA')
    stars(img, 26, 7, (0, 0, w, 262 * S), [(cx - 62 * S, 42 * S, cx + 62 * S, 166 * S), (cx - 72 * S, 166 * S, cx + 72 * S, 262 * S)])
    d = ImageDraw.Draw(img, 'RGBA')
    # 아래쪽 언덕 두 겹
    d.ellipse([-120 * S, 268 * S, 210 * S, 420 * S], fill=(22, 15, 54, 235))
    d.ellipse([60 * S, 280 * S, 380 * S, 440 * S], fill=(30, 21, 68, 245))

    size = 88 * S
    icon, pad = icon_with_shadow(size)
    img.alpha_composite(icon, (int(cx - size / 2) - pad, 58 * S - pad))

    d = ImageDraw.Draw(img, 'RGBA')
    centered(d, cx, 160 * S, 'clock-out', ImageFont.truetype(FONT_BOLD, 22 * S), (255, 255, 255, 255))
    d.rounded_rectangle([cx - 13 * S, 195 * S, cx + 13 * S, 197.5 * S], radius=S, fill=(255, 204, 77, 255))
    small = ImageFont.truetype(FONT_TEXT, 11 * S)
    for i, line in enumerate(['Clock out.', 'Your schedules', 'keep working.']):
        centered(d, cx, (207 + i * 15) * S, line, small, (228, 222, 255, 255))
    return img.convert('RGB').resize((200 * K, 320 * K), Image.LANCZOS)


def header():
    # 논리 크기 200x60. 영어 창은 좌우 약 21 이 잘림 → 내용은 가운데 150 안
    w, h = 200 * S, 60 * S
    img = gradient(w, h).convert('RGBA')
    size = 36 * S
    font = ImageFont.truetype(FONT_BOLD, 18 * S)
    d = ImageDraw.Draw(img, 'RGBA')
    text_w = d.textlength('clock-out', font=font)
    gap = 8 * S
    left = (w - (size + gap + text_w)) / 2
    stars(img, 9, 3, (0, 0, w, h), [(left - 6 * S, 6 * S, left + size + gap + text_w + 6 * S, h - 6 * S)])
    icon = Image.open(ICON).convert('RGBA').resize((size, size), Image.LANCZOS)
    img.alpha_composite(icon, (int(left), (h - size) // 2))
    d = ImageDraw.Draw(img, 'RGBA')
    # 글자 세로 가운데: 글꼴 상자 기준으로 맞춤
    box = d.textbbox((0, 0), 'clock-out', font=font)
    d.text((left + size + gap, (h - (box[3] + box[1])) / 2), 'clock-out', font=font, fill=(255, 255, 255, 255))
    return img.convert('RGB').resize((200 * K, 60 * K), Image.LANCZOS)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    sidebar().save(os.path.join(OUT, 'installerSidebar.bmp'))
    header().save(os.path.join(OUT, 'installerHeader.bmp'))
    print('written', OUT)
