/* 지율 — member.html : 회원 로그인/가입(localStorage 시범) · 내 사주 보관함·질문·부적·VIP 면담 */
(function () {
  'use strict';
  var J = window.JIYUL, Store = window.JIYUL_STORE, Auth = window.JIYUL_AUTH;
  var $ = function (id) { return document.getElementById(id); };
  var nextUrl = J.safeNext(J.query().next, '');

  function readingLink(rec) {
    if (!rec.input) return 'reading.html';
    var i = rec.input, p = [];
    p.push('b=' + i.year + '-' + J.pad2(i.month) + '-' + J.pad2(i.day));
    if (i.calendar === 'lunar') { p.push('cal=lunar'); if (i.leap) p.push('leap=1'); }
    if (i.gender === 'F') p.push('g=F');
    if (i.timeKnown) p.push('t=' + J.pad2(i.hour) + ':' + J.pad2(i.minute));
    if (i.tstAdjust) p.push('tst=1');
    if (i.name) p.push('n=' + encodeURIComponent(i.name));
    if (rec.category && rec.category !== 'general') p.push('category=' + encodeURIComponent(rec.category));
    return 'reading.html?' + p.join('&');
  }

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
    }
    L.push('질문 요약: ' + (c.memo || '-'));
    L.push('희망 일시: ' + (c.preferred || '-'));
    L.push('상태: ' + (c.status || '접수 완료 · 선결제 대기'));
    L.push('결제: 기본 200만 원~ · 선결제 확인 후 일정 확정');
    return L.join('\n');
  }

  function emptyBox(txt) { return '<div class="empty">' + J.esc(txt || J.t('mb.empty')) + '</div>'; }

  function renderPortal() {
    var u = Auth.current();
    if (!u) { $('authArea').hidden = false; $('memberPortal').hidden = true; return; }
    $('authArea').hidden = true; $('memberPortal').hidden = false;
    $('pfName').textContent = u.name; $('pfEmail').textContent = u.email;
    $('pfPhone').textContent = u.phone || '연락처 미입력';
    $('pfSince').textContent = J.fmtDateTime(u.createdAt);

    // 사주 보관함
    var saju = J.listUserSaju();
    $('sajuList').innerHTML = saju.length ? saju.slice().reverse().map(function (rec) {
      return '<div class="list-item"><div class="li-head"><h4>' + J.esc(rec.name || '이름 없음') + ' · ' + J.esc(rec.birthText || '') + '</h4><span class="badge badge-gold">' + J.esc(rec.summary || '') + '</span></div>' +
        '<div class="li-meta notranslate">' + J.esc(rec.pillars || '') + ' · 저장 ' + J.fmtDateTime(rec.savedAt) + '</div>' +
        '<div class="btn-row" style="margin-top:8px"><a class="btn btn-navy btn-sm" href="' + readingLink(rec) + '">' + J.esc(J.t('mb.reopen')) + '</a>' +
        '<a class="btn btn-outline btn-sm" href="talisman.html">맞춤 부적 만들기</a>' +
        '<button type="button" class="btn btn-outline btn-sm" data-del-saju="' + rec.id + '">' + J.esc(J.t('mb.del')) + '</button></div></div>';
    }).join('') : emptyBox('저장된 사주가 없습니다. 사주풀이 결과에서 「내 사주 보관함에 저장」을 눌러 보세요.');
    J.qsa('[data-del-saju]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!window.confirm('이 사주를 보관함에서 삭제할까요?')) return;
        J.removeUserSaju(b.getAttribute('data-del-saju')); renderPortal();
      });
    });

    // 질문
    var qs = Store.get(Store.keys.questions, []).filter(function (q) { return q.email === u.email; }).slice().reverse();
    $('qList').innerHTML = qs.length ? qs.map(function (q) {
      return '<div class="list-item"><div class="li-head"><h4>' + J.esc(q.question) + '</h4><span class="badge badge-warn">' + J.esc(q.status || '원장님 확인 대기') + '</span></div>' +
        '<div class="li-meta">' + J.fmtDateTime(q.createdAt) + ' · ' + J.esc(q.categoryLabel || '') + ' · ' + J.esc(q.sajuLabel || '') + '</div>' +
        '<div class="li-body" style="margin-top:8px">' + J.esc(q.answer || '') + '</div>' +
        '<div class="btn-row" style="margin-top:8px"><button type="button" class="btn btn-outline btn-sm" data-copy-q="' + q.id + '">답변 복사</button></div></div>';
    }).join('') : emptyBox('아직 등록한 질문이 없습니다. 홈의 「무엇이든 물어보세요」에서 질문해 보세요.');
    J.qsa('[data-copy-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        var q = qs.filter(function (x) { return x.id === b.getAttribute('data-copy-q'); })[0];
        if (q) J.copy(q.answer || '').then(function (ok) { J.toast(ok ? J.t('common.copied') : '복사에 실패했습니다.'); });
      });
    });

    // 부적
    var tls = Store.get(Store.keys.talismans, []).filter(function (x) { return x.email === u.email; }).slice().reverse();
    $('tlList').innerHTML = tls.length ? tls.map(function (t) {
      return '<div class="list-item"><div class="li-head"><h4>' + J.esc(t.typeLabel || t.type) + ' — ' + J.esc(t.hanja || t.name || '') + '</h4><span class="badge badge-warn">' + J.esc(t.status || '결제 대기') + '</span></div>' +
        '<div class="li-meta">' + J.fmtDateTime(t.createdAt) + ' · ' + J.fmtWon(t.price || 50000) + (t.birth ? ' · 생년 ' + J.esc(t.birth) : '') + '</div>' +
        (t.wish ? '<div class="li-body" style="margin-top:6px">기원: ' + J.esc(t.wish) + '</div>' : '') + '</div>';
    }).join('') : emptyBox('아직 부적 신청 내역이 없습니다.');
    if (tls.length) $('tlList').innerHTML += '<p class="hint">※ 결제 확인 후 워터마크 없는 부적 파일을 안내·발송하며, 신규 PG 연동 시 마이페이지에서 바로 다운로드받으실 수 있습니다.</p>';

    // VIP 면담
    var cs = Store.get(Store.keys.consultations, []).filter(function (x) { return x.email === u.email; }).slice().reverse();
    $('csList').innerHTML = cs.length ? cs.map(function (c) {
      return '<div class="list-item"><div class="li-head"><h4>' + (c.method === 'inperson' ? '🤝 직접 대면 면담' : '📹 1:1 영상 면담') + ' — ' + J.esc(c.field || '') + '</h4><span class="badge badge-warn">' + J.esc(c.status || '접수 완료 · 선결제 대기') + '</span></div>' +
        '<div class="li-meta">접수번호 ' + J.esc(c.id) + ' · ' + J.fmtDateTime(c.createdAt) + ' · 희망 ' + J.esc(c.preferred || '-') + '</div>' +
        '<div class="li-body" style="margin-top:6px">사주: ' + J.esc((c.saju && c.saju.pillars) || '-') + '\n질문: ' + J.esc(c.memo || '-') + '</div>' +
        '<div class="btn-row" style="margin-top:8px"><button type="button" class="btn btn-outline btn-sm" data-copy-c="' + c.id + '">브리핑 텍스트 복사</button></div></div>';
    }).join('') : emptyBox('아직 VIP 면담 신청 내역이 없습니다.');
    J.qsa('[data-copy-c]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = cs.filter(function (x) { return x.id === b.getAttribute('data-copy-c'); })[0];
        if (c) J.copy(briefFromConsult(c)).then(function (ok) { J.toast(ok ? J.t('common.copied') : '복사에 실패했습니다.'); });
      });
    });
  }

  function afterAuth() {
    if (nextUrl) { location.href = nextUrl; return; }
    renderPortal();
    J.renderAuthSlot();
  }

  J.ready(function () {
    J.initLang(); J.renderAuthSlot(); J.initPwa();
    if (nextUrl) {
      var n = document.createElement('p');
      n.className = 'note-box';
      n.textContent = '로그인하시면 이어서 「' + nextUrl + '」 페이지로 이동합니다.';
      $('authArea').parentNode.insertBefore(n, $('authArea'));
    }
    $('loginForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = $('loginMsg');
      Auth.login($('loginEmail').value, $('loginPw').value).then(function () {
        msg.textContent = ''; afterAuth();
      }).catch(function (e) { msg.textContent = e.message; msg.className = 'form-msg is-err'; });
    });
    $('signupForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = $('signupMsg');
      var pw = $('suPw').value, pw2 = $('suPw2').value;
      if (pw !== pw2) { msg.textContent = '비밀번호가 서로 다릅니다.'; msg.className = 'form-msg is-err'; return; }
      if (!$('suAgree').checked) { msg.textContent = '개인정보 수집·이용 및 이용약관 동의(필수)에 체크해 주세요.'; msg.className = 'form-msg is-err'; return; }
      Auth.signup({ name: $('suName').value, email: $('suEmail').value, phone: $('suPhone').value, password: pw, agree: true }).then(function (u) {
        msg.textContent = ''; afterAuth(); J.toast(u.name + '님, 가입을 환영합니다.');
      }).catch(function (e) { msg.textContent = e.message; msg.className = 'form-msg is-err'; });
    });
    $('logoutBtn').addEventListener('click', function () { Auth.logout(); J.toast('로그아웃되었습니다.'); renderPortal(); J.renderAuthSlot(); });
    renderPortal();
  });
})();
