/* 지율 (知律 · JIYUL) — 공통 설정 · 결제 1줄 교체 구조
 * ─────────────────────────────────────────────────────────────
 *  결제 URL을 바꾸려면 아래 PAYMENT_CONFIG 값 1줄만 교체하면 됩니다.
 *  · reportUrl        : 일반 정밀 리포트 5,000원 (당뚝마을 KICC 카드결제 링크 연결됨 · O/95)
 *  · electionUrl      : 선거·관운·리더십 심층 99,000원 (당뚝마을 KICC 결제 연결됨 · O/97)
 *  · talismanUrl      : 맞춤 디지털 기원 부적 50,000원 (당뚝마을 KICC 결제 연결됨 · O/96)
 *  · presidentialUrl  : 대통령·국가리더십 특별관 5,000,000원 (당뚝마을 KICC 결제 연결됨 · O/99)
 *  · consultationPrepayUrl : 1:1 VIP 면담 기본 200만 원~ 선결제 (당뚝마을 KICC 결제 연결됨 · O/98)
 *  · tarotUrl         : 정통 78장 타로 심층 리딩 10,000원 (당뚝마을 KICC 결제 연결됨 · O/100)
 *
 *  ※ 결제수단(당뚝마을 KICC): 신용카드 · 가상계좌 · 계좌이체 · 무통장입금(농협 351-0443-7851-53 조영덕)
 *
 *  ※ 가짜 결제 성공 처리 금지:
 *     `verified:true` + `verify(orderId)` 서버 검증 함수가 붙기 전에는
 *     어떤 경우에도 유료 콘텐츠 잠금이 풀리지 않습니다.
 * ───────────────────────────────────────────────────────────── */
