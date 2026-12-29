# -*- coding: utf-8 -*-
"""지율 (知律 · JIYUL) 정적 사이트 빌더
   _build/pages/{name}.html  + 공통 헤더/푸터/인쇄마크/SEO 메타 → 레포 루트 {name}.html"""
import os, json, io

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PAGES_DIR = os.path.join(ROOT, '_build', 'pages')
BASE = 'https://jiyul.dangttuk.kr/'
VER = '20261229a'


def esc(s):
    return (s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;'))


NAV = [
    ('home', 'index.html', 'nav.home', '홈'),
    ('newyear', 'reading.html?category=newyear', 'nav.newyear', '🐏 2027 신년운세', 'hot'),
    ('reading', 'reading.html', 'nav.reading', '사주풀이'),
    ('election', 'reading.html?mode=election', 'nav.election', '선거·관운'),
    ('presidential', 'presidential.html', 'nav.presidential', '대통령 특별관'),
    ('daily', 'daily.html', 'nav.daily', '☀️ 오늘의 사주'),
    ('academy', 'academy.html', 'nav.academy', '🎓 명리 강의실'),
    ('talisman', 'talisman.html', 'nav.talisman', '맞춤 부적'),
    ('tarot', 'tarot.html', 'nav.tarot', '🔮 타로 리딩'),
    ('member', 'member.html', 'nav.member', '회원'),
    ('consultation', 'consultation.html', 'nav.consultation', 'VIP 면담'),
]

FAMILY = [
    ('한국JJ인재개발진흥원', 'https://한국jj인재개발진흥원.com'),
    ('당뚝마을', 'https://dangttuk.kr'),
    ('긍정의 뉴스', 'https://news.w-love.co.kr'),
    ('대한스포츠문화교육협회', 'https://www.대한스포츠문화교육협회.com/'),
    ('소상공인일자리지원센터', 'https://job.dangttuk.kr/'),
    ('케이푸드건강문화연구소', 'https://jjkorea.re.kr'),
    ('글로벌 인연', 'https://culture.dangttuk.kr/'),
]

HEADER = '''<a class="skip-link" href="#main">본문 바로가기</a>
<header class="site-head">
  <div class="head-in">
    <a class="brand" href="index.html" aria-label="지율 知律 홈">
      <span class="brand-seal notranslate" aria-hidden="true">王</span>
      <span class="brand-txt"><strong><span class="notranslate">지율</span><span class="lat notranslate">JIYUL</span></strong><small data-i18n="brand.sub">사주팔자 · 선거관운 · 대통령운 · 맞춤 부적</small></span>
    </a>
    <div class="head-right">
      <span class="auth-slot" id="authSlot"></span>
      <label class="lang-wrap"><span class="sr-only" data-i18n="lang.label">언어 선택</span>
        <select id="langSelect" aria-label="Language / 언어 선택">
          <option value="ko">한국어 KO</option>
          <option value="en">English EN</option>
          <option value="ja">日本語 JA</option>
          <option value="zh">中文 ZH</option>
          <option value="vi">Tiếng Việt VI</option>
          <option value="th">ภาษาไทย TH</option>
          <optgroup label="🌐 100+ languages (Google Translate)" id="langExtraGroup"></optgroup>
        </select>
      </label>
    </div>
  </div>
  <nav class="main-nav" aria-label="주요 메뉴">
    __NAV__
  </nav>
</header>
<div class="lang-banner" id="langBanner" hidden></div>
'''

FOOTER = '''<footer class="site-foot">
  <div class="wrap">
    <div class="foot-brand"><span class="brand-seal notranslate" aria-hidden="true">王</span><div><strong>지율 知律 · JIYUL</strong><small>사주팔자 · 선거관운 · 대통령운 · 맞춤 부적 · 1:1 VIP 면담</small></div></div>
    <div class="foot-sec"><h4 data-i18n="ft.family">패밀리 사이트</h4>
      <ul class="family-links">__FAMILY__</ul>
    </div>
    <ul class="foot-links">
      <li><a class="kakao-foot-link" href="https://pf.kakao.com/_ZubkX/friend" target="_blank" rel="noopener">💬 카톡 채널 추가</a></li>
      <li><a href="reading.html?category=newyear" data-i18n="nav.newyear">🐏 2027 신년운세</a></li>
      <li><a href="reading.html" data-i18n="nav.reading">사주풀이</a></li>
      <li><a href="reading.html?mode=election" data-i18n="nav.election">선거·관운</a></li>
      <li><a href="presidential.html" data-i18n="nav.presidential">대통령 특별관</a></li>
      <li><a href="daily.html" data-i18n="nav.daily">☀️ 오늘의 사주</a></li>
      <li><a href="talisman.html" data-i18n="nav.talisman">맞춤 부적</a></li>
      <li><a href="tarot.html" data-i18n="nav.tarot">🔮 타로 리딩</a></li>
      <li><a href="terms.html" data-i18n="ft.terms">이용약관</a></li>
      <li><a href="privacy.html" data-i18n="ft.privacy">개인정보처리방침</a></li>
      <li><a href="refund.html" data-i18n="ft.refund">환불·청약철회</a></li>
      <li><a href="legal.html" data-i18n="ft.legal">법적 고지/면책</a></li>
      <li><a href="consultation.html" data-i18n="ft.consult">VIP 면담 신청</a></li>
      <li><a href="admin.html" data-i18n="ft.admin">관리자</a></li>
    </ul>
    <p class="foot-biz">긍정의 뉴스 513-17-76440 · 대표 조영덕 · 경북 구미시 형곡로41길 11 · 054-443-6655 · 이메일 rmdwjddmlsbtm@gmail.com · 통신판매업신고 제2018-경북구미-0349호</p>
    <p class="foot-legal" data-i18n="legal.short">본 서비스(지율)는 전통 명리학·만세력을 기반으로 한 문화·상담 참고 콘텐츠입니다. 의학적 진단·처방, 금융·투자 자문, 법률 판단, 선거 당락 보증을 제공하지 않으며 결과는 참고용으로만 활용해 주세요.</p>
    <div class="foot-bottom"><span>© 2026 JIYUL 知律 · 지율. All rights reserved.</span><span>jiyul.dangttuk.kr</span></div>
  </div>
</footer>
'''

# 전 페이지 공통 — 법적 고지 · 면책 안내 스트립 (푸터 바로 위)
LEGAL_STRIP = '''<section class="legal-strip" aria-label="법적 고지 및 면책 안내">
  <div class="wrap ls-in">
    <div>
      <p class="ls-t" data-i18n="ls.title">⚖️ 법적 고지 · 면책 안내</p>
      <p class="ls-d" data-i18n="ls.text">지율의 모든 서비스는 전통 명리학·타로·민속문화에 기반한 문화·상담 참고 콘텐츠이며, 미래를 단정하거나 결과를 보장하지 않습니다. 의학적 진단·치료, 금융·투자 자문, 법률 판단, 선거 당락 예측·보증을 제공하지 않습니다.</p>
    </div>
    <ul class="ls-links">
      <li><a href="terms.html" data-i18n="ft.terms">이용약관</a></li>
      <li><a href="privacy.html" data-i18n="ft.privacy">개인정보처리방침</a></li>
      <li><a href="refund.html" data-i18n="ft.refund">환불·청약철회</a></li>
      <li><a href="legal.html" data-i18n="ft.legal">법적 고지/면책</a></li>
    </ul>
  </div>
</section>
'''

WANG_SVG = '''<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="지율 知律 王">
  <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" stroke-width="4"/>
  <circle cx="100" cy="100" r="86" fill="none" stroke="currentColor" stroke-width="1.5"/>
  <circle cx="100" cy="100" r="62" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 5"/>
  <text x="100" y="128" text-anchor="middle" font-family="'Noto Serif CJK KR','Noto Serif KR','Batang',serif" font-size="86" font-weight="700" fill="currentColor">王</text>
  <text x="100" y="30" text-anchor="middle" font-family="'Noto Sans CJK KR',sans-serif" font-size="13" letter-spacing="4" fill="currentColor">知律</text>
  <text x="100" y="184" text-anchor="middle" font-family="'FreeSans',Arial,sans-serif" font-size="12" letter-spacing="5" fill="currentColor">JIYUL</text>
</svg>'''

PRINTMARK = '''<div class="print-watermark" aria-hidden="true">__WANG__</div>
<div class="print-seal" aria-hidden="true">
  <span class="ps-badge">__WANG__</span>
  <span class="ps-text">知律 · 지율 (JIYUL) 정품 낙관<br><span class="ps-date" id="printDate"></span></span>
</div>
'''

# ───────────────────────── 페이지 메타 ─────────────────────────
LD_ORG = {
    "@type": "Organization",
    "name": "지율 (知律 · JIYUL)",
    "url": BASE,
    "logo": BASE + "icons/icon-512.png",
    "founder": {"@type": "Person", "name": "조영덕"},
    "address": {"@type": "PostalAddress", "streetAddress": "형곡로41길 11", "addressLocality": "구미시", "addressRegion": "경상북도", "addressCountry": "KR"},
    "telephone": "+82-54-443-6655"
}

META = {
    'index': {
        'title': '2027 정미년 신년운세 · 돈 방향·재물 흐름 — 지율 (知律 · JIYUL) 사주팔자·선거관운·대통령운·맞춤 부적',
        'desc': '2027 정미년(丁未) 신년운세를 가장 먼저 확인하세요. 24절기·60갑자 정밀 만세력으로 보는 내 일간 기준 2027 총운, 💰 돈 방향·재물 흐름 가이드(재물이 모이는 방향·좋은 달·주의 달·돈 버는 방식), 사업·창업운, 합격운, 취업·승진운, 건강운, 재물운, 연애·결혼운, 선거·관운 99,000원, 대통령·국가리더십 특별관 5,000,000원, 맞춤 디지털 부적 50,000원, 1:1 영상·대면 면담(대면: 경북 상주시 내서면 서원리 544, 사전 예약제 · 임신기도·득자(得子) 기원 & 자녀운 상담). 6개 언어 내장·100여 개 언어 번역.',
        'keywords': '지율, JIYUL, 사주팔자, 사주풀이, 만세력, 신년운세, 2027 정미년, 2027 신년운세, 정미년 신년운세, 돈 방향, 재물 흐름, 재물운, 선거사주, 관운, 대통령운, 국가리더십, 부적, 디지털 부적, 합격운, 시험운, 취업운, 승진운, 궁합, 오늘의 사주, VIP 면담, 임신기도, 득자 기원, 자녀운, 출산 상담, 택일, 상주 사주 상담',
        'path': '',
        'jsonld': [
            {"@context": "https://schema.org", "@type": "WebSite", "name": "지율 (知律 · JIYUL)", "alternateName": ["JIYUL", "지율 사주"], "url": BASE,
             "inLanguage": ["ko", "en", "ja", "zh", "vi", "th"],
             "potentialAction": {"@type": "SearchAction", "target": BASE + "reading.html?q={search_term_string}", "query-input": "required name=search_term_string"}},
            {"@context": "https://schema.org", "@type": "WebPage", "name": "지율 (知律 · JIYUL) — 2027 정미년 신년운세·사주팔자·선거관운·대통령운·맞춤 부적", "url": BASE, "about": LD_ORG, "publisher": LD_ORG},
            {"@context": "https://schema.org", "@type": "Service", "name": "지율 2027 정미년 신년운세 — 돈 방향·재물 흐름 가이드", "provider": LD_ORG, "serviceType": "신년운세·재물 흐름 참고 콘텐츠", "description": "2027 정미년(丁未) 총운과 돈 방향·재물 흐름 가이드(재물이 모이는 방향, 좋은 달·조심할 달, 돈 버는 방식, 현실 재무 팁). 금융·투자 자문이 아닌 전통 명리학 기반 참고 정보입니다.", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW", "url": BASE + "reading.html?category=newyear"}},
            {"@context": "https://schema.org", "@type": "Service", "name": "지율 정밀 사주 리포트", "provider": LD_ORG, "serviceType": "사주풀이·명리 상담", "offers": {"@type": "Offer", "price": "5000", "priceCurrency": "KRW", "url": BASE + "reading.html"}},
            {"@context": "https://schema.org", "@type": "Service", "name": "지율 선거·관운·리더십 심층 분석", "provider": LD_ORG, "serviceType": "관운·리더십 분석", "offers": {"@type": "Offer", "price": "99000", "priceCurrency": "KRW", "url": BASE + "reading.html?mode=election"}},
            {"@context": "https://schema.org", "@type": "Service", "name": "지율 대통령·국가리더십 특별관", "provider": LD_ORG, "serviceType": "국가리더십 분석", "offers": {"@type": "Offer", "price": "5000000", "priceCurrency": "KRW", "url": BASE + "presidential.html"}},
            {"@context": "https://schema.org", "@type": "Service", "name": "지율 맞춤 디지털 기원 부적", "provider": LD_ORG, "serviceType": "디지털 부적 콘텐츠", "offers": {"@type": "Offer", "price": "50000", "priceCurrency": "KRW", "url": BASE + "talisman.html"}},
            {"@context": "https://schema.org", "@type": "Service", "name": "지율 1:1 VIP 영상·대면 면담", "provider": LD_ORG, "serviceType": "1:1 명리 면담", "location": {"@type": "Place", "name": "지율 1:1 대면 면담실", "address": {"@type": "PostalAddress", "streetAddress": "내서면 서원리 544", "addressLocality": "상주시", "addressRegion": "경상북도", "addressCountry": "KR"}}, "offers": {"@type": "Offer", "price": "2000000", "priceCurrency": "KRW", "url": BASE + "consultation.html"}}
        ],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js', 'js/saju-jie-data.js', 'js/saju-lunar-data.js', 'js/saju-engine.js', 'js/saju-content.js', 'js/jiyul-content.js', 'js/jiyul-analysis.js', 'js/home.js'],
    },
    'reading': {
        'bodyClass': 'page-reading',
        'title': '정밀 사주풀이 · 합격운·취업운·재물운·연애운·선거관운 — 지율 JIYUL',
        'desc': '생년월일 양력·음력 입력으로 24절기 절입 시각 기준 4주 8자·오행·십신·대운을 계산. 합격운·시험운, 취업·이직·승진운, 재물·투자운, 연애·결혼운, 학업·진로운, 이사·부동산운, 계약·구설운, 자녀·해외운, 선거·관운·리더십 심층 분석(99,000원). 무료 맛보기.',
        'keywords': '사주풀이, 사주팔자, 만세력, 합격운, 시험운, 취업운, 이직운, 승진운, 재물운, 투자운, 연애운, 결혼운, 궁합, 학업운, 진로, 이사운, 부동산운, 계약운, 소송운, 구설운, 자녀운, 해외운, 여행운, 선거관운',
        'path': 'reading.html',
        'jsonld': [{"@context": "https://schema.org", "@type": "WebApplication", "name": "지율 정밀 사주풀이", "url": BASE + "reading.html", "applicationCategory": "LifestyleApplication", "operatingSystem": "Any (Web/PWA)", "inLanguage": ["ko", "en", "ja", "zh", "vi", "th"], "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW", "description": "무료 맛보기 · 상세 리포트 5,000원 · 선거관운 심층 99,000원"}}],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js', 'js/saju-jie-data.js', 'js/saju-lunar-data.js', 'js/saju-engine.js', 'js/saju-content.js', 'js/jiyul-content.js', 'js/jiyul-analysis.js', 'js/reading.js'],
    },
    'presidential': {
        'title': '대통령·국가리더십 특별관 (5,000,000원) — 출마자·후보자·운동원 3역할 — 지율 JIYUL',
        'desc': '출마자·후보자·운동원 역할을 구분한 대통령·국가리더십 특별관. 장기 대운·관운·인덕·오행 보완·팀 궁합을 심층 풀이. 전통 명리학 기반 문화·상담 참고 콘텐츠(당선·낙선 예측·보증 없음).',
        'keywords': '대통령운, 대권, 국가리더십, 출마자, 후보자, 운동원, 선거사주, 관운, 인덕, 팀 궁합',
        'path': 'presidential.html',
        'jsonld': [{"@context": "https://schema.org", "@type": "Service", "name": "지율 대통령·국가리더십 특별관", "url": BASE + "presidential.html", "provider": LD_ORG, "serviceType": "국가리더십·관운 분석", "offers": {"@type": "Offer", "price": "5000000", "priceCurrency": "KRW"}}],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js', 'js/saju-jie-data.js', 'js/saju-lunar-data.js', 'js/saju-engine.js', 'js/saju-content.js', 'js/jiyul-content.js', 'js/jiyul-analysis.js', 'js/presidential.js'],
    },
    'daily': {
        'title': '매일 오늘의 사주 알림 — 오늘 일진·기운 점수·좋은 시간대 — 지율 JIYUL',
        'desc': '오늘 날짜(KST) 기준 년주·월주·일주 60갑자를 자동 계산해 내 사주와의 합·충·형·오행 상생을 풀이. 오늘의 기운 점수, 재물·업무·건강·인간관계 컨디션, 행운 색·방위·숫자·음식, 좋은 시간대, 매일 아침 알림(브라우저 알림·캘린더 .ics).',
        'keywords': '오늘의 사주, 일진, 오늘 운세, 일일 사주, 매일 사주 알림, 기운 점수, 좋은 시간대, 삼재, 전환점 알림',
        'path': 'daily.html',
        'jsonld': [{"@context": "https://schema.org", "@type": "WebApplication", "name": "지율 · 매일 오늘의 사주 알림", "url": BASE + "daily.html", "applicationCategory": "LifestyleApplication", "operatingSystem": "Any (Web/PWA)", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"}}],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js', 'js/saju-jie-data.js', 'js/saju-lunar-data.js', 'js/saju-engine.js', 'js/saju-content.js', 'js/jiyul-content.js', 'js/jiyul-analysis.js', 'js/daily.js'],
    },
    'academy': {
        'title': '🎓 지율 명리학 강의실 · 영상 아카데미 — 음양오행·천간·지지·합충·세운 무료 강의',
        'desc': '음양오행과 60갑자 기초, 10천간 성격, 12지지와 띠, 합·충·형과 궁합, 2027 정미년 세운 읽기를 초급·중급·심화로 배우는 무료 명리학 강의실. 핵심 노트·도표·퀴즈·수강 진도율, 매일 새 강좌 추가.',
        'keywords': '명리학 강의, 사주 강의, 사주 공부, 음양오행, 60갑자, 천간, 지지, 합충형, 세운 읽기, 무료 강의실',
        'path': 'academy.html',
        'jsonld': [{"@context": "https://schema.org", "@type": "Course", "name": "지율 명리학 강의실 · 영상 아카데미", "description": "음양오행·천간·지지·합충·세운을 배우는 무료 명리학 강좌 (초급·중급·심화)", "provider": LD_ORG, "url": BASE + "academy.html", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"}}],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js', 'js/academy.js'],
    },
    'talisman': {
        'title': '맞춤 디지털 기원 부적 (50,000원) — 7종 · A4 PDF·PNG·휴대폰 배경 — 지율 JIYUL',
        'desc': '사업번창·재물운·합격승진·건강기원·액운방지·인연화합·2027 정미년 대길 7종 부적. 이름·생년·기원 문구를 각인해 결제 후 워터마크 없는 A4 인쇄용 PDF, 고화질 PNG, 휴대폰 배경화면 PNG로 직접 출력·소장. 지율 知律 王 정품 낙관 각인.',
        'keywords': '부적, 디지털 부적, 기원 부적, 사업번창, 재물운, 합격승진, 건강기원, 액운방지, 인연화합, 2027 정미년 대길',
        'path': 'talisman.html',
        'jsonld': [{"@context": "https://schema.org", "@type": "Service", "name": "지율 맞춤 디지털 기원 부적", "url": BASE + "talisman.html", "provider": LD_ORG, "serviceType": "디지털 기원 부적 콘텐츠", "offers": {"@type": "Offer", "price": "50000", "priceCurrency": "KRW"}}],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js', 'js/talisman.js'],
    },
    'election-talisman': {
        'title': '당선 기원부적 (10,000,000원) — 봉인된 王의 부적 · 黃金王符·白銀王符·漆黑王符 — 지율 JIYUL',
        'desc': '이름·생년월일(양/음력)·시각·기원 문구를 넣으면 전통 명리에 따라 세 가지 왕(王)의 기운 — 黃金王符(황금 王) / 白銀王符(은빛 王) / 漆黑王符(흑빛 王) — 가운데 하나가 자동 배정되어 봉인되는 당선 기원부적(當選 祈願符). 결제·입금 확인 전에는 봉인된 王의 부적만 표시되며, 봉인 해제 후 개인 각인 1080×1920 고해상도 PNG가 공개됩니다. 3종 공통 10,000,000원 · 구매자 선택 불가. 전통 명리 참고용 개인 기원 디지털 아트이며 당선을 보장하거나 예측하지 않습니다.',
        'keywords': '당선 기원부적, 當選 祈願符, 황금 王, 은빛 王, 흑빛 王, 黃金王符, 白銀王符, 漆黑王符, 봉인, 관운, 리더십, 지율, JIYUL',
        'path': 'election-talisman.html',
        'active': 'talisman',
        'jsonld': [{"@context": "https://schema.org", "@type": "Service", "name": "지율 당선 기원부적 (當選 祈願符) — 봉인된 王의 부적", "url": BASE + "election-talisman.html", "provider": LD_ORG, "serviceType": "개인 기원 디지털 아트 콘텐츠", "description": "전통 명리에 따라 세 가지 왕(王)의 기운(黃金王符 / 白銀王符 / 漆黑王符) 중 하나가 자동 배정되어 봉인되는 개인 각인 디지털 부적. 결제·입금 확인 후 봉인이 해제되어 배정된 王의 기운과 각인 원본이 공개됩니다. 전통 명리 참고용이며 당선을 보장하거나 예측하지 않습니다.", "offers": {"@type": "Offer", "price": "10000000", "priceCurrency": "KRW"}}],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js', 'js/saju-jie-data.js', 'js/saju-lunar-data.js', 'js/saju-engine.js', 'js/saju-content.js', 'js/jiyul-content.js', 'js/jiyul-analysis.js', 'js/election-talisman.js'],
    },
    'tarot': {
        'title': '정통 78장 타로 심층 리딩 (10,000원) — 원카드·쓰리카드·주제별 12종 — 지율 JIYUL',
        'desc': '메이저 22장·마이너 56장 정통 78장 타로 덱으로 오늘의 메시지(원카드 무료 맛보기), 과거·현재·미래 쓰리카드, 연애·재물·사업·직장·합격·건강 등 12개 주제별 심층 리딩. 카드별 정·역방향 해설·행동 가이드·후속 질문 대화 · 10,000원.',
        'keywords': '타로, 타로카드, 78장 타로, 타로 리딩, 타로 심층, 쓰리카드, 원카드, 오늘의 타로, 연애 타로, 재물 타로, 사업 타로, 합격 타로, 지율',
        'path': 'tarot.html',
        'jsonld': [{"@context": "https://schema.org", "@type": "Service", "name": "지율 정통 78장 타로 심층 리딩", "url": BASE + "tarot.html", "provider": LD_ORG, "serviceType": "타로 리딩 콘텐츠", "offers": {"@type": "Offer", "price": "10000", "priceCurrency": "KRW"}}],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js', 'js/tarot.js'],
    },
    'member': {
        'title': '회원 포털 — 내 사주 보관함·질문·부적·VIP 면담 — 지율 JIYUL',
        'desc': '지율 회원 포털. 내 사주 보관함, 자유 질문·답변, 부적 신청, 1:1 VIP 면담 신청 내역을 한 곳에서 관리합니다.',
        'keywords': '지율 회원, 내 사주 보관함, 사주 저장, VIP 면담 신청',
        'path': 'member.html',
        'jsonld': [{"@context": "https://schema.org", "@type": "WebPage", "name": "지율 회원 포털", "url": BASE + "member.html"}],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js', 'js/member.js'],
    },
    'consultation': {
        'title': '1:1 VIP 영상·대면 면담 신청 (기본 200만 원~ · 선결제) — 지율 JIYUL',
        'desc': '원장님 직접 1:1 영상(Jitsi Meet 비공개 룸)·대면(경북 상주시 내서면 서원리 544 · 사전 예약제) 면담. 기본 200만 원~, 선결제 확인 후 일정 확정. 특히 출산·택일·자녀운 상담 · 임신기도·득자(得子) 기원 & 자녀운 상담. 사주 4주 8자와 질문이 원장님 브리핑으로 자동 전달됩니다.',
        'keywords': '사주 상담, VIP 면담, 영상 면담, 대면 면담, 1:1 상담, 상주 사주 상담, 서원리 544, 임신기도, 득자 기원, 자녀운 상담, 출산 상담, 택일',
        'path': 'consultation.html',
        'jsonld': [{"@context": "https://schema.org", "@type": "Service", "name": "지율 1:1 VIP 영상·대면 면담", "url": BASE + "consultation.html", "provider": LD_ORG, "serviceType": "1:1 명리 면담", "location": {"@type": "Place", "name": "지율 1:1 대면 면담실", "address": {"@type": "PostalAddress", "streetAddress": "내서면 서원리 544", "addressLocality": "상주시", "addressRegion": "경상북도", "addressCountry": "KR"}}, "offers": {"@type": "Offer", "price": "2000000", "priceCurrency": "KRW"}}],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js', 'js/saju-jie-data.js', 'js/saju-lunar-data.js', 'js/saju-engine.js', 'js/saju-content.js', 'js/jiyul-content.js', 'js/jiyul-analysis.js', 'js/consultation.js'],
    },
    'election': {
        'title': '선거·관운·리더십 분석 안내 — 공직선거법 안전 고지 — 지율 (知律 · JIYUL)',
        'desc': '지율의 선거·관운·리더십 분석은 전통 명리학의 관운·인덕·리더십 성향을 다루는 문화·상담 참고 콘텐츠입니다. 특정 후보자·정당에 대한 지지·반대·비방·선거운동 및 여론조사가 아니며, 당락을 단정하거나 예측 결과를 보장하지 않습니다.',
        'keywords': '선거·관운, 관운 분석, 리더십 성향, 공직선거법 안전 고지, 지율',
        'path': 'election.html',
        'jsonld': [{"@context": "https://schema.org", "@type": "WebPage", "name": "지율 선거·관운·리더십 분석 안내", "url": BASE + "election.html", "description": "전통 명리학 기반 문화·상담 참고 콘텐츠. 특정 후보자·정당에 대한 지지·반대·비방·선거운동 및 여론조사가 아니며, 당락을 단정하거나 예측 결과를 보장하지 않습니다.", "publisher": LD_ORG}],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js'],
    },
    'legal': {
        'title': '법적 고지 · 면책 안내 — 지율 (知律 · JIYUL)',
        'desc': '지율 서비스의 법적 고지 및 면책 안내. 전통 명리·타로·민속문화 기반 문화·상담 참고 콘텐츠이며, 의학적 진단·치료, 금융·투자 자문, 법률 판단, 선거 당락 예측·보증을 제공하지 않습니다.',
        'keywords': '지율 법적 고지, 면책, 의료법 안전 고지, 공직선거법 안전 고지, 개인정보, 청약철회',
        'path': 'legal.html',
        'jsonld': [{"@context": "https://schema.org", "@type": "WebPage", "name": "지율 법적 고지 · 면책 안내", "url": BASE + "legal.html", "publisher": LD_ORG}],
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js'],
    },
    'privacy': {
        'title': '개인정보처리방침 — 지율 (知律 · JIYUL)',
        'desc': '지율 개인정보처리방침. 수집 항목, 이용 목적, 보유 기간, 시범 운영(localStorage) 저장 안내, 이용자 권리.',
        'path': 'privacy.html', 'jsonld': None, 'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js'],
    },
    'terms': {
        'title': '이용약관 — 지율 (知律 · JIYUL)',
        'desc': '지율 서비스 이용약관. 회원제, 유료 서비스 가격표, 콘텐츠 성격, 선거 관련 금지 사항, 책임 제한.',
        'path': 'terms.html', 'jsonld': None, 'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js'],
    },
    'refund': {
        'title': '환불규정 — 지율 (知律 · JIYUL)',
        'desc': '지율 환불규정. 디지털 콘텐츠 청약철회 기준, VIP 면담 환불·취소 규정(48시간 전 전액, 24~48시간 50%, 24시간 내·개시 후 불가).',
        'path': 'refund.html', 'jsonld': None, 'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js'],
    },
    'admin': {
        'title': '관리자 — 지율 (知律 · JIYUL)',
        'desc': '지율 관리자 페이지. 조회 이력, 전환점 알림 대상자, 일일 알림 신청자, 질문, 부적·VIP 면담 신청, 결제 확인 요청 조회 및 CSV 내보내기.',
        'path': 'admin.html', 'robots': 'noindex,nofollow', 'jsonld': None,
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js', 'js/admin.js'],
    },
    'offline': {
        'title': '오프라인 — 지율 (知律 · JIYUL)',
        'desc': '현재 오프라인 상태입니다.',
        'path': 'offline.html', 'robots': 'noindex', 'jsonld': None,
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js'],
    },
    '404': {
        'title': '페이지를 찾을 수 없습니다 — 지율 (知律 · JIYUL)',
        'desc': '요청하신 페이지를 찾을 수 없습니다.',
        'path': '404.html', 'robots': 'noindex', 'jsonld': None,
        'scripts': ['js/jiyul-config.js', 'js/jiyul-i18n.js', 'js/jiyul-common.js'],
    },
}

SITEMAP_PAGES = ['', 'reading.html', 'election.html', 'election-talisman.html', 'presidential.html', 'daily.html', 'academy.html', 'talisman.html', 'tarot.html', 'member.html', 'consultation.html', 'privacy.html', 'terms.html', 'refund.html', 'legal.html']


def build_header(active):
    items = []
    for row in NAV:
        key, href, i18n, label = row[:4]
        extra = row[4] if len(row) > 4 else ''
        classes = []
        if key == active:
            classes.append('is-active')
        if extra:
            classes.append(extra)
        cls = f' class="{" ".join(classes)}"' if classes else ''
        aria = ' aria-current="page"' if key == active else ''
        items.append(f'    <a href="{href}"{cls}{aria} data-i18n="{i18n}">{label}</a>')
    return HEADER.replace('__NAV__', '\n'.join(items))


def build_footer():
    fam = '\n'.join(f'        <li><a href="{u}" target="_blank" rel="noopener">{esc(n)}</a></li>' for n, u in FAMILY)
    return LEGAL_STRIP + FOOTER.replace('__FAMILY__', fam)


def build_printmark():
    return PRINTMARK.replace('__WANG__', WANG_SVG)


def page_scripts(scripts):
    out = '\n'.join(f'<script src="{s}?v={VER}"></script>' for s in scripts)
    # 카카오톡 채널 추가 플로팅 버튼 (2026-12-27) — 모든 페이지 공통
    return out + f'\n<script src="js/kakao-channel.js?v={VER}"></script>'


def build_page(name, m):
    frag_path = os.path.join(PAGES_DIR, name + '.html')
    frag = io.open(frag_path, encoding='utf-8').read()
    active = m.get('active', name)
    html = frag.replace('<!--@HEADER-->', build_header(active))
    html = html.replace('<!--@FOOTER-->', build_footer())
    html = html.replace('<!--@PRINTMARK-->', build_printmark())
    html = html.replace('<!--@SCRIPTS-->', page_scripts(m['scripts']))
    html = html.replace('<!--@CSSVER-->', VER)
    return html


def build_head(name, m):
    path = m['path']
    body_cls = (' class="' + m['bodyClass'] + '"') if m.get('bodyClass') else ''
    url = BASE + path
    robots = m.get('robots', 'index,follow')
    ld = ''
    if m.get('jsonld'):
        ld = '\n'.join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False) + '</script>' for x in m['jsonld'])
    return f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(m['title'])}</title>
