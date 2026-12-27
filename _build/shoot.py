# -*- coding: utf-8 -*-
"""지율 사이트 전체 흐름 검수 + 스크린샷 (reports/jiyul-saju-미리보기)"""
import threading, http.server, functools, os, sys, json, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = '/workspace/reports/jiyul-saju-미리보기'
os.makedirs(OUT, exist_ok=True)
PORT = 8792
class Silent(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Silent, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{PORT}'

errors = []
console_log = []
def attach(page, tag=''):
    def on_console(m):
        console_log.append((tag, m.type, m.text))
        if m.type == 'error':
            errors.append(f'[{tag}] CONSOLE {m.text}')
    page.on('console', on_console)
    page.on('pageerror', lambda e: errors.append(f'[{tag}] PAGEERROR {e}'))
    page.on('requestfailed', lambda r: errors.append(f'[{tag}] REQFAIL {r.url} {r.failure}'))

def check(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond:
        errors.append('CHECK FAIL: ' + msg)

def fill_reading(page, y, m, d, name='조영덕', consent=True, time_val=''):
    page.fill('#nameInput', name)
    page.select_option('#yearSel', str(y)); page.select_option('#monthSel', str(m)); page.select_option('#daySel', str(d))
    if time_val:
        page.fill('#exactTime', time_val)
    else:
        page.check('#timeUnknownChk')
    if consent:
        page.check('#consentChk')

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--no-sandbox', '--disable-dev-shm-usage'])
    ctx = browser.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=1, accept_downloads=True)
    page = ctx.new_page(); attach(page, 'desktop')

    # ── 1. 홈 ──
    page.goto(BASE + '/index.html', wait_until='networkidle'); page.wait_for_timeout(500)
    page.screenshot(path=f'{OUT}/01_index_desktop.png', full_page=True)
    check(page.locator('.mandala-core .core-wang').inner_text().strip() == '王', '홈 원반 중앙 「王」 표시')
    check(page.locator('.mm').count() == 7, '홈 원반 7개 코너 메뉴 (2027 신년운세 + 기존 6)')
    check(page.locator('.hero-cta a').first.get_attribute('href') == 'reading.html?category=newyear', '히어로 첫 CTA = 2027 신년운세')
    check('Naver' not in page.title(), 'title ok')

    # ── 2. 사주풀이 (일반) ──
    page.goto(BASE + '/reading.html', wait_until='networkidle'); page.wait_for_timeout(300)
    page.screenshot(path=f'{OUT}/03_reading_input_desktop.png', full_page=True)
    fill_reading(page, 1970, 7, 20)
    # 동의 없이 제출 → 오류 확인
    page.uncheck('#consentChk')
    page.click('#submitBtn'); page.wait_for_timeout(200)
    check('동의' in page.inner_text('#formMsg'), '동의 체크 없이는 조회 차단: ' + page.inner_text('#formMsg')[:40])
    page.check('#consentChk')
    page.check('#alertOptInChk'); page.fill('#alertContactInput', 'test@jiyul.kr')
    page.click('#submitBtn'); page.wait_for_selector('#result:not([hidden])'); page.wait_for_timeout(400)
    pillars_txt = page.inner_text('#pillars').replace('\n', ' ')
    check('庚戌' in pillars_txt and '癸未' in pillars_txt and '辛丑' in pillars_txt, '1970-07-20 4주: ' + pillars_txt[:80])
    page.screenshot(path=f'{OUT}/04_reading_general_result_desktop.png', full_page=True)
    locked_cls = page.evaluate("document.getElementById('detailWrap').className")
    check('is-unlocked' not in locked_cls, '결제 전 상세 리포트 잠금 유지')
    # 페이월 모달
    page.click('#paywallBtn'); page.wait_for_timeout(300)
    check(page.locator('#jiyulModal.is-open').count() == 1, '5,000원 결제 안내 모달 열림')
    check(page.locator('#payOpenLink').get_attribute('href') == 'https://dangttuk.kr/surl/O/95', '5,000원 결제 링크 O/95 연결')
    page.screenshot(path=f'{OUT}/06_reading_pay_modal_desktop.png', full_page=False)
    page.click('#jiyulModal .modal-x'); page.wait_for_timeout(200)
    # ICS 다운로드
    with page.expect_download() as dl:
        page.click('#icsBtn')
    d1 = dl.value; ics_path = f'{OUT}/../jiyul-saju-미리보기/_sample_transition.ics'
    d1.save_as(ics_path)
    ics_txt = open(ics_path, encoding='utf-8').read()
    check('BEGIN:VEVENT' in ics_txt and 'VCALENDAR' in ics_txt, '전환점 .ics 다운로드 (' + str(len(ics_txt)) + '바이트)')
    # QA: 잠금 해제 상태 화면(검수용 DOM 클래스만 제거)
    page.evaluate("document.getElementById('detailWrap').classList.add('is-unlocked')")
    page.wait_for_timeout(200)
    page.screenshot(path=f'{OUT}/05_reading_report_unlocked_desktop.png', full_page=True)
    # 인쇄 미디어 마크 확인 (해제 상태)
    page.emulate_media(media='print'); page.wait_for_timeout(300)
    pm = page.evaluate("(function(){var w=document.querySelector('.print-watermark'), s=document.querySelector('.print-seal'); var cw=getComputedStyle(w), cs=getComputedStyle(s); return {w: cw.display, s: cs.display, wRect: w.getBoundingClientRect().width, sColor: cs.color};})()")
    check(pm['w'] == 'block' and pm['s'] == 'flex', '인쇄 미디어에서 중앙 王 워터마크·붉은 낙관 표시: ' + json.dumps(pm))
    page.evaluate('window.scrollTo(0,0)'); page.wait_for_timeout(150)
    page.screenshot(path=f'{OUT}/20_reading_print_marks.png', full_page=True)
    page.pdf(path=f'{OUT}/20_reading_print_marks.pdf', format='A4', print_background=True)
    page.emulate_media(media='screen')
    page.evaluate("document.getElementById('detailWrap').classList.remove('is-unlocked')")
    # 저장 버튼(비로그인 → member로 안내)
    # VIP 버튼 → 드래프트 저장 후 면담 페이지 이동
    page.fill('#vipMemo', '사업 확장 시기와 건강을 함께 여쭙고 싶습니다.')
    page.click('#vipVideoBtn'); page.wait_for_url('**/consultation.html?mode=video'); page.wait_for_timeout(400)
    check(page.locator('#csGate').is_visible(), '비로그인 상태 consultation → 회원 로그인 게이트 표시')
    page.screenshot(path=f'{OUT}/13a_consultation_gate_desktop.png', full_page=False)
    check(page.locator('#csGateLink').get_attribute('href').startswith('member.html?next='), '게이트 로그인 링크에 next 전달')

    # ── 3. 선거·관운 모드 ──
    page.goto(BASE + '/reading.html?mode=election', wait_until='networkidle'); page.wait_for_timeout(300)
    check(page.locator('#modeBanner').is_visible(), '선거·관운 모드 배너 표시')
    check(page.locator('#categorySel').is_disabled(), '선거 모드에서 분야 선택 잠금')
    fill_reading(page, 1970, 7, 20)
    page.click('#submitBtn'); page.wait_for_selector('#result:not([hidden])'); page.wait_for_timeout(300)
    check('99,000원' in page.inner_text('#paywallPrice'), '선거·관운 페이월 가격 99,000원')
    ep = page.inner_text('#electionPreview')
    check('관성' in ep and '인성' in ep, '선거 무료 맛보기 관성·인성 요약 표시')
    page.screenshot(path=f'{OUT}/07_reading_election_desktop.png', full_page=True)
    page.click('#paywallBtn'); page.wait_for_timeout(250)
    page.screenshot(path=f'{OUT}/07b_reading_election_pay_modal.png', full_page=False)
    page.click('#jiyulModal .modal-x')

    # ── 4. 생활 운세 8종 (합격운) ──
    page.goto(BASE + '/reading.html?category=exam', wait_until='networkidle'); page.wait_for_timeout(300)
    check(page.locator('#categorySel').input_value() == 'exam', 'URL category=exam 반영')
    fill_reading(page, 1995, 1, 15, '김하늘', time_val='14:30')
    page.click('#submitBtn'); page.wait_for_selector('#result:not([hidden])'); page.wait_for_timeout(300)
    check('합격운' in page.inner_text('#resBirth'), '합격운·시험운 결과 표시: ' + page.inner_text('#resBirth'))
    page.evaluate("document.getElementById('detailWrap').classList.add('is-unlocked')"); page.wait_for_timeout(200)
    page.screenshot(path=f'{OUT}/08_reading_topic_exam_desktop.png', full_page=True)

    # ── 5. 회원가입 ──
    page.goto(BASE + '/member.html', wait_until='networkidle'); page.wait_for_timeout(300)
    page.fill('#suName', '테스트원'); page.fill('#suPhone', '010-0000-0000'); page.fill('#suEmail', 'test@jiyul.kr')
    page.fill('#suPw', '1234'); page.fill('#suPw2', '1234'); page.check('#suAgree')
    page.click('#signupForm button[type=submit]'); page.wait_for_selector('#memberPortal:not([hidden])'); page.wait_for_timeout(300)
    check('테스트원' in page.inner_text('#pfName'), '회원가입 후 포털 표시')
    page.screenshot(path=f'{OUT}/12_member_portal_desktop.png', full_page=True)

    # ── 6. VIP 면담 신청 (로그인 후, 드래프트 유지) ──
    page.goto(BASE + '/consultation.html?mode=video', wait_until='networkidle'); page.wait_for_timeout(300)
    check(page.locator('#csFormCard').is_visible() and not page.locator('#csGate').is_visible(), '로그인 후 VIP 신청서 표시')
    draft_txt = page.inner_text('#draftBox')
    check('庚戌' in draft_txt and '사업 확장' in draft_txt, 'VIP 폼에 사주·메모 자동 전달: ' + draft_txt[:70].replace('\n', ' '))
    page.fill('#csPhone', '010-0000-0000'); page.fill('#csPreferred', '2026-12-30T14:00')
    page.check('#csConsentChk'); page.click('#csSubmit'); page.wait_for_selector('#csDone:not([hidden])'); page.wait_for_timeout(300)
    brief = page.inner_text('#briefText')
    check('[지율 VIP 면담 브리핑]' in brief and '庚戌' in brief and '사업 확장' in brief, 'VIP 브리핑 자동 생성')
    with page.expect_download() as dl2:
        page.click('#briefCsvBtn')
    dl2.value.save_as(f'{OUT}/_sample_vip_brief.csv')
    page.screenshot(path=f'{OUT}/13_consultation_done_desktop.png', full_page=True)
    page.click('#csPayBtn'); page.wait_for_timeout(250)
    page.screenshot(path=f'{OUT}/13b_consultation_pay_modal.png', full_page=False)
    page.click('#jiyulModal .modal-x')

    # ── 7. 내 사주 보관함 저장 확인 + 홈 질문 ──
    page.goto(BASE + '/reading.html', wait_until='networkidle'); page.wait_for_timeout(200)
    fill_reading(page, 1970, 7, 20); page.click('#submitBtn'); page.wait_for_selector('#result:not([hidden])'); page.wait_for_timeout(200)
    page.click('#saveSajuBtn'); page.wait_for_timeout(300)
    check(page.locator('#saveSajuBtn').is_disabled(), '회원 사주 보관함 저장 완료')
    page.goto(BASE + '/index.html#ask', wait_until='networkidle'); page.wait_for_timeout(400)
    check(page.locator('#askFormBox').is_visible(), '로그인 후 홈 「무엇이든 물어보세요」 폼 표시')
    page.fill('#askQuestion', '내년에 사업을 넓혀도 될까요? 시기는 언제가 좋을까요?')
    page.click('#askSubmit'); page.wait_for_selector('#askAnswerWrap:not([hidden])'); page.wait_for_timeout(200)
    ans = page.inner_text('#askAnswerText')
    check('사업·창업운' in ans or '사업' in ans, '자유 질문 자동 명리 참고 답변 생성 (' + str(len(ans)) + '자)')
    page.screenshot(path=f'{OUT}/22_index_ask_answer_desktop.png', full_page=False)

    # ── 8. 관리자 ──
    page.goto(BASE + '/admin.html', wait_until='networkidle'); page.wait_for_timeout(400)
    stats = page.inner_text('#adminStats').replace('\n', ' ')
    check('최근 조회 기록' in stats and 'VIP 면담' in stats, '관리자 통계 표시: ' + stats[:90])
    page.screenshot(path=f'{OUT}/14_admin_desktop.png', full_page=True)
    tabs_count = page.locator('#secReadings [data-filter]').count()
    check(tabs_count == 6, '관리자 조회이력 필터 6종')
    # CSV 다운로드
    with page.expect_download() as dl3:
        page.click('#secReadings [data-filter="all"]'); page.wait_for_timeout(150); page.click('#csvReadings')
    dl3.value.save_as(f'{OUT}/_sample_readings.csv')
    with page.expect_download() as dl4:
        page.click('#csvAlerts')
    dl4.value.save_as(f'{OUT}/_sample_alert_targets.csv')
    print('admin alerts text:', page.locator('#secAlerts').inner_text()[:120].replace('\n', ' '))

    # ── 9. 오늘의 사주 ──
    page.goto(BASE + '/daily.html', wait_until='networkidle'); page.wait_for_timeout(300)
    page.fill('#dName', '조영덕'); page.select_option('#dYearSel', '1970'); page.select_option('#dMonthSel', '7'); page.select_option('#dDaySel', '20')
    page.check('#dTimeUnknownChk'); page.check('#dConsentChk'); page.check('#dAlertChk'); page.fill('#dAlertContact', 'test@jiyul.kr')
    page.click('#dailySubmitBtn'); page.wait_for_selector('#dailyResult:not([hidden])'); page.wait_for_timeout(400)
    score = page.inner_text('#dScoreNum'); advice = page.inner_text('#dAdvice')
    check(score.isdigit() and int(score) >= 32, '오늘의 기운 점수 표시: ' + score)
    print('daily:', page.inner_text('#dDateLabel'), '|', score, '|', advice[:90])
    print('daily pillars:', page.inner_text('#dYearP'), page.inner_text('#dMonthP'), page.inner_text('#dDayP'), '| hours:', page.inner_text('#dHours')[:120].replace('\n', ' '))
    page.screenshot(path=f'{OUT}/15_daily_desktop.png', full_page=True)
    page.click('#dayTabs button[data-day="-1"]'); page.wait_for_timeout(200)
    print('yesterday:', page.inner_text('#dDateLabel'), page.inner_text('#dScoreNum'))
    page.click('#dayTabs button[data-day="1"]'); page.wait_for_timeout(200)
    print('tomorrow:', page.inner_text('#dDateLabel'), page.inner_text('#dScoreNum'))
    page.click('#dayTabs button[data-day="0"]'); page.wait_for_timeout(200)
    with page.expect_download() as dl5:
        page.click('#icsDailyBtn')
    dl5.value.save_as(f'{OUT}/_sample_daily.ics')
    icsd = open(f'{OUT}/_sample_daily.ics', encoding='utf-8').read()
    check('RRULE:FREQ=DAILY' in icsd, '매일 반복 .ics (RRULE:FREQ=DAILY) 생성')

    # ── 10. 명리 강의실 ──
    page.goto(BASE + '/academy.html', wait_until='networkidle'); page.wait_for_timeout(500)
    n_lessons = page.locator('#acList .card').count()
    check(n_lessons >= 3, '강의실 초급 강좌 목록 로드: ' + str(n_lessons) + '개')
    page.click('[data-open="L001"]'); page.wait_for_timeout(300)
    check(page.locator('#acDetail').is_visible(), '강좌 상세 열림')
    page.check('input[name="q0"][value="1"]'); page.check('input[name="q1"][value="2"]')
    page.click('#acQuiz button[type="submit"]'); page.wait_for_timeout(200)
    qmsg = page.inner_text('#acQuizMsg')
    check('2 / 2' in qmsg, '퀴즈 채점: ' + qmsg)
    page.click('#acCompleteBtn'); page.wait_for_timeout(200)
    check('완료 1 /' in page.inner_text('#acProgText'), '수강 완료 진도율: ' + page.inner_text('#acProgText'))
    page.screenshot(path=f'{OUT}/17_academy_desktop.png', full_page=True)

    # ── 11. 대통령·국가리더십 특별관 ──
    page.goto(BASE + '/presidential.html', wait_until='networkidle'); page.wait_for_timeout(300)
    page.click('.role-card:has(input[name="role"][value="activist"]) .rc-in')
    page.fill('#pNameInput', '조영덕'); page.select_option('#pYearSel', '1970'); page.select_option('#pMonthSel', '7'); page.select_option('#pDaySel', '20')
    page.check('#pTimeUnknownChk'); page.check('#presConsentChk')
    page.check('#partnerOn'); page.fill('#ptNameInput', '후보자'); page.fill('#ptBirthInput', '1962-03-15')
    page.click('#presSubmitBtn'); page.wait_for_selector('#presResult:not([hidden])'); page.wait_for_timeout(400)
    check('운동원' in page.inner_text('#presRoleTitle'), '대통령 특별관 역할(운동원) 반영: ' + page.inner_text('#presRoleTitle'))
    pv = page.inner_text('#presPreview')
    check('운동원' in pv, '대통령 무료 맛보기 표시')
    page.click('#presPayBtn'); page.wait_for_timeout(250)
    check('5,000,000원' in page.inner_text('#jiyulModalPanel'), '대통령 특별관 5,000,000원 결제 안내 모달')
    page.screenshot(path=f'{OUT}/19_presidential_pay_modal.png', full_page=False)
    page.click('#jiyulModal .modal-x')
    page.evaluate("document.getElementById('presDetailWrap').classList.add('is-unlocked')"); page.wait_for_timeout(200)
    det = page.inner_text('#presDetailContent')
    check('오행 궁합' in det, '대통령 특별관 리포트(팀 궁합 포함) 생성')
    page.screenshot(path=f'{OUT}/18_presidential_result_desktop.png', full_page=True)

    # ── 12. 부적 ──
    page.goto(BASE + '/talisman.html', wait_until='networkidle'); page.wait_for_timeout(400)
    page.fill('#tlName', '조영덕'); page.fill('#tlHanja', '趙永德'); page.fill('#tlBirth', '1970-07-20'); page.fill('#tlWish', '사업이 번창하고 가정이 평안하기를')
    page.click('.tl-type:has(input[name="tlType"][value="1"]) span'); page.wait_for_timeout(300)
    check(page.locator('#dlPdfBtn').is_disabled(), '결제 전 부적 다운로드 잠금')
    page.screenshot(path=f'{OUT}/10_talisman_preview_desktop.png', full_page=True)
    page.click('#buyBtn'); page.wait_for_timeout(300)
    check('50,000원' in page.inner_text('#jiyulModalPanel'), '부적 50,000원 결제 안내 모달')
    page.screenshot(path=f'{OUT}/10b_talisman_pay_modal.png', full_page=False)
    page.click('#jiyulModal .modal-x')
    locked_dl = page.evaluate("(function(){var b=document.getElementById('dlPngBtn'); return b.disabled;})()")
    check(locked_dl is True, '미결제 상태에서 내려받기 차단 유지')
    # QA: 서버 검증 함수 스텁(프로덕션 코드에는 verified=false 유지) → 해제·다운로드 동작 검증
    unlocked = page.evaluate("(function(){ window.PAYMENT_CONFIG.verified = true; window.PAYMENT_CONFIG.verify = function(){ return Promise.resolve(true); }; return window.JIYUL_TALISMAN.unlockWithOrder('QA-ORDER'); })()")
    page.wait_for_timeout(500)
    check(page.evaluate("!document.getElementById('dlPngBtn').disabled"), '결제 검증 후 부적 다운로드 개방(작업 검증)')
    page.screenshot(path=f'{OUT}/11_talisman_paid_desktop.png', full_page=True)
    for btn, fname in [('#dlPngBtn', '_sample_talisman.png'), ('#dlPdfBtn', '_sample_talisman.pdf'), ('#dlWallBtn', '_sample_talisman_wall.png')]:
        with page.expect_download() as dlx:
            page.click(btn)
        dlx.value.save_as(f'{OUT}/{fname}')
        print('downloaded', fname, os.path.getsize(f'{OUT}/{fname}'), 'bytes')

    # ── 13. 언어 전환 (내장 6개) ──
    page.goto(BASE + '/index.html', wait_until='networkidle'); page.wait_for_timeout(300)
    page.select_option('#langSelect', 'en'); page.wait_for_timeout(300)
    nav_home = page.locator('#mainNav a, .main-nav a').first.inner_text()
    check('Home' in nav_home, '언어 EN 전환: ' + nav_home)
    page.screenshot(path=f'{OUT}/21_index_lang_en.png', full_page=False)
    page.select_option('#langSelect', 'ko'); page.wait_for_timeout(200)

    ctx.close()

    # ── 모바일 ──
    mctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, accept_downloads=True)
    mp = mctx.new_page(); attach(mp, 'mobile')
    mp.goto(BASE + '/index.html', wait_until='networkidle'); mp.wait_for_timeout(400)
    mp.screenshot(path=f'{OUT}/02_index_mobile.png', full_page=True)
    ov = mp.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check(ov <= 0, '모바일 홈 가로 스크롤 없음 (overflow ' + str(ov) + ')')
    mp.goto(BASE + '/reading.html?category=business', wait_until='networkidle'); mp.wait_for_timeout(300)
    fill_reading(mp, 1995, 1, 15, '김하늘', time_val='14:30')
    mp.click('#submitBtn'); mp.wait_for_selector('#result:not([hidden])'); mp.wait_for_timeout(300)
    mp.evaluate("document.getElementById('detailWrap').classList.add('is-unlocked')"); mp.wait_for_timeout(200)
    mp.screenshot(path=f'{OUT}/09_reading_mobile_result.png', full_page=True)
    ov2 = mp.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check(ov2 <= 0, '모바일 사주결과 가로 스크롤 없음 (overflow ' + str(ov2) + ')')
    mp.goto(BASE + '/talisman.html', wait_until='networkidle'); mp.wait_for_timeout(400)
    mp.fill('#tlName', '김하늘'); mp.fill('#tlWish', '합격과 건강을 기원합니다')
    mp.wait_for_timeout(200)
    mp.screenshot(path=f'{OUT}/10c_talisman_mobile.png', full_page=True)
    mp.goto(BASE + '/daily.html', wait_until='networkidle'); mp.wait_for_timeout(300)
    mp.fill('#dName', '김하늘'); mp.select_option('#dYearSel', '1995'); mp.select_option('#dMonthSel', '1'); mp.select_option('#dDaySel', '15')
    mp.check('#dConsentChk'); mp.click('#dailySubmitBtn'); mp.wait_for_selector('#dailyResult:not([hidden])'); mp.wait_for_timeout(300)
    mp.screenshot(path=f'{OUT}/16_daily_mobile.png', full_page=True)
    mp.goto(BASE + '/academy.html', wait_until='networkidle'); mp.wait_for_timeout(400)
    mp.click('#acLevelTabs button:nth-child(2)'); mp.wait_for_timeout(250)
    mp.click('[data-open="L004"]'); mp.wait_for_timeout(300)
    mp.screenshot(path=f'{OUT}/17b_academy_mobile.png', full_page=True)
    mctx.close()

    browser.close()

srv.shutdown()
print('\n=== ERRORS (' + str(len(errors)) + ') ===')
for e in errors:
    print(' -', e)
with open(f'{OUT}/_console_log.json', 'w', encoding='utf-8') as f:
    json.dump({'errors': errors, 'console': console_log[:200]}, f, ensure_ascii=False, indent=1)
