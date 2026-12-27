import threading, http.server, functools, json
from playwright.sync_api import sync_playwright

ROOT='/workspace/work/jiyul-saju'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1', 8791), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE='http://127.0.0.1:8791'
SHOT='/workspace/work/jiyul-pay-2026-12-27'

errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=b.new_context(viewport={'width':1280,'height':900})
    pg=ctx.new_page()
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto(BASE+'/tarot.html', wait_until='networkidle', timeout=60000)
    pg.wait_for_timeout(800)
    print('title', pg.title())
    # check 78 deck data
    print('cards', pg.evaluate("window.JIYUL_TAROT.CARDS.length"), 'topics', pg.locator('#tarotTopic option').count())
    # mode: three
    pg.check('input[name=tarotMode][value=three]')
    pg.select_option('#tarotTopic', 'career')
    pg.click('#tarotShuffleBtn')
    pg.wait_for_timeout(400)
    print('deck cards', pg.locator('.tcard-wrap').count())
    # flip all
    for i in range(3):
        pg.locator('.tcard-wrap .tcard').nth(i).click()
        pg.wait_for_timeout(350)
    pg.wait_for_timeout(900)
    print('result hidden?', pg.evaluate("document.getElementById('tarotResult').hidden"))
    print('locked class', pg.get_attribute('#tarotLocked','class'))
    print('paywall visible', pg.locator('#tarotPaywall').is_visible())
    txt = pg.inner_text('#tarotResult')
    print('has story', '세 장의 흐름' in txt, 'has core card', '가장 강하게 작용하는 핵심 카드' in txt)
    pg.screenshot(path=SHOT+'/tarot_three_locked.png', full_page=False)
    # simulate unlocked (QA only, no payment)
    pg.evaluate("document.getElementById('tarotLocked').classList.add('is-unlocked')")
    pg.wait_for_timeout(200)
    pg.locator('.chip-q').first.click()
    pg.wait_for_timeout(200)
    print('answer count', pg.locator('.tcd-answer').count())
    pg.screenshot(path=SHOT+'/tarot_three_unlocked_QA.png', full_page=True)
    # pay modal
    pg.evaluate("document.getElementById('tarotLocked').classList.remove('is-unlocked')")
    pg.click('#tarotPayBtn')
    pg.wait_for_timeout(500)
    print('modal open', pg.locator('#jiyulModal.is-open').count(), ' | pay link:', pg.get_attribute('#payOpenLink','href') if pg.locator('#payOpenLink').count() else None)
    pg.screenshot(path=SHOT+'/tarot_pay_modal.png')
    pg.keyboard.press('Escape')
    # one-card mode
    pg.check('input[name=tarotMode][value=one]')
    pg.click('#tarotShuffleBtn'); pg.wait_for_timeout(300)
    pg.locator('.tcard-wrap .tcard').first.click(); pg.wait_for_timeout(1000)
    t2=pg.inner_text('#tarotResult')
    print('one mode preview:', '오늘의 메시지' in t2, '| locked', pg.get_attribute('#tarotLocked','class'))
    # topic mode
    pg.check('input[name=tarotMode][value=topic]')
    pg.select_option('#tarotTopic','money')
    pg.click('#tarotShuffleBtn'); pg.wait_for_timeout(300)
    for i in range(3):
        pg.locator('.tcard-wrap .tcard').nth(i).click(); pg.wait_for_timeout(300)
    pg.wait_for_timeout(900)
    print('topic:', '「재물·투자」 주제별 심층 리딩' in pg.inner_text('#tarotResult'))
    print('ERR', errs[:10])
    b.close()
srv.shutdown()
