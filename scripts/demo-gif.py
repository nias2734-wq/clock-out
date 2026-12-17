# README 맨 위 시연 GIF 를 만든다: python scripts/demo-gif.py (저장소 루트에서, Pillow 필요)
# 결과: docs/demo.gif (영어 화면) · docs/demo.ko.gif (한국어 화면)
# 앱을 띄우지 않고 docs/screenshots 의 실제 화면 캡처를 장면으로 이어 붙인다 | 캡처를 새로 찍으면 다시 실행
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'docs', 'screenshots')
W, H = 1000, 640          # GIF 크기
CAP = 64                  # 위쪽 자막 띠 높이
BG = (246, 244, 252)      # 화면 바탕
BAR = (36, 28, 82)        # 자막 띠(앱 아이콘 남색)
ACCENT = (255, 204, 77)   # 장면 번호(아이콘 달 노랑)
FONT = r'C:\Windows\Fonts\segoeuib.ttf'
FONT_KO = r'C:\Windows\Fonts\malgunbd.ttf'
HOLD_MS = 3200            # 장면 하나를 보여 주는 시간
FADE = 5                  # 장면 사이 겹침 프레임 수
FADE_MS = 70

SCENES = {
    'en': [
        ('statusbar.png', 'schedule.png', 'Every session\'s jobs in one list, with the next run'),
        (None, 'schedule-done.png', 'Stopped sessions wake in the background; results stay listed'),
        (None, 'settings-timeline.png', 'You choose when the 5-hour usage resets'),
        (None, 'remote-toggle.png', 'After work, check and steer jobs from your phone'),
    ],
    'ko': [
        ('ko-statusbar.png', 'ko-schedule.png', '모든 세션의 예약과 다음 실행 시각을 한 화면에'),
        (None, 'ko-schedule-done.png', '꺼진 세션을 뒤에서 깨워 실행 · 결과는 목록에 남음'),
        (None, 'ko-settings-timeline.png', '5시간 사용량 초기화 시각을 내가 정함'),
        (None, 'ko-remote-toggle.png', '퇴근 뒤 휴대폰에서 예약 확인 · 지시'),
    ],
}


def fit(im, box_w, box_h):
    s = min(box_w / im.width, box_h / im.height, 1.0)
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)


def scene(lang, n, total, top, main, caption):
    canvas = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(canvas)
    d.rectangle([0, 0, W, CAP], fill=BAR)
    font = ImageFont.truetype(FONT_KO if lang == 'ko' else FONT, 24)
    num = ImageFont.truetype(FONT, 22)
    label = f'{n}/{total}'
    d.text((24, CAP / 2), label, font=num, fill=ACCENT, anchor='lm')
    d.text((24 + d.textlength(label, font=num) + 16, CAP / 2), caption, font=font, fill=(255, 255, 255), anchor='lm')
    y = CAP + 16
    if top:
        bar = fit(Image.open(os.path.join(SHOTS, top)).convert('RGB'), W - 40, 40)
        canvas.paste(bar, ((W - bar.width) // 2, y))
        y += bar.height + 12
    body = fit(Image.open(os.path.join(SHOTS, main)).convert('RGB'), W - 40, H - y - 16)
    # 캡처 둘레에 옅은 그림자 테두리
    x0, y0 = (W - body.width) // 2, y + (H - y - 16 - body.height) // 2
    d.rectangle([x0 - 2, y0 - 2, x0 + body.width + 1, y0 + body.height + 1], outline=(214, 208, 236), width=2)
    canvas.paste(body, (x0, y0))
    return canvas


def build(lang, out):
    scenes = [scene(lang, i + 1, len(SCENES[lang]), *s) for i, s in enumerate(SCENES[lang])]
    frames, durations = [], []
    for i, cur in enumerate(scenes):
        frames.append(cur)
        durations.append(HOLD_MS)
        nxt = scenes[(i + 1) % len(scenes)]
        for k in range(1, FADE + 1):
            frames.append(Image.blend(cur, nxt, k / (FADE + 1)))
            durations.append(FADE_MS)
    # 장면마다 색 수가 달라 프레임별 팔레트로 줄임
    pal = [f.quantize(colors=256, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG) for f in frames]
    pal[0].save(out, save_all=True, append_images=pal[1:], duration=durations, loop=0, optimize=True, disposal=1)
    print('written', out, os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__':
    build('en', os.path.join(ROOT, 'docs', 'demo.gif'))
    build('ko', os.path.join(ROOT, 'docs', 'demo.ko.gif'))
