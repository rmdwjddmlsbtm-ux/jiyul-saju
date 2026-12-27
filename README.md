# 지율 (知律 · JIYUL) — 사주팔자 · 관운 · 대통령운 · 맞춤 부적 · 1:1 VIP 면담

- 라이브: https://rmdwjddmlsbtm-ux.github.io/jiyul-saju/
- 향후 도메인: `https://jiyul.dangttuk.kr/` (CNAME 추가 + canonical/sitemap의 `BASE` 주소 교체)
- 정적 PWA (GitHub Pages) · 6개 언어 내장 UI + Google Translate 100여 개 언어 확장 · 상대경로 기반

## 페이지

| 파일 | 내용 |
|---|---|
| `index.html` | 홈 — 원형 만세력·십이지 원반(SVG, 중앙 「王」), 6대 분야 + 생활 운세 8종 바로가기, 가격 사다리(5단), 선거·관운 99,000원, 대통령·국가리더십 특별관 5,000,000원, 맞춤 부적 50,000원, 「무엇이든 물어보세요」(회원 자동 명리 참고 답변 + 원장님 확인 대기함) |
| `reading.html` | 정밀 만세력 사주풀이 — 무료 맛보기(4주 8자·오행·십신·신강신약·대운) → 5,000원 상세 리포트(6대 분야 + 생활 운세 8종: 합격·취업·재물·인연·학업·이사·계약·가족) / `?mode=election` 선거·관운·리더십 심층 99,000원 / 주요 전환점 미리 알림(.ics) / 하단 VIP 영상·대면 면담 버튼(사주·메모 자동 전달) |
| `presidential.html` | 대통령·국가리더십 특별관 5,000,000원 — 출마자·후보자·운동원 3역할, 장기 대운(2026~2035)·팀 궁합(선택 입력) |
| `daily.html` | 매일 오늘의 사주 — KST 오늘 일진(년·월·일주 60갑자) × 내 사주 합·충·형·오행, 기운 점수, 컨디션 4종, 행운, 좋은 시간대, 어제/오늘/내일, 브라우저 알림·매일 반복 .ics(RRULE:FREQ=DAILY)·일일 알림 동의 |
| `academy.html` | 지율 명리학 강의실 · 영상 아카데미 — `data/lessons.json` 기반 초급·중급·심화, 영상 슬롯(YouTube/Vimeo), 핵심 노트·도표·퀴즈·수강 진도율(localStorage) |
| `talisman.html` | 맞춤 디지털 기원 부적 50,000원 — 7종, HTML5 Canvas(한지 질감·주홍 액자·세로 4자·축원·기원문·이름/생년/발행일·**붉은 인주 원형 「王」 정품 낙관**·배경 보안 패턴 `JIYUL 知律 · 王`), 결제 전 샘플 워터마크 → 결제 확인 후 A4 PDF·PNG·휴대폰 배경 PNG |
| `member.html` | 회원 포털 — 로그인/가입, 내 사주 보관함, 질문·답변, 부적 신청, VIP 면담 내역 |
| `consultation.html` | 1:1 VIP 영상(Jitsi Meet 비공개 룸)·대면(경상북도 상주시 내서면 서원리 544 · 사전 예약제) 면담 · 임신기도·득자(得子) 기원 & 자녀운 상담 — 기본 200만 원~, 선결제 확인 후 일정 확정, 환불규정, `[지율 VIP 면담 브리핑]` 자동 생성·복사·CSV |
| `admin.html` | 원장님 확인용 — 조회 이력(필터·CSV), 전환점 알림 대상자, 일일 알림 신청자, 자유 질문 대기함, 부적 신청, VIP 면담 브리핑, 결제 확인 요청, 회원 목록 (시범: 이 브라우저 localStorage 데이터만) |
| `privacy.html` / `terms.html` / `refund.html` | 개인정보처리방침 · 이용약관 · 환불규정 |
| `offline.html` / `404.html` | 오프라인 안내 · 페이지 없음 |

## 설정 (1줄 교체 구조)

