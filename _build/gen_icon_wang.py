# -*- coding: utf-8 -*-
"""지율 王 아이콘·OG·그래픽 재생성 (둥근 골드 원반 + 정중앙 王)"""
import os, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ICON = os.path.join(ROOT, 'icons'); os.makedirs(ICON, exist_ok=True)
DOCS = os.path.join(ROOT, 'documents'); os.makedirs(DOCS, exist_ok=True)
SERIF = '/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf'
SANS = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'
LATIN = '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf'
NAVY = (15, 27, 45); GOLD = (200, 162, 74); GOLD_L = (240, 223, 179); GOLD_D = (150, 118, 46)

def f(path, size): return ImageFont.truetype(path, size)

def ctext(d, xy, txt, fnt, fill, anchor='mm'):
    d.text(xy, txt, font=fnt, fill=fill, anchor=anchor)

def icon(size, maskable=False, bg_only=False):
    s = size * 2  # supersample
    img = Image.new('RGB', (s, s), NAVY)
    d = ImageDraw.Draw(img, 'RGBA')
    # subtle vertical gradient
    for y in range(s):
        t = y / (s - 1)
        c = (int(15 + 14 * (1 - t)), int(27 + 18 * (1 - t)), int(45 + 26 * (1 - t)))
        d.line([(0, y), (s, y)], fill=c)
    # diagonal texture
    step = max(12, s // 26)
    for i in range(-s, s * 2, step):
        d.line([(i, 0), (i - s, s)], fill=(255, 255, 255, 7), width=max(1, s // 300))
    cx = cy = s / 2
    R = s * (0.315 if maskable else 0.40)
    # gold disc
    d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(18, 32, 54, 255))
    for w in range(int(s * 0.020), 0, -2):
        alpha = int(255 * (1 - (w / (s * 0.020)) ** 2) * 0.9)
        d.ellipse([cx - R - w / 2, cy - R - w / 2, cx + R + w / 2, cy + R + w / 2], outline=GOLD + (alpha,), width=2)
    d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=GOLD, width=max(3, int(s * 0.010)))
    d.ellipse([cx - R * 0.90, cy - R * 0.90, cx + R * 0.90, cy + R * 0.90], outline=GOLD_L + (110,), width=max(1, int(s * 0.003)))
    # 12 branch tick dots around ring
    for k in range(12):
        a = math.radians(k * 30 - 90)
        rr = R * 0.955
        px, py = cx + rr * math.cos(a), cy + rr * math.sin(a)
        dr = s * 0.008
        d.ellipse([px - dr, py - dr, px + dr, py + dr], fill=GOLD_L + (220,))
    # 知律 above, 王 center, JIYUL below
    fw = f(SERIF, int(R * 0.92))
    ctext(d, (cx, cy - R * 0.03), '王', fw, GOLD_L)
    fbrand = f(SERIF, int(R * 0.23))
    ctext(d, (cx, cy - R * 0.62), '知 律', fbrand, (227, 199, 124))
    fsub = f(LATIN, int(R * 0.155))
    ctext(d, (cx, cy + R * 0.70), 'JIYUL', fsub, (200, 210, 228))
    img = img.resize((size, size), Image.LANCZOS)
    return img

def og_image():
    W, H = 1200, 630
    img = Image.new('RGB', (W, H), NAVY)
    d = ImageDraw.Draw(img, 'RGBA')
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(15 + 16 * (1 - t)), int(27 + 20 * (1 - t)), int(45 + 28 * (1 - t))))
    # right mandala
    cx, cy, R = 920, H / 2, 250
    d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=GOLD, width=4)
    d.ellipse([cx - R * 0.86, cy - R * 0.86, cx + R * 0.86, cy + R * 0.86], outline=GOLD_L + (90,), width=2)
    d.ellipse([cx - R * 0.52, cy - R * 0.52, cx + R * 0.52, cy + R * 0.52], fill=(18, 32, 54, 255), outline=GOLD, width=3)
    for k in range(12):
        a = math.radians(k * 30 - 90)
        px, py = cx + R * 0.93 * math.cos(a), cy + R * 0.93 * math.sin(a)
        ctext(d, (px, py), '子丑寅卯辰巳午未申酉戌亥'[k], f(SERIF, 30), GOLD_L)
    ctext(d, (cx, cy - 30), '知 律', f(SERIF, 26), (227, 199, 124))
    ctext(d, (cx, cy + 30), '王', f(SERIF, 150), GOLD_L)
    ctext(d, (cx, cy + 112), '지율 · JIYUL', f(SANS, 20), (200, 210, 228))
    # left text
    ctext(d, (70, 200), '지율 知律 · JIYUL', f(SERIF, 58), GOLD_L, anchor='lm')
    ctext(d, (72, 285), '사주팔자 · 관운 · 대통령운', f(SANS, 42), (250, 246, 238), anchor='lm')
    ctext(d, (72, 352), '맞춤 디지털 부적 · 1:1 VIP 면담', f(SANS, 34), (214, 222, 238), anchor='lm')
    ctext(d, (72, 430), '24절기 정밀 만세력 · 매일 오늘의 사주 · 명리 강의실', f(SANS, 24), (170, 184, 207), anchor='lm')
    ctext(d, (72, 540), 'rmdwjddmlsbtm-ux.github.io/jiyul-saju', f(LATIN, 22), (200, 162, 74), anchor='lm')
    return img

def feature_graphic():
    W, H = 1024, 500
    img = Image.new('RGB', (W, H), NAVY)
    d = ImageDraw.Draw(img, 'RGBA')
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(15 + 16 * (1 - t)), int(27 + 20 * (1 - t)), int(45 + 28 * (1 - t))))
    cx, cy, R = 820, H / 2, 185
    d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=GOLD, width=4)
    d.ellipse([cx - R * 0.52, cy - R * 0.52, cx + R * 0.52, cy + R * 0.52], fill=(18, 32, 54, 255), outline=GOLD, width=3)
    ctext(d, (cx, cy - 24), '知 律', f(SERIF, 20), (227, 199, 124))
    ctext(d, (cx, cy + 26), '王', f(SERIF, 118), GOLD_L)
    ctext(d, (cx, cy + 92), '지율 · JIYUL', f(SANS, 16), (200, 210, 228))
    ctext(d, (60, 160), '지율 知律 · JIYUL', f(SERIF, 52), GOLD_L, anchor='lm')
    ctext(d, (62, 240), '사주팔자 · 관운 · 대통령운 · 맞춤 부적', f(SANS, 32), (250, 246, 238), anchor='lm')
    ctext(d, (62, 310), '정밀 만세력 · 매일 오늘의 사주 · 명리 강의실', f(SANS, 22), (170, 184, 207), anchor='lm')
    ctext(d, (62, 390), '24절기 절입 시각 · 60갑자 · 6개 언어 내장', f(SANS, 20), (200, 162, 74), anchor='lm')
    return img

if __name__ == '__main__':
    for sz, name, mask in [(512, 'icon-512.png', False), (192, 'icon-192.png', False), (512, 'maskable-512.png', True), (192, 'maskable-192.png', True), (180, 'apple-touch-icon.png', False), (32, 'favicon-32.png', False)]:
        icon(sz, mask).save(os.path.join(ICON, name))
    icon(512).save(os.path.join(DOCS, 'icon-512.png'))
    og_image().save(os.path.join(ICON, 'og-image.png'))
    feature_graphic().save(os.path.join(DOCS, 'feature-graphic-1024x500.png'))
    print('icons regenerated')