<meta name="description" content="{esc(m['desc'])}">
<meta name="keywords" content="{esc(m.get('keywords', ''))}">
<meta name="author" content="지율 (知律 · JIYUL) · 조영덕">
<meta name="robots" content="{robots}">
<meta name="theme-color" content="#0F1B2D">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="지율 知律 · JIYUL">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="{esc(m['title'])}">
<meta property="og:description" content="{esc(m['desc'])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}icons/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(m['title'])}">
<meta name="twitter:description" content="{esc(m['desc'])}">
<meta name="twitter:image" content="{BASE}icons/og-image.png">
<link rel="manifest" href="manifest.json">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="지율 知律">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="stylesheet" href="css/jiyul.css?v={VER}">
{ld}
</head>
<body{body_cls}>
'''


def build():
    for name, m in META.items():
        fp = os.path.join(PAGES_DIR, name + '.html')
        if not os.path.exists(fp):
            print('skip (no fragment):', name)
            continue
        body = build_page(name, m)
        head = build_head(name, m)
        out = head + body
        io.open(os.path.join(ROOT, name + '.html'), 'w', encoding='utf-8').write(out)
        print('built', name + '.html', len(out))
    # sitemap
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for p in SITEMAP_PAGES:
        pri = '1.0' if p == '' else ('0.8' if p in ('reading.html', 'presidential.html', 'daily.html', 'academy.html', 'talisman.html', 'election-talisman.html', 'tarot.html') else '0.5')
        sm.append(f'  <url><loc>{BASE}{p}</loc><lastmod>2026-12-27</lastmod><changefreq>weekly</changefreq><priority>{pri}</priority></url>')
    sm.append('</urlset>')
    io.open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(sm) + '\n')
    print('built sitemap.xml')


if __name__ == '__main__':
    build()