- `js/jiyul-config.js` → `PAYMENT_CONFIG`
  - `reportUrl` (5,000원, 당뚝마을 KICC `https://dangttuk.kr/surl/O/95` 연결됨)
  - `electionUrl` (99,000원) · `talismanUrl` (50,000원) · `presidentialUrl` (5,000,000원) · `consultationPrepayUrl` (200만 원~)
  - **가짜 결제 성공 처리 금지**: `verified:true` + `verify(orderId)` 서버 검증이 붙기 전에는 잠금이 절대 풀리지 않습니다.
  - `ALERT_CONFIG` / `DAILY_ALERT_CONFIG`: 전환점·매일 알림의 실서버(이메일/카카오 알림톡) 인터페이스 분리 (정적 시범판은 .ics만 동작)
- `js/jiyul-common.js` → `AUTH_CONFIG` / `JIYUL_AUTH`: 현재 `provider: 'localStorage'` 시범 회원제. `signup/login/logout/current` 4개 함수만 Supabase/Firebase API로 교체하면 전 페이지가 그대로 연동됩니다.
- `data/lessons.json`: 강의실 데이터. **매일 강의 1개(JSON)를 `lessons` 배열에 추가해 push**하면 목록·최신 배지(`new:true`)·진도율이 자동 갱신됩니다.
  ```json
  {"id":"L006","level":"advanced","order":6,"new":true,"updatedAt":"2026-12-28","title":"제6강 — 대운 읽기","summary":"…","duration":"약 12분","video":{"type":"youtube","url":"https://www.youtube.com/watch?v=…"},"notes":["…"],"table":{"head":[],"rows":[]},"quiz":[{"q":"…","options":["…","…"],"answer":0,"explain":"…"}]}
  ```
- 커스텀 도메인 전환: 저장소 루트에 `CNAME`(jiyul.dangttuk.kr) 추가 → `_build/build.py`의 `BASE`와 canonical/sitemap을 새 도메인으로 바꿔 재빌드.

## 빌드 · 검수

```bash
python3 _build/build.py          # _build/pages/*.html + 공통 헤더/푸터/인쇄마크/SEO → 루트 *.html, sitemap.xml
python3 _build/quicksmoke.py     # 모든 페이지 로드·콘솔 오류 0 확인 (Playwright)
python3 _build/shoot.py          # 전체 흐름 검수 44개 + 스크린샷 → reports/jiyul-saju-미리보기
```
(Playwright 환경: `PLAYWRIGHT_BROWSERS_PATH=/workspace/.cache/pw LD_LIBRARY_PATH=/workspace/work/syslibs/usr/lib/x86_64-linux-gnu`)

## 만세력 엔진

- `js/saju-engine.js` + `js/saju-jie-data.js` (24절기 절입 시각 KST 1899~2100) + `js/saju-lunar-data.js` (한국 음력 1900~2050)
- 입춘 기준 년주 · 12절 기준 월주(오호둔법) · JDN 기준 일주 · 오서둔법 시주 · 십신·오행·신강신약·대운·2027 세운/월운.
- 단위 테스트 14건 + 음력/양력 대조 120건×2 모두 통과 (기준값: 2000-01-01 己卯 丙子 戊午, 1995-01-15 甲戌 丁丑, 1970-07-20 庚戌 癸未 辛丑, 2026-12-27 丙午 庚子 乙亥, 2027 입춘 전후 등).

## 인쇄 마크

모든 페이지에 `.print-watermark`(용지 정중앙 은은한 원형 「王」)와 `.print-seal`(우하단 붉은 인주 `#B82924` 원형 「王」 정품 낙관 + `知律 · 지율 (JIYUL) · 출력일시`)가 인라인 SVG로 들어갑니다. 인쇄 버튼은 `J.printPage()`(스크롤을 맨 위로 올린 뒤 `window.print()`)를 사용합니다.

## 라이선스 · 고지

© 2026 당뚝마을누룽지연구소 (404-22-00844 · 대표 조영덕 · 경북 구미시 형곡로 240 · 054-443-6655).
전통 명리학·만세력 기반 문화·상담 참고 콘텐츠이며, 의학·금융·투자·법률 판단 및 선거 당락 보증을 제공하지 않습니다. 당선·낙선 예측이나 특정 정당·후보 지지·비방을 포함하지 않습니다.
