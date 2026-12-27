import threading, http.server, functools
from playwright.sync_api import sync_playwright
ROOT='/workspace/work/jiyul-saju'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1', 8792), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'])
    pg=b.new_page(viewport={'width':1280,'height':900})
    msgs=[]
    pg.on('console', lambda m: msgs.append(m.type+': '+m.text))
    pg.on('pageerror', lambda e: msgs.append('PAGEERR '+str(e)))
    pg.goto('http://127.0.0.1:8792/tarot.html', wait_until='networkidle')
    pg.wait_for_timeout(500)
    pg.check('input[name=tarotMode][value=three]')
    pg.click('#tarotShuffleBtn'); pg.wait_for_timeout(300)
    print('wraps', pg.locator('.tcard-wrap').count(), 'state', pg.evaluate("window.JIYUL_TAROT.state.flipped"))
    for i in range(3):
        pg.locator('.tcard-wrap .tcard').nth(i).click()
        pg.wait_for_timeout(400)
        print(i, 'clicks flipped=', pg.evaluate("window.JIYUL_TAROT.state.flipped"), 'classes=', pg.evaluate("[...document.querySelectorAll('.tcard-wrap')].map(e=>e.className)"))
    pg.wait_for_timeout(800)
    print('hidden', pg.evaluate("document.getElementById('tarotResult').hidden"))
    print('\n'.join(msgs[-15:]))
    b.close()
srv.shutdown()
