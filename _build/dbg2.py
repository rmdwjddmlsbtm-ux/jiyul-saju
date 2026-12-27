import threading, http.server, functools
from playwright.sync_api import sync_playwright
ROOT='/workspace/work/jiyul-saju'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1', 8793), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'])
    pg=b.new_page(viewport={'width':1280,'height':900})
    pg.goto('http://127.0.0.1:8793/tarot.html', wait_until='networkidle'); pg.wait_for_timeout(400)
    pg.check('input[name=tarotMode][value=three]'); pg.click('#tarotShuffleBtn'); pg.wait_for_timeout(300)
    for i in range(3):
        pg.locator('.tcard-wrap .tcard').nth(i).click(); pg.wait_for_timeout(350)
    pg.wait_for_timeout(800)
    print(pg.evaluate("[...document.querySelectorAll('.tcd-follow')].map(e=>e.querySelectorAll('.chip-q').length)"))
    print(pg.evaluate("[...document.querySelectorAll('.tcd-follow-wrap')].map(e=>e.innerText.slice(0,120))"))
    b.close()
srv.shutdown()
