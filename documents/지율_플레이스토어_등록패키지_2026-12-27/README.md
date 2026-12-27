# 지율 (知律 · JIYUL) Google Play 등록 패키지 — 2026-12-27

| 항목 | 값 |
|---|---|
| 앱 이름 (Play 표시) | **지율 (知律 · JIYUL)** — 30자 이내 OK |
| 패키지 ID (권장) | `kr.dangttuk.jiyul` |
| 사이트 (startUrl) | https://rmdwjddmlsbtm-ux.github.io/jiyul-saju/index.html |
| 유형 | TWA (Trusted Web Activity, Bubblewrap) — PWA `manifest.json`·`sw.js` 완비 |
| 테마색 | `#0F1B2D` (딥 네이비) |
| 배경색 | `#FAF6EE` (한지 아이보리) |
| 카테고리 | 라이프스타일 (보조: 엔터테인먼트) |
| 콘텐츠 등급 | 전체 이용가 (설문 결과 기재) — 만 14세 미만 개인정보 수집 없음 |
| 개발자 계정 | **조영덕 원장님 명의** (Google Play Console 계정 등록비 **$25 1회 결제**, 신분증·주소 확인 후 1~2일 활성) |
| 개인정보처리방침 URL | https://rmdwjddmlsbtm-ux.github.io/jiyul-saju/privacy.html |
| 이용약관 URL | https://rmdwjddmlsbtm-ux.github.io/jiyul-saju/terms.html |
| 환불규정 URL | https://rmdwjddmlsbtm-ux.github.io/jiyul-saju/refund.html |

## 이 폴더 구성

```
지율_플레이스토어_등록패키지_2026-12-27/
├─ README.md                      ← 이 문서 (등록 절차 가이드)
├─ store-listing.md               ← 앱 이름·짧은 설명·긴 설명·태그·릴리스 노트
├─ content-rating-data-safety.md  ← 콘텐츠 등급 설문 답안 · 데이터 보안 양식 답안 · 앱 액세스 안내
├─ twa-manifest.json              ← Bubblewrap TWA 매니페스트 (웹 manifest에서 자동 변환)
├─ icon-512.png                   ← 512×512 王 원반 아이콘 (둥근 골드 원반 + 정중앙 王)
├─ feature-graphic-1024x500.png   ← 피처 그래픽 배너 (1024×500)
└─ screenshots/                   ← 휴대폰 스크린샷 8장 (1080×1920 PNG)
    01_홈_만세력원반.png
    02_사주팔자_4주8자.png
    03_정밀_리포트.png
    04_선거_관운_리더십.png
    05_오늘의_사주_매일알림.png
    06_맞춤_디지털_부적.png
    07_명리_강의실.png
    08_대통령_국가리더십_특별관.png
```

## 등록 절차 (원장님이 해 주셔야 하는 부분 ★)

1. **Play Console 가입** — https://play.google.com/console → Google 계정 `rmdwjddmlsbtm@gmail.com`으로 로그인 → 개발자 계정 유형 **개인** 선택 → 등록비 **$25 결제(1회, 환불 불가)** → 이름·주소·전화번호 확인 → 신분증(운전면허증/주민등록증) 사진 업로드 → **1~2일 뒤 승인**(그 전까지 앱 등록 불가).
2. **앱 생성** — Play Console → 「앱 만들기」 → 앱 이름 `지율 (知律 · JIYUL)` → 기본 언어 한국어 → 앱(무료) → 서명 선언.
3. **스토어 등록정보** — `store-listing.md` 내용을 그대로 붙여넣기, 그래픽(`icon-512.png`, `feature-graphic-1024x500.png`, `screenshots/*` 8장) 업로드.
4. **정책** — 콘텐츠 등급 설문(`content-rating-data-safety.md`), 데이터 보안 양식, 광고(광고 없음), 타깃 연령(18세 이상 권장 — 사주·운세·선거 관련 콘텐츠), 앱 액세스 안내(기본 기능은 로그인 없이 열림).
5. **개인 계정 비공개 테스트 요건 (2023년 이후 신규 개인 개발자 필수)**
   - **테스터 12명 이상**을 「비공개 테스트」 트랙에 이메일로 등록하고, **그들이 14일 연속(누적 14일) 참여**해야 프로덕션 출시 신청이 가능합니다.
   - 이메일 12개를 `README`의 「테스터 이메일 목록」에 적어 주시면 제가 등록용 CSV로 정리해 드립니다.
   - 14일이 지나면 「프로덕션 출시 신청」 → 심사 1~7일 → 정식 공개.
6. **AAB 업로드 (기술 담당)** — 이 작업 환경에는 Android SDK/JDK가 없어 **AAB 빌드는 하지 못했습니다**. 아래 둘 중 하나로 처리합니다.
   - (A) 사이트에 「PWA 설치」로도 즉시 앱처럼 쓸 수 있음(Chrome에서 「홈 화면에 추가」 — 이미 완성). Play 등록은 위 계정 승인 후 Bubblewrap로 빌드.
   - (B) Bubblewrap 빌드 명령 (Node 18+ / JDK 17 / Android SDK 설치 환경에서):
     ```bash
     npm i -g @bubblewrap/cli
     bubblewrap init --manifest https://rmdwjddmlsbtm-ux.github.io/jiyul-saju/manifest.json
     # packageId: kr.dangttuk.jiyul, name: 지율 (知律 · JIYUL)
     bubblewrap build          # → app-release-bundle.aab, assetlinks.json 생성
     ```
     빌드 후 자동 생성되는 `assetlinks.json`을 저장소 `.well-known/assetlinks.json`에 커밋해야 주소창이 사라진 진짜 앱처럼 열립니다.
   - 대안: **PWABuilder (https://www.pwabuilder.com)** 에 사이트 URL을 넣으면 브라우저에서 AAB·assetlinks를 만들어 줍니다(로그인 없이 시도 가능).

## 원장님 확인이 필요한 것 (체크리스트)

- [ ] Google Play 개발자 계정 개설·$25 결제·신분증 인증 (원장님 본인)
- [ ] 비공개 테스트 참여자 이메일 12개
- [ ] 커스텀 도메인 `jiyul.dangttuk.kr` 연결 (카페24 DNS CNAME → `rmdwjddmlsbtm-ux.github.io` 추가 후 저장소에 CNAME 파일; 연결되면 canonical·sitemap·og:url을 새 도메인으로 재빌드)
- [ ] PG(결제) 연결 — 포트원 신규 신청 또는 당뚝마을 카페24 상품 4종 등록 후 `PAYMENT_CONFIG`에 URL 1줄씩 교체 + 서버 검증(`verified/verify`) 연결
- [ ] 실서버 DB(Supabase/Firebase) — 현재는 localStorage 시범 회원제
- [ ] 사업자등록 종목 추가(운세·디지털콘텐츠)·통신판매업 변경신고 검토 (이전 보고서 참조)
