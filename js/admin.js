/* 지율 — admin.html : 원장님 확인용 (조회 이력 · 알림 대상자 · 질문 · 부적 · VIP 면담 · 결제 확인 요청 · CSV) */
(function () {
  'use strict';
  var J = window.JIYUL, Store = window.JIYUL_STORE;
  var $ = function (id) { return document.getElementById(id); };
  var esc = J.esc;
  var DAILY_TARGETS_KEY = 'jiyul_daily_alert_targets_v1';
  var state = { filter: 'all' };
  var CAT_LABEL = {
    general: '총운', business: '사업·창업운', career: '출신·승진·시험·관운', health: '건강운', wealth: '재물운', love: '애정·궁합운',
    newyear: '2027 신년운세', exam: '합격운·시험운', job: '취업·이직·승진운', money: '재물·투자·금전운', marriage: '연애·결혼·인연운',
    study: '학업·진로·적성운', move: '이사·부동산·매매운', contract: '계약·소송·구설·대인운', family: '자녀·가족·해외/여행운',
    election: '선거·관운·리더십', presidential: '대통령·국가리더십 특별관', daily: '오늘의 사주(일진)'
  };
  var ROLE_LABEL = { aspirant: '출마자', nominee: '후보자', activist: '운동원' };

  function getConsultations() { return Store.get(Store.keys.consultations, []).slice().reverse(); }
  function getReadings() { return Store.get(Store.keys.readings, []).slice().reverse(); }
  function getQuestions() { return Store.get(Store.keys.questions, []).slice().reverse(); }
  function getTalismans() { return Store.get(Store.keys.talismans, []).slice().reverse(); }
  function getClaims() { return Store.get(Store.keys.claims, []).slice().reverse(); }
  function getUsers() { return Store.get(Store.keys.users, []).slice().reverse(); }
  function getAlerts() { return Store.get(Store.keys.alerts, []).slice().reverse(); }
  function getDailyTargets() { return Store.get(DAILY_TARGETS_KEY, []).slice().reverse(); }

  function briefFromConsult(c) {
    var L = ['[지율 VIP 면담 브리핑]'];
    L.push('접수번호: ' + c.id);
    L.push('접수일시: ' + J.fmtDateTime(c.createdAt));
    L.push('상담 방식: ' + (c.method === 'inperson' ? '🤝 직접 대면 면담 (경상북도 상주시 내서면 서원리 544 · 사전 예약제)' : '📹 1:1 영상 면담 (Jitsi Meet 비공개 룸)'));
    L.push('분야·역할: ' + (c.field || '-'));
    L.push('고객: ' + (c.name || '-') + ' / ' + (c.phone || '-') + ' / ' + (c.email || '-'));
    if (c.saju) {
      L.push('사주: ' + (c.saju.pillars || '-') + ' (' + (c.saju.pillarsTenGod || '') + ')');
      L.push('출생: ' + (c.saju.birthText || '-'));
      L.push('오행: ' + (c.saju.elements || '-'));
      L.push('십신: ' + (c.saju.tenGods || '-'));
      L.push('신강·신약: ' + (c.saju.strength || '-'));
      L.push('보완 오행: ' + (c.saju.lucky || '-'));
      L.push('대운: ' + (c.saju.daeun || '-'));
      L.push('2027 세운: ' + (c.saju.sewoon2027 || '-'));
      if (c.saju.partner) L.push('함께 보는 사주: ' + (c.saju.partner.name || '') + ' ' + (c.saju.partner.pillars || '') + ' · ' + (c.saju.partner.birthText || ''));
    }
    L.push('질문 요약: ' + (c.memo || '-'));
    L.push('희망 일시: ' + (c.preferred || '-'));
    if (c.room) L.push('영상 룸: ' + c.room);
    L.push('상태: ' + (c.status || '-'));
    return L.join('\n');
  }
  function esc4csv(s) { return String(s == null ? '' : s).replace(/\r?\n/g, ' / '); }

  function empty(txt) { return '<div class="empty">' + esc(txt) + '</div>'; }

  function renderStats() {
    var tiles = [
      ['최근 조회 기록', getReadings().length], ['전환점 알림 대상자', getAlerts().length], ['일일 알림 신청자', getDailyTargets().length],
      ['자유 질문', getQuestions().length], ['부적 신청', getTalismans().length], ['VIP 면담', getConsultations().length],
      ['결제 확인 요청', getClaims().length], ['회원', getUsers().length]
    ];
    $('adminStats').innerHTML = tiles.map(function (t) { return '<div class="stat-tile"><small>' + esc(t[0]) + '</small><strong>' + t[1] + '</strong></div>'; }).join('');
  }

  function renderConsult() {
    var list = getConsultations();
    var html = '<h3>📹 VIP 면담 신청 <span class="count">' + list.length + '건</span></h3>';
    if (!list.length) { $('secConsult').innerHTML = html + empty('아직 VIP 면담 신청이 없습니다.'); return; }
    html += list.map(function (c) {
      return '<div class="list-item"><div class="li-head"><h4>' + (c.method === 'inperson' ? '🤝 직접 대면' : '📹 영상 면담') + ' — ' + esc(c.field || '') + ' · ' + esc(c.name || '') + '</h4>' +
        '<span class="badge badge-warn">' + esc(c.status || '접수') + '</span></div>' +
        '<div class="li-meta">' + esc(c.id) + ' · ' + J.fmtDateTime(c.createdAt) + ' · 연락처 ' + esc(c.phone || '-') + ' · ' + esc(c.email || '') + ' · 희망 ' + esc((c.preferred || '-').replace('T', ' ')) + '</div>' +
        '<div class="li-body" style="margin-top:6px">사주: ' + esc((c.saju && c.saju.pillars) || '-') + (c.saju && c.saju.strength ? ' · ' + esc(c.saju.strength) : '') + '\n질문: ' + esc(c.memo || '-') + (c.room ? '\n영상 룸: ' + esc(c.room) : '') + '</div>' +
        '<div class="btn-row no-print" style="margin-top:8px"><button type="button" class="btn btn-navy btn-sm" data-brief="' + esc(c.id) + '">브리핑 텍스트 복사</button>' +
        '<button type="button" class="btn btn-outline btn-sm" data-briefcsv="' + esc(c.id) + '">브리핑 CSV</button></div></div>';
    }).join('');
    html += '<button type="button" class="btn btn-outline btn-sm no-print" id="csvConsult">전체 VIP 면담 CSV 다운로드</button>';
    $('secConsult').innerHTML = html;
    J.qsa('[data-brief]', $('secConsult')).forEach(function (b) { b.addEventListener('click', function () { var c = list.filter(function (x) { return x.id === b.getAttribute('data-brief'); })[0]; if (c) J.copy(briefFromConsult(c)).then(function (ok) { J.toast(ok ? '브리핑을 복사했습니다.' : '복사 실패'); }); }); });
    J.qsa('[data-briefcsv]', $('secConsult')).forEach(function (b) { b.addEventListener('click', function () { var c = list.filter(function (x) { return x.id === b.getAttribute('data-briefcsv'); })[0]; if (c) exportConsultCSV([c], '지율_VIP브리핑_' + c.id + '.csv'); }); });
    $('csvConsult').addEventListener('click', function () { exportConsultCSV(getConsultations().slice().reverse(), '지율_VIP면담_전체.csv'); });
  }
  function exportConsultCSV(list, filename) {
    var rows = [['접수번호', '접수일시', '상담방식', '분야·역할', '이름', '연락처', '이메일', '사주4주8자', '십신', '오행', '신강신약', '보완오행', '대운', '2027세운', '출생', '질문메모', '희망일시', '영상룸', '상태']];
    list.forEach(function (c) {
      rows.push([c.id, J.fmtDateTime(c.createdAt), c.method === 'inperson' ? '대면' : '영상', c.field, c.name, c.phone, c.email,
        (c.saju && c.saju.pillars) || '', (c.saju && c.saju.tenGods) || '', (c.saju && c.saju.elements) || '', (c.saju && c.saju.strength) || '',
        (c.saju && c.saju.lucky) || '', (c.saju && c.saju.daeun) || '', (c.saju && c.saju.sewoon2027) || '', (c.saju && c.saju.birthText) || '',
        esc4csv(c.memo), c.preferred, c.room, c.status]);
    });
    J.downloadCSV(filename, rows);
    J.toast('CSV를 내려받았습니다.');
  }

  function filteredReadings() {
    return getReadings().filter(function (x) {
      if (state.filter === 'all') return true;
      if (state.filter === 'alert') return !!x.alertOptIn;
      if (state.filter === 'election') return x.category === 'election';
      if (state.filter === 'presidential') return x.category === 'presidential';
      if (state.filter === 'daily') return x.category === 'daily';
      if (state.filter === 'dailyAlert') return !!x.dailyAlert;
      return true;
    });
  }
  function renderReadings() {
    var all = getReadings(), list = filteredReadings();
    var chips = [['all', '전체'], ['alert', '🔔 전환점 알림 동의'], ['election', '👑 선거·관운'], ['presidential', '王 대통령 특별관'], ['daily', '☀️ 오늘의 사주'], ['dailyAlert', '📩 일일 알림 동의']];
    var html = '<h3>📋 최근 조회 기록 <span class="count">' + list.length + ' / ' + all.length + '건</span></h3>' +
      '<div class="tabs no-print" style="margin-bottom:10px">' + chips.map(function (c) { return '<button type="button" data-filter="' + c[0] + '" class="' + (state.filter === c[0] ? 'is-active' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>';
    if (!list.length) { $('secReadings').innerHTML = html + empty('조회 기록이 없습니다.'); bindReadingEvents(); return; }
    html += '<div class="table-wrap"><table class="tbl"><thead><tr><th>조회 시각</th><th>이름</th><th>생년월일·시각</th><th>분야</th><th>4주 8자</th><th>요약</th><th>회원</th><th>알림 동의</th></tr></thead><tbody>' +
      list.slice(0, 100).map(function (x) {
        return '<tr><td class="num">' + J.fmtDateTime(x.createdAt) + '</td><td>' + esc(x.name || '-') + '</td><td class="num">' + esc(x.birthText || (x.birth || '') + (x.time ? ' ' + x.time : '')) + '</td>' +
          '<td>' + esc(CAT_LABEL[x.category] || x.category) + (x.role ? ' · ' + esc(ROLE_LABEL[x.role] || x.role) : '') + '</td>' +
          '<td class="notranslate">' + esc(x.pillars || '-') + '</td><td style="font-size:11.5px">' + esc((x.summary || '').slice(0, 60)) + '</td>' +
          '<td>' + esc(x.email || '-') + '</td><td>' + (x.alertOptIn ? '🔔 ' + esc(x.alertContact || '동의') : (x.dailyAlert ? '📩 ' + esc(x.alertContact || '동의') : '-')) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (list.length > 100 ? '<p class="hint">최근 100건만 표시합니다. 전체는 CSV로 내려받으세요.</p>' : '') +
      '<button type="button" class="btn btn-outline btn-sm no-print" id="csvReadings" style="margin-top:8px">조회 기록 CSV 다운로드 (' + list.length + '건)</button>';
    $('secReadings').innerHTML = html;
    bindReadingEvents();
  }
  function bindReadingEvents() {
    J.qsa('#secReadings [data-filter]').forEach(function (b) { b.addEventListener('click', function () { state.filter = b.getAttribute('data-filter'); renderReadings(); }); });
    var btn = $('csvReadings');
    if (btn) btn.addEventListener('click', function () {
      var rows = [['조회시각', '이름', '성별', '생년월일', '시각', '양음력', '분야', '역할', '4주8자', '요약', '회원이메일', '전환점알림동의', '알림연락처', '일일알림동의']];
      filteredReadings().forEach(function (x) {
        rows.push([J.fmtDateTime(x.createdAt), x.name, x.gender === 'F' ? '여' : '남', x.birth, x.time || '모름', x.calendar === 'lunar' ? '음력' + (x.leap ? '(윤달)' : '') : '양력',
          CAT_LABEL[x.category] || x.category, ROLE_LABEL[x.role] || '', x.pillars, x.summary, x.email, x.alertOptIn ? '동의' : '', x.alertContact || '', x.dailyAlert ? '동의' : '']);
      });
      J.downloadCSV('지율_조회기록_' + state.filter + '.csv', rows); J.toast('CSV를 내려받았습니다.');
    });
  }

  function renderAlerts() {
    var list = getAlerts();
    var html = '<h3>🔔 전환점 알림 대상자 <span class="count">' + list.length + '명</span></h3><p class="hint">조회 시 「[선택] 주요 전환점 알림 받기」에 동의한 고객만 표시됩니다. (정적 시범판에서는 자동 발송하지 않으며 실서버 연동 시 이메일·카카오 알림톡으로 발송)</p>';
    if (!list.length) { $('secAlerts').innerHTML = html + empty('전환점 알림 대상자가 없습니다.'); return; }
    html += '<div class="table-wrap"><table class="tbl"><thead><tr><th>동의 시각</th><th>이름</th><th>연락처</th><th>회원</th><th>생년월일</th><th>4주8자</th><th>분야</th></tr></thead><tbody>' +
      list.map(function (a) { return '<tr><td class="num">' + J.fmtDateTime(a.createdAt) + '</td><td>' + esc(a.name || '-') + '</td><td>' + esc(a.contact || '-') + '</td><td>' + esc(a.email || '-') + '</td><td class="num">' + esc(a.birthText || '-') + '</td><td class="notranslate">' + esc(a.pillars || '-') + '</td><td>' + esc(CAT_LABEL[a.category] || a.category || '-') + '</td></tr>'; }).join('') +
      '</tbody></table></div><button type="button" class="btn btn-outline btn-sm no-print" id="csvAlerts">전환점 알림 대상자 CSV 다운로드</button>';
    $('secAlerts').innerHTML = html;
    $('csvAlerts').addEventListener('click', function () {
      var rows = [['동의시각', '이름', '연락처', '회원이메일', '생년월일', '4주8자', '분야', '동의']];
      list.forEach(function (a) { rows.push([J.fmtDateTime(a.createdAt), a.name, a.contact, a.email, a.birthText, a.pillars, CAT_LABEL[a.category] || a.category, a.consent ? '동의' : '']); });
      J.downloadCSV('지율_전환점알림_대상자.csv', rows); J.toast('CSV를 내려받았습니다.');
    });
  }

  function renderDailyAlerts() {
    var list = getDailyTargets();
    var html = '<h3>📩 일일 알림 신청자 <span class="count">' + list.length + '명</span></h3><p class="hint">「매일 사주 알림 수신 동의」에 연락처를 남긴 고객만 표시됩니다. (정적 시범판에서는 자동 발송하지 않으며 실서버 연동 시 매일 아침 메일·카카오 알림톡으로 발송)</p>';
    if (!list.length) { $('secDailyAlerts').innerHTML = html + empty('일일 알림 신청자가 없습니다.'); return; }
    html += '<div class="table-wrap"><table class="tbl"><thead><tr><th>신청 시각</th><th>이름</th><th>연락처</th><th>생년월일</th><th>4주8자</th></tr></thead><tbody>' +
      list.map(function (a) { return '<tr><td class="num">' + J.fmtDateTime(a.createdAt) + '</td><td>' + esc(a.name || '-') + '</td><td>' + esc(a.contact || '-') + '</td><td class="num">' + esc(a.birthText || '-') + '</td><td class="notranslate">' + esc(a.pillars || '-') + '</td></tr>'; }).join('') +
      '</tbody></table></div><button type="button" class="btn btn-outline btn-sm no-print" id="csvDailyAlerts">일일 알림 신청자 CSV 다운로드</button>';
    $('secDailyAlerts').innerHTML = html;
    $('csvDailyAlerts').addEventListener('click', function () {
      var rows = [['신청시각', '이름', '연락처', '생년월일', '4주8자', '동의']];
      list.forEach(function (a) { rows.push([J.fmtDateTime(a.createdAt), a.name, a.contact, a.birthText, a.pillars, a.consent ? '동의' : '']); });
      J.downloadCSV('지율_일일알림_신청자.csv', rows); J.toast('CSV를 내려받았습니다.');
    });
  }

  function renderQuestions() {
    var list = getQuestions();
    var html = '<h3>💬 자유 질문 대기함 <span class="count">' + list.length + '건</span></h3><p class="hint">인터넷 자동 명리 참고 답변이 생성된 질문입니다. 원장님 확인 후 필요 시 직접 답변을 보완해 주세요.</p>';
    if (!list.length) { $('secQuestions').innerHTML = html + empty('질문이 없습니다.'); return; }
    html += list.map(function (q) {
      return '<div class="list-item"><div class="li-head"><h4>' + esc(q.question) + '</h4><span class="badge badge-warn">' + esc(q.status || '원장님 확인 대기') + '</span></div>' +
        '<div class="li-meta">' + J.fmtDateTime(q.createdAt) + ' · ' + esc(q.name || '') + ' (' + esc(q.email || '') + ') · ' + esc(q.categoryLabel || '') + ' · 사주 ' + esc(q.sajuLabel || '') + '</div>' +
        '<div class="li-body" style="margin-top:6px;max-height:180px;overflow:auto">' + esc(q.answer || '') + '</div></div>';
    }).join('') + '<button type="button" class="btn btn-outline btn-sm no-print" id="csvQuestions">질문 대기함 CSV 다운로드</button>';
    $('secQuestions').innerHTML = html;
    $('csvQuestions').addEventListener('click', function () {
      var rows = [['질문시각', '이름', '이메일', '분야', '사주', '질문', '자동 참고 답변', '상태']];
      list.forEach(function (q) { rows.push([J.fmtDateTime(q.createdAt), q.name, q.email, q.categoryLabel, q.sajuLabel, esc4csv(q.question), esc4csv(q.answer), q.status]); });
      J.downloadCSV('지율_자유질문_대기함.csv', rows); J.toast('CSV를 내려받았습니다.');
    });
  }

  function renderTalismans() {
    var list = getTalismans();
    var html = '<h3>符 맞춤 부적 신청 <span class="count">' + list.length + '건</span></h3>';
    if (!list.length) { $('secTalismans').innerHTML = html + empty('부적 신청이 없습니다.'); return; }
    html += '<div class="table-wrap"><table class="tbl"><thead><tr><th>신청 시각</th><th>종류</th><th>이름(한자)</th><th>생년</th><th>기원 문구</th><th>회원</th><th>상태</th></tr></thead><tbody>' +
      list.map(function (t) { return '<tr><td class="num">' + J.fmtDateTime(t.createdAt) + '</td><td>' + esc(t.typeLabel || t.type) + '</td><td>' + esc((t.name || '') + (t.hanja ? ' (' + t.hanja + ')' : '')) + '</td><td>' + esc(t.birth || '-') + '</td><td>' + esc(t.wish || '-') + '</td><td>' + esc(t.email || '-') + '</td><td>' + esc(t.status || '-') + '</td></tr>'; }).join('') +
      '</tbody></table></div><button type="button" class="btn btn-outline btn-sm no-print" id="csvTalismans">부적 신청 CSV 다운로드</button>';
    $('secTalismans').innerHTML = html;
    $('csvTalismans').addEventListener('click', function () {
      var rows = [['신청시각', '종류', '이름', '한자', '생년', '기원문구', '회원이메일', '금액', '상태']];
      list.forEach(function (t) { rows.push([J.fmtDateTime(t.createdAt), t.typeLabel || t.type, t.name, t.hanja, t.birth, t.wish, t.email, t.price, t.status]); });
      J.downloadCSV('지율_부적신청.csv', rows); J.toast('CSV를 내려받았습니다.');
    });
  }

  function renderClaims() {
    var list = getClaims();
    var html = '<h3>💳 결제 확인 요청 <span class="count">' + list.length + '건</span></h3><p class="hint">고객이 남긴 주문번호·입금자명입니다. 실제 결제 승인(당뚝마을 관리자/PG)을 확인한 뒤 열람·발송을 진행해 주세요.</p>';
    if (!list.length) { $('secClaims').innerHTML = html + empty('결제 확인 요청이 없습니다.'); return; }
    html += '<div class="table-wrap"><table class="tbl"><thead><tr><th>요청 시각</th><th>상품</th><th>금액</th><th>주문번호·입금자명</th><th>메모</th><th>회원</th><th>상태</th></tr></thead><tbody>' +
      list.map(function (c) { return '<tr><td class="num">' + J.fmtDateTime(c.createdAt) + '</td><td>' + esc(c.typeLabel || c.type) + '</td><td class="num">' + (typeof c.price === 'number' ? J.fmtWon(c.price) : esc(c.price || '')) + '</td><td>' + esc(c.orderNo || '-') + '</td><td>' + esc(c.memo || '-') + '</td><td>' + esc(c.email || '-') + '</td><td>' + esc(c.status || '-') + '</td></tr>'; }).join('') +
      '</tbody></table></div><button type="button" class="btn btn-outline btn-sm no-print" id="csvClaims">결제 확인 요청 CSV 다운로드</button>';
    $('secClaims').innerHTML = html;
    $('csvClaims').addEventListener('click', function () {
      var rows = [['요청시각', '상품', '금액', '주문번호·입금자명', '메모', '회원이메일', '상태']];
      list.forEach(function (c) { rows.push([J.fmtDateTime(c.createdAt), c.typeLabel || c.type, c.price, c.orderNo, c.memo, c.email, c.status]); });
      J.downloadCSV('지율_결제확인요청.csv', rows); J.toast('CSV를 내려받았습니다.');
    });
  }

  function renderUsers() {
    var list = getUsers();
    var html = '<h3>👤 회원 목록 <span class="count">' + list.length + '명</span></h3><p class="hint">시범(localStorage) 회원입니다. 비밀번호는 해시로만 저장되어 이 화면에도 표시되지 않습니다.</p>';
    if (!list.length) { $('secUsers').innerHTML = html + empty('회원이 없습니다.'); return; }
    html += '<div class="table-wrap"><table class="tbl"><thead><tr><th>가입 시각</th><th>이름</th><th>이메일</th><th>연락처</th><th>동의</th></tr></thead><tbody>' +
      list.map(function (u) { return '<tr><td class="num">' + J.fmtDateTime(u.createdAt) + '</td><td>' + esc(u.name) + '</td><td>' + esc(u.email) + '</td><td>' + esc(u.phone || '-') + '</td><td>' + (u.agree ? '동의' : '-') + '</td></tr>'; }).join('') +
      '</tbody></table></div><button type="button" class="btn btn-outline btn-sm no-print" id="csvUsers">회원 목록 CSV 다운로드</button>';
    $('secUsers').innerHTML = html;
    $('csvUsers').addEventListener('click', function () {
      var rows = [['가입시각', '이름', '이메일', '연락처', '개인정보동의']];
      list.forEach(function (u) { rows.push([J.fmtDateTime(u.createdAt), u.name, u.email, u.phone, u.agree ? '동의' : '']); });
      J.downloadCSV('지율_회원목록.csv', rows); J.toast('CSV를 내려받았습니다.');
    });
  }

  function renderAll() {
    renderStats(); renderConsult(); renderReadings(); renderAlerts(); renderDailyAlerts(); renderQuestions(); renderTalismans(); renderClaims(); renderUsers();
  }

  J.ready(function () {
    J.initLang(); J.renderAuthSlot(); J.initPwa();
    renderAll();
    $('reloadBtn').addEventListener('click', function () { renderAll(); J.toast('새로고침했습니다.'); });
    $('printAdminBtn').addEventListener('click', function () { J.printPage(); });
    $('clearAllReadingsBtn').addEventListener('click', function () {
      if (!window.confirm('이 브라우저에 저장된 최근 조회 기록과 전환점 알림 동의를 모두 삭제할까요? (회원·질문·부적·면담 내역은 유지)')) return;
      J.clearReadings(); renderAll(); J.toast('조회 기록을 초기화했습니다.');
    });
  });
})();
