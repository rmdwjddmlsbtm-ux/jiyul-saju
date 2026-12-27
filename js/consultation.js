/* 지율 — consultation.html : 1:1 VIP 영상·대면 면담 (기본 200만 원~ · 선결제 확인 후 일정 확정 · 원장님 브리핑 자동 생성) */
(function () {
  'use strict';
  var J = window.JIYUL, Store = window.JIYUL_STORE, Auth = window.JIYUL_AUTH, PAY = window.PAYMENT_CONFIG, E = window.SajuEngine, C = window.JIYUL_CONTENT, JA = window.JIYUL_ANALYSIS;
  var $ = function (id) { return document.getElementById(id); };
  var state = { draft: null, saved: null, lastRecord: null };

  function computeFromInput(input) { if (!input) return null; var r = E.compute(input); return r && r.ok ? r : null; }

  function sajuFromResult(r, input) {
    if (!r) return null;
    var d = JA.derive(r), p = r.pillars;
    return {
      pillars: [p.year.hanja, p.month.hanja, p.day.hanja, p.hour ? p.hour.hanja : ''].join(' ').trim(),
      pillarsTenGod: ['year', 'month', 'day', 'hour'].filter(function (k) { return p[k]; }).map(function (k) { return p[k].hanja + '(' + (p[k].tenGodStem === '일간' ? '일간' : p[k].tenGodStem) + '/' + p[k].tenGodBranch + ')'; }).join(' '),
      birthText: r.birthText,
      elements: E.ELEM_HANJA.map(function (h, i) { return h + ' ' + r.elements.counts[i]; }).join(' ') + ' (' + E.ELEM_KO.map(function (k, i) { return k + ' ' + r.elements.pct[i] + '%'; }).join(' ') + ')',
      tenGods: E.TEN_GODS.filter(function (g) { return r.tenGodCounts[g] > 0; }).map(function (g) { return g + ' ' + r.tenGodCounts[g]; }).join(' · '),
      strength: r.strength.label + ' (' + r.strength.ratio + '%)',
      lucky: r.lucky.elemHanja + '(' + r.lucky.elemKo + ') · ' + r.lucky.color + ' · ' + r.lucky.direction,
      daeun: r.daeun.direction + ' · ' + r.daeun.ageText + ' 시작' + (d.daeun2027 ? ' · 2027 현재 대운 ' + d.daeun2027.ganji + '(' + d.daeun2027.tenGod + ')' : ''),
      sewoon2027: r.sewoon.ganji + ' — ' + r.sewoon.tenGodStem + ' · ' + r.sewoon.tenGodBranch,
      summary: JA.oneLiner(r)
    };
  }

  function pickDraft() {
    var d = Store.get(Store.keys.draft, null);
    if (d && d.saju) { state.draft = d; return; }
    state.draft = null;
    // 보관함의 가장 최근 저장 사주로 대체
    var saved = J.listUserSaju();
    if (saved.length) state.saved = saved[saved.length - 1];
  }

  function renderDraftBox() {
    var box = $('draftBox'), pickWrap = $('savedPickWrap');
    if (state.draft) {
      var d = state.draft;
      box.innerHTML = '<b>📌 자동 전달된 사주</b> — ' + J.esc((d.name || '이름 없음') + ' · ' + (d.saju.birthText || '')) +
        '<br><span class="notranslate">' + J.esc(d.saju.pillars || '') + '</span> · ' + J.esc(d.saju.strength || '') +
        '<br>분야: <b>' + J.esc(d.field || '-') + '</b>' + (d.memo ? '<br>질문 메모: ' + J.esc(d.memo) : '') +
        '<br><span style="color:var(--muted);font-size:12px">사주풀이 결과 화면의 VIP 버튼으로 넘어오면 사주·분야·질문이 자동으로 채워집니다.</span>';
      pickWrap.hidden = true;
      if (!$('csField').value) $('csField').value = d.field || '';
      if (!$('csMemo').value && d.memo) $('csMemo').value = d.memo;
      if (d.method) { var m = document.querySelector('input[name="csMethod"][value="' + d.method + '"]'); if (m) m.checked = true; }
    } else {
      box.innerHTML = '<b>사주 정보가 아직 없습니다.</b> ' + J.esc(J.t('cs.saju.none')) + ' <a href="reading.html" style="font-weight:800;text-decoration:underline">사주풀이 하러 가기 →</a>';
      var saved = J.listUserSaju();
      if (saved.length) {
        pickWrap.hidden = false;
        $('savedSajuSel').innerHTML = saved.map(function (rec, i) {
          return '<option value="' + i + '"' + (i === saved.length - 1 ? ' selected' : '') + '>' + J.esc((rec.name || '이름 없음') + ' · ' + (rec.birthText || '') + ' · ' + (rec.pillars || '')) + '</option>';
        }).join('');
        state.saved = saved[saved.length - 1];
      }
    }
  }

  function effectiveSaju() {
    if (state.draft) return { saju: state.draft.saju, input: state.draft.input, source: state.draft.source || 'reading', field: state.draft.field };
    var saved = J.listUserSaju();
    var rec = null;
    if (saved.length) {
      var selVal = parseInt($('savedSajuSel').value || (saved.length - 1), 10);
      rec = saved[selVal] || saved[saved.length - 1];
    }
    if (!rec) return null;
    var r = computeFromInput(rec.input);
    if (!r) return null;
    return { saju: sajuFromResult(r, rec.input), input: rec.input, source: 'archive', field: rec.category ? (JA.scoreLabels[rec.category] || rec.field || '사주 상담') : (rec.field || '사주 상담') };
  }

  function buildBrief(c) {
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
    if (c.room) L.push('영상 룸(일정 확정 후 활성): ' + c.room);
    L.push('상태: ' + (c.status || '접수 완료 · 선결제 대기'));
    L.push('결제: 기본 200만 원~ · 선결제 확인 후 일정 확정');
    return L.join('\n');
  }

  function briefRows(c) {
    return [
      ['항목', '내용'],
      ['접수번호', c.id], ['접수일시', J.fmtDateTime(c.createdAt)],
      ['상담방식', c.method === 'inperson' ? '직접 대면 면담 (경상북도 상주시 내서면 서원리 544 · 사전 예약제)' : '1:1 영상 면담 (Jitsi Meet 비공개 룸)'],
      ['분야·역할', c.field || ''], ['이름', c.name || ''], ['연락처', c.phone || ''], ['이메일', c.email || ''],
      ['사주 4주8자', (c.saju && c.saju.pillars) || ''], ['십신', (c.saju && c.saju.tenGods) || ''],
      ['오행', (c.saju && c.saju.elements) || ''], ['신강·신약', (c.saju && c.saju.strength) || ''],
      ['보완 오행', (c.saju && c.saju.lucky) || ''], ['대운', (c.saju && c.saju.daeun) || ''], ['2027 세운', (c.saju && c.saju.sewoon2027) || ''],
      ['출생', (c.saju && c.saju.birthText) || ''], ['질문 메모', c.memo || ''], ['희망 일시', c.preferred || ''],
      ['영상 룸', c.room || ''], ['상태', c.status || '']
    ];
  }

  function onPayBtn() {
    var c = state.lastRecord; if (!c) return;
    J.openPaymentModal({
      title: '지율 1:1 VIP 면담 선결제 (기본 200만 원~)', price: '기본 2,000,000원~',
      desc: '접수번호 ' + c.id + ' · ' + (c.method === 'inperson' ? '직접 대면 면담' : '1:1 영상 면담') + ' · 선결제 확인 후 일정이 확정됩니다. 신용카드 · 가상계좌 · 계좌이체 · 무통장입금 지원 (당뚝마을 KICC 안전결제) · 200만 원 이상 고액 결제는 카드사 한도·PG 심사를 고려해 가상계좌/무통장 입금을 병행 안내합니다.',
      url: PAY.consultationPrepayUrl,
      unlinked: '접수 내용을 원장님이 확인한 뒤 선결제 금액(기본 200만 원~, 상담 범위·기간에 따라 조정)과 결제 링크·계좌를 안내드립니다. (고객센터 054-443-6655)',
      honest: '선결제 확인 전에는 일정이 확정되지 않습니다. 환불 규정: 상담 48시간 전 전액, 24~48시간 전 50%, 24시간 이내·상담 개시 후 불가. (가짜 결제 성공 처리 없음)',
      claimType: 'consultation', claimLabel: 'VIP 면담 선결제 — ' + c.id
    });
  }

  J.ready(function () {
    J.initLang(); J.renderAuthSlot(); J.initPwa();
    var q = J.query();
    var mode = q.mode === 'inperson' ? 'inperson' : 'video';
    var u = Auth.current();
    if (!u) {
      $('csGate').hidden = false;
      $('csGateLink').href = J.pageWithNext('member.html', 'consultation.html?mode=' + mode);
      return;
    }
    $('csFormCard').hidden = false;
    $('csName').value = u.name || ''; $('csPhone').value = u.phone || '';
    pickDraft();
    renderDraftBox();
    var mm = document.querySelector('input[name="csMethod"][value="' + mode + '"]'); if (mm) mm.checked = true;
    if (state.draft && state.draft.field) $('csField').value = state.draft.field;
    $('savedSajuSel').addEventListener('change', function () { state.saved = null; });

    $('csForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = $('csMsg');
      var name = ($('csName').value || '').trim(), phone = ($('csPhone').value || '').trim();
      var preferred = $('csPreferred').value || '', memo = ($('csMemo').value || '').trim();
      var method = (document.querySelector('input[name="csMethod"]:checked') || {}).value || 'video';
      var field = ($('csField').value || '').trim() || '사주 상담';
      if (!name) { msg.textContent = '신청자 이름을 입력해 주세요.'; msg.className = 'form-msg is-err'; return; }
      if (!phone) { msg.textContent = '연락처를 입력해 주세요.'; msg.className = 'form-msg is-err'; return; }
      if (!preferred) { msg.textContent = '희망 일시를 선택해 주세요.'; msg.className = 'form-msg is-err'; return; }
      if (!$('csConsentChk').checked) { msg.textContent = '개인정보 수집·이용 및 환불규정 동의(필수)에 체크해 주세요.'; msg.className = 'form-msg is-err'; return; }
      var es = effectiveSaju();
      if (!es || !es.saju) { msg.textContent = '면담에 필요한 사주가 없습니다. 먼저 사주풀이를 보고 오시거나 보관함에 사주를 저장해 주세요.'; msg.className = 'form-msg is-err'; return; }
      msg.textContent = ''; msg.className = 'form-msg';
      var id = J.uid('VIP');
      var room = method === 'video' ? ('https://meet.jit.si/' + (window.JIYUL_CONFIG.jitsiPrefix || 'jiyul-vip-') + id.replace(/[^A-Za-z0-9]/g, '')) : '';
      var rec = {
        id: id, email: u.email, name: name, phone: phone, preferred: preferred, method: method, field: field, memo: memo,
        saju: es.saju, input: es.input, source: es.source, room: room,
        status: '접수 완료 · 원장님 확인 후 선결제(기본 200만 원~) 안내 · 선결제 확인 시 일정 확정',
        createdAt: new Date().toISOString()
      };
      var list = Store.get(Store.keys.consultations, []); list.push(rec); Store.set(Store.keys.consultations, list);
      Store.remove(Store.keys.draft);
      state.lastRecord = rec;

      $('csFormCard').hidden = true;
      $('csDone').hidden = false;
      $('csDoneInfo').innerHTML = '<b>접수번호 ' + J.esc(rec.id) + '</b> · ' + J.esc(J.fmtDateTime(rec.createdAt)) + '<br>' +
        (method === 'inperson' ? '🤝 직접 대면 면담 — 경상북도 상주시 내서면 서원리 544 (사전 예약제 · 상세 오시는 길은 예약 확정 후 개별 안내)' : '📹 1:1 영상 면담 — Jitsi Meet 비공개 룸 (일정 확정 후 링크 활성)') +
        '<br>분야·역할: ' + J.esc(field) + '<br>희망 일시: ' + J.esc(preferred.replace('T', ' ')) +
        '<br>상태: <b>' + J.esc(rec.status) + '</b>';
      $('briefText').textContent = buildBrief(rec);
      try { $('csDone').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}

      $('briefCopyBtn').onclick = function () { J.copy(buildBrief(rec)).then(function (ok) { J.toast(ok ? J.t('common.copied') : '복사에 실패했습니다.'); }); };
      $('briefCsvBtn').onclick = function () { J.downloadCSV('지율_VIP면담_브리핑_' + rec.id + '.csv', briefRows(rec)); J.toast('브리핑 CSV를 내려받았습니다.'); };
      $('csPayBtn').onclick = onPayBtn;
      $('csPrintBtn').onclick = function () { J.printPage(); };
    });
  });
})();
