# -*- coding: utf-8 -*-
"""2027 신년운세 최우선 노출 개편 로컬 검증"""
import threading, http.server, functools, os
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = '/workspace/reports/jiyul-신년운세-우선노출-검증'
os.makedirs(OUT, exist_ok=True)
PORT = 8793

class Silent(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Silent, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{PORT}'

errors = []
def attach(page, tag):
    page.on('console', lambda m: errors.append(f'[{tag}] CONSOLE {m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(f'[{tag}] PAGEERROR {e}'))
    page.on('requestfailed', lambda r: errors.append(f'[{tag}] REQFAIL {r.url}'))

def check(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond: errors.append('CHECK FAIL: ' + msg)

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--no-sandbox', '--disable-dev-shm-usage'])
    ctx = browser.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
    page = ctx.new_page(); attach(page, 'desktop')

    # ── 1. 메인 ──
    page.goto(BASE + '/index.html', wait_until='networkidle'); page.wait_for_timeout(400)
    page.screenshot(path=f'{OUT}/01_index_desktop.png', full_page=True)
    page.screenshot(path=f'{OUT}/01b_index_hero_desktop.png', clip={'x': 0, 'y': 0, 'width': 1280, 'height': 900})

    first_cta = page.locator('.hero-cta a').first
    check(first_cta.get_attribute('href') == 'reading.html?category=newyear', '히어로 첫 CTA href = ' + str(first_cta.get_attribute('href')))
    check('신년운세' in first_cta.inner_text(), '히어로 첫 CTA 문구: ' + first_cta.inner_text())
    check('btn-gold' in (first_cta.get_attribute('class') or ''), '히어로 첫 CTA 골드 강조')
    ctas = page.locator('.hero-cta a').all_inner_texts()
    print('  CTA 순서:', ctas)

    nav = page.locator('.main-nav a').all_inner_texts()
    print('  NAV:', nav)
    check('신년운세' in nav[1] or '신년운세' in nav[0], '내비 신년운세가 사주풀이보다 앞')
    check(nav.index('사주풀이') > [i for i, t in enumerate(nav) if '신년운세' in t][0], '신년운세 내비 위치 < 사주풀이')
    hot = page.locator('.main-nav a.hot')
    check(hot.count() == 1 and hot.get_attribute('href') == 'reading.html?category=newyear', '내비 hot 강조 항목')

    mm = page.locator('.mm')
    check(mm.count() == 7, '원반 노드 7개 (기존 6 + 신년운세): ' + str(mm.count()))
    mm_txt = page.locator('.mm').all_inner_texts()
    print('  MANDALA:', [t.replace('\n', ' ') for t in mm_txt])
    top_a = page.evaluate("getComputedStyle(document.querySelector('.mm-wrap')).getPropertyValue('--a').trim()")
    top_txt = page.locator('.mm-wrap').first.inner_text()
    check('2027 신년운세' in top_txt, '12시 방향 노드 = ' + top_txt.replace('\n', ' '))
    for must in ['사업·창업', '출신·관운', '건강운', '재물·궁합', '디지털 부적', '대통령·국가리더십']:
        check(any(must in t for t in mm_txt), f'기존 코너 유지: {must}')
    check(page.locator('.mm.mm-hot').count() == 1 and page.locator('.mm.mm-hot').get_attribute('href') == 'reading.html?category=newyear', '원반 상단 신년운세 골드 강조')

    # 섹션 순서: #newyear 가 #fields 보다 먼저
    order = page.evaluate("Array.from(document.querySelectorAll('main > section')).map(s => s.id || s.className)")
    print('  SECTIONS:', order)
    check('newyear' in order and order.index('newyear') < order.index('fields'), '본문 첫 섹션 신년운세')
    ny_txt = page.locator('#newyear').inner_text()
    check('돈 방향' in ny_txt and '재물 흐름' in ny_txt, '신년운세 섹션에 돈 방향·재물 흐름 문구')
    check('금융·투자 자문' in ny_txt, '신년운세 섹션 법적 안내 문구')
    check(page.locator('#newyear a[href="reading.html?category=newyear"]').count() >= 1, '섹션 CTA 링크')

    # 법적 안전조치·카톡·인쇄 낙관 유지
    check(page.locator('.legal-strip').count() == 1, '법적 고지 스트립 유지')
    check(page.locator('.kakao-channel-fab, a[href*="pf.kakao.com"]').count() >= 1, '카톡 채널 버튼 유지')
    check(page.locator('.print-seal').count() == 1 and page.locator('.print-watermark').count() == 1, '인쇄 王 낙관·워터마크 유지')
    check('王' in page.locator('.print-seal').inner_text(), '인쇄 낙관 王')

    # i18n 전환 확인
    page.evaluate("J.applyLang('en')")
    check('2027 New Year' in page.locator('.main-nav a.hot').inner_text(), 'EN 내비: ' + page.locator('.main-nav a.hot').inner_text())
    check('money direction' in page.locator('#newyear').inner_text() or 'Money direction' in page.locator('#newyear').inner_text(), 'EN 신년운세 섹션 번역')
    page.evaluate("J.applyLang('ko')")

    # ── 2. 신년운세 결과 화면 (category=newyear) ──
    page.goto(BASE + '/reading.html?category=newyear', wait_until='networkidle'); page.wait_for_timeout(400)
    check(page.locator('#newyearBanner').is_visible(), 'category=newyear 배너 표시')
    check(page.locator('#modeBanner').is_hidden(), '선거 배너 숨김')
    check(page.locator('#categorySel').input_value() == 'newyear', '분야 선택 = newyear')
    page.fill('#nameInput', '조영덕')
    page.select_option('#yearSel', '1970'); page.select_option('#monthSel', '7'); page.select_option('#daySel', '20')
    page.check('#timeUnknownChk'); page.check('#consentChk')
    page.click('#submitBtn'); page.wait_for_selector('#result:not([hidden])'); page.wait_for_timeout(500)
    mp = page.locator('#moneyGuidePreview')
    check(mp.is_visible(), '돈 방향 미리보기 박스 표시')
    mp_txt = mp.inner_text()
    print('  PREVIEW:', mp_txt.replace('\n', ' | ')[:600])
    for kw in ['돈 방향', '재물이 모이는 방향', '돈이 들어오기 좋은 달', '지출·투자 조심할 달', '돈 버는 방식', '금융·투자 자문']:
        check(kw in mp_txt, f'미리보기 문구: {kw}')
    detail = page.locator('#detailContent').inner_text()
    print('  DETAIL HEAD:', detail.replace('\n', ' | ')[:400])
    for kw in ['💰 2027 정미년 돈 방향 · 재물 흐름 가이드', '① 재물이 모이는 방향', '② 돈이 좋은 시기', '③ 조심할 달', '④ 돈 버는 방식', '⑤ 현실 재무 팁', '금융·투자 자문', '원금·수익 보장이 아니며', '전문가 상담']:
        check(kw in detail, f'상세 리포트 문구: {kw}')
    check('is-unlocked' not in (page.locator('#detailWrap').get_attribute('class') or ''), '결제 전 상세 잠금 유지')
    page.screenshot(path=f'{OUT}/02_reading_newyear_result.png', full_page=True)
    page.locator('#moneyGuidePreview').scroll_into_view_if_needed()
    page.screenshot(path=f'{OUT}/02b_reading_newyear_money_preview.png', clip={'x': 0, 'y': 0, 'width': 1280, 'height': 900})

    # mode=newyear 별칭
    page.goto(BASE + '/reading.html?mode=newyear', wait_until='networkidle'); page.wait_for_timeout(300)
    check(page.locator('#categorySel').input_value() == 'newyear', 'mode=newyear 별칭 → newyear 분야')
    check(page.locator('#newyearBanner').is_visible(), 'mode=newyear 배너 표시')

    # 일반 모드에는 미리보기 숨김
    page.goto(BASE + '/reading.html', wait_until='networkidle'); page.wait_for_timeout(300)
    check(page.locator('#newyearBanner').is_hidden(), '일반 모드 배너 숨김')
    page.fill('#nameInput', '조영덕')
    page.select_option('#yearSel', '1970'); page.select_option('#monthSel', '7'); page.select_option('#daySel', '20')
    page.check('#timeUnknownChk'); page.check('#consentChk')
    page.click('#submitBtn'); page.wait_for_selector('#result:not([hidden])'); page.wait_for_timeout(300)
    check(page.locator('#moneyGuidePreview').is_hidden(), '일반 모드 돈 방향 미리보기 숨김')

    # ── 3. 모바일 ──
    mctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    mp_ = mctx.new_page(); attach(mp_, 'mobile')
    mp_.goto(BASE + '/index.html', wait_until='networkidle'); mp_.wait_for_timeout(400)
    mp_.screenshot(path=f'{OUT}/03_index_mobile.png', full_page=False)
    mp_.screenshot(path=f'{OUT}/03b_index_mobile_full.png', full_page=True)
    boxes = mp_.evaluate("""Array.from(document.querySelectorAll('.mm')).map(a => { const r = a.getBoundingClientRect(); return {t: a.innerText.replace(/\\n/g,' '), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)}; })""")
    print('  MOBILE MM:', boxes)
    overlaps = []
    for i in range(len(boxes)):
        for j in range(i+1, len(boxes)):
            a, b = boxes[i], boxes[j]
            if a['x'] < b['x'] + b['w'] and b['x'] < a['x'] + a['w'] and a['y'] < b['y'] + b['h'] and b['y'] < a['y'] + a['h']:
                overlaps.append((a['t'], b['t']))
    check(not overlaps, '모바일 원반 노드 겹침 없음: ' + str(overlaps))

    dboxes = page.evaluate("""Array.from(document.querySelectorAll('.mm')).map(a => { const r = a.getBoundingClientRect(); return {t: a.innerText.replace(/\\n/g,' '), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)}; })""")
    print('  DESKTOP MM:', dboxes)
    overlaps = []
    for i in range(len(dboxes)):
        for j in range(i+1, len(dboxes)):
            a, b = dboxes[i], dboxes[j]
            if a['x'] < b['x'] + b['w'] and b['x'] < a['x'] + a['w'] and a['y'] < b['y'] + b['h'] and b['y'] < a['y'] + a['h']:
                overlaps.append((a['t'], b['t']))
    check(not overlaps, '데스크톱 원반 노드 겹침 없음: ' + str(overlaps))

    browser.close()

print('\n== ERRORS ==')
for e in errors: print(e)
print('total errors:', len(errors))