(function (global) {
  'use strict';

  var PAYMENT_CONFIG = {
    currency: 'KRW',
    reportPrice: 5000,
    reportUrl: 'https://dangttuk.kr/surl/O/95',
    reportName: '지율 정밀 사주 리포트 (5,000원)',
    reportParam: 'jiyul_report_paid',
    reportOrderParam: 'order_id',

    electionPrice: 99000,
    electionUrl: 'https://dangttuk.kr/surl/O/97',   // 당뚝마을 KICC 비노출 상품 (99,000원 · 배송비 0원)
    electionName: '지율 선거·관운·리더십 심층 리포트 (99,000원)',

    talismanPrice: 50000,
    talismanUrl: 'https://dangttuk.kr/surl/O/96',   // 당뚝마을 KICC 비노출 상품 (50,000원 · 배송비 0원)
    talismanName: '지율 맞춤 디지털 기원 부적 (50,000원)',

    presidentialPrice: 5000000,
    presidentialUrl: 'https://dangttuk.kr/surl/O/99', // 당뚝마을 KICC 비노출 상품 (5,000,000원 · 배송비 0원)
    presidentialName: '지율 대통령·국가리더십 특별관 (5,000,000원)',

    consultationPriceFrom: 2000000,
    consultationPrepayUrl: 'https://dangttuk.kr/surl/O/98', // 당뚝마을 KICC 비노출 상품 (2,000,000원~ · 배송비 0원)

    tarotPrice: 10000,
    tarotUrl: 'https://dangttuk.kr/surl/O/100',     // 당뚝마을 KICC 비노출 상품 (10,000원 · 배송비 0원)
    tarotName: '지율 정통 78장 타로 심층 리딩 (10,000원)',

    verified: false,                 // 서버 결제 검증 연동 완료 시에만 true
    verifyBaseUrl: '',               // GET ?orderId=... → {ok:true}
    verify: null,                    // function(orderId) → Promise<boolean>

    supportPhone: '054-443-6655',
    supportEmail: 'rmdwjddmlsbtm@gmail.com',

    // 결제 후 열람 안내(가짜 성공 처리 없이 정직하게)
    honestNotice: '결제가 완료되어도 서버 승인 확인 전에는 상세 내용이 자동으로 열리지 않습니다. 결제 후 [결제 확인 요청]에 주문번호를 남겨 주시면 원장님 확인을 거쳐 열람·안내해 드립니다.'
  };

  var JIYUL_CONFIG = {
    siteName: '지율 (知律 · JIYUL)',
    siteUrl: 'https://rmdwjddmlsbtm-ux.github.io/jiyul-saju/',
    futureDomain: 'https://jiyul.dangttuk.kr/',
    bizName: '긍정의 뉴스',
    bizNo: '513-17-76440',
    bizCeo: '조영덕',
    bizAddr: '경북 구미시 형곡로41길 11',
    bizTel: '054-443-6655',
    bizEmail: 'rmdwjddmlsbtm@gmail.com',
    bizMailOrder: '제2018-경북구미-0349호',
    consultant: '원장 조영덕 (지율 · 知律)',
    consultRoomAddr: '경상북도 상주시 내서면 서원리 544 (사전 예약제 · 상세 오시는 길은 예약 확정 후 개별 안내)',
    jitsiPrefix: 'jiyul-vip-',
    auth: {
      provider: 'localStorage', // 'localStorage' | 'supabase' | 'firebase'
      usersKey: 'jiyul_users_v1',
      sessionKey: 'jiyul_session_v1',
      sajuKey: 'jiyul_saju_v1',
      questionsKey: 'jiyul_questions_v1',
      talismansKey: 'jiyul_talismans_v1',
      consultationsKey: 'jiyul_consultations_v1',
      claimsKey: 'jiyul_payclaims_v1',
      draftKey: 'jiyul_consult_draft_v1'
    },
    familySites: [
      { name: '한국JJ인재개발진흥원', url: 'https://한국jj인재개발진흥원.com' },
      { name: '당뚝마을', url: 'https://dangttuk.kr' },
      { name: '긍정의 뉴스', url: 'https://news.w-love.co.kr' },
      { name: '대한스포츠문화교육협회', url: 'https://www.대한스포츠문화교육협회.com/' },
      { name: '소상공인일자리지원센터', url: 'https://job.dangttuk.kr/' },
      { name: '케이푸드건강문화연구소', url: 'https://jjkorea.re.kr' },
      { name: '글로벌 인연', url: 'https://culture.dangttuk.kr/' }
    ]
  };

  /* ───────────── 알림 설정 인터페이스 (실서버 전환용) ─────────────
   *  정적 시범판에서는 자동 메일·문자 발송을 하지 않습니다.
   *  고객은 .ics 캘린더 다운로드로 지금 바로 휴대폰 알림을 받고,
   *  동의한 연락처만 admin.html 알림 대상자 목록에 저장됩니다. */
  var ALERT_CONFIG = {
    mode: 'local_ics_only',        // 'local_ics_only' | 'server_email' | 'server_kakao'
    serverEndpoint: '',            // 예: https://api.jiyul.dangttuk.kr/alerts
    emailProvider: '',             // 'resend' | 'sendgrid' | ''
    kakaoAlimtalk: false,
    notice: '정적 시범판에서는 자동 메일·문자 발송을 하지 않습니다. 휴대폰 캘린더(.ics)로 지금 바로 알림을 받으시며, 동의하신 연락처는 원장님 확인용 알림 대상자 목록에 저장됩니다. 실서버 연동 시 이메일·카카오 알림톡으로 자동 발송됩니다.'
  };

  var DAILY_ALERT_CONFIG = {
    mode: 'browser_notification + ics_rrule',
    defaultTime: '07:30',
    serverEndpoint: '',
    kakaoAlimtalk: false,
    notice: '정적 시범판에서는 자동 이메일·문자를 발송하지 않습니다. 브라우저 알림(이 페이지가 열려 있을 때)과 휴대폰 캘린더 매일 반복(.ics)으로 지금 바로 알림을 받을 수 있으며, 동의하신 연락처는 원장님 확인용 일일 알림 신청자 목록에 저장됩니다. 실서버 연동 시 매일 아침 메일·카카오 알림톡으로 발송됩니다.'
  };

  global.PAYMENT_CONFIG = PAYMENT_CONFIG;
  global.JIYUL_CONFIG = JIYUL_CONFIG;
  global.JIYUL_PAYMENT_CONFIG = PAYMENT_CONFIG;
  global.JIYUL_ALERT_CONFIG = ALERT_CONFIG;
  global.JIYUL_DAILY_ALERT_CONFIG = DAILY_ALERT_CONFIG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
