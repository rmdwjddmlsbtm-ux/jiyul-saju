# -*- coding: utf-8 -*-
"""지율 (知律 · JIYUL) 아이콘·OG 이미지·플레이 스토어 그래픽 생성"""
import os, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ICON = os.path.join(ROOT, 'icons')
os.makedirs(ICON, exist_ok=True)

SERIF = '/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf'
SANS = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'
LATIN_B = '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf'

NAVY = (15, 27, 45)
NAVY2 = (24, 42, 68)
GOLD = (200, 162, 74)
GOLD_L = (232, 205, 135)
IVORY = (250, 246, 238)


def vgrad(size, top, bottom):
    w, h = size
    img = Image.new('RGB', size, top)
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(1, h - 1)
        c = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        d.line([(0, y), (w, y)], fill=c)
    return img


def radial_glow(size, color, center, radius, strength=90):
    w, h = size
    glow = Image.new('L', size, 0)
    gd = ImageDraw.Draw(glow)
    cx, cy = center
    for r in range(radius, 0, -2):
        a = int(strength * (1 - r / radius) ** 2)
        gd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=a)
    glow = glow.filter(ImageFilter.GaussianBlur(18))
    layer = Image.new('RGB', size, color)
    base = Image.new('RGB', size)
    return layer, glow


def font(path, size):
    return ImageFont.truetype(path, size)


def centered_text(draw, xy, text, fnt, fill, stroke=0, stroke_fill=None):
    bbox = draw.textbbox((0, 0), text, font=fnt, stroke_width=stroke)
    w = bbox[2] - bbox[0]
    h = bbox[3] - bbox[1]
    draw.text((xy[0] - w / 2 - bbox[0], xy[1] - h / 2 - bbox[1]), text, font=fnt,
              fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)


