# -*- coding: utf-8 -*-
"""빠른 로드 점검: 모든 페이지 console error 0 확인"""
import threading, http.server, functools, os, sys, json
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PORT = 8791
class Silent(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Silent, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{PORT}'

PAGES = ['index.html', 'reading.html', 'reading.html?mode=election', 'presidential.html', 'daily.html', 'academy.html',
         'talisman.html', 'member.html', 'consultation.html', 'privacy.html', 'terms.html', 'refund.html', 'admin.html', 'offline.html', '404.html']

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--no-sandbox', '--disable-dev-shm-usage'])
    for mobile in (False, True):
        if mobile:
            ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        else:
            ctx = browser.new_context(viewport={'width': 1280, 'height': 900})
        for pg in PAGES:
            page = ctx.new_page()
            errs = []
            page.on('console', lambda m, errs=errs: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e, errs=errs: errs.append('PAGEERROR ' + str(e)))
            page.on('requestfailed', lambda r, errs=errs: errs.append('REQFAIL ' + r.url))
            page.goto(BASE + '/' + pg, wait_until='networkidle')
            page.wait_for_timeout(500)
            ov = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            title = page.title()
            print(('MOBILE ' if mobile else 'DESKTOP ') + pg, '| overflow', ov, '| errs', json.dumps(errs, ensure_ascii=False)[:300], '|', title[:40])
            page.close()
        ctx.close()
    browser.close()
srv.shutdown()
