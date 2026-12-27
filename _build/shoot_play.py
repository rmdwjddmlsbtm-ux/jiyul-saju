# -*- coding: utf-8 -*-
"""플레이 스토어 휴대폰 스크린샷 1080x1920 (360x640 @3x)"""
import threading, http.server, functools, os
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = '/workspace/documents/지율_플레이스토어_등록패키지_2026-12-27/screenshots'
os.makedirs(OUT, exist_ok=True)
PORT = 8801
class Silent(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Silent, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{PORT}'

def shot(page, name):
    page.screenshot(path=f'{OUT}/{name}.png')
    print('saved', name)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox', '--disable-dev-shm-usage'])
    c = b.new_context(viewport={'width': 360, 'height': 640}, device_scale_factor=3, is_mobile=True, has_touch=True)
    pg = c.new_page()
    pg.goto(BASE + '/index.html', wait_until='networkidle'); pg.wait_for_timeout(500)
    shot(pg, '01_홈_만세력원반')
    pg.goto(BASE + '/reading.html', wait_until='networkidle'); pg.wait_for_timeout(300)
    pg.fill('#nameInput', '김하늘'); pg.select_option('#yearSel', '1995'); pg.select_option('#monthSel', '1'); pg.select_option('#daySel', '15')
    pg.fill('#exactTime', '14:30'); pg.check('#consentChk'); pg.click('#submitBtn')
    pg.wait_for_selector('#result:not([hidden])'); pg.wait_for_timeout(400)
    pg.evaluate("window.scrollTo(0, document.getElementById('result').offsetTop - 10)"); pg.wait_for_timeout(200)
    shot(pg, '02_사주팔자_4주8자')
    pg.evaluate("document.getElementById('detailWrap').classList.add('is-unlocked'); window.scrollTo(0, document.getElementById('detailWrap').offsetTop - 60)"); pg.wait_for_timeout(250)
    shot(pg, '03_정밀_리포트')
    pg.goto(BASE + '/reading.html?mode=election', wait_until='networkidle'); pg.wait_for_timeout(300)
    pg.fill('#nameInput', '김하늘'); pg.select_option('#yearSel', '1962'); pg.select_option('#monthSel', '3'); pg.select_option('#daySel', '15')
    pg.check('#timeUnknownChk'); pg.check('#consentChk'); pg.click('#submitBtn')
    pg.wait_for_selector('#result:not([hidden])'); pg.wait_for_timeout(400)
    pg.evaluate("window.scrollTo(0, document.getElementById('electionPreview').offsetTop - 70)"); pg.wait_for_timeout(200)
    shot(pg, '04_선거_관운_리더십')
    pg.goto(BASE + '/daily.html', wait_until='networkidle'); pg.wait_for_timeout(300)
    pg.fill('#dName', '김하늘'); pg.select_option('#dYearSel', '1995'); pg.select_option('#dMonthSel', '1'); pg.select_option('#dDaySel', '15')
    pg.check('#dTimeUnknownChk'); pg.check('#dConsentChk'); pg.click('#dailySubmitBtn')
    pg.wait_for_selector('#dailyResult:not([hidden])'); pg.wait_for_timeout(400)
    pg.evaluate("window.scrollTo(0, document.getElementById('dailyResult').offsetTop - 10)"); pg.wait_for_timeout(200)
    shot(pg, '05_오늘의_사주_매일알림')
    pg.goto(BASE + '/talisman.html', wait_until='networkidle'); pg.wait_for_timeout(400)
    pg.fill('#tlName', '김하늘'); pg.fill('#tlWish', '합격과 건강을 기원합니다'); pg.wait_for_timeout(300)
    shot(pg, '06_맞춤_디지털_부적')
    pg.goto(BASE + '/academy.html', wait_until='networkidle'); pg.wait_for_timeout(500)
    pg.evaluate("window.scrollTo(0, document.getElementById('acList').offsetTop - 120)"); pg.wait_for_timeout(200)
    shot(pg, '07_명리_강의실')
    pg.goto(BASE + '/presidential.html', wait_until='networkidle'); pg.wait_for_timeout(300)
    pg.evaluate("window.scrollTo(0, document.querySelector('.hero').offsetTop + 260)"); pg.wait_for_timeout(200)
    shot(pg, '08_대통령_국가리더십_특별관')
    b.close()
srv.shutdown()
