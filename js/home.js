/* 지율 — index.html (홈) : 무었이든 물어보세요(회원 전용 자동 명리 참고 답변 + 원장님 확인 대기함) */
(function () {
  'use strict';
  var J = window.JIYUL, Store = window.JIYUL_STORE, Auth = window.JIYUL_AUTH, JA = window.JIYUL_ANALYSIS, E = window.SajuEngine;
  var $ = function (id) { return document.getElementById(id); };

  function computeFromReading(rec) {
    if (!rec || !rec.input) return null;
    var r = E.compute(rec.input);
    return r && r.ok ? r : null;
  }

  function findSajuForQuestion() {
    var sel = $('askSajuSel');
    var saved = J.listUserSaju();
    if (sel && sel.value) {
      var rec = saved.filter(function (x) { return x.id === sel.value; })[0];
      if (rec) return { r: computeFromReading(rec), label: rec.name ? rec.name + ' · ' + rec.birthText : rec.birthText };
    }
    // 최근 조회 기록(가장 마지막)
    var reads = J.listReadings().slice().reverse();
    for (var i = 0; i < reads.length; i++) {
      var rr = computeFromReading(reads[i]);
      if (rr) return { r: rr, label: (reads[i].name || '최근 조회 사주') + ' · ' + reads[i].birthText };
    }
    return null;
  }

  function renderHistory() {
    var box = $('askHistory');
    if (!box) return;
    var u = Auth.current(); if (!u) { box.innerHTML = ''; return; }
    var list = Store.get(Store.keys.questions, []).filter(function (q) { return q.email === u.email; }).slice().reverse().slice(0, 3);
    if (!list.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<h4 style="font-size:14px;color:var(--navy);margin:0 0 8px">내 최근 질문</h4>' + list.map(function (q) {
      return '<div class="list-item"><div class="li-head"><h4>' + J.esc(q.question.slice(0, 60)) + (q.question.length > 60 ? '…' : '') + '</h4><span class="badge badge-warn">' + J.esc(q.status || '원장님 확인 대기') + '</span></div>' +
        '<div class="li-meta">' + J.fmtDateTime(q.createdAt) + ' · ' + J.esc(q.categoryLabel || '') + '</div></div>';
    }).join('');
  }

  function initAsk() {
    var loginBox = $('askLoginBox'), formBox = $('askFormBox');
    if (!loginBox || !formBox) return;
    var u = Auth.current();
    if (!u) {
      loginBox.hidden = false; formBox.hidden = true;
      renderHistory();
      return;
    }
    loginBox.hidden = true; formBox.hidden = false;

    // 보관된 사주 옵션
    var sel = $('askSajuSel');
    var saved = J.listUserSaju();
    sel.innerHTML = '';
    if (saved.length) {
      saved.forEach(function (rec) {
        var o = document.createElement('option');
        o.value = rec.id; o.textContent = (rec.name || '이름 없음') + ' · ' + rec.birthText + ' · ' + (rec.pillars || '');
        sel.appendChild(o);
      });
    } else {
      var o = document.createElement('option');
      o.value = ''; o.textContent = '보관된 사주 없음 — 최근 조회 사주로 답변';
      sel.appendChild(o);
    }

    $('askForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = $('askMsg');
      if (!$('askConsentChk') || !$('askConsentChk').checked) {
        msg.textContent = '질문·답변 저장 및 개인정보 수집·이용 동의(필수)에 체크해 주세요.';
        msg.className = 'form-msg is-err';
        try { $('askConsentChk').focus(); } catch (e) {}
        return;
      }
      var q = ($('askQuestion').value || '').trim();
      if (q.length < 5) { msg.textContent = '질문을 5자 이상 적어 주세요.'; msg.className = 'form-msg is-err'; return; }
      var found = findSajuForQuestion();
      if (!found || !found.r) {
        msg.innerHTML = '질문에 답할 사주가 아직 없습니다. 먼저 <a href="reading.html" style="font-weight:800;color:var(--navy-3)">사주풀이</a>를 보고 오시거나 <a href="member.html#saju" style="font-weight:800;color:var(--navy-3)">보관함</a>에 사주를 저장해 주세요.';
        msg.className = 'form-msg is-err'; return;
      }
      var cat = $('askCategory').value || JA.detectCategory(q) || 'general';
      var ans = JA.answerQuestion(q, found.r, cat);
      var catLabel = { general: '총운', business: '사업·창업운', career: '출신·승진·시험·관운', exam: '합격운·시험운', job: '취업·이직·승진운', money: '재물·투자·금전운', marriage: '연애·결혼·인연운', health: '건강운', study: '학업·진로·적성운', move: '이사·부동산·매매운', contract: '계약·소송·구설·대인운', family: '자녀·가족·해외/여행운', election: '선거·관운·리더십', newyear: '2027 신년운세' }[cat] || '총운';
      var item = {
        id: J.uid('Q'), email: u.email, name: u.name, question: q, category: cat, categoryLabel: catLabel,
        sajuLabel: found.label, sajuSummary: found.r.pillars ? [found.r.pillars.year.hanja, found.r.pillars.month.hanja, found.r.pillars.day.hanja, found.r.pillars.hour ? found.r.pillars.hour.hanja : ''].join(' ').trim() : '',
        answer: ans, createdAt: new Date().toISOString(),
        status: '자동 참고 답변 완료 · 원장님 확인 대기', ownerReview: true
      };
      var list = Store.get(Store.keys.questions, []);
      list.push(item); Store.set(Store.keys.questions, list);
      $('askAnswerText').textContent = ans;
      $('askAnswerWrap').hidden = false;
      msg.textContent = '질문이 접수되었습니다.';
      msg.className = 'form-msg is-ok';
      $('askQuestion').value = '';
      renderHistory();
      $('askAnswerWrap').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    var copyBtn = $('askCopyBtn');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      J.copy($('askAnswerText').textContent).then(function (ok) { J.toast(ok ? J.t('common.copied') : '복사에 실패했습니다. 직접 선택해 복사해 주세요.'); });
    });

    renderHistory();
  }

  J.ready(function () {
    J.initLang();
    J.renderAuthSlot();
    J.initPwa();
    initAsk();
  });
})();