def make_icon(size, maskable=False):
    s = size
    img = vgrad((s, s), (22, 38, 62), NAVY)
    d = ImageDraw.Draw(img, 'RGBA')
    # subtle diagonal texture lines
    for i in range(-s, s * 2, max(8, s // 28)):
        d.line([(i, 0), (i - s, s)], fill=(255, 255, 255, 8), width=1)
    # soft gold glow behind seal
    glow = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(int(s * 0.42), 0, -4):
        a = int(70 * (1 - r / (s * 0.42)) ** 1.6)
        gd.ellipse([s * 0.5 - r, s * 0.44 - r, s * 0.5 + r, s * 0.44 + r], fill=(200, 162, 74, a))
    glow = glow.filter(ImageFilter.GaussianBlur(s * 0.04))
    img = Image.alpha_composite(img.convert('RGBA'), glow).convert('RGB')
    d = ImageDraw.Draw(img, 'RGBA')

    pad = s * (0.115 if maskable else 0.06)
    r = s * 0.055
    # outer double border
    d.rounded_rectangle([pad, pad, s - pad, s - pad], radius=r, outline=GOLD + (255,), width=max(2, int(s * 0.012)))
    p2 = pad + s * 0.028
    d.rounded_rectangle([p2, p2, s - p2, s - p2], radius=r * 0.7, outline=GOLD_L + (120,), width=max(1, int(s * 0.004)))

    # center seal circle
    cy = s * (0.44 if not maskable else 0.45)
    cr = s * 0.285
    d.ellipse([s * 0.5 - cr, cy - cr, s * 0.5 + cr, cy + cr], fill=(15, 27, 45, 235), outline=GOLD + (255,), width=max(2, int(s * 0.012)))
    cr2 = cr * 0.90
    d.ellipse([s * 0.5 - cr2, cy - cr2, s * 0.5 + cr2, cy + cr2], outline=GOLD_L + (140,), width=max(1, int(s * 0.004)))

    # 知律 serif glyph
    f_cn = font(SERIF, int(s * 0.27))
    centered_text(d, (s * 0.5, cy - s * 0.015), '知律', f_cn, GOLD_L + (255,), stroke=max(1, int(s * 0.004)), stroke_fill=GOLD_L + (255,))

    # JIYUL
    f_lat = font(LATIN_B, int(s * 0.072))
    centered_text(d, (s * 0.5, s * 0.795), 'J I Y U L', f_lat, (240, 232, 210, 245))
    # small diamonds
    for dx in (-0.16, 0.16):
        x = s * (0.5 + dx); y = s * 0.795; sz = s * 0.013
        d.polygon([(x, y - sz), (x + sz, y), (x, y + sz), (x - sz, y)], fill=GOLD + (230,))
    return img


def make_og():
    W, H = 1200, 630
    img = vgrad((W, H), (20, 35, 58), NAVY)
    # glow
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(520, 0, -6):
        a = int(85 * (1 - r / 520) ** 1.8)
        gd.ellipse([300 - r, 230 - r, 300 + r, 230 + r], fill=(200, 162, 74, a))
    glow = glow.filter(ImageFilter.GaussianBlur(40))
    img = Image.alpha_composite(img.convert('RGBA'), glow).convert('RGB')
    d = ImageDraw.Draw(img, 'RGBA')
    # gold frame
    d.rectangle([26, 26, W - 26, H - 26], outline=GOLD + (230,), width=3)
    d.rectangle([38, 38, W - 38, H - 38], outline=GOLD_L + (90,), width=1)
    # seal
    cx, cy, cr = 230, 315, 150
    d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=(15, 27, 45, 240), outline=GOLD + (255,), width=5)
    d.ellipse([cx - cr * .9, cy - cr * .9, cx + cr * .9, cy + cr * .9], outline=GOLD_L + (130,), width=2)
    centered_text(d, (cx, cy - 6), '知律', font(SERIF, 128), GOLD_L + (255,), stroke=2, stroke_fill=GOLD_L + (255,))
    # right text block
    x0 = 430
    d.text((x0, 118), '知律 · JIYUL', font=font(SERIF, 44), fill=GOLD_L + (255,))
    d.text((x0, 186), '지율', font=font(SANS, 104), fill=IVORY + (255,), stroke_width=2, stroke_fill=IVORY + (255,))
    d.text((x0, 322), '사주팔자 · 선거관운 · 대통령·국가리더십', font=font(SANS, 36), fill=(240, 232, 210, 240))
    d.text((x0, 380), '사업·창업운 | 건강운 | 재물운 | 궁합 | 2027 신년운세', font=font(SANS, 26), fill=(200, 208, 222, 235))
    d.text((x0, 440), '맞춤 부적 50,000원 · 일반 리포트 5,000원', font=font(SANS, 26), fill=GOLD_L + (240,))
    d.text((x0, 496), 'rmdwjddmlsbtm-ux.github.io/jiyul-saju', font=font(LATIN_B, 24), fill=(150, 165, 190, 255))
    return img


def make_feature_graphic():
    W, H = 1024, 500
    img = vgrad((W, H), (20, 35, 58), NAVY)
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(420, 0, -6):
        a = int(80 * (1 - r / 420) ** 1.8)
        gd.ellipse([220 - r, 250 - r, 220 + r, 250 + r], fill=(200, 162, 74, a))
    glow = glow.filter(ImageFilter.GaussianBlur(34))
    img = Image.alpha_composite(img.convert('RGBA'), glow).convert('RGB')
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([18, 18, W - 18, H - 18], outline=GOLD + (230,), width=2)
    cx, cy, cr = 180, 250, 118
    d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=(15, 27, 45, 240), outline=GOLD + (255,), width=4)
    centered_text(d, (cx, cy - 4), '知律', font(SERIF, 98), GOLD_L + (255,), stroke=2, stroke_fill=GOLD_L + (255,))
    x0 = 340
    d.text((x0, 118), '지율 知律 · JIYUL', font=font(SANS, 62), fill=IVORY + (255,), stroke_width=1, stroke_fill=IVORY + (255,))
    d.text((x0, 204), '사주팔자 · 선거관운 · 대통령운', font=font(SANS, 34), fill=GOLD_L + (255,))
    d.text((x0, 258), '맞춤 부적 · 1:1 영상/대면 면담', font=font(SANS, 30), fill=(210, 218, 232, 240))
    d.text((x0, 320), '정밀 만세력 · 6개 언어 · 100+ 언어 번역', font=font(SANS, 24), fill=(160, 175, 198, 240))
    return img


if __name__ == '__main__':
    out = os.path.join(ROOT, 'icons')
    make_icon(512).save(os.path.join(out, 'icon-512.png'))
    make_icon(192).save(os.path.join(out, 'icon-192.png'))
    make_icon(512, maskable=True).save(os.path.join(out, 'maskable-512.png'))
    make_icon(192, maskable=True).save(os.path.join(out, 'maskable-192.png'))
    make_icon(180).save(os.path.join(out, 'apple-touch-icon.png'))
    make_icon(32).save(os.path.join(out, 'favicon-32.png'))
    make_og().save(os.path.join(out, 'og-image.png'))
    make_feature_graphic().save(os.path.join(ROOT, 'documents', 'feature-graphic-1024x500.png'))
    make_icon(512).save(os.path.join(ROOT, 'documents', 'icon-512.png'))
    print('assets done')
    for f in sorted(os.listdir(out)):
        p = os.path.join(out, f)
        print(' ', f, os.path.getsize(p), Image.open(p).size)
